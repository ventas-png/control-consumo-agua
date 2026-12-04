// Calendario de reservas de Manejo de Rentas — lógica pura (sin red ni React).
//
// La vista es una rejilla: una fila por propiedad y una columna por día, con
// cada estancia como una barra. Como en los calendarios de las plataformas, la
// barra empieza a la MITAD del día de entrada y termina a la mitad del día de
// salida: así una salida y una entrada el mismo día se ven una detrás de otra
// sin taparse. Por eso las posiciones se cuentan en MEDIOS días.
//
// Todo trabaja sobre fechas de calendario `AAAA-MM-DD` (nunca instantes).
import type { ContratoRenta, ReservaUnificada } from '../../types'
import { diaLocalDeInstante, sumarDiasCalendario } from '../../lib/format'
import { contratoActivo, diasEntre, reservaCubre } from './logica'

/** Los días `AAAA-MM-DD` de la ventana [inicio, inicio + n). */
export function diasDeVentana(inicio: string, n: number): string[] {
  const dias: string[] = []
  for (let i = 0; i < n; i++) {
    const d = sumarDiasCalendario(inicio, i)
    if (!d) return []
    dias.push(d)
  }
  return dias
}

/** `fecha` + `n` días; la misma fecha si no se puede leer. */
export function moverDias(fecha: string, n: number): string {
  return sumarDiasCalendario(fecha, n) ?? fecha
}

/** Un mes dentro de la ventana: para el encabezado («Diciembre 2026» sobre sus días). */
export interface TramoMes { mes: string; desde: number; dias: number }

/** Los meses que cruza la ventana, en orden, con el índice de su primer día y cuántos días abarca. */
export function mesesDeVentana(dias: readonly string[]): TramoMes[] {
  const out: TramoMes[] = []
  dias.forEach((d, i) => {
    const mes = d.slice(0, 7)
    const ultimo = out[out.length - 1]
    if (ultimo && ultimo.mes === mes) ultimo.dias++
    else out.push({ mes, desde: i, dias: 1 })
  })
  return out
}

/**
 * Dónde cae una estancia en la ventana, en medios días: el medio día `k` es la
 * mañana (par) o la tarde (impar) del día `k / 2`. La barra ocupa [desde, hasta).
 */
export interface TramoEstancia {
  desde: number
  hasta: number
  /** La estancia empezó antes de la ventana / sigue después: la barra no lleva ese extremo redondeado. */
  cortaInicio: boolean
  cortaFin: boolean
}

/**
 * Posición de la estancia en una ventana de `n` días desde `inicio`, o null si
 * no se ve. Entra la tarde del día de entrada y sale la mañana del de salida;
 * una estancia sin noches (entrada = salida) ocupa la tarde de ese día.
 */
export function tramoEnVentana(
  r: Pick<ReservaUnificada, 'fecha_entrada' | 'fecha_salida'>, inicio: string, n: number,
): TramoEstancia | null {
  const e = diasEntre(inicio, r.fecha_entrada)
  const s = diasEntre(inicio, r.fecha_salida)
  if (!Number.isFinite(e) || !Number.isFinite(s)) return null
  const a = 2 * e + 1
  const b = Math.max(2 * s + 1, a + 1)
  const desde = Math.max(a, 0)
  const hasta = Math.min(b, 2 * n)
  if (hasta <= desde) return null
  return { desde, hasta, cortaInicio: a < 0, cortaFin: b > 2 * n }
}

/**
 * Los contratos que ocupan una propiedad: los de arrendamiento. Uno de
 * administración es con el propietario (fija la comisión), no hay inquilino.
 */
export function contratosDeOcupacion(contratos: readonly ContratoRenta[]): ContratoRenta[] {
  return contratos.filter(c => c.tipo !== 'administracion')
}

/**
 * Último día (incluido) que el contrato ocupa la propiedad; null = sigue
 * abierto. Uno finalizado sin fecha de fin se cerró el día en que se marcó
 * (su última modificación): sin eso se dibujaría para siempre.
 */
export function finDeContrato(c: Pick<ContratoRenta, 'fecha_inicio' | 'fecha_fin' | 'estado' | 'updated_at'>): string | null {
  if (c.fecha_fin) return c.fecha_fin
  if (c.estado === 'vigente') return null
  return diaLocalDeInstante(c.updated_at) ?? c.fecha_inicio
}

/**
 * Posición de un contrato en la ventana, en medios días. A diferencia de una
 * estancia, ocupa días completos: de la mañana del inicio a la noche del fin.
 * Uno abierto (plazo indefinido) sigue más allá de la ventana.
 */
export function tramoContrato(
  c: Pick<ContratoRenta, 'fecha_inicio' | 'fecha_fin' | 'estado' | 'updated_at'>, inicio: string, n: number,
): TramoEstancia | null {
  const e = diasEntre(inicio, c.fecha_inicio)
  if (!Number.isFinite(e)) return null
  const fin = finDeContrato(c)
  const f = fin === null ? Infinity : diasEntre(inicio, fin)
  if (Number.isNaN(f) || f < e) return null
  const a = 2 * e
  const b = 2 * (f + 1)
  const desde = Math.max(a, 0)
  const hasta = Math.min(b, 2 * n)
  if (hasta <= desde) return null
  return { desde, hasta, cortaInicio: a < 0, cortaFin: b > 2 * n }
}

