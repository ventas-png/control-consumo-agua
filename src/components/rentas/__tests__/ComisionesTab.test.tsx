// Comisiones y servicios: la nota de cobro al propietario por propiedad y mes.
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { render, screen, fireEvent, cleanup, waitFor, within } from '@testing-library/react'
import type { NotaCobroRenta, PropiedadRenta, ReservaUnificada } from '../../../types'

const h = vi.hoisted(() => ({
  crear: vi.fn(async (_vars: unknown) => 'n-nueva'),
  actualizar: vi.fn(async (_vars: unknown) => undefined),
  eliminar: vi.fn(async (_id: string) => undefined),
  notify: vi.fn(),
  confirm: vi.fn(async () => ({ isConfirmed: true })),
  pdf: vi.fn(async (_d: unknown) => undefined),
}))
vi.mock('../../../domain/rentas/mutations', () => ({
  useNotasCobroMutations: () => ({
    crear: { isPending: false, mutateAsync: h.crear },
    actualizar: { isPending: false, mutateAsync: h.actualizar },
    eliminar: { isPending: false, mutateAsync: h.eliminar },
  }),
}))
vi.mock('../../shared/Dialog', () => ({ notify: h.notify, confirm: h.confirm }))
vi.mock('../cobros/notaCobroPdf', () => ({ descargarNotaCobro: h.pdf }))

const { default: ComisionesTab } = await import('../tabs/ComisionesTab')

const propiedades = [
  { id: 'p1', company_id: 'c1', nombre: 'Apto 5B', tipo_renta: 'corto_plazo', estado: 'activa', project_id: null, unidad_id: null,
    comision_pct: 20, tarifa_limpieza: 25, propietario_nombre: 'Juan Dueño' },
] as PropiedadRenta[]
const reserva = (id: string, entrada: string, salida: string): ReservaUnificada => ({
  id, origen: 'rentas', propiedad_id: 'p1', huesped_nombre: `H${id}`, huesped_email: null, huesped_telefono: null,
  fecha_entrada: entrada, fecha_salida: salida, num_huespedes: 2, plataforma: 'airbnb', codigo_confirmacion: null,
  monto_noche: null, monto_total: 100, estado: 'completada', notas: null, politica_cancelacion: null, num_mascotas: 0, huesped_pais: null,
  fecha_reservacion: null, hora_llegada_estimada: null, hora_salida_estimada: null, num_adultos: 2, num_ninos: 0, num_bebes: 0,
  foto_url: null, foto_documento_url: null,
})
const reservas = [reserva('1', '2026-12-02', '2026-12-04'), reserva('2', '2026-12-10', '2026-12-12')]
const todos = { ver: true, crear: true, editar: true, eliminar: true }
const nota = (extra: Partial<NotaCobroRenta> = {}): NotaCobroRenta => ({
  id: 'n1', company_id: 'c1', propiedad_id: 'p1', periodo: '2026-12', numero: 7, estado: 'emitida', moneda: 'USD',
  lineas: [{ tipo: 'comision', descripcion: 'Comisión', fecha: null, cantidad: 1, precio: 40, monto: 40 }], total: 40, notas: null,
  emitida_en: '2026-12-31T10:00:00Z', pagada_en: null, created_at: '', updated_at: '', ...extra,
})

function montar(notas: NotaCobroRenta[] = [], permisos = todos) {
  return render(<ComisionesTab propiedades={propiedades} proyectos={[]} reservas={reservas} contratos={[]} conceptos={[]}
    liquidaciones={new Map()} notas={notas} companyId="c1" hoy="2026-12-15" permisos={permisos} />)
}
const seccion = () => within(screen.getByRole('region', { name: 'Nota de cobro' }))

beforeEach(() => { vi.clearAllMocks() })
afterEach(cleanup)

