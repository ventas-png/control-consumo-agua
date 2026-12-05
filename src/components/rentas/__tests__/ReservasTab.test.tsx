// Reservas de Manejo de Rentas: una sola lista para las reservas de propiedades
// independientes y las de propiedades enlazadas a un condominio (reservas_str).
// Lo que se fija: qué se ofrece para cada origen, el aviso de solape y que el
// formulario entrega a la mutación la PROPIEDAD (de la que sale la tabla destino).
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { render, screen, fireEvent, cleanup, waitFor, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import type { ConceptoRenta, LiquidacionRenta, PropiedadRenta, Proyecto, ReservaUnificada } from '../../../types'

const h = vi.hoisted(() => ({
  crear: vi.fn(async (_vars: unknown) => undefined),
  actualizar: vi.fn(async () => undefined),
  eliminar: vi.fn(async () => undefined),
  notify: vi.fn(),
  confirm: vi.fn(async () => ({ isConfirmed: true })),
}))

vi.mock('../../../domain/rentas/mutations', () => ({
  useReservasRentaMutations: () => ({
    crear: { isPending: false, mutateAsync: h.crear },
    actualizar: { isPending: false, mutateAsync: h.actualizar },
    eliminar: { isPending: false, mutateAsync: h.eliminar },
  }),
}))
vi.mock('../finanzas/ImportarReservasModal', () => ({ ImportarReservasModal: () => null }))
vi.mock('../../shared/ImageUploader', () => ({
  ImageUploader: (p: { label?: string; value: string | null; onChange: (v: string | null) => void }) => (
    <button type="button" onClick={() => p.onChange(`ruta/${p.label}.jpg`)}>{p.value ? `${p.label}: ${p.value}` : `Subir ${p.label}`}</button>
  ),
  // El de varios (aquí con tope 1) es el de las propiedades independientes: sube a <empresa>/<propiedad>/.
  MultiImageUploader: (p: { label?: string; values: string[]; onChange: (v: string[]) => void; bucket?: string; alcance?: string; folder: string }) => (
    <span>
      <button type="button" onClick={() => p.onChange([`${p.alcance}/${p.folder}/${p.label}.jpg`])}>
        {p.values[0] ? `${p.label}: ${p.values[0]}` : `Subir ${p.label} (${p.bucket})`}
      </button>
      {p.values[0] && <button type="button" onClick={() => p.onChange([])}>Quitar {p.label}</button>}
    </span>
  ),
}))
const g = vi.hoisted(() => ({ cargar: vi.fn(async (_r: unknown) => [] as unknown[]), guardar: vi.fn(async (..._a: unknown[]) => undefined), retirar: vi.fn() }))
vi.mock('../../../domain/rentas/grupo', () => ({
  cargarGrupo: g.cargar, guardarGrupo: g.guardar, retirarFotosHuespedes: g.retirar,
  fotosDe: (p: { foto_url: string | null; foto_documento_url: string | null }, grupo: { foto_url: string | null; foto_documento_url: string | null }[]) =>
    [p, ...grupo].flatMap(x => [x.foto_url, x.foto_documento_url]).filter(Boolean),
  personaVacia: () => ({ nombre: '', identificacion: '', es_menor: false, fecha_nacimiento: '', foto_url: null, foto_documento_url: null }),
}))
vi.mock('../../shared/Dialog', () => ({ notify: h.notify, confirm: h.confirm }))

const { default: ReservasTab } = await import('../tabs/ReservasTab')

const base = {
  company_id: 'c1', codigo: null, tipo_detalle: null, estado: 'activa', direccion: null, ciudad: null,
  propietario_nombre: null, propietario_telefono: null, propietario_email: null, habitaciones: null, banos: null,
  capacidad: null, area_m2: null, tarifa_base: null, comision_pct: null, notas: null, created_at: '', updated_at: '',
}
const propiedades = [
  { ...base, id: 'ind', nombre: 'Casa Lago', tipo_renta: 'corto_plazo', project_id: null, unidad_id: null },
  { ...base, id: 'enl', nombre: 'Apto 2A', tipo_renta: 'corto_plazo', project_id: 'p1', unidad_id: 'u1' },
  { ...base, id: 'lp', nombre: 'Apto Zona 10', tipo_renta: 'largo_plazo', project_id: null, unidad_id: null },
] as PropiedadRenta[]
const proyectos = [{ id: 'p1', nombre: '21B+' }] as Proyecto[]
const r = (id: string, origen: 'rentas' | 'condominio', propiedad_id: string, huesped: string, entrada: string, salida: string): ReservaUnificada => ({
  id, origen, propiedad_id, huesped_nombre: huesped, huesped_email: null, huesped_telefono: null,
  fecha_entrada: entrada, fecha_salida: salida, num_huespedes: 2, plataforma: 'directo', codigo_confirmacion: null,
  monto_noche: null, monto_total: null, estado: 'confirmada', notas: null, politica_cancelacion: null, num_mascotas: 0, huesped_pais: null, fecha_reservacion: null, hora_llegada_estimada: null, hora_salida_estimada: null, num_adultos: 1, num_ninos: 0, num_bebes: 0, foto_url: null, foto_documento_url: null,
})
const reservas = [
  r('r1', 'rentas', 'ind', 'Ana Pérez', '2026-12-10', '2026-12-13'),
  r('s1', 'condominio', 'enl', 'Paola González', '2026-12-20', '2026-12-27'),
]
const todos = { ver: true, crear: true, editar: true, eliminar: true }
const con = (id: string, bloque: 'huesped' | 'anfitrion', nombre: string, signo: 1 | -1, orden: number): ConceptoRenta =>
  ({ id, company_id: 'c1', codigo: id, nombre, bloque, signo, comisionable: true, orden, activo: true, created_at: '', updated_at: '' })
const conceptos = [
  con('h1', 'huesped', 'Tarifa al huésped', 1, 10),
  con('a1', 'anfitrion', 'Tarifa de la habitación', 1, 10), con('a2', 'anfitrion', 'Descuentos aplicados', -1, 20),
]
let liquidaciones = new Map<string, LiquidacionRenta>()

function montar(permisos = todos, lista = reservas, url = '/rentas/reservas') {
  return render(
    <MemoryRouter initialEntries={[url]}>
      <ReservasTab propiedades={propiedades} reservas={lista} proyectos={proyectos} conceptos={conceptos} liquidaciones={liquidaciones}
        companyId="c1" hoy="2026-11-16" permisos={permisos} />
    </MemoryRouter>,
  )
}
const fila = (texto: string) => screen.getByText(texto).closest('tr') as HTMLElement

beforeEach(() => { vi.clearAllMocks(); liquidaciones = new Map() })
afterEach(cleanup)

describe('lista unificada', () => {
  it('muestra de dónde viene cada reserva y sólo deja eliminar las propias de Rentas', () => {
    montar()
    expect(within(fila('Ana Pérez')).getByText('Independiente')).toBeTruthy()
    expect(within(fila('Paola González')).getByText(/21B\+/)).toBeTruthy()
    expect(within(fila('Ana Pérez')).getByRole('button', { name: /Eliminar/ })).toBeTruthy()
    expect(within(fila('Paola González')).queryByRole('button', { name: /Eliminar/ })).toBeNull()
    expect(within(fila('Paola González')).getByRole('button', { name: /Editar/ })).toBeTruthy()
    expect(screen.getByRole('link', { name: /Condominios › STR/ }).getAttribute('href')).toBe('/condominios/str')
  })

  it('solo-ver: sin botones ni selector de estado', () => {
    montar({ ver: true, crear: false, editar: false, eliminar: false })
    expect(screen.queryByRole('button', { name: /Nueva reserva/ })).toBeNull()
    expect(screen.queryByRole('button', { name: /Editar/ })).toBeNull()
    expect(screen.queryByRole('combobox', { name: /Estado de la reserva/ })).toBeNull()
    expect(within(fila('Ana Pérez')).getByText('Confirmada')).toBeTruthy()
  })

  it('cambiar el estado desde la fila actualiza ESA reserva, con su origen', async () => {
    montar()
    fireEvent.change(screen.getByRole('combobox', { name: 'Estado de la reserva de Paola González' }), { target: { value: 'en_curso' } })
    await waitFor(() => expect(h.actualizar).toHaveBeenCalledTimes(1))
    expect(h.actualizar).toHaveBeenCalledWith({ reserva: expect.objectContaining({ id: 's1', origen: 'condominio' }), datos: { estado: 'en_curso' } })
  })

})

describe('filtro por mes', () => {
  const lista = [
    r('r1', 'rentas', 'ind', 'Ana Pérez', '2026-12-10', '2026-12-13'),
    r('r2', 'rentas', 'ind', 'Luis Mora', '2026-11-28', '2026-12-02'),
    r('r3', 'rentas', 'ind', 'Eva Ruiz', '2027-01-05', '2027-01-08'),
  ]
  const selectorMes = () => screen.getByRole('combobox', { name: 'Filtrar por mes' }) as HTMLSelectElement

  it('ofrece los meses con reservas (y el actual), del más reciente al más viejo', () => {
    montar(todos, lista)
    expect([...selectorMes().options].map(o => o.textContent)).toEqual(
      ['Todos los meses', 'Enero 2027', 'Diciembre 2026', 'Noviembre 2026'])
  })

  it('muestra las reservas con noches en el mes elegido y los conteos se ajustan', () => {
    montar(todos, lista)
    fireEvent.change(selectorMes(), { target: { value: '2026-12' } })
    expect(screen.getByText('Ana Pérez')).toBeTruthy()
    expect(screen.getByText('Luis Mora')).toBeTruthy()
    expect(screen.queryByText('Eva Ruiz')).toBeNull()
    expect(screen.getByRole('radio', { name: /Todas/ }).textContent).toContain('2')
    fireEvent.change(selectorMes(), { target: { value: '2027-01' } })
    expect(screen.queryByText('Ana Pérez')).toBeNull()
    expect(screen.getByText('Eva Ruiz')).toBeTruthy()
    fireEvent.change(selectorMes(), { target: { value: '' } })
    expect(screen.getByText('Ana Pérez')).toBeTruthy()
    expect(screen.getByText('Eva Ruiz')).toBeTruthy()
  })
})

describe('filtros desde la URL («Ver en Reservas» del Calendario)', () => {
  it('?propiedad=&mes= llega con la propiedad y el mes elegidos', () => {
    const lista = [
      r('r1', 'rentas', 'ind', 'Ana Pérez', '2026-12-10', '2026-12-13'),
      r('r2', 'rentas', 'ind', 'Luis Mora', '2027-01-05', '2027-01-08'),
      r('s1', 'condominio', 'enl', 'Paola González', '2026-12-20', '2026-12-27'),
    ]
    montar(todos, lista, '/rentas/reservas?propiedad=ind&mes=2026-12')
    expect((screen.getByRole('combobox', { name: 'Filtrar por propiedad' }) as HTMLSelectElement).value).toBe('ind')
    expect((screen.getByRole('combobox', { name: 'Filtrar por mes' }) as HTMLSelectElement).value).toBe('2026-12')
    expect(screen.getByText('Ana Pérez')).toBeTruthy()
    expect(screen.queryByText('Luis Mora')).toBeNull()
    expect(screen.queryByText('Paola González')).toBeNull()
  })

  it('un mes mal formado se ignora', () => {
    montar(todos, reservas, '/rentas/reservas?mes=2026-13')
    expect((screen.getByRole('combobox', { name: 'Filtrar por mes' }) as HTMLSelectElement).value).toBe('')
  })
})

describe('cancelar una reserva: qué pasó con el dinero', () => {
  const cancelarDesdeLaFila = (lista = reservas) => {
    montar(todos, lista)
    fireEvent.change(screen.getByRole('combobox', { name: 'Estado de la reserva de Ana Pérez' }), { target: { value: 'cancelada' } })
    return screen.getByRole('dialog')
  }

  it('pide el resultado antes de cancelar; «Volver» no escribe nada', () => {
    const d = cancelarDesdeLaFila()
    expect(within(d).getByText('¿Qué pasó con el dinero de la reserva?')).toBeTruthy()
    fireEvent.click(within(d).getByRole('button', { name: 'Cancelar reserva' }))
    expect(h.notify).toHaveBeenCalledWith(expect.objectContaining({ title: 'Elige qué pasó con el dinero de la reserva' }))
    fireEvent.click(within(d).getByRole('button', { name: 'Volver' }))
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(h.actualizar).not.toHaveBeenCalled()
  })

  it('penalización: guarda lo que queda a favor junto con el estado', async () => {
    const d = cancelarDesdeLaFila()
    fireEvent.click(within(d).getByRole('radio', { name: /Se cobró penalización/ }))
    fireEvent.change(within(d).getByLabelText('Monto que queda a favor (USD)'), { target: { value: '45,50' } })
    expect(within(d).getByRole('status').textContent).toMatch(/45[.,]50.*ingreso por cancelación/)
    fireEvent.click(within(d).getByRole('button', { name: 'Cancelar reserva' }))
    await waitFor(() => expect(h.actualizar).toHaveBeenCalledTimes(1))
    expect(h.actualizar).toHaveBeenCalledWith(expect.objectContaining({
      reserva: expect.objectContaining({ id: 'r1' }), datos: { estado: 'cancelada' },
      propiedad: expect.objectContaining({ id: 'ind' }), cancelacion: { tipo: 'penalizacion', ingreso: 45.5, devuelto: null },
    }))
  })

  it('devolución parcial: lo que queda a favor es lo cobrado menos lo devuelto', async () => {
    const d = cancelarDesdeLaFila(reservas.map(x => (x.id === 'r1' ? { ...x, monto_total: 300 } : x)))
    expect(within(d).getByText(/Se le cobró .*300/)).toBeTruthy()
    fireEvent.click(within(d).getByRole('radio', { name: /Devolución parcial/ }))
    expect(within(d).queryByLabelText('Monto que queda a favor (USD)')).toBeNull()
    fireEvent.change(within(d).getByLabelText('Monto devuelto al huésped (USD)'), { target: { value: '400' } })
    fireEvent.click(within(d).getByRole('button', { name: 'Cancelar reserva' }))
    expect(h.notify).toHaveBeenCalledWith(expect.objectContaining({ title: 'Revisa la cancelación' }))
    fireEvent.change(within(d).getByLabelText('Monto devuelto al huésped (USD)'), { target: { value: '120' } })
    fireEvent.click(within(d).getByRole('button', { name: 'Cancelar reserva' }))
    await waitFor(() => expect(h.actualizar).toHaveBeenCalledTimes(1))
    expect(h.actualizar).toHaveBeenCalledWith(expect.objectContaining({ cancelacion: { tipo: 'reembolso_parcial', ingreso: 180, devuelto: 120 } }))
  })

  it('devolución total: no se acredita nada', async () => {
    const d = cancelarDesdeLaFila()
    fireEvent.click(within(d).getByRole('radio', { name: /Devolución total/ }))
    expect(within(d).getByRole('status').textContent).toMatch(/No se acredita nada/)
    fireEvent.click(within(d).getByRole('button', { name: 'Cancelar reserva' }))
    await waitFor(() => expect(h.actualizar).toHaveBeenCalledTimes(1))
    expect(h.actualizar).toHaveBeenCalledWith(expect.objectContaining({ cancelacion: { tipo: 'reembolso_total', ingreso: 0, devuelto: null } }))
  })

  it('la fila de una cancelada dice lo que quedó a favor; volver a otro estado borra lo registrado', async () => {
    liquidaciones = new Map([['rentas:r1', { id: 'l1', company_id: 'c1', propiedad_id: 'ind', reserva_id: 'r1', reserva_str_id: null, moneda: 'USD', importes: {},
      cancelacion_tipo: 'penalizacion', cancelacion_ingreso: 45.5, cancelacion_devuelto: null, created_at: '', updated_at: '' }]])
    montar(todos, reservas.map(x => (x.id === 'r1' ? { ...x, estado: 'cancelada' as const } : x)))
    expect(fila('Ana Pérez').textContent).toMatch(/Se cobró penalización · a favor/)
    fireEvent.change(screen.getByRole('combobox', { name: 'Estado de la reserva de Ana Pérez' }), { target: { value: 'confirmada' } })
    await waitFor(() => expect(h.actualizar).toHaveBeenCalledTimes(1))
    expect(h.actualizar).toHaveBeenCalledWith(expect.objectContaining({ datos: { estado: 'confirmada' }, cancelacion: null }))
  })

  it('una cancelada sin registrar lo avisa en su fila', () => {
    montar(todos, reservas.map(x => (x.id === 'r1' ? { ...x, estado: 'cancelada' as const } : x)))
    expect(fila('Ana Pérez').textContent).toMatch(/falta registrar el dinero/)
  })

  it('en el formulario: al elegir «Cancelada» aparecen las opciones y son obligatorias', async () => {
    montar()
    fireEvent.click(within(fila('Ana Pérez')).getByRole('button', { name: /Editar/ }))
    const d = screen.getByRole('dialog')
    expect(within(d).queryByText('¿Qué pasó con el dinero de la reserva?')).toBeNull()
    fireEvent.change(within(d).getByLabelText('Estado'), { target: { value: 'cancelada' } })
    fireEvent.click(within(d).getByRole('button', { name: 'Guardar' }))
    expect(h.notify).toHaveBeenCalledWith(expect.objectContaining({ title: 'Indica qué pasó con el dinero de la reserva cancelada' }))
    expect(h.actualizar).not.toHaveBeenCalled()
    fireEvent.click(within(d).getByRole('radio', { name: /Devolución total/ }))
    fireEvent.click(within(d).getByRole('button', { name: 'Guardar' }))
    await waitFor(() => expect(h.actualizar).toHaveBeenCalledTimes(1))
    expect(h.actualizar).toHaveBeenCalledWith(expect.objectContaining({
      datos: expect.objectContaining({ estado: 'cancelada' }), cancelacion: { tipo: 'reembolso_total', ingreso: 0, devuelto: null },
    }))
  })
})

describe('nueva reserva', () => {
  function abrir() {
    montar()
    fireEvent.click(screen.getByRole('button', { name: '+ Nueva reserva' }))
    return screen.getByRole('dialog')
  }

  it('sólo ofrece propiedades de corto plazo y avisa que la enlazada se guarda en STR', () => {
    const dialogo = abrir()
    const select = within(dialogo).getByLabelText('Propiedad *')
    const opciones = within(select).getAllByRole('option').map(o => o.textContent)
    expect(opciones).toEqual(['Elige una propiedad…', 'Apto 2A', 'Casa Lago'])
    // Cada propiedad bajo el encabezado de su condominio (o de las independientes).
    expect([...select.querySelectorAll('optgroup')].map(g => [g.label, g.textContent])).toEqual([['🏢 21B+', 'Apto 2A'], ['🏠 Independientes', 'Casa Lago']])
    fireEvent.change(within(dialogo).getByLabelText('Propiedad *'), { target: { value: 'enl' } })
    expect(within(dialogo).getByText('Se guarda en la pestaña STR de su condominio.')).toBeTruthy()
  })

  it('valida antes de escribir: sin fechas o con salida no posterior no llama al servidor', async () => {
    const dialogo = abrir()
    fireEvent.change(within(dialogo).getByLabelText('Propiedad *'), { target: { value: 'ind' } })
    fireEvent.change(within(dialogo).getByLabelText('Huésped *'), { target: { value: 'Eva' } })
    fireEvent.click(within(dialogo).getByRole('button', { name: 'Guardar' }))
    await waitFor(() => expect(h.notify).toHaveBeenCalledWith(expect.objectContaining({ variant: 'error', title: 'Faltan las fechas de entrada y salida' })))
    fireEvent.change(within(dialogo).getByLabelText('Entrada *'), { target: { value: '2027-01-10' } })
    fireEvent.change(within(dialogo).getByLabelText('Salida *'), { target: { value: '2027-01-10' } })
    fireEvent.click(within(dialogo).getByRole('button', { name: 'Guardar' }))
    await waitFor(() => expect(h.notify).toHaveBeenCalledWith(expect.objectContaining({ title: 'La salida debe ser posterior a la entrada' })))
    expect(h.crear).not.toHaveBeenCalled()
  })

  it('avisa el solape sin impedir guardar; no pide montos y guarda el país elegido en el buscador', async () => {
    const dialogo = abrir()
    fireEvent.change(within(dialogo).getByLabelText('Propiedad *'), { target: { value: 'ind' } })
    fireEvent.change(within(dialogo).getByLabelText('Huésped *'), { target: { value: '  Eva Ruiz ' } })
    fireEvent.change(within(dialogo).getByLabelText('Entrada *'), { target: { value: '2026-12-12' } })
    fireEvent.change(within(dialogo).getByLabelText('Salida *'), { target: { value: '2026-12-15' } })
    expect(within(dialogo).queryByLabelText(/Monto por noche/)).toBeNull()
    expect(within(dialogo).queryByLabelText(/^Total \(/)).toBeNull()
    const pais = within(dialogo).getByLabelText('País de procedencia')
    fireEvent.focus(pais)
    fireEvent.change(pais, { target: { value: 'guat' } })
    fireEvent.mouseDown(within(dialogo).getByRole('option', { name: /Guatemala/ }))
    expect((pais as HTMLInputElement).value).toMatch(/Guatemala/)
    expect(within(dialogo).getByRole('status').textContent).toMatch(/se cruzan con la reserva de Ana Pérez/)
    fireEvent.click(within(dialogo).getByRole('button', { name: 'Guardar' }))
    await waitFor(() => expect(h.crear).toHaveBeenCalledTimes(1))
    expect(h.crear).toHaveBeenCalledWith({
      propiedad: expect.objectContaining({ id: 'ind', unidad_id: null }),
      datos: expect.objectContaining({
        huesped_nombre: 'Eva Ruiz', fecha_entrada: '2026-12-12', fecha_salida: '2026-12-15',
        num_huespedes: 1, monto_noche: null, monto_total: null, huesped_pais: 'GT', estado: 'confirmada', plataforma: 'directo',
      }),
      moneda: 'USD',
    })
  })

  it('para una propiedad enlazada entrega esa propiedad (con su unidad) a la mutación', async () => {
    const dialogo = abrir()
    fireEvent.change(within(dialogo).getByLabelText('Propiedad *'), { target: { value: 'enl' } })
    fireEvent.change(within(dialogo).getByLabelText('Huésped *'), { target: { value: 'Saúl' } })
    fireEvent.change(within(dialogo).getByLabelText('Entrada *'), { target: { value: '2027-02-01' } })
    fireEvent.change(within(dialogo).getByLabelText('Salida *'), { target: { value: '2027-02-03' } })
    fireEvent.click(within(dialogo).getByRole('button', { name: 'Guardar' }))
    await waitFor(() => expect(h.crear).toHaveBeenCalledTimes(1))
    expect(h.crear.mock.calls[0][0]).toMatchObject({ propiedad: { id: 'enl', unidad_id: 'u1', project_id: 'p1' } })
  })
})

describe('desglose de cobro', () => {
  it('al guardar viaja el desglose y el total de la reserva pasa a ser lo recibido', async () => {
    montar()
    fireEvent.click(screen.getByRole('button', { name: '+ Nueva reserva' }))
    const dialogo = screen.getByRole('dialog')
    fireEvent.change(within(dialogo).getByLabelText('Propiedad *'), { target: { value: 'ind' } })
    fireEvent.change(within(dialogo).getByLabelText('Huésped *'), { target: { value: 'Eva' } })
    fireEvent.change(within(dialogo).getByLabelText('Entrada *'), { target: { value: '2027-02-02' } })
    fireEvent.change(within(dialogo).getByLabelText('Salida *'), { target: { value: '2027-02-03' } })
    fireEvent.change(within(dialogo).getByLabelText('Política de cancelación'), { target: { value: 'no_reembolsable' } })
    fireEvent.change(within(dialogo).getByLabelText('Tarifa al huésped'), { target: { value: '35.10' } })
    fireEvent.change(within(dialogo).getByLabelText('Tarifa de la habitación'), { target: { value: '39' } })
    fireEvent.change(within(dialogo).getByLabelText('− Descuentos aplicados'), { target: { value: '3,90' } })
    expect(within(dialogo).getByText('Total recibido').parentElement?.textContent).toMatch(/35[.,]10/)
    fireEvent.click(within(dialogo).getByRole('button', { name: 'Guardar' }))
    await waitFor(() => expect(h.crear).toHaveBeenCalledTimes(1))
    expect(h.crear).toHaveBeenCalledWith({
      propiedad: expect.objectContaining({ id: 'ind' }),
      datos: expect.objectContaining({ monto_total: 35.1, politica_cancelacion: 'no_reembolsable', num_mascotas: 0 }),
      importes: { h1: 35.1, a1: 39, a2: 3.9 },
      moneda: 'USD',
    })
  })

  it('un monto que no es número no llega al servidor', async () => {
    montar()
    fireEvent.click(screen.getByRole('button', { name: '+ Nueva reserva' }))
    const dialogo = screen.getByRole('dialog')
    fireEvent.change(within(dialogo).getByLabelText('Propiedad *'), { target: { value: 'ind' } })
    fireEvent.change(within(dialogo).getByLabelText('Huésped *'), { target: { value: 'Eva' } })
    fireEvent.change(within(dialogo).getByLabelText('Entrada *'), { target: { value: '2027-02-02' } })
    fireEvent.change(within(dialogo).getByLabelText('Salida *'), { target: { value: '2027-02-03' } })
    fireEvent.change(within(dialogo).getByLabelText('Tarifa de la habitación'), { target: { value: 'treinta' } })
    fireEvent.click(within(dialogo).getByRole('button', { name: 'Guardar' }))
    await waitFor(() => expect(h.notify).toHaveBeenCalledWith(expect.objectContaining({ title: 'Revisa el desglose de cobro' })))
    expect(h.crear).not.toHaveBeenCalled()
  })

  it('editar una reserva sin desglose conserva el total que ya tenía y muestra su país', async () => {
    montar(todos, reservas.map(x => (x.id === 'r1' ? { ...x, monto_noche: 80, monto_total: 240, huesped_pais: 'US' } : x)))
    expect(fila('Ana Pérez').textContent).toMatch(/Estados Unidos/)
    fireEvent.click(within(fila('Ana Pérez')).getByRole('button', { name: /Editar/ }))
    const dialogo = screen.getByRole('dialog')
    expect((within(dialogo).getByLabelText('País de procedencia') as HTMLInputElement).value).toMatch(/Estados Unidos/)
    fireEvent.click(within(dialogo).getByRole('button', { name: 'Quitar país' }))
    fireEvent.click(within(dialogo).getByRole('button', { name: 'Guardar' }))
    await waitFor(() => expect(h.actualizar).toHaveBeenCalledTimes(1))
    expect(h.actualizar).toHaveBeenCalledWith(expect.objectContaining({
      datos: expect.objectContaining({ monto_noche: 80, monto_total: 240, huesped_pais: null }),
    }))
  })

  it('editar carga el desglose guardado; sin tocarlo, una reserva sin desglose no escribe ninguno', async () => {
    liquidaciones = new Map([['rentas:r1', { id: 'l1', company_id: 'c1', propiedad_id: 'ind', reserva_id: 'r1', reserva_str_id: null, moneda: 'USD', importes: { a1: 120 }, created_at: '', updated_at: '' }]])
    montar()
    expect(within(fila('Ana Pérez')).getByRole('button', { name: /Ver el desglose/ })).toBeTruthy()
    fireEvent.click(within(fila('Ana Pérez')).getByRole('button', { name: /Editar/ }))
    expect((within(screen.getByRole('dialog')).getByLabelText('Tarifa de la habitación') as HTMLInputElement).value).toBe('120')
    fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Guardar' }))
    await waitFor(() => expect(h.actualizar).toHaveBeenCalledTimes(1))
    expect(h.actualizar).toHaveBeenCalledWith(expect.objectContaining({ importes: { a1: 120 }, datos: expect.objectContaining({ monto_total: 120 }) }))

    cleanup(); vi.clearAllMocks(); liquidaciones = new Map()
    montar()
    fireEvent.click(within(fila('Paola González')).getByRole('button', { name: /Editar/ }))
    fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Guardar' }))
    await waitFor(() => expect(h.actualizar).toHaveBeenCalledTimes(1))
    expect((h.actualizar.mock.calls[0] as unknown as [{ importes?: unknown }])[0].importes).toBeUndefined()
  })
})

describe('ver el desglose sin editar', () => {
  it('«Ver desglose» lo despliega debajo de la fila, sólo para leer, y se vuelve a ocultar', () => {
    liquidaciones = new Map([['rentas:r1', { id: 'l1', company_id: 'c1', propiedad_id: 'ind', reserva_id: 'r1', reserva_str_id: null, moneda: 'USD',
      importes: { h1: 150, a1: 130, a2: 10 }, created_at: '', updated_at: '' }]])
    montar({ ...todos, editar: false, eliminar: false })
    expect(screen.queryByText('Tarifa de la habitación')).toBeNull()
    fireEvent.click(within(fila('Ana Pérez')).getByRole('button', { name: 'Ver el desglose de la reserva de Ana Pérez' }))
    const huesped = screen.getByRole('region', { name: 'Cobro al huésped' })
    expect(within(huesped).getByText('Tarifa al huésped')).toBeTruthy()
    expect(within(huesped).getByText('Total pagado por el huésped')).toBeTruthy()
    const recibido = screen.getByRole('region', { name: 'Recibido por el anfitrión' })
    expect(within(recibido).getByText('− Descuentos aplicados')).toBeTruthy()
    expect(within(recibido).getByText('Total recibido').nextElementSibling?.textContent).toMatch(/120/)
    expect(screen.queryByRole('dialog')).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'Ocultar el desglose de la reserva de Ana Pérez' }))
    expect(screen.queryByRole('region', { name: 'Cobro al huésped' })).toBeNull()
  })

  it('una reserva sin desglose no ofrece el botón', () => {
    montar()
    expect(screen.queryByRole('button', { name: /Ver el desglose/ })).toBeNull()
  })
})

