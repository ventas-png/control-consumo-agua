import { describe, it, expect } from 'vitest'
import type { ConceptoRenta, ContratoRenta, LiquidacionRenta, PropiedadRenta, ReservaUnificada } from '../../../types'
import { folioNota, limpiezaCobrada, lineaNota, lineasDeFormulario, propuestaNota, totalNota } from '../cobros'

const propiedad = (extra: Partial<PropiedadRenta> = {}) =>
  ({ id: 'p1', company_id: 'c1', nombre: 'Apto 5B', tipo_renta: 'corto_plazo', estado: 'activa', comision_pct: 20, tarifa_limpieza: 25, ...extra }) as PropiedadRenta
const reserva = (id: string, entrada: string, salida: string, extra: Partial<ReservaUnificada> = {}): ReservaUnificada => ({
  id, origen: 'rentas', propiedad_id: 'p1', huesped_nombre: `Huésped ${id}`, huesped_email: null, huesped_telefono: null,
  fecha_entrada: entrada, fecha_salida: salida, num_huespedes: 2, plataforma: 'airbnb', codigo_confirmacion: `HM${id}`,
  monto_noche: null, monto_total: 100, estado: 'completada', notas: null, politica_cancelacion: null, num_mascotas: 0, huesped_pais: null,
  fecha_reservacion: null, hora_llegada_estimada: null, hora_salida_estimada: null, num_adultos: 2, num_ninos: 0, num_bebes: 0,
  foto_url: null, foto_documento_url: null, ...extra,
})
const datos = (extra: Partial<Parameters<typeof propuestaNota>[0]> = {}) => ({
  propiedad: propiedad(), mes: '2026-12', moneda: 'USD', conceptos: [], liquidaciones: new Map(), contratos: [] as ContratoRenta[],
  reservas: [
    reserva('1', '2026-11-28', '2026-12-02'), reserva('2', '2026-12-10', '2026-12-12'),
    reserva('3', '2026-12-29', '2027-01-03'), reserva('4', '2026-12-20', '2026-12-22', { estado: 'cancelada' }),
  ],
  ...extra,
})

