// Calendario de reservas: la ventana de días, dónde cae cada estancia (en medios
// días: entra la tarde del check-in, sale la mañana del check-out), los carriles
// cuando dos estancias se cruzan y la ocupación del periodo.
import { describe, it, expect } from 'vitest'
import type { ContratoRenta, ReservaUnificada } from '../../../types'
import {
  carriles, contratosDeOcupacion, diasDeVentana, finDeContrato, mesesDeVentana, moverDias, resumenVentana, tramoContrato, tramoEnVentana,
} from '../calendario'

const reserva = (id: string, propiedad_id: string, entrada: string, salida: string, extra: Partial<ReservaUnificada> = {}) => ({
  id, origen: 'rentas', propiedad_id, huesped_nombre: id, fecha_entrada: entrada, fecha_salida: salida, num_huespedes: 2,
  monto_total: null, estado: 'confirmada', ...extra,
}) as ReservaUnificada

const contrato = (id: string, propiedad_id: string, inicio: string, fin: string | null, extra: Partial<ContratoRenta> = {}) => ({
  id, propiedad_id, inquilino_nombre: id, fecha_inicio: inicio, fecha_fin: fin, estado: 'vigente', tipo: 'arrendamiento',
  renta_mensual: 500, moneda: 'USD', updated_at: '', ...extra,
}) as ContratoRenta

describe('diasDeVentana / mesesDeVentana', () => {
  it('cruza fin de mes y de año sin correrse un día', () => {
    const dias = diasDeVentana('2026-12-30', 4)
    expect(dias).toEqual(['2026-12-30', '2026-12-31', '2027-01-01', '2027-01-02'])
    expect(mesesDeVentana(dias)).toEqual([
      { mes: '2026-12', desde: 0, dias: 2 },
      { mes: '2027-01', desde: 2, dias: 2 },
    ])
  })

  it('moverDias suma y resta días de calendario', () => {
    expect(moverDias('2026-03-01', -1)).toBe('2026-02-28')
    expect(moverDias('2026-12-04', 30)).toBe('2027-01-03')
  })
})

describe('tramoEnVentana', () => {
  // Ventana del 1 al 14 de diciembre: 28 medios días.
  const inicio = '2026-12-01'

  it('entra la tarde del check-in y sale la mañana del check-out', () => {
    // 3 → 6 de diciembre: día 2 (tarde = 5) hasta día 5 (mañana incluida → 11).
    expect(tramoEnVentana(reserva('a', 'p', '2026-12-03', '2026-12-06'), inicio, 14))
      .toEqual({ desde: 5, hasta: 11, cortaInicio: false, cortaFin: false })
  })

  it('una salida y una entrada el mismo día no se cruzan', () => {
    const sale = tramoEnVentana(reserva('a', 'p', '2026-12-03', '2026-12-06'), inicio, 14)!
    const entra = tramoEnVentana(reserva('b', 'p', '2026-12-06', '2026-12-08'), inicio, 14)!
    expect(sale.hasta).toBe(entra.desde)
    expect(carriles([sale, entra]).total).toBe(1)
  })

  it('recorta la que empezó antes o sigue después de la ventana', () => {
    expect(tramoEnVentana(reserva('a', 'p', '2026-11-28', '2026-12-02'), inicio, 14))
      .toEqual({ desde: 0, hasta: 3, cortaInicio: true, cortaFin: false })
    expect(tramoEnVentana(reserva('b', 'p', '2026-12-12', '2026-12-20'), inicio, 14))
      .toEqual({ desde: 23, hasta: 28, cortaInicio: false, cortaFin: true })
  })

  it('una salida el primer día de la ventana todavía ocupa esa mañana', () => {
    expect(tramoEnVentana(reserva('a', 'p', '2026-11-25', '2026-12-01'), inicio, 14))
      .toEqual({ desde: 0, hasta: 1, cortaInicio: true, cortaFin: false })
  })

  it('fuera de la ventana, o con fechas ilegibles, no se ve', () => {
    expect(tramoEnVentana(reserva('a', 'p', '2026-11-20', '2026-11-30'), inicio, 14)).toBeNull()
    expect(tramoEnVentana(reserva('b', 'p', '2026-12-15', '2026-12-18'), inicio, 14)).toBeNull()
    expect(tramoEnVentana(reserva('c', 'p', '', ''), inicio, 14)).toBeNull()
  })

  it('una estancia sin noches ocupa la tarde de ese día', () => {
    expect(tramoEnVentana(reserva('a', 'p', '2026-12-02', '2026-12-02'), inicio, 14))
      .toEqual({ desde: 3, hasta: 4, cortaInicio: false, cortaFin: false })
  })
})

describe('carriles', () => {
  it('apila las que se cruzan y reutiliza el carril que se libera', () => {
    const { carril, total } = carriles([
      { desde: 0, hasta: 10 },
      { desde: 4, hasta: 8 },   // se cruza con la primera
      { desde: 10, hasta: 14 }, // empieza cuando la primera termina
    ])
    expect(carril).toEqual([0, 1, 0])
    expect(total).toBe(2)
  })

  it('sin barras hay un carril (la fila no desaparece)', () => {
    expect(carriles([])).toEqual({ carril: [], total: 1 })
  })
})

