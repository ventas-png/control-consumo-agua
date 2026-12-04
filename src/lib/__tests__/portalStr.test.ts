import { describe, it, expect } from 'vitest'
import {
  calcularEstadoStr, leerEstadoStr, mensajeErrorStr, mesesConsultables, monedasDelEstado, propiedadDelEstado,
} from '../portalStr'
import { contenidoEstadoMensual } from '../../components/rentas/finanzas/estadoMensualPdf'

// El estado mensual STR del portal pasa por el mismo cálculo que Finanzas
// (resumenMes) y el mismo contenido del PDF. Los datos imitan los de la suite
// SQL supabase/tests/portal_accesos_str (Apto 1A, noviembre de 2026).

const reserva = (id: string, entrada: string, salida: string, monto: number | string, estado = 'confirmada') => ({
  id, unidad_id: 'u1', huesped_nombre: `Huésped ${id}`, huesped_pais: null, codigo_confirmacion: `HM-${id}`,
  fecha_entrada: entrada, fecha_salida: salida, num_adultos: 2, num_ninos: '1', num_bebes: 0,
  mascotas: false, plataforma: 'airbnb', monto_noche: null, monto_total: monto, estado,
})

function crudo(conPropiedad = true): Record<string, unknown> {
  return {
    mes: '2026-11',
    unidad: { id: 'u1', nombre: 'Apto 1A' },
    proyecto: 'Torre Norte',
    empresa: 'Administra S.A.',
    propiedad: conPropiedad ? {
      id: 'p1', company_id: 'c1', project_id: 'pr1', unidad_id: 'u1', nombre: 'Apto 1A', codigo: 'A1A',
      tipo_renta: 'corto_plazo', estado: 'activa', propietario_nombre: 'Propietaria P', comision_pct: '10',
    } : null,
    reservas: [
      reserva('r20', '2026-10-29', '2026-11-02', 200),         // viene de octubre: 1 noche, sin dinero del mes
      reserva('r1', '2026-11-08', '2026-11-12', 380),          // con desglose (400)
      reserva('r21', '2026-11-20', '2026-11-25', '500.00'),    // sin desglose: suma su total
      reserva('r22', '2026-11-15', '2026-11-17', 180, 'cancelada'),
    ],
    liquidaciones: conPropiedad ? [
      { id: 'l1', propiedad_id: 'p1', reserva_id: null, reserva_str_id: 'r1', importes: { k1: '400' }, moneda: 'USD',
        cancelacion_tipo: null, cancelacion_ingreso: null, cancelacion_devuelto: null },
    ] : [],
    conceptos: conPropiedad ? [
      { id: 'k1', codigo: 'tarifa_habitacion', nombre: 'Tarifa de habitación', bloque: 'anfitrion', signo: 1, comisionable: true, orden: 1, activo: true },
    ] : [],
    gastos: conPropiedad ? [
      { id: 'g1', propiedad_id: 'p1', fecha: '2026-11-10', categoria: 'limpieza', descripcion: 'Limpieza profunda', monto: '50', moneda: 'USD', a_cargo_de: 'propietario' },
    ] : [],
    contratos: conPropiedad ? [
      { id: 'k', propiedad_id: 'p1', tipo: 'administracion', estado: 'vigente', fecha_inicio: '2026-11-01', fecha_fin: null,
        comision_tarifas: [{ desde: '2026-11-01', pct: '15' }], renta_mensual: '0', moneda: 'USD' },
    ] : [],
    primer_mes: '2026-10',
  }
}

describe('leerEstadoStr', () => {
  it('normaliza los numeric que llegan como texto', () => {
    const e = leerEstadoStr(crudo())!
    expect(e.reservas[2].monto_total).toBe(500)
    expect(e.reservas[0].num_ninos).toBe(1)
    expect(e.liquidaciones[0].importes).toEqual({ k1: 400 })
    expect(e.gastos[0].monto).toBe(50)
    expect(e.contratos[0].comision_tarifas).toEqual([{ desde: '2026-11-01', pct: 15 }])
  })

  it('rechaza lo que no es un estado (sin mes válido o sin unidad)', () => {
    expect(leerEstadoStr(null)).toBeNull()
    expect(leerEstadoStr({ ...crudo(), mes: '2026-13' })).toBeNull()
    expect(leerEstadoStr({ ...crudo(), unidad: null })).toBeNull()
  })

  it('listas ausentes se leen vacías', () => {
    const e = leerEstadoStr({ mes: '2026-11', unidad: { id: 'u1', nombre: 'X' } })!
    expect(e.reservas).toEqual([])
    expect(e.propiedad).toBeNull()
    expect(e.primer_mes).toBeNull()
  })
})

