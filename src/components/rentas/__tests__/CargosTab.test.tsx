// Adicionales y reclamos: lo que está en proceso de cobro, por reserva.
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { render, screen, fireEvent, cleanup, waitFor, within } from '@testing-library/react'
import type { CargoReservaRenta, LiquidacionRenta, PropiedadRenta, ReservaUnificada } from '../../../types'

const h = vi.hoisted(() => ({
  crear: vi.fn(async (_vars: unknown) => 'c-nuevo'),
  actualizar: vi.fn(async (_vars: unknown) => undefined),
  eliminar: vi.fn(async (_id: string) => undefined),
  notify: vi.fn(),
  confirm: vi.fn(async () => ({ isConfirmed: true })),
}))
vi.mock('../../../domain/rentas/mutations', () => ({
  useCargosReservaMutations: () => ({
    crear: { isPending: false, mutateAsync: h.crear },
    actualizar: { isPending: false, mutateAsync: h.actualizar },
    eliminar: { isPending: false, mutateAsync: h.eliminar },
  }),
}))
vi.mock('../../shared/Dialog', () => ({ notify: h.notify, confirm: h.confirm }))

const { default: CargosTab } = await import('../tabs/CargosTab')

const propiedades = [
  { id: 'p1', company_id: 'c1', nombre: 'Apto 5B', tipo_renta: 'corto_plazo', estado: 'activa', project_id: null, unidad_id: null },
  { id: 'p2', company_id: 'c1', nombre: 'Casa Mar', tipo_renta: 'corto_plazo', estado: 'activa', project_id: null, unidad_id: null },
] as PropiedadRenta[]
const reserva = (id: string, prop: string, entrada: string, salida: string): ReservaUnificada => ({
  id, origen: 'rentas', propiedad_id: prop, huesped_nombre: `Huésped ${id}`, huesped_email: null, huesped_telefono: null,
  fecha_entrada: entrada, fecha_salida: salida, num_huespedes: 2, plataforma: 'airbnb', codigo_confirmacion: `HM${id}`,
  monto_noche: null, monto_total: 100, estado: 'completada', notas: null, politica_cancelacion: null, num_mascotas: 0, huesped_pais: null,
  fecha_reservacion: null, hora_llegada_estimada: null, hora_salida_estimada: null, num_adultos: 2, num_ninos: 0, num_bebes: 0,
  foto_url: null, foto_documento_url: null,
})
const reservas = [reserva('1', 'p1', '2026-11-03', '2026-11-07'), reserva('2', 'p2', '2026-11-10', '2026-11-12')]
const liquidaciones = new Map<string, LiquidacionRenta>([
  ['rentas:2', { id: 'l2', company_id: 'c1', propiedad_id: 'p2', reserva_id: '2', reserva_str_id: null, importes: {}, moneda: 'GTQ', created_at: '', updated_at: '' }],
])
const cargo = (id: string, extra: Partial<CargoReservaRenta> = {}): CargoReservaRenta => ({
  id, company_id: 'c1', propiedad_id: 'p1', reserva_id: '1', reserva_str_id: null, tipo: 'adicional', categoria: 'early_checkin',
  descripcion: `Cargo ${id}`, fecha: '2026-11-03', monto: 25, moneda: 'USD', estado: 'pendiente', cobrado_en: null, monto_cobrado: null,
  monto_reconocido: null, justificacion: null, comisionable: true, referencia: null, notas: null, created_at: '', updated_at: '', ...extra,
})
const todos = { ver: true, crear: true, editar: true, eliminar: true }

function montar(cargos: CargoReservaRenta[], permisos = todos) {
  return render(<CargosTab propiedades={propiedades} proyectos={[]} reservas={reservas} liquidaciones={liquidaciones}
    cargos={cargos} companyId="c1" hoy="2026-12-15" permisos={permisos} />)
}

beforeEach(() => { vi.clearAllMocks() })
afterEach(cleanup)

