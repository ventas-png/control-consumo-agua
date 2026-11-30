import { describe, it, expect } from 'vitest'
import type { PropiedadRenta } from '../../../types'
import { gruposDePropiedades } from '../logica'

const p = (id: string, nombre: string, project_id: string | null) => ({ id, nombre, project_id }) as PropiedadRenta
const PROYECTOS = new Map([['sq', 'Edificio SQ'], ['b21', '21B+'], ['vh', 'Vista Hermosa']])

describe('gruposDePropiedades', () => {
  it('agrupa por condominio, ordena grupos y propiedades con orden natural, independientes al final', () => {
    const grupos = gruposDePropiedades([
      p('1', 'Apto 1A', 'sq'), p('2', 'Casa Lago', null), p('3', 'Apto. 3C', 'b21'), p('4', 'Apto 10', 'sq'),
      p('5', 'Apto 2', 'sq'), p('6', 'Apto 1A', 'b21'), p('7', 'Bodega', null),
    ], PROYECTOS)
    expect(grupos.map(g => g.etiqueta)).toEqual(['21B+', 'Edificio SQ', 'Independientes'])
    expect(grupos.map(g => g.propiedades.map(x => x.id))).toEqual([['6', '3'], ['1', '5', '4'], ['7', '2']])
    expect(grupos[2].projectId).toBeNull()
  })
  it('la puntuación no cuenta para el orden: «Apto. 2A» antes que «Apto 5B»', () => {
    const [g] = gruposDePropiedades([p('1', 'Apto 5B', 'b21'), p('2', 'Apto. 3C', 'b21'), p('3', 'Apto. 2A', 'b21')], PROYECTOS)
    expect(g.propiedades.map(x => x.nombre)).toEqual(['Apto. 2A', 'Apto. 3C', 'Apto 5B'])
  })
  it('un proyecto sin nombre conocido queda como «Condominio»; sin propiedades no hay grupos', () => {
    expect(gruposDePropiedades([p('1', 'Apto 1', 'zz')], PROYECTOS)[0]).toMatchObject({ projectId: 'zz', etiqueta: 'Condominio' })
    expect(gruposDePropiedades([], PROYECTOS)).toEqual([])
  })
})
