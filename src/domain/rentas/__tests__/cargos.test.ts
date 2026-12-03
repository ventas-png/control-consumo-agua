import { describe, it, expect } from 'vitest'
import type { CargoReservaRenta, PropiedadRenta, ReservaUnificada } from '../../../types'
import {
  cargoAbierto, cargoDeFormulario, claveReservaDeCargo, cobradoEnMes, cobroDeFormulario, columnasDeReserva, comisionablePorDefecto,
  etiquetaEstadoCargo, etiquetaReserva, pendientePorMoneda, type CargoForm,
} from '../cargos'
import { resumenMes } from '../finanzas'

const propiedad = { id: 'p1', company_id: 'c1', nombre: 'Apto 5B', tipo_renta: 'corto_plazo', estado: 'activa', comision_pct: 20 } as PropiedadRenta
const reserva = (id: string, entrada: string, salida: string, extra: Partial<ReservaUnificada> = {}): ReservaUnificada => ({
  id, origen: 'rentas', propiedad_id: 'p1', huesped_nombre: `Huésped ${id}`, huesped_email: null, huesped_telefono: null,
  fecha_entrada: entrada, fecha_salida: salida, num_huespedes: 2, plataforma: 'airbnb', codigo_confirmacion: `HM${id}`,
  monto_noche: null, monto_total: 100, estado: 'completada', notas: null, politica_cancelacion: null, num_mascotas: 0, huesped_pais: null,
  fecha_reservacion: null, hora_llegada_estimada: null, hora_salida_estimada: null, num_adultos: 2, num_ninos: 0, num_bebes: 0,
  foto_url: null, foto_documento_url: null, ...extra,
})
const cargo = (id: string, extra: Partial<CargoReservaRenta> = {}): CargoReservaRenta => ({
  id, company_id: 'c1', propiedad_id: 'p1', reserva_id: '1', reserva_str_id: null, tipo: 'adicional', categoria: 'early_checkin',
  descripcion: 'Early check-in', fecha: '2026-11-03', monto: 25, moneda: 'USD', estado: 'pendiente', cobrado_en: null, monto_cobrado: null,
  comisionable: true, referencia: null, notas: null, created_at: '', updated_at: '', ...extra,
})

