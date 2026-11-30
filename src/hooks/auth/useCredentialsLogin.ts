// Login con email/contraseña y segundo factor TOTP (P1 #5, extraído de
// useAuth sin cambios de comportamiento): rate-limit, clasificación de
// errores, step-up MFA y construcción de la sesión.
import { useState, useCallback, useRef } from 'react'
import type { Session, User } from '@supabase/supabase-js'
import type { UserSession } from '../../types'
import { supabase } from '../../lib/supabase'
import { sanitizeInput, validateEmail } from '../../lib/validation'
import { logSecurityEvent } from '../../lib/security'
import { measureSLO, reportSLOError } from '../../lib/slo'
import { storeSession } from '../../lib/authSession'
import { recordLoginFailure, clearLoginFailures, getLoginLockoutMessage } from '../../lib/loginRateLimit'
import { isNative } from '../../lib/platform'
import type { ProveedorSocial } from '../../lib/nativeAuth'
import { buildSessionFromSupabase } from '../../domain/auth/session'
import { connectivityLoginMessage } from '../../domain/auth/loginErrors'
import { waitForLateSession } from '../../domain/auth/lateSession'
import { type MfaChallenge, needsTotpStepUp, findVerifiedTotpFactor, isValidTotpCode, classifyMfaVerifyError } from '../../domain/auth/mfa'