describe('moneda de la reserva', () => {
  it('por defecto dólares; elegir otra la manda a la ficha aunque no haya desglose', async () => {
    montar()
    fireEvent.click(screen.getByRole('button', { name: '+ Nueva reserva' }))
    const dialogo = screen.getByRole('dialog')
    expect((within(dialogo).getByLabelText('Moneda') as HTMLSelectElement).value).toBe('USD')
    fireEvent.change(within(dialogo).getByLabelText('Propiedad *'), { target: { value: 'ind' } })
    fireEvent.change(within(dialogo).getByLabelText('Huésped *'), { target: { value: 'Eva' } })
    fireEvent.change(within(dialogo).getByLabelText('Entrada *'), { target: { value: '2027-02-02' } })
    fireEvent.change(within(dialogo).getByLabelText('Salida *'), { target: { value: '2027-02-03' } })
    fireEvent.change(within(dialogo).getByLabelText('Moneda'), { target: { value: 'GTQ' } })
    fireEvent.click(within(dialogo).getByRole('button', { name: 'Guardar' }))
    await waitFor(() => expect(h.crear).toHaveBeenCalledTimes(1))
    expect(h.crear).toHaveBeenCalledWith(expect.objectContaining({ moneda: 'GTQ', importes: {} }))
  })

  it('la lista muestra cada total en la moneda de su reserva', () => {
    liquidaciones = new Map([['rentas:r1', { id: 'l1', company_id: 'c1', propiedad_id: 'ind', reserva_id: 'r1', reserva_str_id: null, moneda: 'GTQ', importes: {}, created_at: '', updated_at: '' }]])
    montar(todos, reservas.map(x => ({ ...x, monto_total: 500 })))
    expect(fila('Ana Pérez').textContent).toMatch(/GTQ 500/)
    expect(fila('Paola González').textContent).toMatch(/USD 500/)
  })

  it('carga masiva: se ofrece a quien puede crear', () => {
    montar()
    expect(screen.getByRole('button', { name: 'Carga masiva' })).toBeTruthy()
    cleanup()
    montar({ ver: true, crear: false, editar: true, eliminar: false })
    expect(screen.queryByRole('button', { name: 'Carga masiva' })).toBeNull()
  })
})