describe('calcularEstadoStr con la unidad en Manejo de Rentas', () => {
  const e = leerEstadoStr(crudo())!
  const c = calcularEstadoStr(e, 'USD')

  it('usa la comisión del contrato de administración, el desglose y los gastos del propietario', () => {
    expect(c.enRentas).toBe(true)
    expect(c.resumen.estadias).toBe(2)
    expect(c.resumen.acreditado).toBe(900)      // 400 del desglose + 500 sin desglose
    expect(c.resumen.comisionPct).toBe(15)
    expect(c.resumen.comision).toBe(135)
    expect(c.resumen.gastosPropietario).toBe(50)
    // La comisión calculada no se resta sola: cuenta cuando la administradora la registra como gasto.
    expect(c.resumen.pagoPropietario).toBe(850)
    expect(c.resumen.reservasSinDesglose).toBe(1)
    expect(c.resumen.cancelaciones).toBe(1)
  })

  it('la ocupación cuenta las noches dentro del mes, también las de la reserva que viene de octubre', () => {
    expect(c.resumen.nochesOcupadas).toBe(1 + 4 + 5)
    expect(c.resumen.ocupacionPct).toBe(33)
  })

  it('las reservas del PDF son las que entran en el mes, no canceladas, en orden', () => {
    expect(c.reservasDelMes.map(r => r.id)).toEqual(['r1', 'r21'])
    expect(c.gastosDelMes.map(g => g.id)).toEqual(['g1'])
  })

  it('el contenido es el mismo del PDF que envía la administradora', () => {
    const doc = contenidoEstadoMensual({
      empresa: e.empresa, proyecto: e.proyecto, propiedad: c.propiedad, resumen: c.resumen,
      reservas: c.reservasDelMes, liquidaciones: c.liquidaciones, conceptos: c.conceptos, gastos: c.gastosDelMes, moneda: 'USD',
    })
    expect(doc.kpis.map(k => k.etiqueta)).toEqual(['Ocupación', 'Estadías', 'Acreditación del mes', 'Acreditación a recibir en cuenta'])
    expect(doc.kpis[3].nota).toBe('Propietaria P')
    expect(doc.reservas.filas).toHaveLength(2)
    expect(doc.gastos).toHaveLength(1)
    expect(doc.archivo).toBe('estado_apto_1a_2026-11.pdf')
  })
})

describe('calcularEstadoStr sin la unidad en Manejo de Rentas', () => {
  const e = leerEstadoStr(crudo(false))!

  it('suma el total de cada reserva, sin comisión ni gastos', () => {
    const c = calcularEstadoStr(e, 'USD', 'Propietaria P')
    expect(c.enRentas).toBe(false)
    expect(c.resumen.acreditado).toBe(380 + 500)
    expect(c.resumen.comision).toBe(0)
    expect(c.resumen.pagoPropietario).toBe(880)
    expect(c.propiedad.nombre).toBe('Apto 1A')
    expect(c.propiedad.unidad_id).toBe('u1')
    expect(c.propiedad.propietario_nombre).toBe('Propietaria P')
  })

  it('la propiedad del estado lleva el nombre de la unidad', () => {
    expect(propiedadDelEstado(e).id).toBe('unidad:u1')
    expect(propiedadDelEstado(e).comision_pct).toBeNull()
  })
})

describe('monedas y meses', () => {
  it('sin fichas de liquidación ni gastos, USD (como Finanzas)', () => {
    expect(monedasDelEstado(leerEstadoStr(crudo(false))!)).toEqual(['USD'])
  })

  it('la más usada primero', () => {
    const e = leerEstadoStr(crudo())!
    e.gastos.push({ ...e.gastos[0], id: 'g2', moneda: 'GTQ' }, { ...e.gastos[0], id: 'g3', moneda: 'GTQ' })
    expect(monedasDelEstado(e)).toEqual(['GTQ', 'USD'])
  })

  it('del mes actual hacia atrás hasta la primera reserva, con tope', () => {
    expect(mesesConsultables('2026-10', '2026-12')).toEqual(['2026-12', '2026-11', '2026-10'])
    expect(mesesConsultables(null, '2026-12')).toEqual(['2026-12'])
    expect(mesesConsultables('2027-02', '2026-12')).toEqual(['2026-12'])
    expect(mesesConsultables('2020-01', '2026-12', 4)).toEqual(['2026-12', '2026-11', '2026-10', '2026-09'])
  })

  it('traduce los errores de la RPC', () => {
    expect(mensajeErrorStr('STR_NO_DISPONIBLE: la unidad no está en renta de corto plazo.')).toBe('La unidad ya no está en renta de corto plazo.')
    expect(mensajeErrorStr('STR_MES_INVALIDO: el mes va como AAAA-MM.')).toBe('el mes va como AAAA-MM.')
  })
})

