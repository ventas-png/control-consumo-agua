// Alta del inquilino desde Rentas (20261231001900): los datos salen de la
// solicitud aprobada y los accesos se proponen según quién paga cada servicio.
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { render, screen, cleanup, fireEvent, waitFor, within } from '@testing-library/react'
import type { SolicitudRentaUnidad } from '../../../../types'

const h = vi.hoisted(() => ({
  fetchAccesosDeUnidad: vi.fn(async () => ({ data: [] as unknown[], error: null })),
  registrarInquilino: vi.fn(async () => ({ error: null })),
  actualizarAccesos: vi.fn(async () => ({ accesos: [], familiaresAjustados: 1, error: null })),
  notify: vi.fn(),
}))

vi.mock('../../../../lib/supabase', () => ({ supabase: { from: () => ({}) }, db: { from: () => ({}) } }))
vi.mock('../../../../lib/storageUrls', () => ({
  useSignedUrl: (src: string | null) => (src ? `https://firmado.test/${src}` : null),
}))
vi.mock('../../../shared/Dialog', () => ({ notify: h.notify, confirm: vi.fn(async () => ({ isConfirmed: false })) }))
vi.mock('../../../../domain/condominios/tabMutations', () => ({
  createCondominioRow: vi.fn(async () => ({ error: null })),
  createCondominioRowReturning: vi.fn(async () => ({ error: null, data: null })),
  updateCondominioRow: vi.fn(async () => ({ error: null })),
  deleteCondominioRow: vi.fn(async () => ({ error: null })),
  deleteCondominioRowsByIds: vi.fn(async () => ({ error: null })),
}))
vi.mock('../../../../domain/condominios/tabQueries', () => ({
  fetchContratosByUnidad: vi.fn(async () => []),
  fetchReservasStrByUnidad: vi.fn(async () => []),
  fetchHuespedesByReservas: vi.fn(async () => []),
}))
vi.mock('../../../../domain/portal/inquilinos', () => ({
  fetchAccesosDeUnidad: h.fetchAccesosDeUnidad,
  registrarInquilino: h.registrarInquilino,
  quitarInquilino: vi.fn(),
  darDeBajaRenta: vi.fn(),
  actualizarAccesos: h.actualizarAccesos,
}))
vi.mock('../../../shared/ImageUploader', () => ({ ImageUploader: () => null }))
vi.mock('../../../../domain/portal/solicitudRenta', () => ({
  reservarSolicitudRenta: vi.fn(), enviarSolicitudRenta: vi.fn(), descartarSolicitudRenta: vi.fn(),
}))

const { PortalRentasTab } = await import('../PortalRentasTab')

function solicitud(over: Partial<SolicitudRentaUnidad> = {}): SolicitudRentaUnidad {
  return {
    id: 's1', company_id: 'c1', project_id: 'p1', unidad_id: 'u1', estado: 'aprobada',
    tipo_renta: 'arrendamiento', tipo_aprobado: 'arrendamiento', created_at: '2026-11-01',
    arrendatario_nombre: 'Inquilino T', arrendatario_email: 't@prueba.test',
    arrendatario_identificacion: 'DPI-23', arrendatario_telefono: '+502 1111-1111',
    resp_mantenimiento: 'propietario', resp_agua: 'inquilino', resp_electricidad: 'inquilino',
    resp_basura: 'propietario', resp_telefonia: 'inquilino', resp_internet: 'inquilino',
    ...over,
  }
}

const tab = (s: SolicitudRentaUnidad) => (
  <PortalRentasTab unidadId="u1" unidadNombre="Apto. 2B" proyectoId="p1" companyId="c1" solicitudRenta={s} onSolicitudChange={() => {}} />
)

beforeEach(() => { Object.values(h).forEach(m => m.mockClear()) })
afterEach(cleanup)

