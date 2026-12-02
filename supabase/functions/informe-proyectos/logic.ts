// Lógica pura de informe-proyectos (patrón I22: testeable bajo vitest, sin APIs
// de Deno ni supabase-js). El handler (index.ts) sólo trae filas y orquesta I/O;
// aquí se decide QUÉ periodo toca, CÓMO se suman las cifras de cada módulo y qué
// frases de «lo más relevante» merece cada proyecto.
//
// CRITERIOS DE CIFRAS (los mismos que ya usa la aplicación; ver docs/INFORME_PROYECTOS.md)
//   · Agua facturado  = suma de monto_calculado (o total_a_pagar) de las lecturas
//                       del periodo — igual que AdminResumenProyectos.
//   · Agua por cobrar = recibos en 'pendiente' o 'mora', saldo = total − pagado
//                       — igual que CobrosSection. Es una FOTO de hoy, no del periodo.
//   · Cobrado         = pagos 'verificado' o 'aplicado' creados en el periodo
//                       (criterio de los triggers contables).
//   · Las anuladas NO cuentan: al anular sólo cambia el estado canónico
//     (factura_estado / cuota_estado), el legacy queda igual; se miran los dos.
//   · NUNCA se suman monedas distintas: no hay tipo de cambio en el sistema.

// ─── Fechas y periodo ───────────────────────────────────────────────────────

export type Frecuencia = 'semanal' | 'mensual'

export interface Periodo {
  tipo: Frecuencia
  /** Primer día incluido (YYYY-MM-DD, calendario de la empresa). */
  desde: string
  /** Primer día EXCLUIDO. */
  hasta: string
  /** Inicio del periodo anterior de igual tamaño (termina en `desde`): base de comparación. */
  desdePrevio: string
  /** «noviembre de 2026» · «23 al 29 de noviembre de 2026». */
  etiqueta: string
  dias: number
}

const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre']
const RE_FECHA = /^\d{4}-\d{2}-\d{2}$/

export const esFecha = (v: unknown): v is string => typeof v === 'string' && RE_FECHA.test(v) && !Number.isNaN(Date.parse(`${v}T00:00:00Z`))

const aUtc = (fecha: string): number => Date.parse(`${fecha}T00:00:00Z`)
const deUtc = (ms: number): string => new Date(ms).toISOString().slice(0, 10)

export function sumarDias(fecha: string, dias: number): string {
  return deUtc(aUtc(fecha) + dias * 86_400_000)
}

export function diasEntre(desde: string, hasta: string): number {
  return Math.round((aUtc(hasta) - aUtc(desde)) / 86_400_000)
}

function sumarMeses(fecha: string, meses: number): string {
  const [a, m] = fecha.split('-').map(Number)
  return deUtc(Date.UTC(a, m - 1 + meses, 1))
}

/** La fecha de calendario (YYYY-MM-DD) que es `ahora` en la zona horaria dada. */
export function hoyEnZona(ahora: Date, zona: string): string {
  // en-CA formatea YYYY-MM-DD. Una zona inválida lanza RangeError: se cae a Guatemala.
  try {
    return new Intl.DateTimeFormat('en-CA', { timeZone: zona, year: 'numeric', month: '2-digit', day: '2-digit' }).format(ahora)
  } catch {
    return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Guatemala', year: 'numeric', month: '2-digit', day: '2-digit' }).format(ahora)
  }
}

/**
 * Instante UTC (ISO) en que empieza el día `fecha` en la zona `zona`.
 * Las columnas timestamptz se cortan con esto: sin él, una lectura tomada a las
 * 19:00 del día 31 en Guatemala (01:00 UTC del día 1) caería en el mes siguiente.
 */
export function inicioDiaUtc(fecha: string, zona: string): string {
  const objetivo = aUtc(fecha)
  const desfase = (instante: number): number => {
    let partes: Intl.DateTimeFormatPart[]
    try {
      partes = new Intl.DateTimeFormat('en-US', {
        timeZone: zona, hourCycle: 'h23',
        year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit',
      }).formatToParts(new Date(instante))
    } catch {
      return -6 * 3_600_000 // Guatemala, sin horario de verano
    }
    const v = (t: string) => Number(partes.find(p => p.type === t)?.value ?? 0)
    return Date.UTC(v('year'), v('month') - 1, v('day'), v('hour'), v('minute'), v('second')) - instante
  }
  // Dos pasadas: la segunda corrige el día en que cambia el horario de verano.
  let instante = objetivo - desfase(objetivo)
  instante = objetivo - desfase(instante)
  return new Date(instante).toISOString()
}

