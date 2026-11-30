// Bootstrap de sesión y flujo OAuth (P1 #5, extraído de useAuth sin cambios
// de comportamiento): restauración de la sesión almacenada al montar, manejo
// del redirect OAuth (incluido el onboarding de usuarios Google/Apple sin
// perfil), el evento PASSWORD_RECOVERY y el cierre del onboarding.
import { useState, useEffect, useCallback } from 'react'
import type { UserSession } from '../../types'
import { supabase, getOAuthCallbackError } from '../../lib/supabase'
import { logSecurityEvent } from '../../lib/security'
import { getStoredSession, storeSession } from '../../lib/authSession'
import { buildSessionFromSupabase, refreshSessionFromSupabase, appUserProfileExists } from '../../domain/auth/session'
import { describeOAuthCallbackError } from '../../domain/auth/oauthCallbackError'
import { needsTotpStepUp, tokenEsDeContrasena, tokenEsDeRecuperacion } from '../../domain/auth/mfa'

export type OAuthProvider = 'google' | 'apple' | 'oauth'

export interface PendingOAuthUser {
  id: string
  email: string
  /** Vacío cuando el proveedor no entregó nombre (Apple solo lo manda la primera vez). */
  full_name: string
  provider: OAuthProvider
}

type OAuthUser = {
  id: string
  email?: string | null
  user_metadata?: Record<string, unknown>
  app_metadata?: Record<string, unknown>
}

/** Proveedor con el que entró el usuario, según GoTrue (`app_metadata.provider`). */
export function oauthProviderOf(user: Pick<OAuthUser, 'app_metadata'>): OAuthProvider {
  const p = user.app_metadata?.provider
  return p === 'google' || p === 'apple' ? p : 'oauth'
}

/** Nombre que trae la metadata del proveedor; '' si no trae ninguno. */
export function oauthFullNameOf(user: Pick<OAuthUser, 'user_metadata'>): string {
  const meta = user.user_metadata
  const name = (meta?.full_name as string | undefined) ?? (meta?.name as string | undefined) ?? ''
  return typeof name === 'string' ? name.trim() : ''
}

/** Plantea el desafío TOTP a quien entró sin contraseña; false si no se pudo. */
export type PedirSegundoFactor = (user: { id: string; email?: string | null }) => Promise<boolean>

