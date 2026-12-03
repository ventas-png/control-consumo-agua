import { useCallback, useEffect, useState } from 'react'
import {
  previewInvitacionPortal,
  reclamarInvitacionPortal,
  tokenDeRuta,
  type PreviewInvitacionPortal,
} from '../../domain/portal/invitacionUnidad'
import { signInWithPassword } from '../../domain/onboarding/mutations'
import { isPasswordPwned, PWNED_PASSWORD_MESSAGE, validatePasswordStrength } from '../../lib/validation'
import { BrandLogo } from '../shared/BrandLogo'

// Página pública del enlace del portal del residente: /portal/<token>.
//
// Registrada como early-return en App.tsx (igual que /aceptar-invitacion): el
// propietario todavía no tiene cuenta, así que se resuelve antes del gate de auth.
//
// Flujo:
//   1. Lee el token de la ruta y pide el preview a la edge `portal-invitacion-unidad`.
//   2. Si el enlace es válido, muestra la unidad y un formulario con los datos
//      que la administración ya tiene (editables), más contraseña y términos.
//   3. claim → la edge crea el login, actualiza la ficha, lo vincula como
//      propietario y gasta el enlace (un solo uso).
//   4. signInWithPassword → "/" entra directo a su portal.

type Fase = 'loading' | 'form' | 'invalid' | 'cuenta' | 'success'

const TITULO_INVALIDO: Record<string, string> = {
  usada: 'Este enlace ya fue usado',
  vencida: 'Este enlace venció',
  revocada: 'Este enlace fue reemplazado',
  no_encontrada: 'Enlace no válido',
}