/**
 * El periodo CERRADO más reciente respecto de `hoy`: el mes calendario anterior,
 * o la semana lunes–domingo anterior. Nunca un periodo en curso: un informe a
 * medio mes compararía quince días contra treinta.
 */
export function periodoAnterior(tipo: Frecuencia, hoy: string): Periodo {
  if (tipo === 'mensual') {
    const hasta = `${hoy.slice(0, 7)}-01`
    return periodoDesde('mensual', sumarMeses(hasta, -1))
  }
  const diaSemana = new Date(aUtc(hoy)).getUTCDay() // 0 = domingo
  const lunes = sumarDias(hoy, -((diaSemana + 6) % 7))
  return periodoDesde('semanal', sumarDias(lunes, -7))
}

/** Periodo que EMPIEZA en `desde` (primer día de mes, o un lunes). */
export function periodoDesde(tipo: Frecuencia, desde: string): Periodo {
  if (tipo === 'mensual') {
    const inicio = `${desde.slice(0, 7)}-01`
    const hasta = sumarMeses(inicio, 1)
    const [a, m] = inicio.split('-').map(Number)
    return {
      tipo, desde: inicio, hasta, desdePrevio: sumarMeses(inicio, -1),
      etiqueta: `${MESES[m - 1]} de ${a}`, dias: diasEntre(inicio, hasta),
    }
  }
  const hasta = sumarDias(desde, 7)
  const ultimo = sumarDias(hasta, -1)
  const [a1, m1, d1] = desde.split('-').map(Number)
  const [a2, m2, d2] = ultimo.split('-').map(Number)
  const etiqueta = m1 === m2
    ? `${d1} al ${d2} de ${MESES[m2 - 1]} de ${a2}`
    : `${d1} de ${MESES[m1 - 1]}${a1 === a2 ? '' : ` de ${a1}`} al ${d2} de ${MESES[m2 - 1]} de ${a2}`
  return { tipo, desde, hasta, desdePrevio: sumarDias(desde, -7), etiqueta, dias: 7 }
}

// ─── Destinatarios ──────────────────────────────────────────────────────────

const RE_CORREO = /^[^\s@,;<>"']+@[^\s@,;<>"']+\.[^\s@,;<>"']+$/
export const MAX_CORREOS_EXTRA = 10

export const esCorreo = (v: unknown): v is string => typeof v === 'string' && v.length <= 254 && RE_CORREO.test(v)

/** Propietarios primero, luego los extra; sin repetidos (sin distinguir mayúsculas) y sin inválidos. */
export function destinatarios(propietarios: Array<string | null | undefined>, extra: Array<string | null | undefined>): string[] {
  const vistos = new Set<string>()
  const out: string[] = []
  for (const crudo of [...propietarios, ...extra]) {
    const correo = (crudo ?? '').trim()
    const clave = correo.toLowerCase()
    if (!esCorreo(correo) || vistos.has(clave)) continue
    vistos.add(clave)
    out.push(correo)
  }
  return out
}

// ─── Utilidades numéricas ───────────────────────────────────────────────────

export const r2 = (v: number): number => Math.round((v + Number.EPSILON) * 100) / 100
const num = (v: unknown): number => {
  const x = typeof v === 'number' ? v : typeof v === 'string' ? Number(v) : NaN
  return Number.isFinite(x) ? x : 0
}

/** Variación porcentual redondeada, o null si no hay base de comparación. */
export function variacionPct(actual: number, previo: number): number | null {
  if (!(previo > 0)) return null
  return Math.round(((actual - previo) / previo) * 100)
}

export function dinero(monto: number, moneda: string): string {
  const texto = r2(monto).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
  // 'Q', '$' van pegados; un código ISO ('USD') va con espacio.
  return /^[A-Za-z]{3}$/.test(moneda) ? `${moneda.toUpperCase()} ${texto}` : `${moneda}${texto}`
}

export const entero = (v: number): string => Math.round(v).toLocaleString('en-US')

// ─── Filas de entrada (sólo las columnas que se leen) ───────────────────────

export interface FilaRegistro {
  fecha: string
  contador_id: string | null
  consumo: number | string | null
  monto_calculado: number | string | null
  total_a_pagar: number | string | null
  monto_pagado: number | string | null
  estado: string | null
  factura_estado: string | null
}

export interface FilaPago {
  monto: number | string | null
  registro_id: string | null
  cuota_id: string | null
  cargo_adicional_id: string | null
}

