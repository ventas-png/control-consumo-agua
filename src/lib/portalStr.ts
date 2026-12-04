// lib/portalStr.ts — El estado mensual STR que ve el propietario en su portal.
// Módulo puro: toma lo que devuelve portal_str_estado_mes (20261231001900; los
// cargos cobrados, desde 20261231002601) y lo
// pasa por el MISMO cálculo que Manejo de Rentas › Finanzas (resumenMes) y por
// el mismo contenido del PDF (contenidoEstadoMensual), así el propietario ve lo
// que la administradora le envía.
//
// Dos casos:
//   · la administradora lleva la unidad en Manejo de Rentas (propiedad de corto
//     plazo enlazada): desglose por concepto, comisión por tramos y gastos a su
//     cargo;
//   · la unidad está autorizada como STR pero no está en Rentas: ocupación y el
//     monto total de cada reserva (sin comisión ni gastos, que no existen).
import type {
  CargoReservaRenta, ConceptoRenta, ContratoRenta, GastoRenta, LiquidacionRenta, PropiedadRenta,
  ReservaSTR, ReservaUnificada,
} from '../types'
import {
  MONEDA_DEFECTO, esMes, liquidacionesPorReserva, mesDesplazado, monedaDeReserva, resumenMes,
  type ResumenMes,
} from '../domain/rentas/finanzas'
import { unificarReservas } from '../domain/rentas/logica'

// ── Lo que devuelve la RPC ────────────────────────────────────────────────────

interface PropiedadPortal {
  id: string
  company_id: string
  project_id: string | null
  unidad_id: string | null
  nombre: string
  codigo: string | null
  tipo_renta: PropiedadRenta['tipo_renta']
  estado: PropiedadRenta['estado']
  propietario_nombre: string | null
  comision_pct: number | null
}

type ReservaPortal = Pick<ReservaSTR,
  | 'id' | 'unidad_id' | 'huesped_nombre' | 'huesped_pais' | 'codigo_confirmacion'
  | 'fecha_entrada' | 'fecha_salida' | 'num_adultos' | 'num_ninos' | 'num_bebes'
  | 'mascotas' | 'plataforma' | 'monto_noche' | 'monto_total' | 'estado'>

type LiquidacionPortal = Pick<LiquidacionRenta,
  | 'id' | 'propiedad_id' | 'reserva_id' | 'reserva_str_id' | 'importes' | 'moneda'
  | 'cancelacion_tipo' | 'cancelacion_ingreso' | 'cancelacion_devuelto'>

type ConceptoPortal = Pick<ConceptoRenta, 'id' | 'codigo' | 'nombre' | 'bloque' | 'signo' | 'comisionable' | 'orden' | 'activo'>

type GastoPortal = Pick<GastoRenta, 'id' | 'propiedad_id' | 'fecha' | 'categoria' | 'descripcion' | 'monto' | 'moneda' | 'a_cargo_de'>

type ContratoPortal = Pick<ContratoRenta,
  'id' | 'propiedad_id' | 'tipo' | 'estado' | 'fecha_inicio' | 'fecha_fin' | 'comision_tarifas' | 'renta_mensual' | 'moneda'>

/** La reserva de un cargo, con lo justo para reconocerla. */
export type ReservaDeCargoPortal = Pick<ReservaUnificada, 'huesped_nombre' | 'codigo_confirmacion' | 'fecha_entrada' | 'fecha_salida'>

type CargoPortal = Pick<CargoReservaRenta,
  | 'id' | 'propiedad_id' | 'reserva_id' | 'reserva_str_id' | 'tipo' | 'categoria' | 'descripcion' | 'fecha'
  | 'monto' | 'moneda' | 'estado' | 'cobrado_en' | 'monto_cobrado' | 'monto_reconocido' | 'justificacion' | 'comisionable'>
  & { reserva: ReservaDeCargoPortal | null }

export interface EstadoStrPayload {
  mes: string
  unidad: { id: string; nombre: string }
  proyecto: string | null
  empresa: string | null
  /** null: la unidad es STR pero la administradora no la lleva en Manejo de Rentas. */
  propiedad: PropiedadPortal | null
  reservas: ReservaPortal[]
  liquidaciones: LiquidacionPortal[]
  conceptos: ConceptoPortal[]
  gastos: GastoPortal[]
  contratos: ContratoPortal[]
  /** Adicionales y reclamos COBRADOS en el mes (20261231002601); [] si la RPC aún no los trae. */
  cargos: CargoPortal[]
  /** Mes de la primera reserva de la unidad (AAAA-MM); null sin reservas. */
  primer_mes: string | null
}

const lista = <T,>(v: unknown): T[] => (Array.isArray(v) ? (v as T[]) : [])
const num = (v: unknown): number => (typeof v === 'number' ? v : Number(v) || 0)
const numONulo = (v: unknown): number | null => (v === null || v === undefined ? null : num(v))