describe('propuesta de la nota de cobro', () => {
  it('comisión del mes (la de Finanzas) y una limpieza por cada salida del mes, sin las canceladas', () => {
    const l = propuestaNota(datos())
    // Entran en diciembre las reservas 2 y 3 (la 1 entró en noviembre; la 4 está cancelada): base 200, 20 %.
    expect(l[0]).toMatchObject({ tipo: 'comision', cantidad: 1, precio: 40, monto: 40 })
    expect(l[0].descripcion).toBe('Comisión de administración (20%) sobre USD 200.00')
    // Salen en diciembre la 1 (día 2) y la 2 (día 12); la 3 sale en enero.
    expect(l.slice(1)).toEqual([
      { tipo: 'limpieza', descripcion: 'Limpieza de salida · Huésped 1 · HM1', fecha: '2026-12-02', cantidad: 1, precio: 25, monto: 25 },
      { tipo: 'limpieza', descripcion: 'Limpieza de salida · Huésped 2 · HM2', fecha: '2026-12-12', cantidad: 1, precio: 25, monto: 25 },
    ])
    expect(totalNota(l)).toBe(90)
  })

  it('sin comisión no hay línea de comisión; sin precio de limpieza, la limpieza va en 0 para completarla', () => {
    const l = propuestaNota(datos({ propiedad: propiedad({ comision_pct: null, tarifa_limpieza: null }) }))
    expect(l.map(x => x.tipo)).toEqual(['limpieza', 'limpieza'])
    expect(l[0].precio).toBe(0)
  })

  it('la limpieza se sugiere con la tarifa de limpieza cobrada en la reserva; sin desglose, la de la propiedad', () => {
    const concepto = (id: string, bloque: 'huesped' | 'anfitrion', codigo: string, nombre: string) =>
      ({ id, company_id: 'c1', codigo, nombre, bloque, signo: 1, comisionable: bloque === 'anfitrion', orden: 0, activo: true, created_at: '', updated_at: '' }) as ConceptoRenta
    const conceptos = [
      concepto('h-limp', 'huesped', 'tarifa_limpieza', 'Tarifa de limpieza'),
      concepto('a-hab', 'anfitrion', 'tarifa_habitacion', 'Tarifa de la habitación'),
      concepto('a-limp', 'anfitrion', 'tarifa_limpieza', 'Tarifa de limpieza'),
    ]
    const liq = (reserva_id: string, importes: Record<string, number>, moneda = 'USD') =>
      ({ id: `l${reserva_id}`, company_id: 'c1', propiedad_id: 'p1', reserva_id, reserva_str_id: null, importes, moneda, created_at: '', updated_at: '' }) as LiquidacionRenta
    const liquidaciones = new Map([
      ['rentas:1', liq('1', { 'a-hab': 100, 'a-limp': 35, 'h-limp': 40 })], // la del anfitrión manda
      ['rentas:2', liq('2', { 'a-hab': 100, 'h-limp': 30.5 })],             // sólo la del huésped
    ])
    const l = propuestaNota(datos({ conceptos, liquidaciones }))
    expect(l.filter(x => x.tipo === 'limpieza').map(x => x.precio)).toEqual([35, 30.5])
    // Sin limpieza en el desglose, o en otra moneda, se usa el precio de la propiedad (25).
    expect(limpiezaCobrada({ id: '3', origen: 'rentas' }, conceptos, liquidaciones, 'USD')).toBeNull()
    const otra = new Map([['rentas:1', liq('1', { 'a-limp': 35 }, 'GTQ')]])
    expect(limpiezaCobrada({ id: '1', origen: 'rentas' }, conceptos, otra, 'USD')).toBeNull()
    expect(propuestaNota(datos({ conceptos, liquidaciones: otra })).filter(x => x.tipo === 'limpieza').map(x => x.precio)).toEqual([25, 25])
  })

  it('la comisión usa el contrato de administración por tramos', () => {
    const admin = { id: 'a1', company_id: 'c1', propiedad_id: 'p1', inquilino_nombre: 'Dueño', inquilino_identificacion: null, inquilino_telefono: null,
      inquilino_email: null, fecha_inicio: '2026-01-01', fecha_fin: null, renta_mensual: 0, deposito: null, moneda: 'USD', dia_pago: null,
      estado: 'vigente', notas: null, created_at: '', updated_at: '', tipo: 'administracion',
      comision_tarifas: [{ desde: '2026-01-01', pct: 10 }] } as ContratoRenta
    expect(propuestaNota(datos({ contratos: [admin] }))[0]).toMatchObject({ tipo: 'comision', monto: 20 })
  })
})

describe('líneas y total', () => {
  it('el monto se calcula en centavos: sin errores de coma flotante', () => {
    expect(lineaNota('servicio', 'x', 3, 0.1).monto).toBe(0.3)
    expect(lineaNota('servicio', 'x', 7, 19.99).monto).toBe(139.93)
    expect(totalNota([{ monto: 0.1 }, { monto: 0.2 }])).toBe(0.3)
  })

  it('formulario: valida descripción, cantidad entera > 0 y precio ≥ 0', () => {
    const fila = { tipo: 'servicio' as const, descripcion: 'Lavandería', fecha: '', cantidad: '2', precio: '15,50' }
    expect(lineasDeFormulario([fila])).toEqual({ lineas: [{ tipo: 'servicio', descripcion: 'Lavandería', fecha: null, cantidad: 2, precio: 15.5, monto: 31 }] })
    expect(lineasDeFormulario([{ ...fila, descripcion: ' ' }])).toHaveProperty('error')
    expect(lineasDeFormulario([{ ...fila, cantidad: '1.5' }])).toHaveProperty('error')
    expect(lineasDeFormulario([{ ...fila, cantidad: '0' }])).toHaveProperty('error')
    expect(lineasDeFormulario([{ ...fila, precio: '' }])).toHaveProperty('error')
    expect(lineasDeFormulario([{ ...fila, precio: '-1' }])).toHaveProperty('error')
  })

  it('folio', () => {
    expect(folioNota(7)).toBe('NC-0007')
    expect(folioNota(null)).toBe('Borrador')
  })
})