async function applyOAuthSession(
  { user, expires_at: expiresAt, access_token: accessToken }: { user: OAuthUser; expires_at?: number; access_token?: string },
  setCurrentUser: (s: UserSession) => void,
  setNeedsOnboarding: (v: boolean) => void,
  setPendingOAuthUser: (v: PendingOAuthUser | null) => void,
  setLoadingDone: () => void,
  setOauthError: (msg: string) => void,
  pedirSegundoFactor: PedirSegundoFactor | undefined,
): Promise<boolean> {
  if (getStoredSession()) return true
  const provider = oauthProviderOf(user)
  try {
    // Segundo factor pendiente: token aal1 de un usuario con un TOTP verificado.
    // Aquí no se arma la sesión de la app hasta que se verifique el código.
    const aal = await supabase.auth.mfa.getAuthenticatorAssuranceLevel()
    if (needsTotpStepUp(aal)) {
      // Enlace de «recuperar contraseña»: ese flujo tiene su pantalla
      // (PasswordResetPage), que pide ahí mismo el código antes de guardar la
      // contraseña nueva. Aquí no se plantea el desafío —se cruzaría con esa
      // pantalla, y cerrarle la sesión le impediría terminar— ni se arma la
      // sesión de la app: con el token en aal1 la base no le entregaría datos
      // (mfa_requirement_met) y vería todo vacío.
      if (tokenEsDeRecuperacion(accessToken)) {
        setLoadingDone()
        return true
      }
      // Entró con contraseña: lo resuelve useCredentialsLogin, que pide el
      // código mientras se inicia sesión. Y un token así que quedó guardado —se
      // cerró la app en la pantalla del código— no abre la app al volver: el
      // usuario entra de nuevo con contraseña y código. Se mira el token (claim
      // `amr`), no el proveedor de la cuenta: una creada con correo que entra
      // con Google va por el otro camino.
      if (tokenEsDeContrasena(accessToken)) return true
      // Entró con Google / Apple, con otro enlace del correo, o no se sabe cómo:
      // se le pide el código en la misma pantalla. Si no se puede plantear el
      // desafío no se le deja pasar sin él: se cierra la sesión a medias y se
      // le avisa.
      const planteado = pedirSegundoFactor ? await pedirSegundoFactor(user) : false
      if (!planteado) {
        await supabase.auth.signOut({ scope: 'local' }).catch(() => undefined)
        setOauthError('No fue posible iniciar el segundo factor. Intente de nuevo.')
      }
      setLoadingDone()
      return true
    }

    // Check if an app_users profile already exists for this auth user
    const profileExists = await appUserProfileExists(user.id)

    if (!profileExists) {
      // New OAuth user without app_users — needs onboarding to link to a cliente
      // record. Sin nombre en la metadata, el onboarding lo pide.
      setPendingOAuthUser({ id: user.id, email: user.email ?? '', full_name: oauthFullNameOf(user), provider })
      setNeedsOnboarding(true)
      setLoadingDone()
      return true
    }

    const sessionData = await buildSessionFromSupabase(user.id, user.email ?? '', expiresAt)
    // Mientras se armaba la sesión pudo terminar otro camino (el login del
    // formulario, otra restauración): el primero que llega se queda.
    if (getStoredSession()) return true
    storeSession(sessionData)
    setCurrentUser(sessionData)
    await logSecurityEvent('login_success', { email: user.email, provider }, user.id)
    return true
  } catch (e) {
    // El proveedor ya autenticó al usuario: si aquí no se pudo armar la sesión
    // de la app, dejarlo mudo lo devuelve a la landing sin pista alguna. Se muestra
    // el motivo; para cuenta/empresa desactivada además se cierra la media
    // sesión de Supabase para que un reload no reintente en silencio.
    const msg = e instanceof Error ? e.message : ''
    logSecurityEvent('oauth_session_build_failed', { email: user.email, error: msg }, user.id).catch(() => undefined)
    if (msg.includes('desactivada')) {
      await supabase.auth.signOut().catch(() => undefined)
      setOauthError(msg)
    } else if (msg.toLowerCase().includes('timeout')) {
      setOauthError('La conexión con el servidor tardó demasiado al iniciar sesión. Intente de nuevo.')
    } else {
      setOauthError('No se pudo completar el inicio de sesión. Intente de nuevo.' + (msg ? ` Detalle: ${msg}` : ''))
    }
    return false
  }
}

