// Manejo de Rentas · Cargos de una reserva — lógica pura (sin red ni React).
// Adicionales que pidió el huésped y no pagó en el momento (limpiezas, early
// check-in, compras…) y reclamos por daños o faltantes. Quedan a la vista
// mientras estén abiertos (pendiente / en proceso); lo COBRADO entra al estado
// mensual del propietario en el mes en que se cobró (ver `resumenMes`).
import type {
  CargoReservaRenta, CategoriaCargoReserva, EstadoCargoReserva, ReservaUnificada, TipoCargoReserva,
} from '../../types'

export const TIPOS_CARGO: readonly TipoCargoReserva[] = ['adicional', 'reclamo']
export const TIPO_CARGO_LABEL: Record<TipoCargoReserva, string> = { adicional: 'Adicional', reclamo: 'Reclamo' }

export const CATEGORIAS_CARGO: Record<TipoCargoReserva, readonly CategoriaCargoReserva[]> = {
  adicional: ['limpieza', 'early_checkin', 'late_checkout', 'compra', 'mascota', 'otro'],
  reclamo: ['danio', 'faltante', 'otro'],
}
export const CATEGORIA_CARGO_LABEL: Record<CategoriaCargoReserva, string> = {
  limpieza: 'Limpieza', early_checkin: 'Early check-in', late_checkout: 'Late check-out', compra: 'Compra',
  mascota: 'Mascota', danio: 'Daño / algo roto', faltante: 'Faltante', otro: 'Otro',
}

export const ESTADOS_CARGO: readonly EstadoCargoReserva[] = ['pendiente', 'en_proceso', 'cobrado', 'descartado']
/** «Descartado» se dice distinto según el tipo: un adicional se anula, un reclamo se rechaza. */
export function etiquetaEstadoCargo(c: Pick<CargoReservaRenta, 'tipo' | 'estado'>): string {
  switch (c.estado) {
    case 'pendiente': return 'Pendiente'
    case 'en_proceso': return 'En proceso'
    case 'cobrado': return 'Cobrado'
    case 'descartado': return c.tipo === 'reclamo' ? 'Rechazado' : 'Anulado'
  }
}

/** Lo que sigue por cobrar: pendiente o en proceso. */
export const cargoAbierto = (c: Pick<CargoReservaRenta, 'estado'>): boolean =>
  c.estado === 'pendiente' || c.estado === 'en_proceso'

/** Por defecto un adicional lleva comisión y un reclamo no (se cambia en cada cargo). */
export const comisionablePorDefecto = (tipo: TipoCargoReserva): boolean => tipo === 'adicional'

/** La llave de la reserva del cargo, la misma que `claveReserva` (`origen:id`). */
export function claveReservaDeCargo(c: Pick<CargoReservaRenta, 'reserva_id' | 'reserva_str_id'>): string {
  return c.reserva_id ? `rentas:${c.reserva_id}` : `condominio:${c.reserva_str_id ?? ''}`
}

/** Las columnas de la reserva para guardar el cargo. */
export function columnasDeReserva(r: Pick<ReservaUnificada, 'id' | 'origen'>): Pick<CargoReservaRenta, 'reserva_id' | 'reserva_str_id'> {
  return r.origen === 'rentas' ? { reserva_id: r.id, reserva_str_id: null } : { reserva_id: null, reserva_str_id: r.id }
}

/** «Huésped · HM123 · 03/11 → 07/11», para identificar la reserva en una lista. */
export function etiquetaReserva(r: Pick<ReservaUnificada, 'huesped_nombre' | 'codigo_confirmacion' | 'fecha_entrada' | 'fecha_salida'>): string {
  const dm = (f: string) => `${f.slice(8, 10)}/${f.slice(5, 7)}/${f.slice(0, 4)}`
  return [r.huesped_nombre, r.codigo_confirmacion, `${dm(r.fecha_entrada)} → ${dm(r.fecha_salida)}`].filter(Boolean).join(' · ')
}

/** Suma por moneda (sin tipo de cambio), en centavos exactos, de mayor a menor. */
export function sumarPorMoneda(items: readonly { moneda: string; monto: number }[]): { moneda: string; total: number; cantidad: number }[] {
  const m = new Map<string, { total: number; cantidad: number }>()
  for (const x of items) {
    const a = m.get(x.moneda) ?? { total: 0, cantidad: 0 }
    a.total += Math.round(x.monto * 100)
    a.cantidad += 1
    m.set(x.moneda, a)
  }
  return [...m].map(([moneda, a]) => ({ moneda, total: a.total / 100, cantidad: a.cantidad }))
    .sort((a, b) => b.total - a.total || a.moneda.localeCompare(b.moneda))
}

/** Lo que se espera cobrar de un cargo: lo reconocido si ya hubo respuesta; si no, lo reclamado. */
export const montoPorCobrar = (c: Pick<CargoReservaRenta, 'monto' | 'monto_reconocido'>): number =>
  Number(c.monto_reconocido ?? c.monto)

/** Se reconoció menos de lo reclamado. */
export const reconocidoParcial = (c: Pick<CargoReservaRenta, 'monto' | 'monto_reconocido'>): boolean =>
  c.monto_reconocido !== null && Number(c.monto_reconocido) < Number(c.monto)

