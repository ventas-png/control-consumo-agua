// Cancelaciones en Finanzas: lo que queda a favor entra en la acreditación del mes en que
// la reserva iba a entrar (y paga comisión); una devolución total no acredita nada.
import { describe, it, expect } from 'vitest'
import type { ConceptoRenta, LiquidacionRenta, PropiedadRenta, ReservaUnificada } from '../../../types'
import { cancelacionDe, datosDeCancelacion, resumenCarteraMes, resumenMes, totalCobradoReserva } from '../finanzas'

const propiedad = { id: 'p1', company_id: 'c1', nombre: 'Apto 1A', tipo_renta: 'corto_plazo', estado: 'activa', comision_pct: 10 } as PropiedadRenta
const reserva = (id: string, entrada: string, salida: string, extra: Partial<ReservaUnificada> = {}) => ({
  id, origen: 'rentas', propiedad_id: 'p1', huesped_nombre: id, fecha_entrada: entrada, fecha_salida: salida, num_huespedes: 2,
  monto_total: null, estado: 'completada', ...extra,
}) as ReservaUnificada
const ficha = (id: string, extra: Partial<LiquidacionRenta> = {}): [string, LiquidacionRenta] => [`rentas:${id}`, {
  id: `l-${id}`, company_id: 'c1', propiedad_id: 'p1', reserva_id: id, reserva_str_id: null, importes: {}, moneda: 'USD',
  created_at: '', updated_at: '', ...extra,
}]
const CONCEPTOS: ConceptoRenta[] = [{
  id: 'a1', company_id: 'c1', codigo: 'hab', nombre: 'Habitación', bloque: 'anfitrion', signo: 1, comisionable: true, orden: 1, activo: true, created_at: '', updated_at: '',
}]

describe('resumenMes con cancelaciones', () => {
  const reservas = [
    reserva('ok', '2026-03-02', '2026-03-05', { monto_total: 300 }),
    reserva('pen', '2026-03-10', '2026-03-12', { estado: 'cancelada', monto_total: 200 }),
    reserva('par', '2026-03-15', '2026-03-18', { estado: 'cancelada', monto_total: 300 }),
    reserva('tot', '2026-03-20', '2026-03-22', { estado: 'cancelada', monto_total: 150 }),
    reserva('sin', '2026-03-24', '2026-03-26', { estado: 'cancelada' }),
    reserva('gtq', '2026-03-27', '2026-03-28', { estado: 'cancelada' }),
    reserva('abril', '2026-04-02', '2026-04-04', { estado: 'cancelada' }),
  ]
  const liquidaciones = new Map([
    ficha('pen', { cancelacion_tipo: 'penalizacion', cancelacion_ingreso: 50, cancelacion_devuelto: null }),
    ficha('par', { cancelacion_tipo: 'reembolso_parcial', cancelacion_ingreso: 180, cancelacion_devuelto: 120 }),
    ficha('tot', { cancelacion_tipo: 'reembolso_total', cancelacion_ingreso: 0, cancelacion_devuelto: null }),
    ficha('gtq', { moneda: 'GTQ', cancelacion_tipo: 'penalizacion', cancelacion_ingreso: 400, cancelacion_devuelto: null }),
    ficha('abril', { cancelacion_tipo: 'penalizacion', cancelacion_ingreso: 999, cancelacion_devuelto: null }),
  ])
  const r = resumenMes({ propiedad, mes: '2026-03', reservas, contratos: [], gastos: [], conceptos: CONCEPTOS, liquidaciones })

  it('cuenta las canceladas del mes en que iban a entrar, y las que no se registraron', () => {
    expect(r).toMatchObject({ cancelaciones: 5, cancelacionesSinRegistrar: 1, estadias: 1 })
  })
  it('lo que queda a favor entra en la acreditación y en la base de comisión; la devolución total no suma', () => {
    expect(r.ingresoCancelaciones).toBe(230)
    expect(r.acreditado).toBe(530)
    expect(r.baseComision).toBe(530)
    expect(r.comision).toBe(53)
    // La comisión se propone (por registrar); sin gastos, se recibe todo lo acreditado.
    expect(r.comisionPorRegistrar).toBe(53)
    expect(r.pagoPropietario).toBe(530)
  })
  it('una cancelación en otra moneda no se suma y avisa la moneda', () => {
    expect(r.otrasMonedas).toEqual(['GTQ'])
  })
  it('una cancelada no ocupa noches', () => {
    expect(r.nochesOcupadas).toBe(3)
  })
  it('la cartera suma cancelaciones e ingresos', () => {
    const c = resumenCarteraMes([propiedad], '2026-03', reservas, [], [], CONCEPTOS, liquidaciones)
    expect(c.total).toMatchObject({ cancelaciones: 5, ingresoCancelaciones: 230 })
  })
})

