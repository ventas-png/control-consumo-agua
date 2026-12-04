// Manejo de Rentas · Notas de cobro al propietario — lógica pura (sin red ni
// React). La administradora le cobra APARTE al propietario su comisión (con el
// contrato de administración, por tramos), las limpiezas de salida del mes, las
// limpiezas extra y otros servicios. En Finanzas (el estado mensual) la comisión
// no se resta sola: cuenta cuando se registra como gasto (categoría `comision`).
import type {
  CargoReservaRenta, ConceptoRenta, ContratoRenta, EstadoNotaCobro, LiquidacionRenta, LineaNotaCobro, PropiedadRenta, ReservaUnificada,
  TipoLineaNota,
} from '../../types'
import { claveReserva, etiquetaComisionPct, resumenMes } from './finanzas'

export const TIPOS_LINEA: readonly TipoLineaNota[] = ['comision', 'limpieza', 'limpieza_extra', 'servicio']
export const TIPO_LINEA_LABEL: Record<TipoLineaNota, string> = {
  comision: 'Comisión de administración', limpieza: 'Limpieza de salida',
  limpieza_extra: 'Limpieza extra', servicio: 'Servicio adicional',
}
export const ESTADO_NOTA_LABEL: Record<EstadoNotaCobro, string> = {
  borrador: 'Borrador', emitida: 'Emitida', pagada: 'Pagada', anulada: 'Anulada',
}

const r2 = (n: number) => Math.round(n * 100) / 100

/**
 * Una línea con su monto como lo exige la base: round(cantidad × precio, 2). El
 * precio va en centavos y la cantidad es entera, así que el producto se hace en
 * centavos enteros y no hay redondeo de coma flotante que lo contradiga.
 */
export function lineaNota(tipo: TipoLineaNota, descripcion: string, cantidad: number, precio: number, fecha: string | null = null): LineaNotaCobro {
  const centavos = Math.round(precio * 100)
  return { tipo, descripcion, fecha, cantidad, precio: centavos / 100, monto: (centavos * cantidad) / 100 }
}

/** La suma de las líneas, en centavos exactos. */
export function totalNota(lineas: readonly Pick<LineaNotaCobro, 'monto'>[]): number {
  return lineas.reduce((t, l) => t + Math.round(l.monto * 100), 0) / 100
}

/** «NC-0007»: el número de una nota emitida; «Borrador» si aún no lo tiene. */
export function folioNota(numero: number | null): string {
  return numero === null ? 'Borrador' : `NC-${String(numero).padStart(4, '0')}`
}

export interface DatosPropuesta {
  propiedad: PropiedadRenta
  /** AAAA-MM. */
  mes: string
  /** Reservas de ESA propiedad. */
  reservas: ReservaUnificada[]
  /** Contratos de ESA propiedad (de ellos sale la comisión por tramos). */
  contratos: ContratoRenta[]
  conceptos: ConceptoRenta[]
  liquidaciones: Map<string, LiquidacionRenta>
  moneda: string
  /** Adicionales y reclamos de ESA propiedad: los cobrados con comisión suman a su base. */
  cargos?: CargoReservaRenta[]
}

/** Concepto del desglose que es la limpieza: el de código `tarifa_limpieza` o, si la empresa lo renombró, el que diga «limpieza». */
const esConceptoLimpieza = (c: ConceptoRenta) => c.codigo === 'tarifa_limpieza' || /limpieza/i.test(c.nombre)

/**
 * La tarifa de limpieza que se cobró en la reserva, según su desglose: primero
 * la del bloque del anfitrión (lo que efectivamente recibió), si no la que pagó
 * el huésped. null si la reserva no tiene desglose, no lleva limpieza o está en
 * otra moneda que la nota.
 */