export interface FilaCuota {
  monto: number | string | null
  total_a_pagar: number | string | null
  estado: string | null
  cuota_estado: string | null
  unidad_id: string | null
}

export interface FilaReserva {
  id: string
  origen: 'rentas' | 'condominio'
  fecha_entrada: string
  fecha_salida: string
  estado: string | null
  monto_total: number | string | null
}

export interface FilaLiquidacion {
  reserva_id: string | null
  reserva_str_id: string | null
  moneda: string | null
  importes: Record<string, unknown> | null
  cancelacion_tipo: string | null
  cancelacion_ingreso: number | string | null
}

export interface FilaConcepto { id: string; bloque: string; signo: number | string }

export interface FilaContrato {
  renta_mensual: number | string | null
  moneda: string | null
  fecha_inicio: string
  fecha_fin: string | null
  estado: string | null
}

export interface FilaBitacora {
  usuario_nombre: string | null
  modulo: string | null
  accion: string | null
}

// ─── Agua ───────────────────────────────────────────────────────────────────

export interface ResumenAgua {
  moneda: string
  lecturas: number
  contadoresActivos: number
  contadoresSinLectura: number
  consumo: number
  consumoPrevio: number
  variacionConsumoPct: number | null
  facturado: number
  cobrado: number
  porCobrar: number
  recibosPendientes: number
  recibosEnMora: number
}

const anulado = (r: FilaRegistro): boolean => r.factura_estado === 'anulada'
const totalRecibo = (r: FilaRegistro): number =>
  r.monto_calculado !== null && r.monto_calculado !== undefined ? num(r.monto_calculado) : num(r.total_a_pagar)

export function resumirAgua(e: {
  moneda: string
  /** Lecturas con fecha en [inicioPrevio, fin): periodo y periodo anterior juntos. */
  registros: FilaRegistro[]
  /** Instante UTC (ISO) en que empieza el periodo: separa actual de previo. */
  inicioUtc: string
  /** Recibos hoy en 'pendiente' o 'mora' (cualquier fecha). */
  abiertos: FilaRegistro[]
  contadoresActivos: number
  pagos: FilaPago[]
}): ResumenAgua {
  const corte = Date.parse(e.inicioUtc)
  let lecturas = 0, consumo = 0, consumoPrevio = 0, facturado = 0
  const leidos = new Set<string>()
  for (const r of e.registros) {
    if (anulado(r)) continue
    if (Date.parse(r.fecha) < corte) { consumoPrevio += num(r.consumo); continue }
    lecturas += 1
    consumo += num(r.consumo)
    facturado += totalRecibo(r)
    if (r.contador_id) leidos.add(r.contador_id)
  }
  let porCobrar = 0, recibosPendientes = 0, recibosEnMora = 0
  for (const r of e.abiertos) {
    if (anulado(r)) continue
    const saldo = Math.max(0, totalRecibo(r) - num(r.monto_pagado))
    porCobrar += saldo
    if (r.estado === 'mora') recibosEnMora += 1
    else recibosPendientes += 1
  }
  let cobrado = 0
  for (const p of e.pagos) {
    if (p.registro_id && !p.cargo_adicional_id) cobrado += num(p.monto)
  }
  return {
    moneda: e.moneda,
    lecturas,
    contadoresActivos: e.contadoresActivos,
    contadoresSinLectura: Math.max(0, e.contadoresActivos - leidos.size),
    consumo: r2(consumo),
    consumoPrevio: r2(consumoPrevio),
    variacionConsumoPct: variacionPct(consumo, consumoPrevio),
    facturado: r2(facturado),
    cobrado: r2(cobrado),
    porCobrar: r2(porCobrar),
    recibosPendientes,
    recibosEnMora,
  }
}

// ─── Condominios ────────────────────────────────────────────────────────────

export interface ConteosCondominio {
  reservasAmenidades: number
  ticketsNuevos: number
  ticketsResueltos: number
  ticketsAbiertos: number
  solicitudes: number
  reclamos: number
  visitantes: number
  paquetes: number
  rondas: number
  rondasCompletadas: number
}

export interface ResumenCondominios extends ConteosCondominio {
  moneda: string
  cuotasEmitidas: number
  montoEmitido: number
  cobrado: number
  porCobrar: number
  cuotasMorosas: number
  montoMoroso: number
  unidadesConDeuda: number
}

