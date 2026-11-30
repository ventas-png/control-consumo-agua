import type { ReactElement } from 'react'
import { describe, it, expect, afterEach } from 'vitest'
import { cleanup, render, screen, within } from '@testing-library/react'
import type { PropiedadRenta } from '../../../types'
import { OpcionesPropiedad } from '../OpcionesPropiedad'

const p = (id: string, nombre: string, project_id: string | null) => ({ id, nombre, project_id }) as PropiedadRenta
const proyectos = [{ id: 'sq', nombre: 'Edificio SQ' }, { id: 'b21', nombre: '21B+' }]
const montar = (propiedades: PropiedadRenta[], opcion?: (x: PropiedadRenta) => ReactElement) => render(
  <select aria-label="Propiedad"><option value="">Toda la cartera</option><OpcionesPropiedad propiedades={propiedades} proyectos={proyectos} opcion={opcion} /></select>,
)
afterEach(cleanup)

describe('OpcionesPropiedad', () => {
  it('con varios proyectos, cada propiedad queda bajo el encabezado de su condominio', () => {
    montar([p('1', 'Apto 1A', 'sq'), p('2', 'Apto 1A', 'b21'), p('3', 'Casa Lago', null)])
    const grupos = screen.getByLabelText('Propiedad').querySelectorAll('optgroup')
    expect([...grupos].map(g => g.label)).toEqual(['🏢 21B+', '🏢 Edificio SQ', '🏠 Independientes'])
    expect(within(grupos[0] as HTMLElement).getByRole('option').getAttribute('value')).toBe('2')
    expect(within(grupos[1] as HTMLElement).getByRole('option').getAttribute('value')).toBe('1')
  })
  it('si todas son del mismo grupo no agrega encabezados', () => {
    montar([p('1', 'Apto 2', 'sq'), p('2', 'Apto 10', 'sq')])
    const select = screen.getByLabelText('Propiedad')
    expect(select.querySelectorAll('optgroup')).toHaveLength(0)
    expect([...select.querySelectorAll('option')].map(o => o.textContent)).toEqual(['Toda la cartera', 'Apto 2', 'Apto 10'])
  })
  it('respeta la opción a medida (deshabilitada, con aviso)', () => {
    montar([p('1', 'Apto 1A', 'sq'), p('2', 'Casa', null)], x => <option key={x.id} value={x.id} disabled={x.id === '1'}>{x.nombre} — ocupada</option>)
    expect((screen.getByRole('option', { name: 'Apto 1A — ocupada' }) as HTMLOptionElement).disabled).toBe(true)
  })
})
