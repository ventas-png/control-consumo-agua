// domain/portal/invitacionUnidad.ts — Enlace de un solo uso del portal del
// residente (/portal/<token>, migración 20261231002000).
//
//   · Staff: emitir/regenerar el enlace de una unidad (RPC con la autorización
//     adentro) y leer el último emitido (RLS: sólo quien puede emitirlo).
//   · Público: preview y reclamo vía la edge `portal-invitacion-unidad` (el
//     propietario todavía no tiene sesión; la edge resuelve el token con
//     service_role).
//
// `supabase` laxo: la tabla y el RPC aún no están en el esquema generado
// (entran con el próximo gen:db-types).
import { supabase } from '../../lib/supabase'

export type EstadoInvitacionPortal = 'pendiente' | 'usada' | 'revocada' | 'vencida'

/** Fila de portal_invitaciones_unidad que ve el staff. */
export interface InvitacionPortalUnidad {
  id: string
  unidad_id: string
  token: string
  estado: EstadoInvitacionPortal
  expires_at: string
  created_at: string
  used_at: string | null
  used_nombre: string | null
}

/** URL pública del enlace (se arma con el origin actual: sirve en preview y prod). */
export function urlInvitacionPortal(token: string): string {
  return `${window.location.origin}/portal/${token}`
}

/** Token de `/portal/<token>` (minúsculas, sin barra final); '' si la ruta no es de un enlace. */
export function tokenDeRuta(pathname: string): string {
  const m = /^\/portal\/([^/?#]+)\/?$/.exec(pathname)
  if (!m) return ''
  try { return decodeURIComponent(m[1]).trim().toLowerCase() } catch { return '' }
}

/** Estado efectivo: una pendiente con expires_at pasado ya está vencida aunque nadie la haya marcado. */
export function estadoEfectivo(inv: Pick<InvitacionPortalUnidad, 'estado' | 'expires_at'>, ahoraMs = Date.now()): EstadoInvitacionPortal {
  if (inv.estado === 'pendiente' && new Date(inv.expires_at).getTime() <= ahoraMs) return 'vencida'
  return inv.estado
}

/** Último enlace emitido para la unidad (null si nunca se emitió o no hay permiso). */
export async function fetchInvitacionPortalUnidad(
  unidadId: string,
): Promise<{ data: InvitacionPortalUnidad | null; error: string | null }> {
  const { data, error } = await supabase
    .from('portal_invitaciones_unidad')
    .select('id, unidad_id, token, estado, expires_at, created_at, used_at, used_nombre')
    .eq('unidad_id', unidadId)
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle()
  return { data: (data as InvitacionPortalUnidad | null) ?? null, error: error?.message ?? null }
}

/** Emite un enlace nuevo (revoca el pendiente anterior). */
export async function generarInvitacionPortalUnidad(
  unidadId: string,
): Promise<{ data: { token: string; expires_at: string } | null; error: string | null }> {
  const { data, error } = await supabase.rpc('generar_invitacion_portal_unidad', { p_unidad_id: unidadId })
  return { data: (data as { token: string; expires_at: string } | null) ?? null, error: error?.message ?? null }
}

// ── Público (sin sesión) ────────────────────────────────────────────────────

export type EstadoPreviewPortal =
  | 'valida' | 'no_encontrada' | 'usada' | 'revocada' | 'vencida' | 'ya_tiene_cuenta'

export interface PreviewInvitacionPortal {
  estado?: EstadoPreviewPortal
  error?: string
  company_nombre?: string | null
  project_nombre?: string | null
  expires_at?: string
  unidad?: { nombre: string; tipo: string | null; piso: number | null }
  datos?: { nombre: string | null; email: string | null; telefono: string | null }
  tiene_dpi?: boolean
  tiene_nit?: boolean
  tiene_fecha_nacimiento?: boolean
}

export interface ReclamarInvitacionInput {
  token: string
  nombre: string
  email: string
  telefono: string
  cui_dui?: string
  nit?: string
  fecha_nacimiento?: string
  password: string
  legal_accepted: boolean
}

export interface ReclamarInvitacionResult {
  success?: boolean
  email?: string
  codigo?: string | null
  error?: string
}

export async function previewInvitacionPortal(
  token: string,
): Promise<{ data: PreviewInvitacionPortal | null; error: string | null }> {
  const { data, error } = await supabase.functions.invoke('portal-invitacion-unidad', {
    body: { action: 'preview', token },
  })
  return { data: (data as PreviewInvitacionPortal) ?? null, error: error?.message ?? null }
}

export async function reclamarInvitacionPortal(
  input: ReclamarInvitacionInput,
): Promise<{ data: ReclamarInvitacionResult | null; error: string | null }> {
  const { data, error } = await supabase.functions.invoke('portal-invitacion-unidad', {
    body: { action: 'claim', ...input },
  })
  return { data: (data as ReclamarInvitacionResult) ?? null, error: error?.message ?? null }
}