const cuotaAnulada = (c: FilaCuota): boolean => c.cuota_estado === 'anulada'
const totalCuota = (c: FilaCuota): number =>
  c.total_a_pagar !== null && c.total_a_pagar !== undefined ? num(c.total_a_pagar) : num(c.monto)

export function resumirCondominios(e: {
  moneda: string
  /** Cuotas creadas en el periodo. */
  emitidas: FilaCuota[]
  /** Cuotas hoy en 'pendiente' o 'moroso' (cualquier fecha). */
  abiertas: FilaCuota[]
  pagos: FilaPago[]
  conteos: ConteosCondominio
}): ResumenCondominios {
  let cuotasEmitidas = 0, montoEmitido = 0
  for (const c of e.emitidas) {
    if (cuotaAnulada(c)) continue
    cuotasEmitidas += 1
    montoEmitido += num(c.monto)
  }
  let porCobrar = 0, cuotasMorosas = 0, montoMoroso = 0
  const unidades = new Set<string>()
  for (const c of e.abiertas) {
    if (cuotaAnulada(c)) continue
    const total = totalCuota(c)
    porCobrar += total
    if (c.unidad_id) unidades.add(c.unidad_id)
    if (c.estado === 'moroso') { cuotasMorosas += 1; montoMoroso += total }
  }
  let cobrado = 0
  for (const p of e.pagos) {
    if (p.cuota_id || p.cargo_adicional_id) cobrado += num(p.monto)
  }
  return {
    moneda: e.moneda,
    cuotasEmitidas, montoEmitido: r2(montoEmitido),
    cobrado: r2(cobrado), porCobrar: r2(porCobrar),
    cuotasMorosas, montoMoroso: r2(montoMoroso),
    unidadesConDeuda: unidades.size,
    ...e.conteos,
  }
}

// ─── Rentas ─────────────────────────────────────────────────────────────────

export interface ResumenRentas {
  propiedades: number
  estadias: number
  nochesOcupadas: number
  ocupacionPct: number
  cancelaciones: number
  /** Lo acreditado, por moneda (no se convierten ni se suman entre sí). */
  ingresos: Record<string, number>
}

const MONEDA_RENTAS = 'USD'

/** Noches de [entrada, salida) dentro de [desde, hasta). */
export function nochesEnRango(entrada: string, salida: string, desde: string, hasta: string): number {
  const a = entrada > desde ? entrada : desde
  const b = salida < hasta ? salida : hasta
  const n = diasEntre(a, b)
  return Number.isFinite(n) && n > 0 ? n : 0
}

/**
 * Espejo de `resumenMes` (src/domain/rentas/finanzas.ts), generalizado a un
 * rango: el dinero de una reserva cuenta ENTERO en el periodo en que entra; la
 * ocupación cuenta sólo las noches dentro del periodo. Con desglose, lo
 * acreditado es la suma firmada del bloque «anfitrión»; sin él, monto_total.
 * Una cancelada aporta sólo lo que quedó a favor (cancelacion_ingreso).
 * La renta de contratos se suma sólo en el informe MENSUAL (es un importe por mes).
 */
