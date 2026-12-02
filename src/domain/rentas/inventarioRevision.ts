// Lógica pura de la REVISIÓN del inventario de una propiedad (20261231001700):
// cómo se recorre (por ambiente), qué lleva el borrador mientras la persona
// revisa, qué se manda al registrar y cuándo le toca revisión a una propiedad.
// Sin React ni Supabase: la pantalla y las pruebas usan lo mismo.
import type { ArticuloInventarioRenta, EstadoArticuloRenta, RevisionInventarioRenta } from '../../types'
import type { ItemRevisionPayload } from './mutations'

/** Lo que la persona anotó de UN artículo durante la revisión. */
export interface MarcaRevision {
  estado: EstadoArticuloRenta
  requiere_reemplazo: boolean
  nota: string
}

/** Artículos ya revisados → su marca. Lo que no está aquí sigue pendiente. */
export type BorradorRevision = Record<string, MarcaRevision>

export const SIN_AMBIENTE = 'Sin ambiente'
export const MAX_NOTA_REVISION = 500

export interface GrupoAmbiente { ambiente: string; articulos: ArticuloInventarioRenta[] }

/**
 * Los artículos en el orden en que se recorre la propiedad: ambiente por
 * ambiente (alfabético, sin distinguir mayúsculas ni acentos) y, dentro, por
 * nombre. Lo que no tiene ambiente va al final.
 */
export function agruparPorAmbiente(articulos: ArticuloInventarioRenta[]): GrupoAmbiente[] {
  const grupos = new Map<string, GrupoAmbiente>()
  for (const a of articulos) {
    const nombre = (a.ambiente ?? '').trim() || SIN_AMBIENTE
    const clave = nombre.toLocaleLowerCase('es')
    let g = grupos.get(clave)
    if (!g) { g = { ambiente: nombre, articulos: [] }; grupos.set(clave, g) }
    g.articulos.push(a)
  }
  const orden = (a: string, b: string) => a.localeCompare(b, 'es', { sensitivity: 'base', numeric: true })
  return [...grupos.values()]
    .map(g => ({ ...g, articulos: [...g.articulos].sort((x, y) => orden(x.nombre, y.nombre)) }))
    .sort((x, y) => (x.ambiente === SIN_AMBIENTE ? 1 : 0) - (y.ambiente === SIN_AMBIENTE ? 1 : 0) || orden(x.ambiente, y.ambiente))
}

/** La marca con la que arranca un artículo al confirmarlo «como está». */
export function marcaActual(a: ArticuloInventarioRenta): MarcaRevision {
  return { estado: a.estado, requiere_reemplazo: a.requiere_reemplazo ?? false, nota: a.nota_revision ?? '' }
}

/** ¿La marca cambia algo respecto de como está guardado el artículo? */
export function cambia(a: ArticuloInventarioRenta, m: MarcaRevision): boolean {
  return m.estado !== a.estado || m.requiere_reemplazo !== (a.requiere_reemplazo ?? false)
}

export interface AvanceRevision {
  total: number
  revisados: number
  pendientes: number
  cambios: number
  porReemplazar: number
  danados: number
  faltantes: number
}

/** Avance de la revisión. Las marcas de artículos que ya no existen no cuentan. */
export function avanceRevision(articulos: ArticuloInventarioRenta[], borrador: BorradorRevision): AvanceRevision {
  const r: AvanceRevision = { total: articulos.length, revisados: 0, pendientes: 0, cambios: 0, porReemplazar: 0, danados: 0, faltantes: 0 }
  for (const a of articulos) {
    const m = borrador[a.id]
    if (!m) { r.pendientes += 1; continue }
    r.revisados += 1
    if (cambia(a, m)) r.cambios += 1
    if (m.requiere_reemplazo) r.porReemplazar += 1
    if (m.estado === 'danado') r.danados += 1
    if (m.estado === 'faltante') r.faltantes += 1
  }
  return r
}

/**
 * Lo que se manda a registrar: sólo los artículos revisados que siguen
 * existiendo en la propiedad (si alguien eliminó uno mientras se revisaba, su
 * marca se descarta en vez de hacer fallar toda la revisión).
 */
export function itemsDeBorrador(articulos: ArticuloInventarioRenta[], borrador: BorradorRevision): ItemRevisionPayload[] {
  const items: ItemRevisionPayload[] = []
  for (const a of articulos) {
    const m = borrador[a.id]
    if (!m) continue
    const nota = m.nota.trim().slice(0, MAX_NOTA_REVISION)
    items.push({ articulo_id: a.id, estado: m.estado, requiere_reemplazo: m.requiere_reemplazo, nota: nota === '' ? null : nota })
  }
  return items
}

