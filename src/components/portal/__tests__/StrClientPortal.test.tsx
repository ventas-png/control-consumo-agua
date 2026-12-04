// Portal STR (20261231001900): el propietario ve el estado mensual de su unidad
// en renta corta, con el mismo contenido del PDF de la administradora.
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { render, screen, cleanup, fireEvent, waitFor } from '@testing-library/react'
import type { UserSession } from '../../../types'

const h = vi.hoisted(() => ({
  fetchPortalUnidadesResidente: vi.fn(),
  fetchEstadoStrMes: vi.fn(),
}))

vi.mock('../../../lib/supabase', () => ({ supabase: { from: () => ({}) }, db: { from: () => ({}) } }))
vi.mock('../../../domain/portal/queries', () => ({ fetchPortalUnidadesResidente: h.fetchPortalUnidadesResidente }))
vi.mock('../../../domain/portal/estadoStr', () => ({ fetchEstadoStrMes: h.fetchEstadoStrMes }))
vi.mock('../../perfil/EliminarCuenta', () => ({ EliminarCuenta: () => null }))
vi.mock('../../shared/BrandLogo', () => ({ BrandLogo: () => null }))
vi.mock('../../../lib/format', async (orig) => ({ ...(await orig<typeof import('../../../lib/format')>()), hoyLocalISO: () => '2026-11-20' }))

const { StrClientPortal } = await import('../StrClientPortal')
const { leerEstadoStr } = await import('../../../lib/portalStr')

const yo = { user_id: 'u', email: 'p@prueba.test', name: 'Propietaria P', role: 'cliente', login_time: '', expires_at: '' } as UserSession

const estado = (mes: string) => leerEstadoStr({
  mes, unidad: { id: 'u1', nombre: 'Apto 1A' }, proyecto: 'Torre Norte', empresa: 'Administra S.A.', propiedad: null,
  reservas: [{
    id: 'r1', unidad_id: 'u1', huesped_nombre: 'Huésped Uno', huesped_pais: null, codigo_confirmacion: 'HM-1',
    fecha_entrada: `${mes}-08`, fecha_salida: `${mes}-12`, num_adultos: 2, num_ninos: 0, num_bebes: 0,
    mascotas: false, plataforma: 'airbnb', monto_noche: null, monto_total: 400, estado: 'confirmada',
  }],
  liquidaciones: [], conceptos: [], gastos: [], contratos: [], primer_mes: '2026-09',
})

beforeEach(() => {
  Object.values(h).forEach(m => m.mockReset())
  h.fetchPortalUnidadesResidente.mockResolvedValue([
    { id: 'u1', nombre: 'Apto 1A', rol: 'propietario', servicio_str: true },
    { id: 'u2', nombre: 'Apto 2B', rol: 'propietario', servicio_str: false },
  ])
  h.fetchEstadoStrMes.mockImplementation(async (_u: string, mes: string) => ({ data: estado(mes), error: null }))
})
afterEach(cleanup)

describe('StrClientPortal', () => {
  it('muestra el estado del mes actual de la unidad en renta corta (y sólo de esa)', async () => {
    render(<StrClientPortal currentUser={yo} onLogout={() => {}} />)
    expect((await screen.findAllByText('Acreditación a recibir en cuenta')).length).toBe(2)
    expect(h.fetchEstadoStrMes).toHaveBeenCalledWith('u1', '2026-11')
    expect(screen.getByText('HM-1 · Huésped Uno')).toBeTruthy()
    // Sin selector de unidades: la otra no está en STR.
    expect(screen.queryByRole('combobox', { name: 'Unidad' })).toBeNull()
    // Sin propiedad en Rentas, lo avisa.
    expect(screen.getByText(/aún no lleva esta unidad en Manejo de Rentas/)).toBeTruthy()
    // La nota del mosaico «a recibir» es el propietario.
    expect(screen.getAllByText('Propietaria P').length).toBeGreaterThan(0)
  })

  it('navega a meses anteriores hasta el de la primera reserva', async () => {
    render(<StrClientPortal currentUser={yo} onLogout={() => {}} />)
    await screen.findAllByText('Acreditación a recibir en cuenta')
    const mes = screen.getByRole('combobox', { name: 'Mes' }) as HTMLSelectElement
    expect([...mes.options].map(o => o.value)).toEqual(['2026-11', '2026-10', '2026-09'])
    expect((screen.getByRole('button', { name: 'Mes siguiente' }) as HTMLButtonElement).disabled).toBe(true)
    fireEvent.click(screen.getByRole('button', { name: 'Mes anterior' }))
    await waitFor(() => expect(h.fetchEstadoStrMes).toHaveBeenLastCalledWith('u1', '2026-10'))
  })

  it('muestra el error del servidor en palabras', async () => {
    h.fetchEstadoStrMes.mockResolvedValue({ data: null, error: 'STR_NO_DISPONIBLE: la unidad no está en renta de corto plazo.' })
    render(<StrClientPortal currentUser={yo} onLogout={() => {}} />)
    expect((await screen.findByRole('alert')).textContent).toBe('La unidad ya no está en renta de corto plazo.')
  })

  it('lista los adicionales y reclamos cobrados del mes, con lo reconocido', async () => {
    h.fetchEstadoStrMes.mockImplementation(async (_u: string, mes: string) => ({
      data: leerEstadoStr({
        ...estado(mes),
        propiedad: { id: 'p1', company_id: 'c1', project_id: null, unidad_id: 'u1', nombre: 'Apto 1A', codigo: null,
          tipo_renta: 'corto_plazo', estado: 'activa', propietario_nombre: 'Propietaria P', comision_pct: 10 },
        cargos: [{
          id: 'c1', propiedad_id: 'p1', reserva_id: null, reserva_str_id: 'r1', tipo: 'reclamo', categoria: 'danio',
          descripcion: 'Mesa rota', fecha: `${mes}-10`, monto: 100, moneda: 'USD', estado: 'cobrado',
          cobrado_en: `${mes}-15`, monto_cobrado: 60, monto_reconocido: 60, justificacion: 'Pagó el 60 %', comisionable: false,
          reserva: { huesped_nombre: 'Huésped Uno', codigo_confirmacion: 'HM-1', fecha_entrada: `${mes}-08`, fecha_salida: `${mes}-12` },
        }],
      }),
      error: null,
    }))
    render(<StrClientPortal currentUser={yo} onLogout={() => {}} />)
    expect(await screen.findByText('Adicionales y reclamos cobrados')).toBeTruthy()
    expect(screen.getByText(/Mesa rota[\s\S]*reconocido[\s\S]*Pagó el 60 %/)).toBeTruthy()
    expect(screen.getByText('Reclamos cobrados (daños y faltantes)')).toBeTruthy()
  })

  it('sin unidades en STR lo dice', async () => {
    h.fetchPortalUnidadesResidente.mockResolvedValue([{ id: 'u2', nombre: 'Apto 2B', servicio_str: false }])
    render(<StrClientPortal currentUser={yo} onLogout={() => {}} />)
    expect(await screen.findByText('Sin unidades en renta de corto plazo')).toBeTruthy()
    expect(h.fetchEstadoStrMes).not.toHaveBeenCalled()
  })
})