export function resumirRentas(e: {
  periodo: Periodo
  propiedades: number
  reservas: FilaReserva[]
  liquidaciones: FilaLiquidacion[]
  conceptos: FilaConcepto[]
  contratos: FilaContrato[]
}): ResumenRentas {
  const { desde, hasta } = e.periodo
  const porReserva = new Map<string, FilaLiquidacion>()
  for (const l of e.liquidaciones) {
    if (l.reserva_id) porReserva.set(`rentas:${l.reserva_id}`, l)
    else if (l.reserva_str_id) porReserva.set(`condominio:${l.reserva_str_id}`, l)
  }
  const ingresos: Record<string, number> = {}
  const sumar = (moneda: string | null | undefined, monto: number) => {
    if (monto === 0) return
    const m = (moneda ?? MONEDA_RENTAS).toUpperCase()
    ingresos[m] = r2((ingresos[m] ?? 0) + monto)
  }

  let estadias = 0, noches = 0, cancelaciones = 0
  for (const r of e.reservas) {
    const entraEnPeriodo = r.fecha_entrada >= desde && r.fecha_entrada < hasta
    const liq = porReserva.get(`${r.origen}:${r.id}`)
    if (r.estado === 'cancelada') {
      if (!entraEnPeriodo) continue
      cancelaciones += 1
      if (liq?.cancelacion_tipo && liq.cancelacion_tipo !== 'reembolso_total') sumar(liq.moneda, num(liq.cancelacion_ingreso))
      continue
    }
    noches += nochesEnRango(r.fecha_entrada, r.fecha_salida, desde, hasta)
    if (!entraEnPeriodo) continue
    estadias += 1
    const importes = liq?.importes ?? null
    const conDesglose = !!importes && Object.values(importes).some(v => typeof v === 'number' && v !== 0)
    if (conDesglose) {
      let anfitrion = 0
      for (const c of e.conceptos) {
        const monto = importes![c.id]
        if (c.bloque === 'anfitrion' && typeof monto === 'number' && Number.isFinite(monto)) anfitrion += num(c.signo) * monto
      }
      sumar(liq?.moneda, anfitrion)
    } else {
      sumar(liq?.moneda, num(r.monto_total))
    }
  }

  if (e.periodo.tipo === 'mensual') {
    const ultimo = sumarDias(hasta, -1)
    for (const c of e.contratos) {
      if (c.estado === 'cancelado') continue
      if (c.fecha_inicio <= ultimo && (c.fecha_fin === null || c.fecha_fin >= desde)) sumar(c.moneda, num(c.renta_mensual))
    }
  }

  const capacidad = e.propiedades * e.periodo.dias
  const nochesOcupadas = capacidad > 0 ? Math.min(capacidad, noches) : noches
  return {
    propiedades: e.propiedades,
    estadias,
    nochesOcupadas,
    ocupacionPct: capacidad > 0 ? Math.round((nochesOcupadas / capacidad) * 100) : 0,
    cancelaciones,
    ingresos,
  }
}

// ─── Actividad del equipo ───────────────────────────────────────────────────

export interface ResumenActividad {
  total: number
  porUsuario: Array<[string, number]>
  porModulo: Array<[string, number]>
  porAccion: Array<[string, number]>
}

const ACCION_LABEL: Record<string, string> = {
  crear: 'Altas', editar: 'Ediciones', eliminar: 'Eliminaciones', pagar: 'Pagos',
  aprobar: 'Aprobaciones', rechazar: 'Rechazos', cerrar: 'Cierres',
}

function ranking(conteo: Map<string, number>, tope: number): Array<[string, number]> {
  return [...conteo.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, tope)
}

export function resumirActividad(filas: FilaBitacora[], tope = 5): ResumenActividad {
  const usuarios = new Map<string, number>(), modulos = new Map<string, number>(), acciones = new Map<string, number>()
  const inc = (m: Map<string, number>, k: string) => m.set(k, (m.get(k) ?? 0) + 1)
  for (const f of filas) {
    inc(usuarios, (f.usuario_nombre ?? '').trim() || 'Sin nombre')
    inc(modulos, (f.modulo ?? '').trim() || 'Otros')
    const accion = (f.accion ?? '').trim()
    inc(acciones, ACCION_LABEL[accion] ?? (accion || 'Otras'))
  }
  return {
    total: filas.length,
    porUsuario: ranking(usuarios, tope),
    porModulo: ranking(modulos, tope),
    porAccion: ranking(acciones, 7),
  }
}

// ─── Informe ────────────────────────────────────────────────────────────────

export interface InformeProyecto {
  id: string | null
  nombre: string
  agua?: ResumenAgua
  condominios?: ResumenCondominios
  rentas?: ResumenRentas
  actividad: ResumenActividad
  /** Frases de «lo más relevante», ya redactadas. */
  destacados: string[]
}

export interface TotalMoneda { moneda: string; facturado: number; cobrado: number; porCobrar: number }

export interface Informe {
  empresa: string
  periodo: Periodo
  /** Texto ya formateado: «2 de diciembre de 2026, 06:10». */
  generadoEn: string
  proyectos: InformeProyecto[]
  /** Totales de Agua + Condominios, UNA fila por moneda. */
  totales: TotalMoneda[]
  /** Lo acreditado por Rentas, por moneda. */
  rentas: Record<string, number>
  lecturas: number
  consumo: number
  acciones: number
}

const plural = (n: number, uno: string, varios: string): string => `${entero(n)} ${n === 1 ? uno : varios}`