export function PortalInvitacionPage() {
  const [token] = useState(() => tokenDeRuta(window.location.pathname))
  const [fase, setFase] = useState<Fase>('loading')
  const [preview, setPreview] = useState<PreviewInvitacionPortal | null>(null)
  const [motivo, setMotivo] = useState<{ titulo: string; texto: string }>({ titulo: '', texto: '' })

  const [nombre, setNombre] = useState('')
  const [email, setEmail] = useState('')
  const [telefono, setTelefono] = useState('')
  const [cuiDui, setCuiDui] = useState('')
  const [nit, setNit] = useState('')
  const [fechaNac, setFechaNac] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [aceptaLegal, setAceptaLegal] = useState(false)
  const [error, setError] = useState('')
  const [enviando, setEnviando] = useState(false)

  const invalido = useCallback((estado: string | undefined, texto?: string) => {
    if (estado === 'ya_tiene_cuenta') {
      setMotivo({ titulo: 'Esta unidad ya tiene cuenta', texto: texto ?? 'Inicia sesión con tu correo y contraseña.' })
      setFase('cuenta')
      return
    }
    setMotivo({
      titulo: TITULO_INVALIDO[estado ?? ''] ?? 'No se pudo abrir el enlace',
      texto: texto ?? 'Pide a la administración un enlace nuevo.',
    })
    setFase('invalid')
  }, [])

  useEffect(() => {
    if (!token) { invalido('no_encontrada', 'El enlace está incompleto. Cópialo completo desde el mensaje de la administración.'); return }
    let vivo = true
    void (async () => {
      try {
        const { data, error: fnErr } = await previewInvitacionPortal(token)
        if (!vivo) return
        if (fnErr || !data) { invalido(undefined, 'No se pudo verificar el enlace. Intenta de nuevo más tarde.'); return }
        if (data.estado !== 'valida') { invalido(data.estado, data.error); return }
        setPreview(data)
        setNombre(data.datos?.nombre ?? '')
        setEmail(data.datos?.email ?? '')
        setTelefono(data.datos?.telefono ?? '')
        setFase('form')
      } catch {
        if (vivo) invalido(undefined, 'No se pudo verificar el enlace. Intenta de nuevo más tarde.')
      }
    })()
    return () => { vivo = false }
  }, [token, invalido])

  const enviar = useCallback(async () => {
    setError('')
    if (!nombre.trim() || !email.trim() || !telefono.trim()) { setError('Completa nombre, correo y teléfono.'); return }
    const pw = validatePasswordStrength(password)
    if (!pw.valid) { setError(pw.message); return }
    if (password !== confirmPassword) { setError('Las contraseñas no coinciden.'); return }
    if (!aceptaLegal) { setError('Debes aceptar los Términos de Servicio y la Política de Privacidad.'); return }

    setEnviando(true)
    try {
      if (await isPasswordPwned(password)) { setError(PWNED_PASSWORD_MESSAGE); return }
      const { data, error: fnErr } = await reclamarInvitacionPortal({
        token,
        nombre: nombre.trim(),
        email: email.trim(),
        telefono: telefono.trim(),
        cui_dui: cuiDui.trim() || undefined,
        nit: nit.trim() || undefined,
        fecha_nacimiento: fechaNac || undefined,
        password,
        legal_accepted: aceptaLegal,
      })
      if (fnErr || !data?.success) {
        const codigo = data?.codigo ?? undefined
        // Si el enlace dejó de servir mientras llenaba el formulario, se cambia de pantalla.
        if (codigo && ['usada', 'vencida', 'revocada', 'no_encontrada', 'ya_tiene_cuenta'].includes(codigo)) {
          invalido(codigo, data?.error)
          return
        }
        setError(data?.error ?? fnErr ?? 'No se pudo completar el registro.')
        return
      }
      await signInWithPassword(data.email ?? email.trim().toLowerCase(), password)
      setFase('success')
      window.setTimeout(() => { window.location.replace('/') }, 1200)
    } catch {
      setError('Error inesperado. Intenta de nuevo.')
    } finally {
      setEnviando(false)
    }
  }, [token, nombre, email, telefono, cuiDui, nit, fechaNac, password, confirmPassword, aceptaLegal, invalido])

  const unidad = preview?.unidad
  const vence = preview?.expires_at
    ? new Date(preview.expires_at).toLocaleDateString('es', { day: '2-digit', month: 'long', year: 'numeric' })
    : null

  return (
    <div className="invite-screen">
      <div className="invite-card">
        <div className="invite-logo"><BrandLogo size={48} /></div>

        {fase === 'loading' && (
          <>
            <h1>Verificando enlace…</h1>
            <div className="invite-spinner" aria-label="Cargando" />
          </>
        )}

        {fase === 'invalid' && (
          <div style={{ textAlign: 'center' }}>
            <div className="invite-x">!</div>
            <h1>{motivo.titulo}</h1>
            <p className="invite-sub">{motivo.texto}</p>
            <button className="invite-btn-primary" onClick={() => window.location.replace('/')} type="button">
              Ir al inicio
            </button>
          </div>
        )}

        {fase === 'cuenta' && (
          <div style={{ textAlign: 'center' }}>
            <div className="invite-check">✓</div>
            <h1>{motivo.titulo}</h1>
            <p className="invite-sub">{motivo.texto}</p>
            <button className="invite-btn-primary" onClick={() => window.location.replace('/')} type="button">
              Iniciar sesión
            </button>
          </div>
        )}

        {fase === 'success' && (
          <div style={{ textAlign: 'center' }}>
            <div className="invite-check">✓</div>
            <h1>¡Cuenta creada!</h1>
            <p className="invite-sub">
              Ya puedes gestionar <strong>{unidad?.nombre ?? 'tu unidad'}</strong> desde tu portal. Entrando…
            </p>
            <button className="invite-btn-primary" onClick={() => window.location.replace('/')} type="button">
              Entrar ahora
            </button>
          </div>
        )}

        {fase === 'form' && preview && (
          <form onSubmit={e => { e.preventDefault(); void enviar() }} noValidate>
            <h1>Portal del residente</h1>
            <p className="invite-sub">
              Revisa tus datos y crea tu contraseña para entrar al portal de tu unidad.
            </p>

            <div className="invite-summary">
              <div className="invite-summary-row">
                <span>Administra</span>
                <strong>{preview.company_nombre ?? '—'}</strong>
              </div>
              <div className="invite-summary-row">
                <span>Condominio</span>
                <strong>{preview.project_nombre ?? '—'}</strong>
              </div>
              <div className="invite-summary-row">
                <span>Unidad</span>
                <strong>
                  {unidad?.nombre ?? '—'}
                  {unidad?.piso != null && ` · Piso ${unidad.piso}`}
                </strong>
              </div>
            </div>

            <label className="invite-field">
              <span>Nombre del propietario (persona o empresa)</span>
              <input type="text" value={nombre} onChange={e => setNombre(e.target.value)} autoComplete="name" required />
            </label>
            <label className="invite-field">
              <span>Correo electrónico (será tu usuario)</span>
              <input type="email" value={email} onChange={e => setEmail(e.target.value)} autoComplete="email" required />
            </label>
            <label className="invite-field">
              <span>Teléfono / WhatsApp</span>
              <input type="tel" value={telefono} onChange={e => setTelefono(e.target.value)} autoComplete="tel" required />
            </label>
            <label className="invite-field">
              <span>DPI / CUI (opcional)</span>
              <input
                type="text"
                value={cuiDui}
                onChange={e => setCuiDui(e.target.value)}
                placeholder={preview.tiene_dpi ? 'Ya registrado — déjalo vacío para conservarlo' : ''}
                inputMode="numeric"
              />
            </label>
            <label className="invite-field">
              <span>NIT (opcional)</span>
              <input
                type="text"
                value={nit}
                onChange={e => setNit(e.target.value)}
                placeholder={preview.tiene_nit ? 'Ya registrado — déjalo vacío para conservarlo' : ''}
              />
            </label>
            <label className="invite-field">
              <span>Fecha de nacimiento (opcional)</span>
              <input type="date" value={fechaNac} onChange={e => setFechaNac(e.target.value)} />
            </label>
            <label className="invite-field">
              <span>Contraseña</span>
              <div className="invite-pw-wrap">
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  placeholder="8+ caracteres, mayúscula, minúscula y número"
                  autoComplete="new-password"
                  required
                />
                <button type="button" onClick={() => setShowPassword(v => !v)} aria-label={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}>
                  {showPassword ? '🙈' : '👁️'}
                </button>
              </div>
            </label>
            <label className="invite-field">
              <span>Confirmar contraseña</span>
              <input
                type={showPassword ? 'text' : 'password'}
                value={confirmPassword}
                onChange={e => setConfirmPassword(e.target.value)}
                autoComplete="new-password"
                required
              />
            </label>

            <label style={{ display: 'flex', gap: '10px', alignItems: 'flex-start', margin: '4px 0 16px', fontSize: '12.5px', color: 'var(--at-ink-2)', lineHeight: 1.5, cursor: 'pointer' }}>
              <input
                type="checkbox"
                checked={aceptaLegal}
                onChange={e => setAceptaLegal(e.target.checked)}
                style={{ marginTop: '2px', width: '16px', height: '16px', flexShrink: 0, cursor: 'pointer' }}
              />
              <span>
                He leído y acepto los{' '}
                <a href="/terminos-servicio" target="_blank" rel="noopener noreferrer" style={{ color: 'var(--at-primary)', textDecoration: 'underline' }}>Términos de Servicio</a> y la{' '}
                <a href="/politica-privacidad" target="_blank" rel="noopener noreferrer" style={{ color: 'var(--at-primary)', textDecoration: 'underline' }}>Política de Privacidad</a>.
              </span>
            </label>

            {error && <div className="invite-error" role="alert">⚠️ {error}</div>}

            <button className="invite-btn-primary" type="submit" disabled={enviando || !aceptaLegal}>
              {enviando ? 'Creando tu cuenta…' : 'Crear mi cuenta'}
            </button>
            {vence && (
              <p className="invite-sub" style={{ margin: '14px 0 0', fontSize: '12px' }}>
                Este enlace es personal y de un solo uso. Vence el {vence}.
              </p>
            )}
          </form>
        )}
      </div>
    </div>
  )
}