export function limpiezaCobrada(
  reserva: Pick<ReservaUnificada, 'id' | 'origen'>, conceptos: readonly ConceptoRenta[],
  liquidaciones: Map<string, LiquidacionRenta>, moneda: string,
): number | null {
  const liq = liquidaciones.get(claveReserva(reserva))
  if (!liq || liq.moneda !== moneda) return null
  for (const bloque of ['anfitrion', 'huesped'] as const) {
    const monto = conceptos
      .filter(c => c.bloque === bloque && esConceptoLimpieza(c))
      .reduce((t, c) => t + (liq.importes[c.id] ?? 0), 0)
    if (monto > 0) return r2(monto)
  }
  return null
}

/**
 * Lo que se propone cobrar el mes: la comisión (la misma que calcula Finanzas
 * con el contrato de administración vigente en cada fecha, o el % de la
 * propiedad) y una limpieza por cada salida de huésped del mes al precio de
 * la tarifa de limpieza cobrada en esa reserva (su desglose) o, si no la
 * tiene, al precio de limpieza de la propiedad. Las canceladas no dejan limpieza. El operario
 * puede quitar, cambiar y agregar líneas antes de emitir.
 */
export function propuestaNota({ propiedad, mes, reservas, contratos, conceptos, liquidaciones, moneda, cargos = [] }: DatosPropuesta): LineaNotaCobro[] {
  const lineas: LineaNotaCobro[] = []
  const r = resumenMes({ propiedad, mes, reservas, contratos, gastos: [], conceptos, liquidaciones, moneda, cargos })
  if (r.comision > 0) {
    lineas.push(lineaNota('comision',
      `${TIPO_LINEA_LABEL.comision}${etiquetaComisionPct(r.comisionPct)} sobre ${moneda} ${r.baseComision.toFixed(2)}`,
      1, r.comision))
  }
  const salidas = reservas
    .filter(x => x.propiedad_id === propiedad.id && x.estado !== 'cancelada' && x.fecha_salida.slice(0, 7) === mes)
    .sort((a, b) => a.fecha_salida.localeCompare(b.fecha_salida))
  for (const x of salidas) {
    const quien = [x.huesped_nombre, x.codigo_confirmacion].filter(Boolean).join(' · ')
    const precio = limpiezaCobrada(x, conceptos, liquidaciones, moneda) ?? propiedad.tarifa_limpieza ?? 0
    lineas.push(lineaNota('limpieza', `${TIPO_LINEA_LABEL.limpieza}${quien ? ` · ${quien}` : ''}`, 1, precio, x.fecha_salida))
  }
  return lineas
}

/** Una línea tal como se captura en el formulario (cantidad y precio son texto). */
export interface LineaForm { tipo: TipoLineaNota; descripcion: string; fecha: string; cantidad: string; precio: string }

export function lineaAForm(l: LineaNotaCobro): LineaForm {
  return { tipo: l.tipo, descripcion: l.descripcion, fecha: l.fecha ?? '', cantidad: String(l.cantidad), precio: String(l.precio) }
}

const numero = (t: string): number => Number(t.trim().replace(/[$\s]/g, '').replace(',', '.'))

/** Las líneas del formulario, validadas con las mismas reglas que el CHECK de la base. */
export function lineasDeFormulario(filas: readonly LineaForm[]): { lineas: LineaNotaCobro[] } | { error: string } {
  const lineas: LineaNotaCobro[] = []
  for (const [i, f] of filas.entries()) {
    const n = i + 1
    if (!f.descripcion.trim()) return { error: `Falta la descripción de la línea ${n}` }
    const cantidad = numero(f.cantidad)
    const precio = numero(f.precio)
    if (!Number.isInteger(cantidad) || cantidad <= 0) return { error: `La cantidad de la línea ${n} debe ser un número entero mayor que 0` }
    if (f.precio.trim() === '' || !Number.isFinite(precio) || precio < 0) return { error: `El precio de la línea ${n} debe ser 0 o más` }
    if (f.fecha && !/^\d{4}-\d{2}-\d{2}$/.test(f.fecha)) return { error: `La fecha de la línea ${n} no es válida` }
    lineas.push(lineaNota(f.tipo, f.descripcion.trim().slice(0, 300), cantidad, r2(precio), f.fecha || null))
  }
  return { lineas }
}