describe('los adicionales y reclamos cobrados (20261231002601)', () => {
  const cargo = (id: string, extra: Record<string, unknown>) => ({
    id, propiedad_id: 'p1', reserva_id: null, reserva_str_id: 'r21', tipo: 'adicional', categoria: 'limpieza',
    descripcion: `Cargo ${id}`, fecha: '2026-11-21', monto: '40', moneda: 'USD', estado: 'cobrado',
    cobrado_en: '2026-11-22', monto_cobrado: '40', monto_reconocido: null, justificacion: null, comisionable: true,
    reserva: { huesped_nombre: 'Huésped r21', codigo_confirmacion: 'HM-r21', fecha_entrada: '2026-11-20', fecha_salida: '2026-11-25' },
    ...extra,
  })
  const conCargos = () => ({
    ...crudo(),
    cargos: [
      cargo('a1', {}),
      cargo('c1', { tipo: 'reclamo', categoria: 'danio', reserva_str_id: 'r1', monto: '100', monto_reconocido: '60',
        justificacion: 'La plataforma pagó el 60 %', monto_cobrado: '60', cobrado_en: '2026-11-28', comisionable: false,
        reserva: null }),
    ],
  })

  it('se leen con sus montos como número; sin la clave, lista vacía', () => {
    const e = leerEstadoStr(conCargos())!
    expect(e.cargos.map(c => [c.monto, c.monto_cobrado, c.monto_reconocido])).toEqual([[40, 40, null], [100, 60, 60]])
    expect(leerEstadoStr(crudo())!.cargos).toEqual([])
  })

  it('suman al estado como en Finanzas: el adicional con comisión, el reclamo sin ella', () => {
    const c = calcularEstadoStr(leerEstadoStr(conCargos())!, 'USD')
    expect(c.resumen.adicionalesCobrados).toBe(40)
    expect(c.resumen.reclamosCobrados).toBe(60)
    expect(c.resumen.acreditado).toBe(900 + 40 + 60)
    expect(c.resumen.comision).toBe(135 + 6)          // 15 % de los 40 del adicional
    // La comisión no se descuenta sola (20261231002600_rentas_gastos_comision): queda por
    // registrar como gasto; lo que recibe el propietario es lo acreditado menos sus gastos.
    expect(c.resumen.comisionPorRegistrar).toBe(135 + 6)
    expect(c.resumen.pagoPropietario).toBe(850 + 40 + 60)
    expect(c.cargosDelMes.map(x => x.cargo.id)).toEqual(['a1', 'c1'])
  })

  it('el PDF y el portal los listan, con lo reconocido y su justificación', () => {
    const e = leerEstadoStr(conCargos())!
    const c = calcularEstadoStr(e, 'USD')
    const doc = contenidoEstadoMensual({
      empresa: e.empresa, proyecto: e.proyecto, propiedad: c.propiedad, resumen: c.resumen,
      reservas: c.reservasDelMes, liquidaciones: c.liquidaciones, conceptos: c.conceptos, gastos: c.gastosDelMes,
      cargos: c.cargosDelMes, moneda: 'USD',
    })
    expect(doc.cargos).toHaveLength(2)
    expect(doc.cargos[0][3]).toContain('HM-r21')
    expect(doc.cargos[1][2]).toContain('La plataforma pagó el 60 %')
    expect(doc.cargos[1][3]).toBe('—')
    expect(doc.ingresos.filas.map(f => f.nombre)).toEqual(expect.arrayContaining(['Adicionales cobrados', 'Reclamos cobrados (daños y faltantes)']))
  })

  it('su moneda cuenta para elegir moneda', () => {
    const e = leerEstadoStr(crudo(false))!
    e.cargos.push(leerEstadoStr({ ...crudo(), cargos: [cargo('q', { moneda: 'GTQ' })] })!.cargos[0])
    expect(monedasDelEstado(e)).toEqual(['GTQ'])
  })
})