/** Lo que queda por cobrar (pendiente o en proceso), por moneda: lo reconocido si lo hay. */
export function pendientePorMoneda(cargos: readonly CargoReservaRenta[]): { moneda: string; total: number; cantidad: number }[] {
  return sumarPorMoneda(cargos.filter(cargoAbierto).map(c => ({ moneda: c.moneda, monto: montoPorCobrar(c) })))
}

/** Lo cobrado en el mes (por su fecha de cobro), por moneda. */
export function cobradoEnMes(cargos: readonly CargoReservaRenta[], mes: string): { moneda: string; total: number; cantidad: number }[] {
  return sumarPorMoneda(cargos
    .filter(c => c.estado === 'cobrado' && c.cobrado_en?.slice(0, 7) === mes)
    .map(c => ({ moneda: c.moneda, monto: Number(c.monto_cobrado ?? 0) })))
}

const numero = (t: string): number => Number(t.trim().replace(/[$\s]/g, '').replace(/,(?=\d{1,2}$)/, '.').replace(/,/g, ''))
const r2 = (n: number) => Math.round(n * 100) / 100
const FECHA = /^\d{4}-\d{2}-\d{2}$/

/** El formulario de un cargo: todo en texto, como se captura. */
export interface CargoForm {
  propiedad_id: string
  /** `claveReserva` de la reserva elegida. */
  reserva: string
  tipo: TipoCargoReserva
  categoria: CategoriaCargoReserva
  descripcion: string
  fecha: string
  monto: string
  moneda: string
  comisionable: boolean
  /** Lo que la contraparte reconoció (vacío = sin respuesta todavía). Sólo reclamos. */
  reconocido: string
  /** Por qué ese monto; obligatoria si se reconoce menos de lo reclamado. */
  justificacion: string
  referencia: string
  notas: string
}

export type CargoPayload = Omit<CargoReservaRenta, 'id' | 'company_id' | 'created_at' | 'updated_at' | 'estado' | 'cobrado_en' | 'monto_cobrado'>

/** Valida el formulario con las mismas reglas que la base y arma lo que se guarda. */
export function cargoDeFormulario(f: CargoForm, reservas: readonly ReservaUnificada[]): { ok: true; datos: CargoPayload } | { ok: false; error: string } {
  const reserva = reservas.find(r => `${r.origen}:${r.id}` === f.reserva && r.propiedad_id === f.propiedad_id)
  if (!f.propiedad_id) return { ok: false, error: 'Elige la propiedad.' }
  if (!reserva) return { ok: false, error: 'Elige la reserva a la que pertenece.' }
  if (!CATEGORIAS_CARGO[f.tipo].includes(f.categoria)) return { ok: false, error: 'La categoría no corresponde al tipo.' }
  const descripcion = f.descripcion.trim()
  if (!descripcion) return { ok: false, error: 'Describe el cargo.' }
  if (descripcion.length > 300) return { ok: false, error: 'La descripción es muy larga (máximo 300 caracteres).' }
  if (!FECHA.test(f.fecha)) return { ok: false, error: 'Indica la fecha.' }
  const monto = numero(f.monto)
  if (!Number.isFinite(monto) || monto <= 0) return { ok: false, error: 'El monto debe ser mayor que 0.' }
  if (!/^[A-Z]{3}$/.test(f.moneda)) return { ok: false, error: 'Elige la moneda.' }
  let monto_reconocido: number | null = null
  let justificacion: string | null = null
  if (f.tipo === 'reclamo' && f.reconocido.trim() !== '') {
    const rec = numero(f.reconocido)
    if (!Number.isFinite(rec) || rec < 0) return { ok: false, error: 'El monto reconocido no puede ser negativo.' }
    monto_reconocido = r2(rec)
    if (monto_reconocido > r2(monto)) return { ok: false, error: 'Lo reconocido no puede ser mayor que lo reclamado.' }
    justificacion = f.justificacion.trim() || null
    if (justificacion && justificacion.length > 1000) return { ok: false, error: 'La justificación es muy larga (máximo 1000 caracteres).' }
    if (monto_reconocido < r2(monto) && !justificacion) {
      return { ok: false, error: 'Explica por qué se reconoció menos de lo reclamado.' }
    }
  }
  return {
    ok: true,
    datos: {
      propiedad_id: f.propiedad_id, ...columnasDeReserva(reserva),
      tipo: f.tipo, categoria: f.categoria, descripcion, fecha: f.fecha, monto: r2(monto), moneda: f.moneda,
      comisionable: f.comisionable,
      monto_reconocido, justificacion,
      referencia: f.referencia.trim().slice(0, 100) || null,
      notas: f.notas.trim().slice(0, 2000) || null,
    },
  }
}

/** Marcar cobrado: la fecha y lo que efectivamente se cobró (un reclamo puede cobrarse por menos). */
export function cobroDeFormulario(textos: { fecha: string; monto: string }): { ok: true; cobrado_en: string; monto_cobrado: number } | { ok: false; error: string } {
  if (!FECHA.test(textos.fecha)) return { ok: false, error: 'Indica la fecha en que se cobró.' }
  const monto = numero(textos.monto)
  if (!Number.isFinite(monto) || monto <= 0) return { ok: false, error: 'Lo cobrado debe ser mayor que 0.' }
  return { ok: true, cobrado_en: textos.fecha, monto_cobrado: r2(monto) }
}