describe('PortalRentasTab — acceso del inquilino', () => {
  it('precarga los datos de la solicitud y no propone «Mi Cuenta» si el mantenimiento lo paga el propietario', async () => {
    render(tab(solicitud()))
    fireEvent.click(await screen.findByRole('button', { name: '+ Dar acceso' }))

    expect(screen.getByDisplayValue('Inquilino T')).toBeTruthy()
    expect(screen.getByDisplayValue('t@prueba.test')).toBeTruthy()
    expect(screen.getByDisplayValue('DPI-23')).toBeTruthy()
    const cuenta = screen.getByRole('checkbox', { name: /Mi Cuenta/ }) as HTMLInputElement
    expect(cuenta.checked).toBe(false)
    expect(screen.getByText('El mantenimiento lo pagas tú.')).toBeTruthy()
    expect((screen.getByRole('checkbox', { name: /Visitantes/ }) as HTMLInputElement).checked).toBe(true)
    expect(screen.queryByRole('checkbox', { name: /Estado mensual STR/ })).toBeNull()

    const modal = screen.getByRole('heading', { name: 'Dar acceso a mi inquilino' }).closest('div')!.parentElement!
    fireEvent.change(modal.querySelector('input[type="date"]')!, { target: { value: '1985-05-05' } })
    fireEvent.click(within(modal).getByRole('button', { name: 'Dar acceso' }))

    await waitFor(() => expect(h.registrarInquilino).toHaveBeenCalledTimes(1))
    const enviado = (h.registrarInquilino.mock.calls[0] as unknown as [{ nombre: string; cuiDui: string; accesos: string[] }])[0]
    expect(enviado.nombre).toBe('Inquilino T')
    expect(enviado.cuiDui).toBe('DPI-23')
    expect(enviado.accesos).not.toContain('cuenta')
    expect(enviado.accesos).toContain('tickets')
  })

  it('avisa que su familia queda en pausa mientras el inquilino tenga acceso', async () => {
    h.fetchAccesosDeUnidad.mockResolvedValueOnce({
      data: [
        { id: 'f1', cliente_id: 'f1', tipo: 'familiar', nucleo_cliente_id: 'yo', activo: true, suspendido_por_renta: false, accesos: null },
        { id: 'f2', cliente_id: 'f2', tipo: 'familiar', nucleo_cliente_id: 'yo', activo: true, suspendido_por_renta: false, accesos: null },
        { id: 'fx', cliente_id: 'fx', tipo: 'familiar', nucleo_cliente_id: null, activo: true, accesos: null },
      ],
      error: null,
    })
    render(tab(solicitud()))
    fireEvent.click(await screen.findByRole('button', { name: '+ Dar acceso' }))
    const aviso = screen.getByRole('note')
    expect(aviso.textContent).toMatch(/tu familia \(2 personas\)/)
    expect(aviso.textContent).toMatch(/queda en pausa/)
  })

  it('sin familia con acceso, no hay aviso de pausa', async () => {
    render(tab(solicitud()))
    fireEvent.click(await screen.findByRole('button', { name: '+ Dar acceso' }))
    expect(screen.queryByRole('note')).toBeNull()
  })

  it('si el mantenimiento lo paga el inquilino, propone «Mi Cuenta»', async () => {
    render(tab(solicitud({ resp_mantenimiento: 'inquilino' })))
    fireEvent.click(await screen.findByRole('button', { name: '+ Dar acceso' }))
    expect((screen.getByRole('checkbox', { name: /Mi Cuenta/ }) as HTMLInputElement).checked).toBe(true)
  })

  it('el inquilino registrado muestra lo que ve y se le puede cambiar', async () => {
    h.fetchAccesosDeUnidad.mockResolvedValueOnce({
      data: [
        { id: 'ur', cliente_id: 'inq', tipo: 'arrendatario', nucleo_cliente_id: null, activo: true, created_at: '2026-11-01',
          cliente_nombre: 'Inquilino T', cliente_email: null, cliente_telefono: null, tiene_cuenta: true, accesos: ['tickets', 'visitantes'] },
        { id: 'f', cliente_id: 'fam', tipo: 'familiar', nucleo_cliente_id: 'inq', activo: true, created_at: '2026-11-02',
          cliente_nombre: 'Familiar H', cliente_email: null, cliente_telefono: null, tiene_cuenta: false, accesos: null },
      ],
      error: null,
    })
    render(tab(solicitud()))
    expect(await screen.findByText(/Ve: 2 de 10 secciones/)).toBeTruthy()
    // La familia se lista en Mi Unidad, no aquí.
    expect(screen.queryByText('Familiar H')).toBeNull()

    fireEvent.click(screen.getByRole('button', { name: /Accesos$/ }))
    const modal = screen.getByRole('dialog', { name: 'Accesos de Inquilino T' })
    fireEvent.click(within(modal).getByRole('checkbox', { name: /Visitantes/ }))
    fireEvent.click(within(modal).getByRole('button', { name: 'Guardar accesos' }))
    await waitFor(() => expect(h.actualizarAccesos).toHaveBeenCalledWith('u1', 'inq', ['tickets']))
    await waitFor(() => expect(h.notify).toHaveBeenCalledWith(expect.objectContaining({
      title: 'Accesos actualizados', text: expect.stringContaining('1 familiar de su núcleo'),
    })))
  })
})
