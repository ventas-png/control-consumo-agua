// lib/portalAccesos.ts — Qué ve en el portal cada persona a la que el
// propietario da acceso (familia o inquilino), por unidad. Módulo puro: la
// regla se prueba sin montar el portal.
//
// Fuente: `unidad_residentes.accesos` (20261231001900). NULL = «lo de siempre»
// para su rol (todas las pestañas operativas; el estado STR no). Lo que llega
// aquí lo devuelve portal_mis_unidades() (clave `accesos`) y
// portal_accesos_de_unidad() (columna `accesos`).
//
// El catálogo es espejo de `portal_accesos_operativos()` + 'str' y del CHECK
// `unidad_residentes_accesos_check`; una prueba compara los tres.
import { PORTAL_TABS, type PortalTab } from './portalTabs'

/** Pestaña operativa del portal de Condominios que el propietario puede delegar. */
export type AccesoOperativo =
  | 'reservas' | 'cuenta' | 'tickets' | 'visitantes' | 'paquetes'
  | 'correspondencia' | 'anuncios' | 'mudanza' | 'mascotas' | 'vehiculos'

/** Lo que se puede dar: las pestañas operativas y el estado mensual STR. */
export type PortalAcceso = AccesoOperativo | 'str'

/** Espejo de `portal_accesos_operativos()`, en el orden en que se muestran. */
export const ACCESOS_OPERATIVOS: readonly AccesoOperativo[] = [
  'reservas', 'cuenta', 'tickets', 'visitantes', 'paquetes',
  'correspondencia', 'anuncios', 'mudanza', 'mascotas', 'vehiculos',
]

/** Catálogo completo (el del CHECK de la base). */
export const PORTAL_ACCESOS: readonly PortalAcceso[] = [...ACCESOS_OPERATIVOS, 'str']

export interface AccesoDef {
  id: PortalAcceso
  label: string
  icon: string
}

const TAB_POR_ID = new Map(PORTAL_TABS.map(t => [t.id, t]))

/** Etiqueta e ícono de cada acceso: los de la pestaña, y el STR aparte. */
export const ACCESO_DEF: Record<PortalAcceso, AccesoDef> = Object.fromEntries(
  PORTAL_ACCESOS.map(id => {
    if (id === 'str') return [id, { id, label: 'Estado mensual STR', icon: '🏨' }]
    const t = TAB_POR_ID.get(id)!
    return [id, { id, label: t.label, icon: t.icon }]
  }),
) as Record<PortalAcceso, AccesoDef>

const CATALOGO = new Set<string>(PORTAL_ACCESOS)

export const esAccesoOperativo = (id: string): id is AccesoOperativo =>
  (ACCESOS_OPERATIVOS as readonly string[]).includes(id)

/**
 * Lo que llega de la base, saneado: ids del catálogo, sin repetidos, en orden.
 * `null` si no es una lista (NULL de la base = «lo de siempre»): quien lo use
 * cae al default de su rol, nunca a «nada».
 */
export function normalizarAccesos(raw: unknown): PortalAcceso[] | null {
  if (!Array.isArray(raw)) return null
  const pedidos = new Set(raw.filter((x): x is string => typeof x === 'string' && CATALOGO.has(x)))
  return PORTAL_ACCESOS.filter(id => pedidos.has(id))
}

/**
 * Lo que la persona ve en la unidad. El propietario, todo (no tiene selección).
 * Familiar, inquilino u «otro» sin selección: las operativas, sin STR.
 */
export function accesosEfectivos(rol: string | null | undefined, raw: unknown): PortalAcceso[] {
  if (!rol || rol === 'propietario') return [...PORTAL_ACCESOS]
  return normalizarAccesos(raw) ?? [...ACCESOS_OPERATIVOS]
}

/**
 * Lo que el propietario puede dar en una unidad: las pestañas operativas que él
 * mismo ve allí (lo que la empresa apagó o el plan no incluye no se ofrece) y,
 * si la unidad tiene estado STR, ese estado. `para` acota:
 *   · 'inquilino'        → nunca STR (es dinero del propietario);
 *   · 'familia_inquilino'→ sólo lo que ve el inquilino (`topeInquilino`);
 *   · 'familia'          → todo lo anterior.
 */