describe('nota nueva', () => {
  it('propone la comisión y una limpieza por cada salida, y cobra al propietario', () => {
    montar()
    expect(seccion().getByText('Cobrar a: Juan Dueño')).toBeTruthy()
    expect((seccion().getByLabelText('Detalle de la línea 1') as HTMLInputElement).value).toMatch(/^Comisión de administración \(20%\)/)
    expect((seccion().getByLabelText('Precio de la línea 1') as HTMLInputElement).value).toBe('40')
    expect((seccion().getByLabelText('Fecha de la línea 2') as HTMLInputElement).value).toBe('2026-12-04')
    expect((seccion().getByLabelText('Precio de la línea 3') as HTMLInputElement).value).toBe('25')
    expect(seccion().getByLabelText('Total de la nota').textContent).toMatch(/90[.,]00/)
  })

  it('agrega una limpieza extra y un servicio, y guarda el borrador con las líneas validadas', async () => {
    montar()
    fireEvent.click(seccion().getByRole('button', { name: '+ Limpieza extra' }))
    fireEvent.click(seccion().getByRole('button', { name: '+ Servicio adicional' }))
    fireEvent.change(seccion().getByLabelText('Detalle de la línea 5'), { target: { value: 'Lavandería' } })
    fireEvent.change(seccion().getByLabelText('Precio de la línea 5'), { target: { value: '30' } })
    expect(seccion().getByLabelText('Total de la nota').textContent).toMatch(/145[.,]00/)
    fireEvent.click(seccion().getByRole('button', { name: 'Guardar borrador' }))
    await waitFor(() => expect(h.crear).toHaveBeenCalled())
    expect(h.crear.mock.calls[0][0]).toMatchObject({
      propiedad_id: 'p1', periodo: '2026-12', estado: 'borrador', moneda: 'USD', total: 145,
      lineas: expect.arrayContaining([
        expect.objectContaining({ tipo: 'limpieza_extra', precio: 25, monto: 25 }),
        expect.objectContaining({ tipo: 'servicio', descripcion: 'Lavandería', precio: 30, monto: 30 }),
      ]),
    })
  })

  it('emitir guarda y pasa a emitida', async () => {
    montar()
    fireEvent.click(seccion().getByRole('button', { name: 'Emitir nota' }))
    await waitFor(() => expect(h.actualizar).toHaveBeenCalledWith({ id: 'n-nueva', patch: { estado: 'emitida' } }))
    expect(h.crear).toHaveBeenCalledTimes(1)
  })

  it('una línea inválida no llega al servidor', async () => {
    montar()
    fireEvent.change(seccion().getByLabelText('Cantidad de la línea 2'), { target: { value: '0' } })
    fireEvent.click(seccion().getByRole('button', { name: 'Guardar borrador' }))
    await waitFor(() => expect(h.notify).toHaveBeenCalledWith(expect.objectContaining({ variant: 'error' })))
    expect(h.crear).not.toHaveBeenCalled()
  })
})

describe('nota emitida', () => {
  it('se muestra con su folio, sin editar, y se marca pagada con la fecha', async () => {
    montar([nota()])
    expect(seccion().getByText(/NC-0007/)).toBeTruthy()
    expect(seccion().queryByLabelText('Detalle de la línea 1')).toBeNull()
    expect(seccion().queryByRole('button', { name: 'Guardar borrador' })).toBeNull()
    fireEvent.change(seccion().getByLabelText('Fecha de pago'), { target: { value: '2027-01-05' } })
    fireEvent.click(seccion().getByRole('button', { name: 'Marcar pagada' }))
    await waitFor(() => expect(h.actualizar).toHaveBeenCalledWith({ id: 'n1', patch: { estado: 'pagada', pagada_en: '2027-01-05' } }))
  })

  it('anular pide confirmación', async () => {
    montar([nota()])
    fireEvent.click(seccion().getByRole('button', { name: 'Anular' }))
    await waitFor(() => expect(h.actualizar).toHaveBeenCalledWith({ id: 'n1', patch: { estado: 'anulada' } }))
  })

  it('el PDF lleva la nota guardada', async () => {
    montar([nota()])
    fireEvent.click(seccion().getByRole('button', { name: 'Descargar PDF' }))
    await waitFor(() => expect(h.pdf).toHaveBeenCalled())
    expect(h.pdf.mock.calls[0][0]).toMatchObject({ propietario: 'Juan Dueño', nota: expect.objectContaining({ numero: 7, total: 40 }) })
  })

  it('aparece en la lista de notas del mes', () => {
    montar([nota()])
    expect(screen.getByRole('button', { name: 'NC-0007' })).toBeTruthy()
  })
})

describe('permisos', () => {
  it('sólo ver: la propuesta se ve pero no se guarda ni emite', () => {
    montar([], { ver: true, crear: false, editar: false, eliminar: false })
    expect(seccion().queryByRole('button', { name: 'Guardar borrador' })).toBeNull()
    expect(seccion().queryByRole('button', { name: 'Emitir nota' })).toBeNull()
    expect(seccion().getByRole('button', { name: 'Descargar PDF' })).toBeTruthy()
  })
})