/**
 * Carril (fila dentro de la propiedad) de cada tramo, para que dos estancias
 * que se cruzan —un dato mal cargado, o una cancelada a la vista— no se tapen.
 * Devuelve el carril de cada tramo en el mismo orden y cuántos carriles hacen falta.
 */
export function carriles(tramos: readonly Pick<TramoEstancia, 'desde' | 'hasta'>[]): { carril: number[]; total: number } {
  const orden = tramos.map((_, i) => i).sort((i, j) => tramos[i].desde - tramos[j].desde || tramos[i].hasta - tramos[j].hasta)
  const finDe: number[] = []
  const carril = new Array<number>(tramos.length).fill(0)
  for (const i of orden) {
    let c = finDe.findIndex(fin => fin <= tramos[i].desde)
    if (c === -1) { c = finDe.length; finDe.push(0) }
    finDe[c] = tramos[i].hasta
    carril[i] = c
  }
  return { carril, total: Math.max(1, finDe.length) }
}

/** Los números del periodo a la vista. */
export interface ResumenVentana {
  /** Noches reservadas (sin canceladas) de las propiedades a la vista, dentro de la ventana. */
  nochesOcupadas: number
  /** Propiedades × días de la ventana. */
  nochesPosibles: number
  /** 0–100, redondeado; null sin propiedades. */
  ocupacionPct: number | null
  /** Estancias que entran / salen dentro de la ventana. */
  llegadas: number
  salidas: number
  /** Contratos vigentes cuyo último día cae dentro de la ventana. */
  contratosQueVencen: number
  /** Propiedades a la vista sin huésped hoy; null si hoy no está en la ventana. */
  libresHoy: number | null
}

/**
 * Ocupación de la ventana para las propiedades `propiedadIds`: las noches de
 * las reservas y los días de los contratos de arrendamiento. Una noche se
 * cuenta una sola vez por propiedad aunque dos la reclamen; lo cancelado no
 * ocupa.
 */
export function resumenVentana(
  propiedadIds: readonly string[], reservas: readonly ReservaUnificada[], inicio: string, n: number, hoy: string,
  contratos: readonly ContratoRenta[] = [],
): ResumenVentana {
  const ids = new Set(propiedadIds)
  const fin = moverDias(inicio, n)
  const noches = new Map<string, Set<number>>()
  /** Marca las noches [desde, hasta) de la ventana (índices de día) como ocupadas. */
  const ocupar = (propiedadId: string, desde: number, hasta: number) => {
    const a = Math.max(0, desde)
    const b = Math.min(n, hasta)
    if (!Number.isFinite(a) || !Number.isFinite(b) || b <= a) return
    let set = noches.get(propiedadId)
    if (!set) { set = new Set(); noches.set(propiedadId, set) }
    for (let i = a; i < b; i++) set.add(i)
  }
  let llegadas = 0
  let salidas = 0
  let contratosQueVencen = 0
  const ocupadasHoy = new Set<string>()
  for (const r of reservas) {
    if (!ids.has(r.propiedad_id) || r.estado === 'cancelada') continue
    if (r.fecha_entrada >= inicio && r.fecha_entrada < fin) llegadas++
    if (r.fecha_salida >= inicio && r.fecha_salida < fin) salidas++
    if (reservaCubre(r, hoy)) ocupadasHoy.add(r.propiedad_id)
    ocupar(r.propiedad_id, diasEntre(inicio, r.fecha_entrada), diasEntre(inicio, r.fecha_salida))
  }
  for (const c of contratosDeOcupacion(contratos)) {
    if (!ids.has(c.propiedad_id) || c.estado === 'cancelado') continue
    if (c.estado === 'vigente' && c.fecha_fin && c.fecha_fin >= inicio && c.fecha_fin < fin) contratosQueVencen++
    if (contratoActivo(c, hoy)) ocupadasHoy.add(c.propiedad_id)
    const ultimo = finDeContrato(c)
    ocupar(c.propiedad_id, diasEntre(inicio, c.fecha_inicio), ultimo === null ? n : diasEntre(inicio, ultimo) + 1)
  }
  let nochesOcupadas = 0
  for (const set of noches.values()) nochesOcupadas += set.size
  const nochesPosibles = ids.size * n
  const hoyEnVentana = hoy >= inicio && hoy < fin
  return {
    nochesOcupadas, nochesPosibles,
    ocupacionPct: nochesPosibles > 0 ? Math.round((nochesOcupadas / nochesPosibles) * 100) : null,
    llegadas, salidas, contratosQueVencen,
    libresHoy: hoyEnVentana ? ids.size - ocupadasHoy.size : null,
  }
}