/** Lo que llega de la RPC, con forma segura (listas vacías si falta algo); null si no es un estado. */
export function leerEstadoStr(raw: unknown): EstadoStrPayload | null {
  if (typeof raw !== 'object' || raw === null) return null
  const r = raw as Record<string, unknown>
  const unidad = r.unidad as { id?: unknown; nombre?: unknown } | null | undefined
  if (typeof r.mes !== 'string' || !esMes(r.mes) || typeof unidad?.id !== 'string') return null
  return {
    mes: r.mes,
    unidad: { id: unidad.id, nombre: typeof unidad.nombre === 'string' ? unidad.nombre : '' },
    proyecto: typeof r.proyecto === 'string' ? r.proyecto : null,
    empresa: typeof r.empresa === 'string' ? r.empresa : null,
    propiedad: (r.propiedad && typeof r.propiedad === 'object') ? r.propiedad as PropiedadPortal : null,
    // numeric de Postgres puede venir como texto: se normaliza a número.
    reservas: lista<ReservaPortal>(r.reservas).map(x => ({
      ...x,
      num_adultos: num(x.num_adultos), num_ninos: num(x.num_ninos), num_bebes: num(x.num_bebes),
      monto_noche: numONulo(x.monto_noche), monto_total: numONulo(x.monto_total),
      mascotas: x.mascotas === true,
    })),
    liquidaciones: lista<LiquidacionPortal>(r.liquidaciones).map(l => ({
      ...l,
      importes: Object.fromEntries(Object.entries(l.importes ?? {}).map(([k, v]) => [k, num(v)])),
      cancelacion_ingreso: numONulo(l.cancelacion_ingreso),
      cancelacion_devuelto: numONulo(l.cancelacion_devuelto),
    })),
    conceptos: lista<ConceptoPortal>(r.conceptos),
    gastos: lista<GastoPortal>(r.gastos).map(g => ({ ...g, monto: num(g.monto) })),
    contratos: lista<ContratoPortal>(r.contratos).map(c => ({
      ...c,
      renta_mensual: num(c.renta_mensual),
      comision_tarifas: (c.comision_tarifas ?? []).map(t => ({ desde: t.desde, pct: num(t.pct) })),
    })),
    cargos: lista<CargoPortal>(r.cargos).map(c => ({
      ...c,
      monto: num(c.monto),
      monto_cobrado: numONulo(c.monto_cobrado),
      monto_reconocido: numONulo(c.monto_reconocido),
      justificacion: typeof c.justificacion === 'string' ? c.justificacion : null,
      comisionable: c.comisionable === true,
      reserva: c.reserva && typeof c.reserva === 'object' ? c.reserva : null,
    })),
    primer_mes: typeof r.primer_mes === 'string' && esMes(r.primer_mes) ? r.primer_mes : null,
  }
}

// ── A los tipos de Rentas ─────────────────────────────────────────────────────

const SELLO = ''

/** La propiedad del estado: la de Rentas o, sin ella, una con el nombre de la unidad. */
export function propiedadDelEstado(e: EstadoStrPayload, propietarioNombre?: string | null): PropiedadRenta {
  const p = e.propiedad
  return {
    id: p?.id ?? `unidad:${e.unidad.id}`,
    company_id: p?.company_id ?? SELLO,
    project_id: p?.project_id ?? null,
    // Siempre la unidad consultada: así unificarReservas le asigna sus reservas.
    unidad_id: e.unidad.id,
    nombre: p?.nombre || e.unidad.nombre,
    codigo: p?.codigo ?? null,
    tipo_renta: p?.tipo_renta ?? 'corto_plazo',
    tipo_detalle: null,
    estado: p?.estado ?? 'activa',
    direccion: null, ciudad: null,
    propietario_nombre: p?.propietario_nombre || propietarioNombre || null,
    propietario_telefono: null, propietario_email: null,
    habitaciones: null, banos: null, capacidad: null, area_m2: null, tarifa_base: null,
    comision_pct: p ? numONulo(p.comision_pct) : null,
    notas: null,
    created_at: SELLO, updated_at: SELLO,
  }
}

function reservasStr(e: EstadoStrPayload, propiedad: PropiedadRenta): ReservaSTR[] {
  return e.reservas.map(r => ({
    ...r,
    unidad_id: e.unidad.id,
    company_id: propiedad.company_id,
    project_id: propiedad.project_id ?? SELLO,
    created_at: SELLO,
  }))
}

function liquidaciones(e: EstadoStrPayload, propiedad: PropiedadRenta): LiquidacionRenta[] {
  return e.liquidaciones.map(l => ({ ...l, company_id: propiedad.company_id, created_at: SELLO, updated_at: SELLO }))
}

function conceptos(e: EstadoStrPayload, propiedad: PropiedadRenta): ConceptoRenta[] {
  return e.conceptos.map(c => ({ ...c, company_id: propiedad.company_id, created_at: SELLO, updated_at: SELLO }))
}

function gastos(e: EstadoStrPayload, propiedad: PropiedadRenta): GastoRenta[] {
  return e.gastos.map(g => ({ ...g, company_id: propiedad.company_id, proveedor: null, notas: null, created_at: SELLO, updated_at: SELLO }))
}