export function useCredentialsLogin(setCurrentUser: (s: UserSession) => void) {
  const [mfaChallenge, setMfaChallenge] = useState<MfaChallenge | null>(null)

  const login = useCallback(async (email: string, password: string): Promise<string | null> => {
    // Rate limiting check
    const lockoutMsg = getLoginLockoutMessage()
    if (lockoutMsg) return lockoutMsg

    const cleanEmail = sanitizeInput(email.trim())

    if (!cleanEmail || !password) return 'Email y contraseña son requeridos'
    if (!validateEmail(cleanEmail)) return 'Formato de email inválido'

    // Finaliza un login cuyas credenciales Auth ya aceptó: step-up TOTP si
    // el usuario tiene segundo factor, construcción de la sesión de la app y
    // registro del evento. Lo comparten el camino normal y la recuperación
    // de sesión tardía (timeout con respuesta que llegó después del corte).
    const completeLogin = async (user: User, session: Session): Promise<string | null> => {
      // Check if the user requires a second factor (TOTP) before we hand them
      // a UserSession. Supabase's getAuthenticatorAssuranceLevel() returns the
      // current AAL of the token plus the next required one based on enrolled
      // factors. If nextLevel === 'aal2' and current is 'aal1' the user must
      // verify a TOTP code before being treated as logged in.
      const aal = await supabase.auth.mfa.getAuthenticatorAssuranceLevel()
      if (needsTotpStepUp(aal)) {
        const factorsResult = await supabase.auth.mfa.listFactors()
        const totpFactor = findVerifiedTotpFactor(factorsResult.data)
        if (totpFactor) {
          const challengeResult = await supabase.auth.mfa.challenge({ factorId: totpFactor.id })
          if (!challengeResult.error && challengeResult.data) {
            setMfaChallenge({
              factorId: totpFactor.id,
              challengeId: challengeResult.data.id,
              email: cleanEmail,
            })
            logSecurityEvent('mfa_challenge_started', { email: cleanEmail }, user.id).catch(console.error)
            return null
          }
        }
        // If we got here, the user has MFA required but we couldn't surface a
        // challenge. Sign out the half-authenticated token to avoid leaving a
        // residual session and surface the error.
        await supabase.auth.signOut().catch(() => undefined)
        return 'No fue posible iniciar el segundo factor. Intente de nuevo.'
      }

      const sessionData = await buildSessionFromSupabase(user.id, user.email ?? '', session.expires_at)
      storeSession(sessionData)
      setCurrentUser(sessionData)
      clearLoginFailures()

      logSecurityEvent('login_success', { email: cleanEmail }, user.id).catch(console.error)
      return null
    }

    try {
      // signInWithPassword has no built-in timeout — wrap it so a stalled
      // request doesn't keep "Autenticando..." on screen forever. Los cuelgues
      // reales observados NO son cold starts del servidor (plan Pro, Auth
      // responde en 130-260ms): son la red del cliente o el candado de auth
      // de supabase-js retenido por otra pestaña (Web Locks API).
      // infra:I3 — measureSLO emite breach si excede el target p95.
      const authResult = await measureSLO('login.complete', () =>
        Promise.race([
          supabase.auth.signInWithPassword({
            email: cleanEmail.toLowerCase(),
            password,
          }),
          new Promise<never>((_, reject) =>
            setTimeout(() => reject(new Error('auth_timeout')), 20000)
          ),
        ])
      )
      const { data, error } = authResult

      if (error || !data?.session || !data?.user) {
        // Fallo SIN respuesta del servidor (o con un 5xx): las credenciales no
        // se llegaron a evaluar, así que NO cuenta para el bloqueo local —si no,
        // una red intermitente gasta los 5 intentos y encima acusa a la persona
        // de "demasiados intentos"— y no se registra como intento fallido en la
        // bitácora de seguridad, que audita credenciales, no cortes de red.
        const connectivityMsg = connectivityLoginMessage(error)
        if (connectivityMsg) {
          const reason = error?.message ?? 'network_error'
          logSecurityEvent('login_error', { email: cleanEmail, error: reason }).catch(console.error)
          reportSLOError('login.error_rate', { reason })
          return connectivityMsg
        }

        recordLoginFailure()
        logSecurityEvent('failed_login_attempt', {
          email: cleanEmail,
          reason: error?.message ?? 'invalid_credentials',
        }).catch(console.error)

        const msg = (error?.message ?? '').toLowerCase()
        // infra:I3 — solo reportar al SLO error rate los fallos INESPERADOS;
        // credenciales malas y email no confirmado son fallos legítimos
        // del usuario, no de la plataforma.
        const isUserError = msg.includes('invalid login credentials') ||
          msg.includes('invalid_credentials') ||
          msg.includes('email not confirmed') ||
          msg.includes('password') && msg.includes('compromised') ||
          msg.includes('too many')
        if (!isUserError) {
          reportSLOError('login.error_rate', { reason: error?.message ?? 'unknown' })
        }

        if (msg.includes('invalid login credentials') || msg.includes('invalid_credentials')) return 'Email o contraseña incorrectos'
        if (msg.includes('email not confirmed')) return 'Email no confirmado'
        if (msg.includes('password') && msg.includes('compromised')) return 'Contraseña comprometida. Debe cambiar su contraseña antes de ingresar.'
        if (msg.includes('too many')) return 'Demasiados intentos. Espere unos minutos.'
        return error?.message ? `Error: ${error.message}` : 'Login fallido'
      }

      return await completeLogin(data.user, data.session)
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'unknown'
      logSecurityEvent('login_error', { email: cleanEmail, error: msg }).catch(console.error)

      if (msg === 'auth_timeout') {
        // El race del timeout NO cancela el signIn subyacente: el servidor
        // pudo aceptar las credenciales y la respuesta llegar tarde (red con
        // pérdida o candado de auth entre pestañas). Antes de declarar el
        // fallo, verificar con gracia corta si la sesión quedó guardada.
        const late = await waitForLateSession(async () => {
          const { data: lateData } = await supabase.auth.getSession()
          return lateData.session ?? null
        })
        if (late?.user) {
          logSecurityEvent('login_late_recovery', { email: cleanEmail }, late.user.id).catch(console.error)
          try {
            return await completeLogin(late.user, late)
          } catch { /* la recuperación falló — cae al mensaje de timeout */ }
        }
        return 'La conexión con el servidor tardó demasiado. Verifique su internet, cierre otras pestañas de la aplicación e intente de nuevo.'
      }
      // Mismo clasificador que el camino de arriba: el mensaje de red es uno
      // solo, venga el fallo devuelto en `{ error }` o lanzado.
      const connectivityMsg = connectivityLoginMessage(
        error instanceof Error ? { name: error.name, message: error.message } : { message: msg },
      )
      if (connectivityMsg) return connectivityMsg
      if (msg.includes('desactivada')) return msg
      return `Error de conexión: ${msg}`
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Verifica el código TOTP del segundo factor y finaliza el login. Solo se
  // llama cuando mfaChallenge !== null (es decir, login() previamente detectó
  // que el usuario tiene un factor verificado). En éxito construye la sesión
  // completa y limpia el challenge; en error devuelve mensaje para el UI.
  const verifyMfaChallenge = useCallback(async (code: string): Promise<string | null> => {
    if (!mfaChallenge) return 'No hay un desafío MFA activo. Vuelve a iniciar sesión.'
    const trimmed = code.trim()
    if (!isValidTotpCode(trimmed)) return 'El código debe tener 6 dígitos.'

    try {
      const { error } = await supabase.auth.mfa.verify({
        factorId: mfaChallenge.factorId,
        challengeId: mfaChallenge.challengeId,
        code: trimmed,
      })
      if (error) {
        logSecurityEvent('mfa_verify_failed', { email: mfaChallenge.email, reason: error.message }).catch(console.error)
        return classifyMfaVerifyError(error.message)
      }

      const { data: sessionRes } = await supabase.auth.getSession()
      const userId = sessionRes.session?.user?.id
      const email = sessionRes.session?.user?.email ?? mfaChallenge.email
      const expiresAt = sessionRes.session?.expires_at
      if (!userId) {
        return 'La sesión expiró durante la verificación. Vuelve a iniciar sesión.'
      }

      const sessionData = await buildSessionFromSupabase(userId, email, expiresAt)
      storeSession(sessionData)
      setCurrentUser(sessionData)
      setMfaChallenge(null)
      desafioRef.current = 'no'
      clearLoginFailures()
      logSecurityEvent('mfa_verify_success', { email }, userId).catch(console.error)
      return null
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'unknown'
      logSecurityEvent('mfa_verify_error', { email: mfaChallenge.email, error: msg }).catch(console.error)
      return `Error de conexión: ${msg}`
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mfaChallenge])

  // Pide el segundo factor a quien entró SIN contraseña (Google / Apple) y tiene
  // un TOTP verificado: lo llama useOAuthSession al volver del proveedor o al
  // restaurar un token guardado. Deja el mismo `mfaChallenge` que el login con
  // contraseña, así que la pantalla del código y verifyMfaChallenge son los
  // mismos. Devuelve false si no se pudo plantear el desafío.
  const desafioRef = useRef<'no' | 'pidiendo' | 'activo'>('no')
  const startMfaChallenge = useCallback(async (user: { id: string; email?: string | null }): Promise<boolean> => {
    // El evento SIGNED_IN se repite (redirect + montaje, volver a la pestaña):
    // con un desafío ya planteado no se crea otro.
    if (desafioRef.current !== 'no') return true
    desafioRef.current = 'pidiendo'
    try {
      const factorsResult = await supabase.auth.mfa.listFactors()
      const totpFactor = findVerifiedTotpFactor(factorsResult.data)
      const challengeResult = totpFactor ? await supabase.auth.mfa.challenge({ factorId: totpFactor.id }) : null
      if (!totpFactor || !challengeResult || challengeResult.error || !challengeResult.data) {
        desafioRef.current = 'no'
        return false
      }
      desafioRef.current = 'activo'
      setMfaChallenge({ factorId: totpFactor.id, challengeId: challengeResult.data.id, email: user.email ?? '' })
      logSecurityEvent('mfa_challenge_started', { email: user.email, via: 'oauth' }, user.id).catch(console.error)
      return true
    } catch {
      desafioRef.current = 'no'
      return false
    }
  }, [])

  // Aborta un challenge MFA en curso: cierra la sesión Supabase a medias y
  // limpia el estado para que el usuario regrese a la pantalla de email/pass.
  const cancelMfaChallenge = useCallback(async (): Promise<void> => {
    setMfaChallenge(null)
    try { await supabase.auth.signOut() } catch { /* ignore */ }
    // Después del signOut: mientras tanto, un SIGNED_IN repetido no debe
    // plantear otro desafío sobre la sesión que se está cerrando.
    desafioRef.current = 'no'
  }, [])

  // Login social (Google / Apple). En la app nativa el redirect web no sirve: el
  // WebView no puede recibir el callback del proveedor. Se usa el navegador del
  // sistema + deep link y el canje PKCE lo hace el listener de appUrlOpen (ver
  // src/lib/nativeAuth.ts). En web, Supabase redirige y vuelve con la sesión.
  const loginWithProvider = useCallback(async (provider: ProveedorSocial): Promise<string | null> => {
    const { nativeSocialLogin, errorLoginSocial } = await import('../../lib/nativeAuth')
    if (isNative()) return nativeSocialLogin(provider)
    try {
      const { error } = await supabase.auth.signInWithOAuth({
        provider,
        options: { redirectTo: window.location.origin },
      })
      if (error) return errorLoginSocial(provider)
      return null
    } catch {
      return errorLoginSocial(provider)
    }
  }, [])

  const loginWithGoogle = useCallback(() => loginWithProvider('google'), [loginWithProvider])
  const loginWithApple = useCallback(() => loginWithProvider('apple'), [loginWithProvider])

  return { login, loginWithGoogle, loginWithApple, mfaChallenge, verifyMfaChallenge, cancelMfaChallenge, startMfaChallenge }
}