describe('la lista', () => {
  const cargos = [
    cargo('a'),
    cargo('b', { tipo: 'reclamo', categoria: 'danio', comisionable: false, monto: 80, estado: 'en_proceso', referencia: 'CASO-9' }),
    cargo('c', { estado: 'cobrado', cobrado_en: '2026-12-02', monto_cobrado: 20 }),
    cargo('d', { estado: 'descartado' }),
  ]

  it('por defecto muestra sólo lo abierto, con su reserva y lo que falta cobrar', () => {
    montar(cargos)
    expect(screen.getByText('Cargo a')).toBeTruthy()
    expect(screen.getByText('Cargo b')).toBeTruthy()
    expect(screen.queryByText('Cargo c')).toBeNull()
    expect(screen.queryByText('Cargo d')).toBeNull()
    expect(screen.getAllByText('Huésped 1 · HM1 · 03/11/2026 → 07/11/2026').length).toBe(2)
    expect(screen.getByText(/Reclamo · Daño \/ algo roto · Ref\. CASO-9 · sin comisión/)).toBeTruthy()
    expect(screen.getByText('En proceso')).toBeTruthy()
  })

  it('«Cobrados» muestra lo cobrado con su fecha; «Todos» incluye el anulado', () => {
    montar(cargos)
    fireEvent.click(screen.getByRole('radio', { name: 'Cobrados' }))
    expect(screen.getByText('Cargo c')).toBeTruthy()
    expect(screen.queryByText('Cargo a')).toBeNull()
    expect(screen.getByText(/Cobrado .*20\.00 el/)).toBeTruthy()
    fireEvent.click(screen.getByRole('radio', { name: 'Todos' }))
    expect(screen.getByText('Anulado')).toBeTruthy()
  })

  it('sin permisos de edición no hay acciones', () => {
    montar(cargos, { ver: true, crear: false, editar: false, eliminar: false })
    expect(screen.queryByRole('button', { name: /Marcar cobrado/ })).toBeNull()
    expect(screen.queryByRole('button', { name: '+ Registrar cargo' })).toBeNull()
  })
})

