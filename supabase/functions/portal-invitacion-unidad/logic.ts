// Lógica pura de portal-invitacion-unidad, separada del handler para testearla
// en vitest (sin Deno ni supabase-js). El handler (index.ts) importa estos símbolos.

/** Estados que devuelve preview_invitacion_portal_unidad (migración 20261231002100). */
export type EstadoInvitacion =
  | 'valida'
  | 'no_encontrada'
  | 'usada'
  | 'revocada'
  | 'vencida'
  | 'ya_tiene_cuenta'

/** Códigos de rechazo de reclamar_invitacion_portal_unidad. */
export type CodigoReclamo =
  | Exclude<EstadoInvitacion, 'valida'>
  | 'dpi_en_uso'
  | 'datos_incompletos'

/** Mensaje para el propietario según el código (es). */
export function mensajeCodigo(codigo: string | null | undefined): string {
  switch (codigo) {
    case 'no_encontrada':
      return 'Este enlace no es válido. Revisa que lo hayas copiado completo o pide uno nuevo a la administración.'
    case 'usada':
      return 'Este enlace ya fue usado. Si ya creaste tu cuenta, inicia sesión; si no, pide un enlace nuevo a la administración.'
    case 'revocada':
      return 'Este enlace fue reemplazado por uno más reciente. Pide el enlace vigente a la administración.'
    case 'vencida':
      return 'Este enlace venció. Pide uno nuevo a la administración.'
    case 'ya_tiene_cuenta':
      return 'Esta unidad ya tiene una cuenta de propietario. Inicia sesión con tu correo y contraseña.'
    case 'dpi_en_uso':
      return 'Ese DPI/CUI ya está registrado con otra ficha. Déjalo en blanco o comunícate con la administración.'
    case 'datos_incompletos':
      return 'Completa nombre, correo y teléfono.'
    default:
      return 'No se pudo completar el registro. Intenta de nuevo.'
  }
}

/** Formato de token emitido por generar_invitacion_portal_unidad (y los 32 hex heredados). */
export function tokenConFormaValida(token: string): boolean {
  return /^[0-9a-f]{32,64}$/.test(token)
}

export interface DatosReclamo {
  nombre: string
  email: string
  telefono: string
  cui_dui: string | null
  nit: string | null
  fecha_nacimiento: string | null
}

const RE_EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

function texto(v: unknown, max: number): string {
  return typeof v === 'string' ? v.trim().slice(0, max) : ''
}

/**
 * Valida y normaliza lo que manda el formulario público. Devuelve los datos
 * listos para el RPC o el mensaje de error para el usuario.
 */
export function validarDatosReclamo(
  body: Record<string, unknown>,
): { ok: true; datos: DatosReclamo } | { ok: false; error: string } {
  const nombre = texto(body.nombre, 160)
  const email = texto(body.email, 254).toLowerCase()
  const telefono = texto(body.telefono, 40)
  const cui = texto(body.cui_dui, 40)
  const nit = texto(body.nit, 40)
  const fecha = texto(body.fecha_nacimiento, 10)

  if (!nombre || !email || !telefono) {
    return { ok: false, error: mensajeCodigo('datos_incompletos') }
  }
  if (!RE_EMAIL.test(email)) {
    return { ok: false, error: 'El correo no tiene un formato válido.' }
  }
  if (!/^[0-9+()\-\s]{6,40}$/.test(telefono)) {
    return { ok: false, error: 'El teléfono solo puede llevar números, espacios, guiones y +.' }
  }
  if (fecha) {
    const d = /^\d{4}-\d{2}-\d{2}$/.test(fecha) ? new Date(`${fecha}T00:00:00Z`) : null
    if (!d || Number.isNaN(d.getTime()) || d.toISOString().slice(0, 10) !== fecha || d.getTime() > Date.now()) {
      return { ok: false, error: 'La fecha de nacimiento no es válida.' }
    }
  }
  if (body.legal_accepted !== true) {
    return { ok: false, error: 'Debes aceptar los Términos de Servicio y la Política de Privacidad.' }
  }
  return {
    ok: true,
    datos: {
      nombre,
      email,
      telefono,
      cui_dui: cui || null,
      nit: nit || null,
      fecha_nacimiento: fecha || null,
    },
  }
}
