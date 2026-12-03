import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { render, screen, fireEvent, cleanup, waitFor, within } from '@testing-library/react'
import type { AccesoDeUnidad } from '../../../../domain/portal/inquilinos'

// «Accesos de mi unidad»: el propietario elige qué ve cada persona (20261231001900).
const h = vi.hoisted(() => ({
  fetchAccesosDeUnidad: vi.fn(),
  registrarFamiliar: vi.fn(async () => ({ error: null as string | null })),
  quitarFamiliar: vi.fn(async () => ({ error: null })),
  actualizarAccesos: vi.fn(async () => ({ accesos: [], familiaresAjustados: 0, error: null as string | null })),
  notify: vi.fn(),
}))

vi.mock('../../../../lib/supabase', () => ({ supabase: { from: () => ({}) }, db: { from: () => ({}) } }))
vi.mock('../../../shared/Dialog', () => ({ notify: h.notify, confirm: vi.fn(async () => ({ isConfirmed: false })) }))
vi.mock('../../../../domain/portal/inquilinos', () => ({
  fetchAccesosDeUnidad: h.fetchAccesosDeUnidad,
  registrarFamiliar: h.registrarFamiliar,
  quitarFamiliar: h.quitarFamiliar,
  actualizarAccesos: h.actualizarAccesos,
}))

const { AccesosUnidadSection } = await import('../AccesosUnidadSection')
const { tabsForRol } = await import('../../../../lib/portalTabs')

const persona = (over: Partial<AccesoDeUnidad>): AccesoDeUnidad => ({
  id: 'ur1', cliente_id: 'cl1', tipo: 'familiar', nucleo_cliente_id: 'yo', activo: true, created_at: '2026-11-01',
  cliente_nombre: 'Ana', cliente_email: 'ana@prueba.test', cliente_telefono: null, tiene_cuenta: true, accesos: null,
  ...over,
})

function llenarAlta() {
  const dialogo = screen.getByRole('heading', { name: /Dar acceso a mi familia|Agregar familiar del inquilino/ }).closest('div')!.parentElement!
  const campos = within(dialogo).getAllByRole('textbox')
  fireEvent.change(campos[0], { target: { value: 'Luis Pérez' } })
  fireEvent.change(campos[1], { target: { value: 'luis@prueba.test' } })
  fireEvent.change(campos[2], { target: { value: '1234' } })
  fireEvent.change(dialogo.querySelector('input[type="date"]')!, { target: { value: '1990-01-01' } })
  return dialogo
}

beforeEach(() => { Object.values(h).forEach(m => m.mockClear()) })
afterEach(cleanup)

