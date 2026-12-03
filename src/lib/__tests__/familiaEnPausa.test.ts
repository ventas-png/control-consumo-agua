import { describe, it, expect } from 'vitest'
import { enPausaPorRenta, familiaDelPropietario, personas, type MiembroDeUnidad } from '../familiaEnPausa'

const PROP = 'cli-propietario'
const INQ = 'cli-inquilino'
const m = (cliente_id: string, tipo: string, activo: boolean, nucleo: string | null, pausa?: boolean): MiembroDeUnidad => ({
  cliente_id, tipo, activo, nucleo_cliente_id: nucleo, ...(pausa === undefined ? {} : { suspendido_por_renta: pausa }),
})

describe('familiaDelPropietario', () => {
  it('sin renta: cuenta a la familia con núcleo que tiene acceso', () => {
    expect(familiaDelPropietario([
      m('a', 'familiar', true, PROP, false),
      m('b', 'familiar', true, PROP, false),
      m('x', 'familiar', true, null, false),   // la asignó el personal: no se pausa
    ])).toEqual({ conAcceso: 2, enPausa: 0 })
  })

  it('con renta: la propia en pausa; la del inquilino no cuenta', () => {
    expect(familiaDelPropietario([
      m(INQ, 'arrendatario', true, null, false),
      m('a', 'familiar', false, PROP, true),
      m('b', 'familiar', false, PROP, true),
      m('i', 'familiar', true, INQ, false),
    ])).toEqual({ conAcceso: 0, enPausa: 2 })
  })

  it('un familiar inactivo por otra razón no está en pausa', () => {
    expect(familiaDelPropietario([m('a', 'familiar', false, PROP, false)])).toEqual({ conAcceso: 0, enPausa: 0 })
  })

  it('base sin la columna (front publicado antes que la migración): nadie en pausa', () => {
    expect(familiaDelPropietario([m('a', 'familiar', true, PROP)])).toEqual({ conAcceso: 1, enPausa: 0 })
    expect(enPausaPorRenta({})).toBe(false)
  })
})

describe('personas', () => {
  it('singular y plural', () => {
    expect(personas(1)).toBe('1 persona')
    expect(personas(3)).toBe('3 personas')
  })
})