function contratos(e: EstadoStrPayload, propiedad: PropiedadRenta): ContratoRenta[] {
  return e.contratos.map(c => ({
    ...c,
    company_id: propiedad.company_id,
    inquilino_nombre: SELLO, inquilino_identificacion: null, inquilino_telefono: null, inquilino_email: null,
    deposito: null, dia_pago: null, notas: null, documento_url: null,
    created_at: SELLO, updated_at: SELLO,
  }))
}

function cargos(e: EstadoStrPayload, propiedad: PropiedadRenta): CargoReservaRenta[] {
  return e.cargos.map(({ reserva: _reserva, ...c }) => ({
    ...c, company_id: propiedad.company_id, referencia: null, notas: null, created_at: SELLO, updated_at: SELLO,
  }))
}

/**
 * Monedas con montos en el mes, la más usada primero. Sin ninguna (unidad que
 * no está en Rentas: sus reservas no tienen ficha), la de siempre: USD, igual
 * que en Finanzas.
 */
export function monedasDelEstado(e: EstadoStrPayload): string[] {
  const cuenta = new Map<string, number>()
  const sumar = (m: string | null | undefined) => { if (m) cuenta.set(m, (cuenta.get(m) ?? 0) + 1) }
  e.liquidaciones.forEach(l => sumar(l.moneda))
  e.gastos.forEach(g => sumar(g.moneda))
  e.cargos.forEach(c => sumar(c.moneda))
  if (cuenta.size === 0) return [MONEDA_DEFECTO]
  return [...cuenta.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).map(([m]) => m)
}

export interface EstadoStrCalculado {
  propiedad: PropiedadRenta
  resumen: ResumenMes
  liquidaciones: Map<string, LiquidacionRenta>
  conceptos: ConceptoRenta[]
  /** Reservas no canceladas que ENTRAN en el mes, en la moneda elegida (las del PDF). */
  reservasDelMes: ReservaUnificada[]
  /** Gastos a cargo del propietario del mes, en la moneda elegida. */
  gastosDelMes: GastoRenta[]
  /** Adicionales y reclamos cobrados en el mes, con su reserva (los del PDF; filtra la moneda el PDF). */
  cargosDelMes: { cargo: CargoReservaRenta; reserva: ReservaDeCargoPortal | null }[]
  /** true si la administradora lleva la unidad en Manejo de Rentas. */
  enRentas: boolean
}

/** El mes de la unidad, con el cálculo de Finanzas. */
export function calcularEstadoStr(e: EstadoStrPayload, moneda: string, propietarioNombre?: string | null): EstadoStrCalculado {
  const propiedad = propiedadDelEstado(e, propietarioNombre)
  const reservas = unificarReservas([propiedad], [], reservasStr(e, propiedad))
  const mapa = liquidacionesPorReserva(liquidaciones(e, propiedad))
  const cs = conceptos(e, propiedad)
  const gs = gastos(e, propiedad)
  const cgs = cargos(e, propiedad)
  const resumen = resumenMes({
    propiedad, mes: e.mes, reservas, conceptos: cs, liquidaciones: mapa, moneda,
    contratos: contratos(e, propiedad), gastos: gs, cargos: cgs,
  })
  return {
    propiedad, resumen, liquidaciones: mapa, conceptos: cs,
    reservasDelMes: reservas
      .filter(r => r.estado !== 'cancelada' && r.fecha_entrada.slice(0, 7) === e.mes && monedaDeReserva(r, mapa) === moneda)
      .sort((a, b) => a.fecha_entrada.localeCompare(b.fecha_entrada)),
    gastosDelMes: gs
      .filter(g => g.fecha.slice(0, 7) === e.mes && g.a_cargo_de === 'propietario' && (g.moneda ?? MONEDA_DEFECTO) === moneda)
      .sort((a, b) => a.fecha.localeCompare(b.fecha)),
    cargosDelMes: cgs
      .map((c, i) => ({ cargo: c, reserva: e.cargos[i].reserva }))
      .filter(({ cargo: c }) => c.estado === 'cobrado' && c.cobrado_en?.slice(0, 7) === e.mes),
    enRentas: e.propiedad !== null,
  }
}

/**
 * Meses que se pueden consultar, del actual hacia atrás hasta el de la primera
 * reserva (con un tope, para que una reserva de hace años no arme una lista
 * eterna). Sin reservas, sólo el actual.
 */
export function mesesConsultables(primerMes: string | null, mesActual: string, tope = 36): string[] {
  const meses: string[] = []
  let m = mesActual
  while (meses.length < tope) {
    meses.push(m)
    if (!primerMes || m <= primerMes) break
    m = mesDesplazado(m, -1)
  }
  return meses
}

/** El mensaje de la RPC, sin el prefijo técnico. */
export function mensajeErrorStr(error: string): string {
  if (error.includes('STR_NO_DISPONIBLE')) return 'La unidad ya no está en renta de corto plazo.'
  if (error.includes('STR_NO_AUTORIZADO')) return 'Sólo el propietario de la unidad (o a quien él se lo dé) consulta este estado.'
  return error.replace(/^STR_[A-Z_]+:\s*/, '')
}