describe('cargos de una reserva', () => {
  it('abiertos = pendiente o en proceso; «descartado» se dice según el tipo', () => {
    expect(['pendiente', 'en_proceso', 'cobrado', 'descartado'].map(e => cargoAbierto({ estado: e as CargoReservaRenta['estado'] })))
      .toEqual([true, true, false, false])
    expect(etiquetaEstadoCargo({ tipo: 'adicional', estado: 'descartado' })).toBe('Anulado')
    expect(etiquetaEstadoCargo({ tipo: 'reclamo', estado: 'descartado' })).toBe('Rechazado')
    expect(comisionablePorDefecto('adicional')).toBe(true)
    expect(comisionablePorDefecto('reclamo')).toBe(false)
  })

  it('la reserva del cargo usa la misma llave que el desglose', () => {
    expect(claveReservaDeCargo({ reserva_id: 'r1', reserva_str_id: null })).toBe('rentas:r1')
    expect(claveReservaDeCargo({ reserva_id: null, reserva_str_id: 's1' })).toBe('condominio:s1')
    expect(columnasDeReserva({ id: 's1', origen: 'condominio' })).toEqual({ reserva_id: null, reserva_str_id: 's1' })
    expect(etiquetaReserva(reserva('7', '2026-11-03', '2026-11-07'))).toBe('Huésped 7 · HM7 · 03/11/2026 → 07/11/2026')
  })

  it('por cobrar y cobrado en el mes, por moneda y en centavos exactos', () => {
    const cs = [
      cargo('a', { monto: 0.1 }), cargo('b', { monto: 0.2, estado: 'en_proceso' }), cargo('c', { monto: 50, moneda: 'GTQ' }),
      cargo('d', { estado: 'cobrado', cobrado_en: '2026-12-02', monto_cobrado: 20 }), cargo('e', { estado: 'descartado' }),
    ]
    expect(pendientePorMoneda(cs)).toEqual([{ moneda: 'GTQ', total: 50, cantidad: 1 }, { moneda: 'USD', total: 0.3, cantidad: 2 }])
    expect(cobradoEnMes(cs, '2026-12')).toEqual([{ moneda: 'USD', total: 20, cantidad: 1 }])
    expect(cobradoEnMes(cs, '2026-11')).toEqual([])
  })

  it('formulario: exige reserva de la propiedad, categoría del tipo, descripción, fecha y monto > 0', () => {
    const reservas = [reserva('1', '2026-11-03', '2026-11-07'), reserva('9', '2026-11-03', '2026-11-07', { propiedad_id: 'p2' })]
    const base: CargoForm = {
      propiedad_id: 'p1', reserva: 'rentas:1', tipo: 'reclamo', categoria: 'danio', descripcion: '  Lámpara rota ', fecha: '2026-11-07',
      monto: '1,234.50', moneda: 'USD', comisionable: false, referencia: ' CASO-9 ', notas: '',
    }
    expect(cargoDeFormulario(base, reservas)).toEqual({
      ok: true,
      datos: {
        propiedad_id: 'p1', reserva_id: '1', reserva_str_id: null, tipo: 'reclamo', categoria: 'danio', descripcion: 'Lámpara rota',
        fecha: '2026-11-07', monto: 1234.5, moneda: 'USD', comisionable: false, referencia: 'CASO-9', notas: null,
      },
    })
    expect(cargoDeFormulario({ ...base, reserva: 'rentas:9' }, reservas).ok).toBe(false)
    expect(cargoDeFormulario({ ...base, categoria: 'early_checkin' }, reservas).ok).toBe(false)
    expect(cargoDeFormulario({ ...base, descripcion: ' ' }, reservas).ok).toBe(false)
    expect(cargoDeFormulario({ ...base, fecha: '' }, reservas).ok).toBe(false)
    expect(cargoDeFormulario({ ...base, monto: '0' }, reservas).ok).toBe(false)
    expect(cobroDeFormulario({ fecha: '2026-12-02', monto: '60' })).toEqual({ ok: true, cobrado_en: '2026-12-02', monto_cobrado: 60 })
    expect(cobroDeFormulario({ fecha: '', monto: '60' }).ok).toBe(false)
    expect(cobroDeFormulario({ fecha: '2026-12-02', monto: '0' }).ok).toBe(false)
  })
})

describe('lo cobrado entra al estado mensual del propietario', () => {
  const reservas = [reserva('1', '2026-11-03', '2026-11-07')]
  const base = { propiedad, reservas, contratos: [], gastos: [], conceptos: [], liquidaciones: new Map(), moneda: 'USD' }

  it('en el mes de su cobro; el adicional lleva comisión y el reclamo no', () => {
    const cargos = [
      cargo('a', { estado: 'cobrado', cobrado_en: '2026-12-02', monto_cobrado: 25 }),
      cargo('b', { tipo: 'reclamo', categoria: 'danio', comisionable: false, monto: 80, estado: 'cobrado', cobrado_en: '2026-12-05', monto_cobrado: 60 }),
      cargo('c'), // pendiente: no suma
      cargo('d', { estado: 'cobrado', cobrado_en: '2026-12-09', monto_cobrado: 10, moneda: 'GTQ' }), // otra moneda
    ]
    const nov = resumenMes({ ...base, mes: '2026-11', cargos })
    expect(nov.acreditado).toBe(100)
    expect(nov.adicionalesCobrados + nov.reclamosCobrados).toBe(0)

    const dic = resumenMes({ ...base, mes: '2026-12', cargos })
    expect(dic.adicionalesCobrados).toBe(25)
    expect(dic.reclamosCobrados).toBe(60)
    expect(dic.acreditado).toBe(85)
    // Comisión 20 % sólo sobre el adicional: 5.
    expect(dic.baseComision).toBe(25)
    expect(dic.comision).toBe(5)
    expect(dic.pagoPropietario).toBe(80)
    expect(dic.otrasMonedas).toEqual(['GTQ'])
  })

  it('un cargo de otra propiedad no suma', () => {
    const r = resumenMes({ ...base, mes: '2026-12', cargos: [cargo('x', { propiedad_id: 'p2', estado: 'cobrado', cobrado_en: '2026-12-02', monto_cobrado: 25 })] })
    expect(r.acreditado).toBe(0)
  })
})
