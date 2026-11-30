import { describe, it, expect, beforeEach } from 'vitest'
import {
  VIDA_MEDIA_DIAS, fusionarUso, leerUso, ordenarPorUso, puntajeActual, registrarUso, sumarUso,
} from '../usoSecciones'

const DIA = 24 * 60 * 60 * 1000
const T0 = 1_800_000_000_000

describe('usoSecciones', () => {
  beforeEach(() => window.localStorage.clear())

  it('ordena del más usado al menos usado', () => {
    let m = {}
    m = sumarUso(m, 'cuotas', T0)
    m = sumarUso(m, 'visitantes', T0)
    m = sumarUso(m, 'visitantes', T0)
    expect(ordenarPorUso(['amenidades', 'cuotas', 'visitantes'], m, T0))
      .toEqual(['visitantes', 'cuotas', 'amenidades'])
  })

  it('sin historial conserva el orden recibido', () => {
    expect(ordenarPorUso(['b', 'a', 'c'], {}, T0)).toEqual(['b', 'a', 'c'])
  })

  it('el puntaje se reduce a la mitad cada vida media', () => {
    const m = sumarUso({}, 'cuotas', T0)
    expect(puntajeActual(m.cuotas, T0 + VIDA_MEDIA_DIAS * DIA)).toBeCloseTo(0.5)
  })

  it('el hábito reciente le gana al antiguo', () => {
    let m = {}
    for (let i = 0; i < 5; i++) m = sumarUso(m, 'cuotas', T0)
    const hoy = T0 + 90 * DIA
    m = sumarUso(m, 'visitantes', hoy)
    expect(ordenarPorUso(['cuotas', 'visitantes'], m, hoy)).toEqual(['visitantes', 'cuotas'])
  })

  it('descarta las entradas que ya no pesan', () => {
    const m = sumarUso(sumarUso({}, 'cuotas', T0), 'visitantes', T0 + 365 * DIA)
    expect(Object.keys(m)).toEqual(['visitantes'])
  })

  it('persiste por clave y tolera datos corruptos', () => {
    registrarUso('k:u1', 'cuotas', T0)
    registrarUso('k:u1', 'cuotas', T0)
    expect(leerUso('k:u1').cuotas.p).toBe(2)
    expect(leerUso('k:u2')).toEqual({})
    window.localStorage.setItem('k:u3', '{"a":1,"b":{"p":"x","t":2}}')
    expect(leerUso('k:u3')).toEqual({})
    window.localStorage.setItem('k:u4', 'no-json')
    expect(leerUso('k:u4')).toEqual({})
  })

  it('al fusionar dos dispositivos gana la visita más reciente por pantalla', () => {
    const telefono = { cuotas: { p: 3, t: T0 + DIA }, visitantes: { p: 1, t: T0 } }
    const compu = { cuotas: { p: 2, t: T0 }, paqueteria: { p: 4, t: T0 }, vieja: { p: 1, t: T0 - 365 * DIA } }
    expect(fusionarUso(telefono, compu, T0 + DIA)).toEqual({
      cuotas: { p: 3, t: T0 + DIA }, visitantes: { p: 1, t: T0 }, paqueteria: { p: 4, t: T0 },
    })
  })
})