export function accesosOfrecibles(opts: {
  para: 'familia' | 'inquilino' | 'familia_inquilino'
  tabsDelPropietario: readonly PortalTab[]
  tieneStr: boolean
  topeInquilino?: readonly PortalAcceso[] | null
}): PortalAcceso[] {
  const visibles = new Set<string>(opts.tabsDelPropietario)
  const base: PortalAcceso[] = ACCESOS_OPERATIVOS.filter(id => visibles.has(id))
  if (opts.tieneStr && opts.para === 'familia') base.push('str')
  if (opts.para !== 'familia_inquilino') return base
  const tope = new Set(opts.topeInquilino ?? ACCESOS_OPERATIVOS)
  return base.filter(id => tope.has(id))
}

/**
 * Lo que la pantalla propone al dar acceso a una persona nueva: todo lo
 * operativo que se le puede ofrecer, sin STR (el estado de cuenta del
 * propietario se da sólo marcándolo).
 */
export function accesosPorDefecto(ofrecibles: readonly PortalAcceso[]): PortalAcceso[] {
  return ofrecibles.filter(esAccesoOperativo)
}

/** Quién paga cada servicio en la solicitud de renta aprobada (20260829000000). */
export interface ResponsablesRenta {
  resp_mantenimiento?: 'propietario' | 'inquilino' | null
}

/**
 * Lo que la pantalla propone para el inquilino según su solicitud aprobada.
 * Vive en la unidad, así que lo del día a día va todo (amenidades,
 * mantenimiento, visitas, paquetería, anuncios, mudanza, mascotas, vehículos).
 * «Mi cuenta» —las cuotas de mantenimiento del condominio— sólo si el
 * mantenimiento lo paga el inquilino. Sin ese dato (solicitudes anteriores a
 * los responsables) se deja como siempre: con «Mi cuenta». El propietario
 * confirma o ajusta antes de guardar.
 */
export function accesosSugeridosInquilino(
  ofrecibles: readonly PortalAcceso[],
  responsables: ResponsablesRenta | null | undefined,
): PortalAcceso[] {
  const sinCuenta = responsables?.resp_mantenimiento === 'propietario'
  return ofrecibles.filter(id => esAccesoOperativo(id) && !(sinCuenta && id === 'cuenta'))
}

/**
 * Lo que se guarda al editar: lo marcado entre lo ofrecido, más lo que la
 * persona ya tenía y la pantalla no ofrece hoy (una pestaña que la empresa
 * apagó, p. ej.): editar no le quita lo que el propietario no pudo ver.
 */
export function accesosAGuardar(
  marcados: readonly PortalAcceso[],
  ofrecibles: readonly PortalAcceso[],
  actuales: readonly PortalAcceso[],
): PortalAcceso[] {
  const ofrecidos = new Set(ofrecibles)
  const quedan = new Set<PortalAcceso>([
    ...actuales.filter(id => !ofrecidos.has(id)),
    ...marcados.filter(id => ofrecidos.has(id)),
  ])
  return PORTAL_ACCESOS.filter(id => quedan.has(id))
}

/** Texto corto de lo que ve alguien (para la tarjeta de la persona). */
export function resumenAccesos(efectivos: readonly PortalAcceso[]): string {
  const operativos = efectivos.filter(esAccesoOperativo)
  const conStr = efectivos.includes('str')
  if (operativos.length === 0 && !conStr) return 'Sólo «Mi unidad»'
  if (operativos.length === ACCESOS_OPERATIVOS.length) return conStr ? 'Todo, con el estado STR' : 'Todo lo de la unidad'
  return `${operativos.length} de ${ACCESOS_OPERATIVOS.length} secciones${conStr ? ' y el estado STR' : ''}`
}

/** El mensaje de una RPC de accesos, sin el prefijo técnico. */
export function mensajeErrorAccesos(error: string): string {
  return error.replace(/^PORTAL_[A-Z_]+:\s*/, '')
}