describe('datos de la estancia (como en la pestaña STR)', () => {
  const llenar = (dialogo: HTMLElement, propiedad: string) => {
    fireEvent.change(within(dialogo).getByLabelText('Propiedad *'), { target: { value: propiedad } })
    fireEvent.change(within(dialogo).getByLabelText('Huésped *'), { target: { value: 'Eva' } })
    fireEvent.change(within(dialogo).getByLabelText('Entrada *'), { target: { value: '2027-02-02' } })
    fireEvent.change(within(dialogo).getByLabelText('Salida *'), { target: { value: '2027-02-05' } })
  }

  it('adultos, niños y bebés suman el total; viajan la fecha de reservación y las horas', async () => {
    montar()
    fireEvent.click(screen.getByRole('button', { name: '+ Nueva reserva' }))
    const dialogo = screen.getByRole('dialog')
    llenar(dialogo, 'ind')
    fireEvent.change(within(dialogo).getByLabelText('Adultos'), { target: { value: '2' } })
    fireEvent.change(within(dialogo).getByLabelText('Niños'), { target: { value: '1' } })
    fireEvent.change(within(dialogo).getByLabelText('Bebés'), { target: { value: '1' } })
    fireEvent.change(within(dialogo).getByLabelText('Fecha de reservación'), { target: { value: '2027-01-15' } })
    fireEvent.change(within(dialogo).getByLabelText('Hora estimada de llegada: hora'), { target: { value: '3' } })
    fireEvent.click(within(dialogo).getByRole('button', { name: 'Guardar' }))
    await waitFor(() => expect(h.crear).toHaveBeenCalledTimes(1))
    const datos = (h.crear.mock.calls[0][0] as { datos: Record<string, unknown> }).datos
    expect(datos).toMatchObject({
      num_huespedes: 4, num_adultos: 2, num_ninos: 1, num_bebes: 1,
      fecha_reservacion: '2027-01-15', hora_llegada_estimada: '15:00', hora_salida_estimada: null,
    })
  })

  it('sin adultos no se guarda', async () => {
    montar()
    fireEvent.click(screen.getByRole('button', { name: '+ Nueva reserva' }))
    const dialogo = screen.getByRole('dialog')
    llenar(dialogo, 'ind')
    fireEvent.change(within(dialogo).getByLabelText('Adultos'), { target: { value: '0' } })
    fireEvent.click(within(dialogo).getByRole('button', { name: 'Guardar' }))
    await waitFor(() => expect(h.notify).toHaveBeenCalledWith(expect.objectContaining({ title: 'Indica cuántos adultos son (al menos 1)' })))
    expect(h.crear).not.toHaveBeenCalled()
  })

  it('propiedad enlazada: fotos del huésped y personas del grupo, guardadas con la reserva', async () => {
    h.crear.mockResolvedValueOnce({ id: 'nueva-str', origen: 'condominio' } as never)
    montar()
    fireEvent.click(screen.getByRole('button', { name: '+ Nueva reserva' }))
    const dialogo = screen.getByRole('dialog')
    llenar(dialogo, 'enl')
    fireEvent.change(within(dialogo).getByLabelText('Adultos'), { target: { value: '2' } })
    expect((within(dialogo).getByLabelText('Mascotas') as HTMLSelectElement).tagName).toBe('SELECT')
    fireEvent.click(within(dialogo).getByRole('button', { name: 'Subir Foto del huésped' }))
    fireEvent.click(within(dialogo).getByRole('button', { name: '+ Agregar persona' }))
    fireEvent.change(within(dialogo).getByLabelText('Nombre *'), { target: { value: ' Luis ' } })
    fireEvent.click(within(dialogo).getByRole('button', { name: 'Agregar' }))
    // Con 2 adultos sólo cabe UNA persona adicional.
    expect(within(dialogo).queryByRole('button', { name: '+ Agregar persona' })).toBeNull()
    fireEvent.click(within(dialogo).getByRole('button', { name: 'Guardar' }))
    await waitFor(() => expect(g.guardar).toHaveBeenCalledTimes(1))
    expect((h.crear.mock.calls[0][0] as { datos: Record<string, unknown> }).datos)
      .toMatchObject({ foto_url: 'ruta/Foto del huésped.jpg', foto_documento_url: null, num_adultos: 2 })
    expect(g.guardar).toHaveBeenCalledWith({ id: 'nueva-str', origen: 'condominio' }, expect.objectContaining({ id: 'enl' }), [], [expect.objectContaining({ nombre: 'Luis' })])
    // Las fotos de una propiedad enlazada viven en el bucket de Condominios: aquí no se retira nada.
    expect(g.retirar).not.toHaveBeenCalled()
  })

  it('editar una reserva de condominio carga su grupo; sin grupo no se escribe nada', async () => {
    g.cargar.mockResolvedValueOnce([{ id: 'h1', nombre: 'Marta', identificacion: '', es_menor: false, fecha_nacimiento: '', foto_url: null, foto_documento_url: null }])
    montar()
    fireEvent.click(within(fila('Paola González')).getByRole('button', { name: /Editar/ }))
    expect(g.cargar).toHaveBeenCalledWith({ id: 's1', origen: 'condominio' })
    const dialogo = screen.getByRole('dialog')
    expect(await within(dialogo).findByText('Marta')).toBeTruthy()
    fireEvent.click(within(dialogo).getByRole('button', { name: 'Quitar a Marta' }))
    fireEvent.click(within(dialogo).getByRole('button', { name: 'Guardar' }))
    await waitFor(() => expect(g.guardar).toHaveBeenCalledTimes(1))
    expect(g.guardar).toHaveBeenCalledWith(expect.objectContaining({ id: 's1', origen: 'condominio' }), expect.objectContaining({ id: 'enl' }), [expect.objectContaining({ id: 'h1' })], [])

    cleanup(); vi.clearAllMocks()
    montar()
    fireEvent.click(within(fila('Ana Pérez')).getByRole('button', { name: /Editar/ }))
    fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Guardar' }))
    await waitFor(() => expect(h.actualizar).toHaveBeenCalledTimes(1))
    expect(g.cargar).toHaveBeenCalledWith({ id: 'r1', origen: 'rentas' })
    expect(g.guardar).not.toHaveBeenCalled()
  })
})