/** Las frases que el dueño debe leer aunque no mire ninguna tabla. Máximo `tope`. */
export function destacadosDe(p: Omit<InformeProyecto, 'destacados'>, tope = 5): string[] {
  const out: string[] = []
  const a = p.agua
  if (a) {
    if (a.variacionConsumoPct !== null && Math.abs(a.variacionConsumoPct) >= 10) {
      out.push(`El consumo de agua ${a.variacionConsumoPct > 0 ? 'subió' : 'bajó'} ${Math.abs(a.variacionConsumoPct)}% frente al periodo anterior (${entero(a.consumo)} m³ contra ${entero(a.consumoPrevio)} m³).`)
    }
    if (a.contadoresSinLectura > 0 && a.contadoresActivos > 0) {
      out.push(`${plural(a.contadoresSinLectura, 'contador activo quedó', 'contadores activos quedaron')} sin lectura en el periodo, de ${entero(a.contadoresActivos)}.`)
    }
    if (a.recibosEnMora > 0) {
      out.push(`Agua: ${plural(a.recibosEnMora, 'recibo', 'recibos')} en mora; ${dinero(a.porCobrar, a.moneda)} por cobrar en total.`)
    }
  }
  const c = p.condominios
  if (c) {
    if (c.cuotasMorosas > 0) {
      out.push(`Condominio: ${plural(c.cuotasMorosas, 'cuota morosa', 'cuotas morosas')} por ${dinero(c.montoMoroso, c.moneda)}, en ${plural(c.unidadesConDeuda, 'unidad con deuda', 'unidades con deuda')}.`)
    }
    if (c.ticketsAbiertos > 0) {
      out.push(`${plural(c.ticketsAbiertos, 'ticket de mantenimiento sigue abierto', 'tickets de mantenimiento siguen abiertos')}.`)
    }
    if (c.reclamos > 0) out.push(`Se ${c.reclamos === 1 ? 'recibió' : 'recibieron'} ${plural(c.reclamos, 'reclamo', 'reclamos')} de residentes.`)
  }
  const r = p.rentas
  if (r && r.propiedades > 0) {
    if (r.cancelaciones > 0) out.push(`Rentas: ${plural(r.cancelaciones, 'reserva cancelada', 'reservas canceladas')} en el periodo.`)
    if (r.ocupacionPct < 30) out.push(`Rentas: ocupación de ${r.ocupacionPct}% (${plural(r.nochesOcupadas, 'noche ocupada', 'noches ocupadas')}).`)
  }
  if (p.actividad.total === 0) out.push('El equipo no registró actividad en la bitácora durante el periodo.')
  return out.slice(0, tope)
}

/** Totales de la empresa: Agua y Condominios por moneda; Rentas aparte (es informativo, no genera cobros). */
export function totalizar(proyectos: InformeProyecto[]): Pick<Informe, 'totales' | 'rentas' | 'lecturas' | 'consumo' | 'acciones'> {
  const porMoneda = new Map<string, TotalMoneda>()
  const fila = (moneda: string): TotalMoneda => {
    let t = porMoneda.get(moneda)
    if (!t) { t = { moneda, facturado: 0, cobrado: 0, porCobrar: 0 }; porMoneda.set(moneda, t) }
    return t
  }
  const rentas: Record<string, number> = {}
  let lecturas = 0, consumo = 0, acciones = 0
  for (const p of proyectos) {
    if (p.agua) {
      const t = fila(p.agua.moneda)
      t.facturado = r2(t.facturado + p.agua.facturado)
      t.cobrado = r2(t.cobrado + p.agua.cobrado)
      t.porCobrar = r2(t.porCobrar + p.agua.porCobrar)
      lecturas += p.agua.lecturas
      consumo += p.agua.consumo
    }
    if (p.condominios) {
      const t = fila(p.condominios.moneda)
      t.facturado = r2(t.facturado + p.condominios.montoEmitido)
      t.cobrado = r2(t.cobrado + p.condominios.cobrado)
      t.porCobrar = r2(t.porCobrar + p.condominios.porCobrar)
    }
    if (p.rentas) {
      for (const [m, v] of Object.entries(p.rentas.ingresos)) rentas[m] = r2((rentas[m] ?? 0) + v)
    }
    acciones += p.actividad.total
  }
  return {
    totales: [...porMoneda.values()].sort((a, b) => a.moneda.localeCompare(b.moneda)),
    rentas, lecturas, consumo: r2(consumo), acciones,
  }
}

// ─── Nombre del archivo ─────────────────────────────────────────────────────

/** Ruta en el bucket: `{company_id}/{desde}_{tipo}_{sello}.pdf`. El prefijo de empresa es el aislamiento. */
export function rutaArchivo(companyId: string, periodo: Periodo, sello: string): string {
  return `${companyId}/${periodo.desde}_${periodo.tipo}_${sello.replace(/[^0-9A-Za-z-]/g, '-')}.pdf`
}