describe('acciones', () => {
  it('un reclamo reconocido en parte muestra lo reconocido y el cobro lo propone', async () => {
    montar([cargo('b', { tipo: 'reclamo', categoria: 'danio', monto: 80, monto_reconocido: 60, justificacion: 'Depreciación 25 %' })])
    expect(screen.getByText(/Reconocido .*60\.00/)).toBeTruthy()
    expect(screen.getByText('Justificación: Depreciación 25 %')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Marcar cobrado: Cargo b' }))
    const dialogo = within(screen.getByRole('dialog'))
    expect((dialogo.getByLabelText('Monto cobrado (USD) *') as HTMLInputElement).value).toBe('60')
  })

  it('editar un reclamo: reconocer menos exige justificación', async () => {
    montar([cargo('b', { tipo: 'reclamo', categoria: 'danio', monto: 80, estado: 'en_proceso' })])
    fireEvent.click(screen.getByRole('button', { name: /Editar/ }))
    const dialogo = within(screen.getByRole('dialog'))
    fireEvent.change(dialogo.getByLabelText('Monto reconocido (USD)'), { target: { value: '50' } })
    fireEvent.click(dialogo.getByRole('button', { name: 'Guardar' }))
    await waitFor(() => expect(h.notify).toHaveBeenCalledWith({ variant: 'error', title: 'Explica por qué se reconoció menos de lo reclamado.' }))
    expect(h.actualizar).not.toHaveBeenCalled()
    fireEvent.change(dialogo.getByLabelText(/Justificación del monto reconocido/), { target: { value: 'Airbnb paga la mitad más envío' } })
    fireEvent.click(dialogo.getByRole('button', { name: 'Guardar' }))
    await waitFor(() => expect(h.actualizar).toHaveBeenCalledWith({
      id: 'b', patch: expect.objectContaining({ monto_reconocido: 50, justificacion: 'Airbnb paga la mitad más envío', estado: 'en_proceso' }),
    }))
  })

  it('marcar cobrado guarda la fecha y lo cobrado (puede ser menos de lo reclamado)', async () => {
    montar([cargo('b', { tipo: 'reclamo', categoria: 'danio', monto: 80 })])
    fireEvent.click(screen.getByRole('button', { name: 'Marcar cobrado: Cargo b' }))
    const dialogo = within(screen.getByRole('dialog'))
    expect((dialogo.getByLabelText('Fecha de cobro *') as HTMLInputElement).value).toBe('2026-12-15')
    fireEvent.change(dialogo.getByLabelText('Monto cobrado (USD) *'), { target: { value: '60' } })
    fireEvent.click(dialogo.getByRole('button', { name: 'Registrar cobro' }))
    await waitFor(() => expect(h.actualizar).toHaveBeenCalledWith({
      id: 'b', patch: { estado: 'cobrado', cobrado_en: '2026-12-15', monto_cobrado: 60 },
    }))
  })

  it('deshacer un cobro pide confirmación y lo regresa a pendiente', async () => {
    montar([cargo('c', { estado: 'cobrado', cobrado_en: '2026-12-02', monto_cobrado: 20 })])
    fireEvent.click(screen.getByRole('radio', { name: 'Cobrados' }))
    expect(screen.queryByRole('button', { name: /Eliminar/ })).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'Volver a pendiente: Cargo c' }))
    await waitFor(() => expect(h.actualizar).toHaveBeenCalledWith({
      id: 'c', patch: { estado: 'pendiente', cobrado_en: null, monto_cobrado: null },
    }))
    expect(h.confirm).toHaveBeenCalled()
  })

  it('registrar: la reserva sale de la propiedad elegida y el cargo toma la moneda de su desglose', async () => {
    montar([])
    fireEvent.click(screen.getByRole('button', { name: '+ Registrar cargo' }))
    const dialogo = within(screen.getByRole('dialog'))
    fireEvent.change(dialogo.getByLabelText('Propiedad *'), { target: { value: 'p2' } })
    const opciones = within(dialogo.getByLabelText('Reserva *')).getAllByRole('option').map(o => o.textContent)
    expect(opciones).toEqual(['Elige la reserva', 'Huésped 2 · HM2 · 10/11/2026 → 12/11/2026'])
    fireEvent.change(dialogo.getByLabelText('Reserva *'), { target: { value: 'rentas:2' } })
    fireEvent.change(dialogo.getByLabelText('Tipo'), { target: { value: 'reclamo' } })
    expect((dialogo.getByLabelText('Categoría') as HTMLSelectElement).value).toBe('danio')
    expect((dialogo.getByLabelText('Lo cobrado lleva comisión de administración') as HTMLInputElement).checked).toBe(false)
    fireEvent.change(dialogo.getByLabelText('Descripción *'), { target: { value: 'Faltan dos toallas' } })
    fireEvent.change(dialogo.getByLabelText('Categoría'), { target: { value: 'faltante' } })
    fireEvent.change(dialogo.getByLabelText('Monto reclamado (GTQ) *'), { target: { value: '150' } })
    fireEvent.click(dialogo.getByRole('button', { name: 'Guardar' }))
    await waitFor(() => expect(h.crear).toHaveBeenCalledWith({
      company_id: 'c1', propiedad_id: 'p2', reserva_id: '2', reserva_str_id: null, tipo: 'reclamo', categoria: 'faltante',
      descripcion: 'Faltan dos toallas', fecha: '2026-12-15', monto: 150, moneda: 'GTQ', comisionable: false,
      monto_reconocido: null, justificacion: null,
      referencia: null, notas: null, estado: 'pendiente', cobrado_en: null, monto_cobrado: null,
    }))
  })
})