describe('propiedad independiente: fotos y grupo en el bucket de Rentas', () => {
  const abrirNueva = () => {
    montar()
    fireEvent.click(screen.getByRole('button', { name: '+ Nueva reserva' }))
    const dialogo = screen.getByRole('dialog')
    fireEvent.change(within(dialogo).getByLabelText('Propiedad *'), { target: { value: 'ind' } })
    fireEvent.change(within(dialogo).getByLabelText('Huésped *'), { target: { value: 'Eva' } })
    fireEvent.change(within(dialogo).getByLabelText('Entrada *'), { target: { value: '2027-02-02' } })
    fireEvent.change(within(dialogo).getByLabelText('Salida *'), { target: { value: '2027-02-05' } })
    fireEvent.change(within(dialogo).getByLabelText('Adultos'), { target: { value: '2' } })
    return dialogo
  }

  it('sube a <empresa>/<propiedad>/ del bucket privado y guarda fotos y grupo con la reserva', async () => {
    h.crear.mockResolvedValueOnce({ id: 'nueva', origen: 'rentas' } as never)
    const dialogo = abrirNueva()
    fireEvent.click(within(dialogo).getByRole('button', { name: 'Subir Foto del huésped (rentas-huespedes)' }))
    fireEvent.click(within(dialogo).getByRole('button', { name: 'Subir DPI / Documento (rentas-huespedes)' }))
    // Se arrepiente del documento: no viaja, y al guardar se retira del bucket.
    fireEvent.click(within(dialogo).getByRole('button', { name: 'Quitar DPI / Documento' }))
    fireEvent.click(within(dialogo).getByRole('button', { name: '+ Agregar persona' }))
    fireEvent.change(within(dialogo).getByLabelText('Nombre *'), { target: { value: 'Luis' } })
    fireEvent.click(within(dialogo).getByRole('button', { name: 'Agregar' }))
    fireEvent.click(within(dialogo).getByRole('button', { name: 'Guardar' }))
    await waitFor(() => expect(g.guardar).toHaveBeenCalledTimes(1))
    expect((h.crear.mock.calls[0][0] as { datos: Record<string, unknown> }).datos)
      .toMatchObject({ foto_url: 'c1/ind/Foto del huésped.jpg', foto_documento_url: null })
    expect(g.guardar).toHaveBeenCalledWith({ id: 'nueva', origen: 'rentas' }, expect.objectContaining({ id: 'ind' }), [], [expect.objectContaining({ nombre: 'Luis' })])
    await waitFor(() => expect(g.retirar).toHaveBeenCalledWith(['c1/ind/DPI / Documento.jpg']))
  })

  it('cancelar retira lo subido en esta sesión', () => {
    const dialogo = abrirNueva()
    fireEvent.click(within(dialogo).getByRole('button', { name: 'Subir Foto del huésped (rentas-huespedes)' }))
    fireEvent.click(within(dialogo).getByRole('button', { name: 'Cancelar' }))
    expect(g.retirar).toHaveBeenCalledWith(['c1/ind/Foto del huésped.jpg'])
    expect(h.crear).not.toHaveBeenCalled()
  })

  it('cambiar de propiedad descarta las fotos ya subidas (son de otra carpeta)', () => {
    const dialogo = abrirNueva()
    fireEvent.click(within(dialogo).getByRole('button', { name: 'Subir Foto del huésped (rentas-huespedes)' }))
    fireEvent.change(within(dialogo).getByLabelText('Propiedad *'), { target: { value: 'enl' } })
    expect(within(dialogo).getByRole('button', { name: 'Subir Foto del huésped' })).toBeTruthy()
  })

  it('editar conserva las fotos que la reserva ya tenía al cancelar', async () => {
    montar(todos, [{ ...reservas[0], foto_url: 'c1/ind/vieja.jpg' }, reservas[1]])
    fireEvent.click(within(fila('Ana Pérez')).getByRole('button', { name: /Editar/ }))
    const dialogo = screen.getByRole('dialog')
    expect(within(dialogo).getByRole('button', { name: 'Foto del huésped: c1/ind/vieja.jpg' })).toBeTruthy()
    fireEvent.click(within(dialogo).getByRole('button', { name: 'Cancelar' }))
    expect(g.retirar).toHaveBeenCalledWith([])
  })
})

