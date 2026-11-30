// domain/auth/mfa.ts — Decisiones PURAS del segundo factor (TOTP). T7/plat:P13.
//
// El I/O (supabase.auth.mfa.*) y el estado React siguen en useAuth; aquí SOLO la
// lógica de DECISIÓN, testeable de forma aislada: detectar el step-up a AAL2,
// seleccionar el factor TOTP verificado, validar el código y clasificar el error
// de verificación. Extraído de useAuth como parte de la modularización P13.

// MFA challenge pendiente tras un sign-in con password cuando el usuario tiene al
// menos un factor TOTP verificado. Señala al login que renderice el input de 6
// dígitos. La sesión NO se guarda hasta que verifyMfaChallenge() tenga éxito —
// Supabase mantiene el token AAL1 en sus tablas auth.*, pero nuestra capa
// UserSession trata AAL1 como "no logueado" a efectos de la app.
export interface MfaChallenge {
  factorId: string
  challengeId: string
  email: string
}

/** Forma mínima de un factor de `listFactors()` (estructural; evita acoplar al tipo de auth-js). */
export interface FactorLike {
  id: string
  factor_type?: string
  status?: string
}

/** Forma mínima de `getAuthenticatorAssuranceLevel()`. */
export interface AalResult {
  error?: unknown
  data?: { currentLevel?: string | null; nextLevel?: string | null } | null
}

/**
 * ¿El usuario debe elevar a AAL2 (segundo factor) AHORA? True sólo si el token
 * actual es `aal1` y el nivel requerido por los factores enrolados es `aal2`.
 */
export function needsTotpStepUp(aal: AalResult): boolean {
  return !aal.error && !!aal.data && aal.data.nextLevel === 'aal2' && aal.data.currentLevel === 'aal1'
}

/**
 * Selecciona el factor TOTP verificado de `listFactors().data`: prefiere `totp[0]`
 * (Supabase ya lo filtra a verificados) y, si no, el primer `all` con
 * `factor_type === 'totp'` y `status === 'verified'`. `null` si no hay ninguno.
 */
export function findVerifiedTotpFactor(
  data: { totp?: FactorLike[]; all?: FactorLike[] } | null | undefined,
): FactorLike | null {
  if (!data) return null
  return data.totp?.[0] ?? data.all?.find(f => f.factor_type === 'totp' && f.status === 'verified') ?? null
}

/** Valida el formato del código TOTP: exactamente 6 dígitos (recorta espacios). */
export function isValidTotpCode(code: string): boolean {
  return /^\d{6}$/.test(code.trim())
}

/** Mapea el error de `mfa.verify()` a un mensaje es-MX para el UI del login. */
export function classifyMfaVerifyError(message: string | null | undefined): string {
  const msg = (message ?? '').toLowerCase()
  if (msg.includes('invalid') || msg.includes('verification') || msg.includes('totp')) {
    return 'Código incorrecto o expirado. Revisa la app de autenticación e intenta de nuevo.'
  }
  return message ? `Error: ${message}` : 'No fue posible verificar el código.'
}

/**
 * Métodos con que se autenticó la sesión, según el claim `amr` del access token
 * (`password`, `oauth`, `recovery`, `otp`, `magiclink`, `invite`, `totp`…).
 * Vacío si el token no se puede leer. NO sirve `app_metadata.provider` para
 * esto: es el proveedor con que se CREÓ la cuenta, y una cuenta creada con
 * correo que luego vinculó Google sigue diciendo 'email' aunque entre con Google.
 */
export function metodosDelToken(accessToken: string | null | undefined): string[] {
  try {
    const cuerpo = (accessToken ?? '').split('.')[1]
    if (!cuerpo) return []
    const base64 = cuerpo.replace(/-/g, '+').replace(/_/g, '/')
    const claims = JSON.parse(atob(base64.padEnd(Math.ceil(base64.length / 4) * 4, '='))) as { amr?: unknown }
    if (!Array.isArray(claims.amr)) return []
    return claims.amr
      .map((m) => (typeof m === 'string' ? m : (m as { method?: unknown } | null)?.method))
      .filter((m): m is string => typeof m === 'string')
  } catch {
    return []
  }
}

/** ¿El token se obtuvo con contraseña? `false` si no se puede leer. */
export function tokenEsDeContrasena(accessToken: string | null | undefined): boolean {
  return metodosDelToken(accessToken).includes('password')
}

// Sesiones que nacen de un enlace o un código enviado al correo: recuperar la
// contraseña, invitación, enlace mágico, confirmación de registro o de cambio
// de correo.
const METODOS_DE_ENLACE = new Set(['recovery', 'invite', 'magiclink', 'otp', 'email/signup', 'email_change'])

/** ¿La sesión viene de un enlace o código del correo (recuperación, invitación…)? */
export function tokenEsDeEnlaceDeCorreo(accessToken: string | null | undefined): boolean {
  const metodos = metodosDelToken(accessToken)
  return metodos.length > 0 && metodos.every((m) => METODOS_DE_ENLACE.has(m) || m === 'token_refresh')
    && metodos.some((m) => METODOS_DE_ENLACE.has(m))
}