describe('datosDeCancelacion', () => {
  it('devolución total: nada a favor', () => {
    expect(datosDeCancelacion('reembolso_total', { ingreso: '99', devuelto: '' }, 300)).toEqual({ ok: true, datos: { tipo: 'reembolso_total', ingreso: 0, devuelto: null } })
  })
  it('penalización: lo que queda a favor, con coma decimal; 0 vale, vacío no', () => {
    expect(datosDeCancelacion('penalizacion', { ingreso: '45,50', devuelto: '' }, null)).toEqual({ ok: true, datos: { tipo: 'penalizacion', ingreso: 45.5, devuelto: null } })
    expect(datosDeCancelacion('penalizacion', { ingreso: '0', devuelto: '' }, null).ok).toBe(true)
    expect(datosDeCancelacion('penalizacion', { ingreso: '', devuelto: '' }, null).ok).toBe(false)
    expect(datosDeCancelacion('penalizacion', { ingreso: '-3', devuelto: '' }, null).ok).toBe(false)
  })
  it('devolución parcial: a favor = cobrado − devuelto; no puede devolver más de lo cobrado', () => {
    expect(datosDeCancelacion('reembolso_parcial', { ingreso: '', devuelto: '1,200.50' }, 2000)).toEqual({ ok: true, datos: { tipo: 'reembolso_parcial', ingreso: 799.5, devuelto: 1200.5 } })
    expect(datosDeCancelacion('reembolso_parcial', { ingreso: '', devuelto: '2500' }, 2000).ok).toBe(false)
    expect(datosDeCancelacion('reembolso_parcial', { ingreso: '', devuelto: '0' }, 2000).ok).toBe(false)
  })
  it('devolución parcial sin total conocido: pide también lo que queda a favor', () => {
    expect(datosDeCancelacion('reembolso_parcial', { ingreso: '', devuelto: '100' }, null).ok).toBe(false)
    expect(datosDeCancelacion('reembolso_parcial', { ingreso: '60', devuelto: '100' }, null)).toEqual({ ok: true, datos: { tipo: 'reembolso_parcial', ingreso: 60, devuelto: 100 } })
  })
})

describe('cancelacionDe y totalCobradoReserva', () => {
  it('lee la ficha; sin tipo no hay cancelación registrada', () => {
    expect(cancelacionDe(undefined)).toBeNull()
    expect(cancelacionDe({ cancelacion_tipo: null, cancelacion_ingreso: null, cancelacion_devuelto: null })).toBeNull()
    expect(cancelacionDe({ cancelacion_tipo: 'reembolso_parcial', cancelacion_ingreso: '30.00' as unknown as number, cancelacion_devuelto: 70 }))
      .toEqual({ tipo: 'reembolso_parcial', ingreso: 30, devuelto: 70 })
  })
  it('lo cobrado: el «Total recibido» del desglose, o el total de la reserva', () => {
    expect(totalCobradoReserva({ monto_total: 500 }, { a1: 320 }, CONCEPTOS)).toBe(320)
    expect(totalCobradoReserva({ monto_total: 500 }, {}, CONCEPTOS)).toBe(500)
    expect(totalCobradoReserva({ monto_total: null }, undefined, CONCEPTOS)).toBeNull()
  })
})