describe('horario de la propiedad y desglose', () => {
  const conHorarios = propiedades.map(p => p.id === 'ind' ? { ...p, hora_check_in: '15:00:00', hora_check_out: '11:00:00' }
    : p.id === 'enl' ? { ...p, hora_check_in: '16:00:00', hora_check_out: '10:00:00' } : p)
  const montarCon = () => render(
    <MemoryRouter>
      <ReservasTab propiedades={conHorarios} reservas={reservas} proyectos={proyectos} conceptos={conceptos} liquidaciones={liquidaciones}
        companyId="c1" hoy="2026-11-16" permisos={todos} />
    </MemoryRouter>,
  )
  const hora = (d: HTMLElement, etiqueta: string) => (within(d).getByRole('combobox', { name: `${etiqueta}: hora` }) as HTMLSelectElement).value
  const ampm = (d: HTMLElement, etiqueta: string) => (within(d).getByRole('combobox', { name: `${etiqueta}: a. m. o p. m.` }) as HTMLSelectElement).value

  it('una reserva nueva preselecciona el check-in y el check-out de la propiedad elegida', async () => {
    montarCon()
    fireEvent.click(screen.getByRole('button', { name: '+ Nueva reserva' }))
    const d = screen.getByRole('dialog')
    expect(hora(d, 'Hora estimada de llegada')).toBe('')
    fireEvent.change(within(d).getByLabelText('Propiedad *'), { target: { value: 'ind' } })
    expect([hora(d, 'Hora estimada de llegada'), ampm(d, 'Hora estimada de llegada')]).toEqual(['3', 'pm'])
    expect([hora(d, 'Hora estimada de salida'), ampm(d, 'Hora estimada de salida')]).toEqual(['11', 'am'])
    fireEvent.change(within(d).getByLabelText('Huésped *'), { target: { value: 'Eva' } })
    fireEvent.change(within(d).getByLabelText('Entrada *'), { target: { value: '2027-02-02' } })
    fireEvent.change(within(d).getByLabelText('Salida *'), { target: { value: '2027-02-03' } })
    fireEvent.click(within(d).getByRole('button', { name: 'Guardar' }))
    await waitFor(() => expect(h.crear).toHaveBeenCalledTimes(1))
    expect(h.crear).toHaveBeenCalledWith(expect.objectContaining({
      datos: expect.objectContaining({ hora_llegada_estimada: '15:00', hora_salida_estimada: '11:00' }),
    }))
  })

  it('al cambiar de propiedad sigue su horario, pero respeta la hora que el operario cambió', () => {
    montarCon()
    fireEvent.click(screen.getByRole('button', { name: '+ Nueva reserva' }))
    const d = screen.getByRole('dialog')
    fireEvent.change(within(d).getByLabelText('Propiedad *'), { target: { value: 'ind' } })
    fireEvent.change(within(d).getByRole('combobox', { name: 'Hora estimada de llegada: hora' }), { target: { value: '6' } })
    fireEvent.change(within(d).getByLabelText('Propiedad *'), { target: { value: 'enl' } })
    expect([hora(d, 'Hora estimada de llegada'), ampm(d, 'Hora estimada de llegada')]).toEqual(['6', 'pm'])
    expect([hora(d, 'Hora estimada de salida'), ampm(d, 'Hora estimada de salida')]).toEqual(['10', 'am'])
  })

  it('editar una reserva conserva sus horas aunque la propiedad tenga otro horario', () => {
    montarCon()
    fireEvent.click(within(fila('Ana Pérez')).getByRole('button', { name: /Editar/ }))
    expect(hora(screen.getByRole('dialog'), 'Hora estimada de llegada')).toBe('')
  })

  it('en una reserva nueva el desglose de cobro aparece abierto; al editar una sin desglose, cerrado', () => {
    montarCon()
    fireEvent.click(screen.getByRole('button', { name: '+ Nueva reserva' }))
    expect((screen.getByText('Desglose de cobro').closest('details') as HTMLDetailsElement).open).toBe(true)
    fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Cancelar' }))
    fireEvent.click(within(fila('Ana Pérez')).getByRole('button', { name: /Editar/ }))
    expect((screen.getByText('Desglose de cobro').closest('details') as HTMLDetailsElement).open).toBe(false)
  })
})