describe('resumenVentana', () => {
  const inicio = '2026-12-01'
  const n = 10 // 1 al 10 de diciembre

  it('cuenta noches dentro de la ventana, sin canceladas ni propiedades fuera del filtro', () => {
    const reservas = [
      reserva('a', 'p1', '2026-11-29', '2026-12-03'), // 2 noches dentro (1 y 2)
      reserva('b', 'p1', '2026-12-03', '2026-12-05'), // 2 noches
      reserva('c', 'p2', '2026-12-08', '2026-12-15'), // 3 noches dentro (8, 9, 10)
      reserva('x', 'p2', '2026-12-01', '2026-12-05', { estado: 'cancelada' }),
      reserva('y', 'p3', '2026-12-01', '2026-12-10'), // p3 no está a la vista
    ]
    const r = resumenVentana(['p1', 'p2'], reservas, inicio, n, '2026-12-04')
    expect(r.nochesOcupadas).toBe(7)
    expect(r.nochesPosibles).toBe(20)
    expect(r.ocupacionPct).toBe(35)
    expect(r.llegadas).toBe(2) // b y c (a entró antes)
    expect(r.salidas).toBe(2)  // a y b (c sale después)
    expect(r.libresHoy).toBe(1) // p1 ocupada hoy (b), p2 libre
  })

  it('una noche reclamada por dos reservas cuenta una vez', () => {
    const reservas = [
      reserva('a', 'p1', '2026-12-01', '2026-12-04'),
      reserva('b', 'p1', '2026-12-02', '2026-12-05'),
    ]
    expect(resumenVentana(['p1'], reservas, inicio, n, '2026-12-01').nochesOcupadas).toBe(4)
  })

  it('sin propiedades no hay porcentaje, y fuera de la ventana no hay «libres hoy»', () => {
    expect(resumenVentana([], [], inicio, n, '2026-12-01').ocupacionPct).toBeNull()
    expect(resumenVentana(['p1'], [], inicio, n, '2027-01-15').libresHoy).toBeNull()
  })
})

describe('contratos', () => {
  const inicio = '2026-12-01'

  it('sólo los arrendamientos ocupan', () => {
    const lista = [contrato('a', 'p', '2026-01-01', null), contrato('b', 'p', '2026-01-01', null, { tipo: 'administracion' })]
    expect(contratosDeOcupacion(lista).map(c => c.id)).toEqual(['a'])
  })

  it('ocupa días completos, con el día de fin incluido', () => {
    // 3 al 5 de diciembre: de la mañana del día 2 (4) al final del día 4 (10).
    expect(tramoContrato(contrato('a', 'p', '2026-12-03', '2026-12-05'), inicio, 14))
      .toEqual({ desde: 4, hasta: 10, cortaInicio: false, cortaFin: false })
  })

  it('uno de plazo indefinido sigue más allá de la ventana', () => {
    expect(tramoContrato(contrato('a', 'p', '2026-06-01', null), inicio, 14))
      .toEqual({ desde: 0, hasta: 28, cortaInicio: true, cortaFin: true })
  })

  it('uno finalizado sin fecha de fin termina el día en que se cerró', () => {
    const c = contrato('a', 'p', '2026-06-01', null, { estado: 'finalizado', updated_at: '2026-12-04T12:00:00' })
    expect(finDeContrato(c)).toBe('2026-12-04')
    expect(tramoContrato(c, inicio, 14)).toEqual({ desde: 0, hasta: 8, cortaInicio: true, cortaFin: false })
    // Sin fecha de cierre legible no se dibuja para siempre: queda en su inicio.
    expect(finDeContrato({ ...c, updated_at: '' })).toBe('2026-06-01')
  })

  it('fuera de la ventana, o con el fin antes del inicio, no se ve', () => {
    expect(tramoContrato(contrato('a', 'p', '2026-01-01', '2026-11-30'), inicio, 14)).toBeNull()
    expect(tramoContrato(contrato('b', 'p', '2026-12-20', null), inicio, 14)).toBeNull()
    expect(tramoContrato(contrato('c', 'p', '2026-12-05', '2026-12-03'), inicio, 14)).toBeNull()
  })

  it('el resumen suma sus días, cuenta los que vencen y la propiedad no está libre', () => {
    const contratos = [
      contrato('a', 'p2', '2026-06-01', '2026-12-04'),               // 4 días (1-4), vence en la ventana
      contrato('b', 'p2', '2026-12-08', null),                       // 3 días (8-10)
      contrato('x', 'p2', '2026-12-05', '2026-12-07', { estado: 'cancelado' }),
      contrato('adm', 'p1', '2026-01-01', null, { tipo: 'administracion' }),
    ]
    const reservas = [reserva('r', 'p1', '2026-12-02', '2026-12-04')] // 2 noches
    const r = resumenVentana(['p1', 'p2'], reservas, inicio, 10, '2026-12-03', contratos)
    expect(r.nochesOcupadas).toBe(9)
    expect(r.contratosQueVencen).toBe(1)
    expect(r.libresHoy).toBe(0)
  })
})