export function useOAuthSession(setCurrentUser: (s: UserSession) => void, pedirSegundoFactor?: PedirSegundoFactor) {
  const [loading, setLoading] = useState(true)
  const [isPasswordRecovery, setIsPasswordRecovery] = useState(false)
  const [needsOnboarding, setNeedsOnboarding] = useState(false)
  const [pendingOAuthUser, setPendingOAuthUser] = useState<PendingOAuthUser | null>(null)
  // Error visible del flujo OAuth: callback fallido (capturado de la URL en
  // lib/supabase) o fallo al construir la sesión tras un SIGNED_IN.
  const [oauthError, setOauthError] = useState<string | null>(null)

  // Superficie del error que GoTrue devolvió en el redirect (p.ej. "Unable to
  // exchange external code" cuando el client secret de Google es inválido).
  // Antes este error se perdía y el usuario volvía a la landing sin mensaje.
  useEffect(() => {
    const cbError = getOAuthCallbackError()
    if (!cbError) return
    setOauthError(describeOAuthCallbackError(cbError))
    logSecurityEvent('oauth_callback_error', { code: cbError.code, error: cbError.description }).catch(() => undefined)
  }, [])

  // On mount: restore session + handle OAuth redirect
  useEffect(() => {
    const stored = getStoredSession()
    if (stored) {
      setCurrentUser(stored)
      setLoading(false)
      // Background role refresh: if role changed in DB, update cached session
      supabase.auth.getSession().then(async ({ data: { session } }) => {
        if (session?.user) {
          const updated = await refreshSessionFromSupabase(stored, session.expires_at)
          if (updated) setCurrentUser(updated)
        }
      })
      return
    }

    // If browser is online, clear any stale offline flag from a previous disconnection
    if (navigator.onLine) localStorage.removeItem('offline_mode')
    const offline = !navigator.onLine || localStorage.getItem('offline_mode') === 'true'
    // Check for active Supabase session (e.g. after a Google/Apple OAuth redirect)
    const restaurar = () => {
      // Timeout prevents infinite "Cargando..." if Supabase is unreachable
      const timeoutId = setTimeout(() => setLoading(false), 8000)

      supabase.auth.getSession().then(async ({ data: { session } }) => {
        clearTimeout(timeoutId)
        if (session?.user) {
          await applyOAuthSession(session, setCurrentUser, setNeedsOnboarding, setPendingOAuthUser, () => setLoading(false), setOauthError, pedirSegundoFactor)
        }
        setLoading(false)
      }).catch(() => {
        clearTimeout(timeoutId)
        setLoading(false)
      })
    }

    if (offline) {
      // In offline mode, rely on sessionStorage only (no localStorage session)
      setLoading(false)
      // App nativa o web instalada abierta sin señal: el token sigue guardado,
      // pero la sesión de la app (sessionStorage) no. Al volver la conexión se
      // reconstruye, en vez de dejar al usuario en el login hasta que reabra.
      // El evento `online` suele llegar antes de que la red sirva de verdad
      // (portal cautivo, enlace lento): si falla se reintenta unas veces, y en
      // silencio, porque el usuario no pidió nada y no debe ver un error de login.
      let reintentos = 0
      let espera: ReturnType<typeof setTimeout> | undefined
      const reintentar = () => {
        if (reintentos++ < 3) espera = setTimeout(alVolver, 10_000)
      }
      const alVolver = () => {
        clearTimeout(espera)
        if (getStoredSession()) return
        supabase.auth.getSession().then(async ({ data: { session } }) => {
          if (!session?.user) { reintentar(); return }
          const ok = await applyOAuthSession(session, setCurrentUser, setNeedsOnboarding, setPendingOAuthUser, () => undefined, () => undefined, pedirSegundoFactor)
          if (!ok) reintentar()
        }).catch(reintentar)
      }
      window.addEventListener('online', alVolver)
      return () => {
        window.removeEventListener('online', alVolver)
        clearTimeout(espera)
      }
    }

    restaurar()
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Listen for Supabase auth state changes (OAuth callback + password recovery)
  useEffect(() => {
    // El callback NO es async y no llama a Supabase: supabase-js lo espera con
    // su candado de auth tomado, y otra llamada de auth desde dentro (el nivel
    // de MFA, plantear el desafío, cerrar sesión) puede quedarse esperando ese
    // mismo candado. El trabajo se saca del callback con un temporizador, que
    // es lo que indica su documentación.
    const pendientes = new Set<ReturnType<typeof setTimeout>>()
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'SIGNED_IN' && session?.user) {
        const idUsuario = session.user.id
        const id = setTimeout(() => {
          pendientes.delete(id)
          // Se trabaja con la sesión que hay AHORA, no con la del evento: si
          // entre tanto se cerró sesión (o entró otra persona), aplicar la del
          // evento buscaría el perfil sin credenciales, no lo encontraría y
          // mandaría a un usuario ya desconectado a «completar tu cuenta».
          void supabase.auth.getSession().then(({ data: { session: vigente } }) => {
            if (!vigente?.user || vigente.user.id !== idUsuario) return
            return applyOAuthSession(vigente, setCurrentUser, setNeedsOnboarding, setPendingOAuthUser, () => setLoading(false), setOauthError, pedirSegundoFactor)
          }).catch(() => undefined)
        }, 0)
        pendientes.add(id)
      }
      if (event === 'PASSWORD_RECOVERY') {
        // Supabase has processed the recovery token — show the reset form
        setIsPasswordRecovery(true)
      }
    })
    return () => {
      subscription.unsubscribe()
      pendientes.forEach(clearTimeout)
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const completeOnboarding = useCallback(async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) return
      const session = await buildSessionFromSupabase(user.id, user.email ?? '', undefined)
      storeSession(session)
      setCurrentUser(session)
      setNeedsOnboarding(false)
      setPendingOAuthUser(null)
      await logSecurityEvent('login_success', { email: user.email, provider: `${oauthProviderOf(user)}_oauth_onboarding` }, user.id)
    } catch {
      // ignore — user will remain in onboarding state
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return { loading, isPasswordRecovery, needsOnboarding, pendingOAuthUser, completeOnboarding, oauthError }
}
