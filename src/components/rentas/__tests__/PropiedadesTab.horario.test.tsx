// Horario de check-in / check-out de una propiedad de corto plazo: se configura en
// la propiedad y viaja en su payload (la reserva nueva lo preselecciona).
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { render, screen, fireEvent, cleanup, waitFor, within } from '@testing-library/react'
import type { PropiedadRenta } from '../../../types'

const h = vi.hoisted(() => ({ crear: vi.fn(async (_p: unknown) => ({ id: 'n1' })), actualizar: vi.fn(async (_p: unknown) => undefined), notify: vi.fn() }))
vi.mock('../../../domain/rentas/mutations', () => ({
  usePropiedadesRentaMutations: () => ({
    crear: { isPending: false, mutateAsync: h.crear },
    actualizar: { isPending: false, mutateAsync: h.actualizar },
    eliminar: { isPending: false, mutateAsync: vi.fn() },
  }),
}))
vi.mock('../../shared/Dialog', () => ({ notify: h.notify, confirm: vi.fn(async () => ({ isConfirmed: true })) }))

const { default: PropiedadesTab } = await import('../tabs/PropiedadesTab')

const propiedad = {
  id: 'p1', company_id: 'c1', project_id: null, unidad_id: null, nombre: 'Casa Lago', codigo: null, tipo_renta: 'corto_plazo', tipo_detalle: null,
  estado: 'activa', direccion: null, ciudad: null, propietario_nombre: null, propietario_telefono: null, propietario_email: null, habitaciones: null,
  banos: null, capacidad: null, area_m2: null, tarifa_base: null, comision_pct: null, notas: null, created_at: '', updated_at: '',
  hora_check_in: '15:00:00', hora_check_out: '11:00:00',
} as PropiedadRenta
const montar = (lista: PropiedadRenta[] = []) => render(
  <PropiedadesTab propiedades={lista} reservas={[]} contratos={[]} inventario={[]} proyectos={[]} unidades={[]} companyId="c1" moneda="Q"
    hoy="2026-12-01" permisos={{ ver: true, crear: true, editar: true, eliminar: true }} cargando={false} />,
)
const hora = (d: HTMLElement, etiqueta: string, parte: 'hora' | 'minutos' | 'a. m. o p. m.') =>
  within(d).getByRole('combobox', { name: `${etiqueta}: ${parte}` }) as HTMLSelectElement

beforeEach(() => { vi.clearAllMocks() })
afterEach(cleanup)

describe('Propiedades · horario de check-in y check-out', () => {
  it('una propiedad nueva de corto plazo guarda el horario elegido', async () => {
    montar()
    fireEvent.click(screen.getAllByRole('button', { name: '+ Nueva propiedad' })[0])
    const d = screen.getByRole('dialog')
    fireEvent.change(within(d).getByLabelText('Nombre *'), { target: { value: 'Apto 9' } })
    fireEvent.change(hora(d, 'Hora de check-in', 'hora'), { target: { value: '3' } })
    fireEvent.change(hora(d, 'Hora de check-out', 'hora'), { target: { value: '11' } })
    fireEvent.change(hora(d, 'Hora de check-out', 'a. m. o p. m.'), { target: { value: 'am' } })
    fireEvent.click(within(d).getByRole('button', { name: 'Guardar' }))
    await waitFor(() => expect(h.crear).toHaveBeenCalledTimes(1))
    expect(h.crear).toHaveBeenCalledWith(expect.objectContaining({ nombre: 'Apto 9', hora_check_in: '15:00', hora_check_out: '11:00' }))
  })

  it('editar carga el horario guardado; sin horario se manda vacío', async () => {
    montar([propiedad])
    fireEvent.click(screen.getByRole('button', { name: /Editar/ }))
    const d = screen.getByRole('dialog')
    expect([hora(d, 'Hora de check-in', 'hora').value, hora(d, 'Hora de check-in', 'a. m. o p. m.').value]).toEqual(['3', 'pm'])
    fireEvent.change(hora(d, 'Hora de check-in', 'hora'), { target: { value: '' } })
    fireEvent.click(within(d).getByRole('button', { name: 'Guardar' }))
    await waitFor(() => expect(h.actualizar).toHaveBeenCalledTimes(1))
    expect(h.actualizar).toHaveBeenCalledWith({ id: 'p1', patch: expect.objectContaining({ hora_check_in: null, hora_check_out: '11:00' }) })
  })

  it('sólo se ofrece en corto plazo', () => {
    montar()
    fireEvent.click(screen.getAllByRole('button', { name: '+ Nueva propiedad' })[0])
    const d = screen.getByRole('dialog')
    fireEvent.change(within(d).getByLabelText('Tipo de renta *'), { target: { value: 'largo_plazo' } })
    expect(within(d).queryByText('Hora de check-in')).toBeNull()
  })
})