describe('AccesosUnidadSection — qué ve cada persona', () => {
  it('al dar acceso a su familia propone todo lo operativo y deja el estado STR para marcarlo', async () => {
    h.fetchAccesosDeUnidad.mockResolvedValue({ data: [], error: null })
    render(<AccesosUnidadSection unidadId="u1" tabsDelPropietario={tabsForRol('propietario')} tieneStr />)
    fireEvent.click(await screen.findByRole('button', { name: /Dar acceso a mi familia/ }))

    expect((screen.getByRole('checkbox', { name: /Mantenimiento/ }) as HTMLInputElement).checked).toBe(true)
    const str = screen.getByRole('checkbox', { name: /Estado mensual STR/ }) as HTMLInputElement
    expect(str.checked).toBe(false)

    const dialogo = llenarAlta()
    fireEvent.click(str)
    fireEvent.click(screen.getByRole('checkbox', { name: /Mi Cuenta/ }))
    fireEvent.click(within(dialogo).getByRole('button', { name: 'Dar acceso' }))

    await waitFor(() => expect(h.registrarFamiliar).toHaveBeenCalledTimes(1))
    const enviado = (h.registrarFamiliar.mock.calls[0] as unknown as [{ accesos: string[] }])[0]
    expect(enviado.accesos).toContain('str')
    expect(enviado.accesos).not.toContain('cuenta')
    expect(enviado.accesos).toContain('tickets')
  })

  it('sólo ofrece lo que el propietario ve en la unidad', async () => {
    h.fetchAccesosDeUnidad.mockResolvedValue({ data: [], error: null })
    const sinPaquetes = tabsForRol('propietario').filter(t => t !== 'paquetes')
    render(<AccesosUnidadSection unidadId="u1" tabsDelPropietario={sinPaquetes} />)
    fireEvent.click(await screen.findByRole('button', { name: /Dar acceso a mi familia/ }))
    expect(screen.queryByRole('checkbox', { name: /Paquetería/ })).toBeNull()
    expect(screen.queryByRole('checkbox', { name: /Estado mensual STR/ })).toBeNull()
  })

  it('con inquilino, la familia nueva es del inquilino: sin STR y sólo lo que él ve', async () => {
    h.fetchAccesosDeUnidad.mockResolvedValue({
      data: [persona({ id: 'ur0', cliente_id: 'inq', tipo: 'arrendatario', nucleo_cliente_id: null, cliente_nombre: 'Inquilino T', accesos: ['tickets', 'visitantes'] })],
      error: null,
    })
    render(<AccesosUnidadSection unidadId="u1" tabsDelPropietario={tabsForRol('propietario')} tieneStr />)
    fireEvent.click(await screen.findByRole('button', { name: /Agregar familiar del inquilino/ }))
    const opciones = screen.getAllByRole('checkbox').map(c => c.closest('label')!.textContent)
    expect(opciones).toHaveLength(2)
    expect(opciones.join(' ')).toMatch(/Mantenimiento.*Visitantes/)
  })

  it('cada persona muestra lo que ve y se puede cambiar con «Accesos»', async () => {
    h.fetchAccesosDeUnidad.mockResolvedValue({
      data: [persona({ accesos: ['tickets'] })],
      error: null,
    })
    render(<AccesosUnidadSection unidadId="u1" tabsDelPropietario={tabsForRol('propietario')} tieneStr />)
    expect(await screen.findByText(/Ve: 1 de 10 secciones/)).toBeTruthy()

    fireEvent.click(screen.getByRole('button', { name: /Accesos$/ }))
    const modal = screen.getByRole('dialog', { name: 'Accesos de Ana' })
    fireEvent.click(within(modal).getByRole('checkbox', { name: /Estado mensual STR/ }))
    fireEvent.click(within(modal).getByRole('button', { name: 'Guardar accesos' }))

    await waitFor(() => expect(h.actualizarAccesos).toHaveBeenCalledWith('u1', 'cl1', ['tickets', 'str']))
  })

  it('con la unidad rentada, su familia se sigue listando «en pausa» y puede cambiar lo que verá al volver', async () => {
    h.fetchAccesosDeUnidad.mockResolvedValue({
      data: [
        persona({ id: 'ur0', cliente_id: 'inq', tipo: 'arrendatario', nucleo_cliente_id: null, cliente_nombre: 'Inquilino T', accesos: ['tickets'] }),
        persona({ activo: false, suspendido_por_renta: true, accesos: ['reservas'] }),
        persona({ id: 'ur2', cliente_id: 'cl2', activo: false, suspendido_por_renta: false, cliente_nombre: 'Baja vieja' }),
      ],
      error: null,
    })
    render(<AccesosUnidadSection unidadId="u1" tabsDelPropietario={tabsForRol('propietario')} tieneStr />)
    expect(await screen.findByText('⏸ En pausa · unidad rentada')).toBeTruthy()
    expect(screen.getByText(/Tu familia \(1 persona\) está en pausa hasta que termine la renta/)).toBeTruthy()
    expect(screen.getByText(/Recupera su acceso solo, con lo que ve hoy, cuando termine la renta/)).toBeTruthy()
    // Inactivo por otra razón: no se lista.
    expect(screen.queryByText(/Baja vieja/)).toBeNull()

    // Es de SU familia: se le ofrece lo de la familia (con STR), no el tope del inquilino.
    const botones = screen.getAllByRole('button', { name: /Accesos$/ })
    fireEvent.click(botones[botones.length - 1])
    const modal = screen.getByRole('dialog', { name: 'Accesos de Ana' })
    expect(within(modal).getByText(/esto es lo que verá cuando termine la renta/)).toBeTruthy()
    fireEvent.click(within(modal).getByRole('checkbox', { name: /Estado mensual STR/ }))
    fireEvent.click(within(modal).getByRole('button', { name: 'Guardar accesos' }))
    await waitFor(() => expect(h.actualizarAccesos).toHaveBeenCalledWith('u1', 'cl1', ['reservas', 'str']))
  })

  it('el error del servidor se muestra sin el prefijo técnico', async () => {
    h.fetchAccesosDeUnidad.mockResolvedValue({ data: [persona({ accesos: null })], error: null })
    h.actualizarAccesos.mockResolvedValueOnce({ accesos: [], familiaresAjustados: 0, error: 'PORTAL_ACCESO_FUERA_DEL_INQUILINO: la familia del inquilino sólo puede ver lo que ve el inquilino.' })
    render(<AccesosUnidadSection unidadId="u1" />)
    expect(await screen.findByText(/\(por defecto\)/)).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: /Accesos$/ }))
    fireEvent.click(screen.getByRole('button', { name: 'Guardar accesos' }))
    await waitFor(() => expect(h.notify).toHaveBeenCalledWith(expect.objectContaining({
      variant: 'error', text: 'la familia del inquilino sólo puede ver lo que ve el inquilino.',
    })))
  })
})