/** Marca TODO lo pendiente «como está» (para cerrar rápido cuando lo demás no cambió). */
export function confirmarPendientes(articulos: ArticuloInventarioRenta[], borrador: BorradorRevision): BorradorRevision {
  const siguiente = { ...borrador }
  for (const a of articulos) if (!siguiente[a.id]) siguiente[a.id] = marcaActual(a)
  return siguiente
}

// ── Borrador en el dispositivo ──────────────────────────────────────────────
// Revisar una propiedad toma un rato y se hace con el teléfono, yendo de cuarto
// en cuarto: si la pestaña se recarga o se cierra, el avance no se pierde. Vive
// sólo en ese navegador; lo que cuenta es lo que se registra al terminar.

const ESTADOS: readonly EstadoArticuloRenta[] = ['bueno', 'regular', 'danado', 'faltante']

export const claveBorrador = (companyId: string, propiedadId: string): string =>
  `rentas:revision-inventario:${companyId}:${propiedadId}`

export interface BorradorGuardado { marcas: BorradorRevision; notas: string }

/** Lee un borrador guardado, descartando lo que no tenga la forma esperada. */
export function leerBorrador(texto: string | null): BorradorGuardado | null {
  if (!texto) return null
  try {
    const crudo = JSON.parse(texto) as { marcas?: unknown; notas?: unknown }
    if (!crudo || typeof crudo.marcas !== 'object' || crudo.marcas === null) return null
    const marcas: BorradorRevision = {}
    for (const [id, v] of Object.entries(crudo.marcas as Record<string, unknown>)) {
      const m = v as Partial<MarcaRevision> | null
      if (!m || !ESTADOS.includes(m.estado as EstadoArticuloRenta)) continue
      marcas[id] = { estado: m.estado as EstadoArticuloRenta, requiere_reemplazo: m.requiere_reemplazo === true, nota: typeof m.nota === 'string' ? m.nota : '' }
    }
    return { marcas, notas: typeof crudo.notas === 'string' ? crudo.notas : '' }
  } catch {
    return null
  }
}

// ── Cuándo toca revisar ─────────────────────────────────────────────────────

export const OPCIONES_PERIODICIDAD: ReadonlyArray<{ dias: number | null; label: string }> = [
  { dias: null, label: 'Sin programar' },
  { dias: 30, label: 'Cada mes' },
  { dias: 60, label: 'Cada 2 meses' },
  { dias: 90, label: 'Cada 3 meses' },
  { dias: 180, label: 'Cada 6 meses' },
  { dias: 365, label: 'Cada año' },
]

/** La revisión más reciente de cada propiedad (la lista viene de la más nueva a la más vieja). */
export function ultimasRevisiones(revisiones: RevisionInventarioRenta[]): Map<string, RevisionInventarioRenta> {
  const m = new Map<string, RevisionInventarioRenta>()
  for (const r of revisiones) {
    const actual = m.get(r.propiedad_id)
    if (!actual || r.created_at > actual.created_at) m.set(r.propiedad_id, r)
  }
  return m
}

const dia = (fecha: string): number => Date.parse(`${fecha}T00:00:00Z`)
const sumar = (fecha: string, dias: number): string => {
  const d = new Date(dia(fecha) + dias * 86_400_000)
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}-${String(d.getUTCDate()).padStart(2, '0')}`
}

export type SituacionRevision =
  /** La propiedad no tiene periodicidad. */
  | { tipo: 'sin_programar' }
  /** Tiene periodicidad pero nunca se ha revisado. */
  | { tipo: 'nunca' }
  /** Faltan `dias` para la próxima (≤ 7 → conviene avisar). */
  | { tipo: 'al_dia' | 'proxima'; proxima: string; dias: number }
  /** Debió revisarse hace `dias`. */
  | { tipo: 'vencida'; proxima: string; dias: number }

/** Días de aviso antes de que venza la revisión. */
export const AVISO_REVISION_DIAS = 7

export function situacionRevision(ultimaFecha: string | null | undefined, cadaDias: number | null | undefined, hoy: string): SituacionRevision {
  if (!cadaDias || cadaDias <= 0) return { tipo: 'sin_programar' }
  if (!ultimaFecha) return { tipo: 'nunca' }
  const proxima = sumar(ultimaFecha, cadaDias)
  const faltan = Math.round((dia(proxima) - dia(hoy)) / 86_400_000)
  if (faltan < 0) return { tipo: 'vencida', proxima, dias: -faltan }
  return { tipo: faltan <= AVISO_REVISION_DIAS ? 'proxima' : 'al_dia', proxima, dias: faltan }
}
