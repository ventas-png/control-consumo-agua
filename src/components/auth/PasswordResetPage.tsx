import { useState, useEffect, type CSSProperties} from 'react'
import { notify } from '../shared/Dialog'
import { hasActiveSession, updatePassword, signOutGlobal } from '../../domain/auth/account'
import { logSecurityEvent } from '../../lib/security'
import { isPasswordPwned, PWNED_PASSWORD_MESSAGE, validatePasswordStrength } from '../../lib/validation'
import { classifyMfaVerifyError, findVerifiedTotpFactor, isValidTotpCode } from '../../domain/auth/mfa'
import { challengeMfaFactor, listMfaFactors, sesionDebeSegundoFactor, verifyMfaFactor } from '../../domain/auth/mfaActions'

interface Props {
  onBack: () => void
}

export function PasswordResetPage({ onBack }: Props) {
  const [sessionReady, setSessionReady] = useState<boolean | null>(null)
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [newPassError, setNewPassError] = useState('')
  const [confirmError, setConfirmError] = useState('')
  const [loading, setLoading] = useState(false)
  const [success, setSuccess] = useState(false)
  // Quien tiene un segundo factor (TOTP) también lo debe aquí: el enlace del
  // correo sólo da una sesión aal1, y con eso ni Supabase deja cambiar la
  // contraseña de una cuenta con MFA ni la base entrega datos. El código se
  // pide en esta misma pantalla y se verifica antes de guardar.
  const [debeCodigo, setDebeCodigo] = useState(false)
  const [codigo, setCodigo] = useState('')
  const [codigoError, setCodigoError] = useState('')

  useEffect(() => {
    // Supabase processes the recovery token from the URL automatically (detectSessionInUrl: true)
    // and fires PASSWORD_RECOVERY — we just verify a recovery session exists
    let vigente = true
    void hasActiveSession().then(async (hay) => {
      const debe = hay ? await sesionDebeSegundoFactor() : false
      if (!vigente) return
      setDebeCodigo(debe)
      setSessionReady(hay)
    })
    return () => { vigente = false }
  }, [])

  /** Verifica el código TOTP y eleva la sesión a aal2. Devuelve el error a mostrar, o null. */
  async function verificarCodigo(): Promise<string | null> {
    const { data: factores, error: errFactores } = await listMfaFactors()
    const factor = findVerifiedTotpFactor(factores)
    if (errFactores || !factor) return 'No fue posible iniciar el segundo factor. Intenta de nuevo.'
    const { data: desafio, error: errDesafio } = await challengeMfaFactor(factor.id)
    if (errDesafio || !desafio) return 'No fue posible iniciar el segundo factor. Intenta de nuevo.'
    const { error } = await verifyMfaFactor(factor.id, desafio.id, codigo.trim())
    return error ? classifyMfaVerifyError(error) : null
  }

  async function handleUpdate() {
    setNewPassError('')
    setConfirmError('')
    setCodigoError('')

    const pwCheck = validatePasswordStrength(newPassword)
    if (!pwCheck.valid) {
      setNewPassError(pwCheck.message)
      return
    }
    if (newPassword !== confirmPassword) {
      setConfirmError('Las contraseñas no coinciden')
      return
    }
    if (debeCodigo && !isValidTotpCode(codigo)) {
      setCodigoError('El código debe tener 6 dígitos.')
      return
    }

    setLoading(true)
    try {
      // Contraseña filtrada (HaveIBeenPwned, k-anonimato): Auth la rechazaría
      // igual en updateUser. Si la API no responde, no bloquea: decide el servidor.
      if (await isPasswordPwned(newPassword)) {
        setNewPassError(PWNED_PASSWORD_MESSAGE)
        return
      }

      if (debeCodigo) {
        const errCodigo = await verificarCodigo()
        if (errCodigo) {
          setCodigoError(errCodigo)
          return
        }
        // Ya está en aal2: si lo que sigue falla y se reintenta, no se vuelve a pedir.
        setDebeCodigo(false)
        setCodigo('')
      }

      const { error } = await updatePassword(newPassword)

      if (error) {
        notify({ variant: 'error', title: 'Error', text: 'No se pudo actualizar la contraseña. Intenta de nuevo.' })
        setLoading(false)
        return
      }

      // Invalidate all sessions after password change
      await signOutGlobal()
      window.history.replaceState({}, document.title, window.location.pathname)
      await logSecurityEvent('password_reset_completed', { success: true })
      setSuccess(true)
    } catch {
      notify({ variant: 'error', title: 'Error', text: 'Error de conexión. Intenta de nuevo.' })
    } finally {
      setLoading(false)
    }
  }

  const cardStyle: CSSProperties = {
    maxWidth: '500px', margin: '40px auto', background: 'var(--at-surface)',
    borderRadius: '24px', padding: '32px', boxShadow: '0 10px 40px rgba(0,0,0,0.08)',
  }

  if (sessionReady === null) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'linear-gradient(135deg, var(--at-primary) 0%, var(--at-accent-2) 50%, var(--at-accent-2) 100%)' }}>
        <div style={cardStyle}><p style={{ textAlign: 'center' }}>Validando enlace...</p></div>
      </div>
    )
  }

  if (!sessionReady) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'linear-gradient(135deg, var(--at-primary) 0%, var(--at-accent-2) 50%, var(--at-accent-2) 100%)' }}>
        <div style={cardStyle}>
          <div style={{ background: 'var(--at-danger-tint)', color: 'var(--at-danger)', padding: '15px', borderRadius: '8px', marginBottom: '16px' }}>
            Enlace inválido o expirado. Solicita un nuevo restablecimiento.
          </div>
          <button onClick={onBack} style={{ padding: '12px 24px', background: 'linear-gradient(135deg, var(--at-cta) 0%, var(--at-cta-2) 100%)', color: 'white', border: 'none', borderRadius: '10px', fontWeight: 600, cursor: 'pointer' }}>
            Volver al Inicio
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="at-bajo-barra-estado" style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'linear-gradient(135deg, var(--at-primary) 0%, var(--at-accent-2) 50%, var(--at-accent-2) 100%)' }}>
      <div style={cardStyle}>
        <h2 style={{ fontSize: '24px', fontWeight: 700, marginBottom: '24px' }}>Restablecer Contraseña</h2>

        {!success ? (
          <>
            <div style={{ marginBottom: '16px' }}>
              <label htmlFor="reset-new-password" style={{ display: 'block', fontWeight: 600, marginBottom: '6px', fontSize: '14px' }}>Nueva Contraseña</label>
              <input
                id="reset-new-password"
                type="password"
                value={newPassword}
                onChange={e => setNewPassword(e.target.value)}
                placeholder="Mínimo 6 caracteres"
                style={{ width: '100%', padding: '12px', border: '2px solid var(--at-line)', borderRadius: '10px', fontSize: '15px', boxSizing: 'border-box' }}
              />
              {newPassError && <p style={{ color: 'var(--at-danger)', fontSize: '12px', marginTop: '4px' }}>{newPassError}</p>}
            </div>
            <div style={{ marginBottom: '24px' }}>
              <label htmlFor="reset-confirm-password" style={{ display: 'block', fontWeight: 600, marginBottom: '6px', fontSize: '14px' }}>Confirmar Contraseña</label>
              <input
                id="reset-confirm-password"
                type="password"
                value={confirmPassword}
                onChange={e => setConfirmPassword(e.target.value)}
                placeholder="Repite tu nueva contraseña"
                style={{ width: '100%', padding: '12px', border: '2px solid var(--at-line)', borderRadius: '10px', fontSize: '15px', boxSizing: 'border-box' }}
              />
              {confirmError && <p style={{ color: 'var(--at-danger)', fontSize: '12px', marginTop: '4px' }}>{confirmError}</p>}
            </div>
            {debeCodigo && (
              <div style={{ marginBottom: '24px' }}>
                <label htmlFor="reset-totp" style={{ display: 'block', fontWeight: 600, marginBottom: '6px', fontSize: '14px' }}>Código de verificación</label>
                <input
                  id="reset-totp"
                  type="text"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  maxLength={6}
                  value={codigo}
                  onChange={e => setCodigo(e.target.value.replace(/\D/g, ''))}
                  placeholder="6 dígitos de tu app de autenticación"
                  style={{ width: '100%', padding: '12px', border: '2px solid var(--at-line)', borderRadius: '10px', fontSize: '15px', boxSizing: 'border-box' }}
                />
                <p style={{ color: 'var(--at-ink-3)', fontSize: '12px', marginTop: '4px' }}>
                  Tu cuenta tiene verificación en dos pasos: para cambiar la contraseña hace falta también el código.
                </p>
                {codigoError && <p role="alert" style={{ color: 'var(--at-danger)', fontSize: '12px', marginTop: '4px' }}>{codigoError}</p>}
              </div>
            )}
            <div style={{ display: 'flex', gap: '12px' }}>
              <button
                onClick={handleUpdate}
                disabled={loading}
                style={{ flex: 1, padding: '12px', background: 'linear-gradient(135deg, var(--at-cta) 0%, var(--at-cta-2) 100%)', color: 'white', border: 'none', borderRadius: '10px', fontWeight: 600, cursor: 'pointer' }}
              >
                {loading ? 'Actualizando...' : 'Actualizar Contraseña'}
              </button>
              <button
                onClick={onBack}
                style={{ flex: 1, padding: '12px', background: 'var(--at-chip)', color: 'var(--at-ink-2)', border: 'none', borderRadius: '10px', fontWeight: 600, cursor: 'pointer' }}
              >
                Volver
              </button>
            </div>
          </>
        ) : (
          <div style={{ textAlign: 'center' }}>
            <div style={{ padding: '20px', background: 'var(--at-success-tint)', borderRadius: '8px', marginBottom: '20px', color: 'var(--at-success-strong)', fontWeight: 600 }}>
              ✅ ¡Contraseña actualizada exitosamente!
            </div>
            <p style={{ color: 'var(--at-ink-3)', marginBottom: '20px' }}>
              Tu contraseña ha sido actualizada. Ahora puedes iniciar sesión.
            </p>
            <button
              onClick={onBack}
              style={{ padding: '12px 32px', background: 'linear-gradient(135deg, var(--at-cta) 0%, var(--at-cta-2) 100%)', color: 'white', border: 'none', borderRadius: '10px', fontWeight: 600, cursor: 'pointer' }}
            >
              Iniciar Sesión
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
