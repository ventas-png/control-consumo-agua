// Contratos de Rentas: arrendamiento (renta mensual) y administración (comisión
// por tramos de fechas con el propietario), con el PDF del contrato adjunto.
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { render, screen, fireEvent, cleanup, waitFor, within } from '@testing-library/react'
import type { ContratoRenta, PropiedadRenta } from '../../../types'

const h = vi.hoisted(() => ({
  crear: vi.fn(async (_vars: unknown) => undefined),
  actualizar: vi.fn(async (_vars: unknown) => undefined),
  eliminar: vi.fn(async () => undefined),
  retirar: vi.fn(),
  subir: vi.fn(async (_b: string, path: string) => ({ data: { path }, error: null as string | null })),
  notify: vi.fn(),
  confirm: vi.fn(async () => ({ isConfirmed: true })),
}))

vi.mock('../../../domain/rentas/mutations', () => ({
  useContratosRentaMutations: () => ({
    crear: { isPending: false, mutateAsync: h.crear },
    actualizar: { isPending: false, mutateAsync: h.actualizar },
    eliminar: { isPending: false, mutateAsync: h.eliminar },
  }),
  retirarDocumentosContrato: h.retirar,
}))
vi.mock('../../../domain/shared/storage', () => ({ uploadMedia: h.subir }))
const q = vi.hoisted(() => ({ cliente: vi.fn(async (_id: string) => ({ nombre: 'Carlos Cliente', cui_dui: '1234 56789 0101', telefono: '5555-0000', email: 'cliente@prueba.test' }) as { nombre: string; cui_dui: string | null; telefono: string | null; email: string | null } | null) }))
vi.mock('../../../domain/rentas/queries', () => ({ clientePropietarioDeUnidad: q.cliente }))
vi.mock('../../../lib/fileValidation', () => ({
  validateFileMagic: async () => ({ ok: true, detected: 'application/pdf' }),
  buildUploadPath: (folder: string, nombre: string) => `${folder}/123-abc-${nombre}`,
}))
vi.mock('../../shared/SecureFileLink', () => ({
  SecureFileLink: (p: { src: string; children: React.ReactNode }) => <a href={`#${p.src}`}>{p.children}</a>,
}))
vi.mock('../../shared/FileUploader', () => ({
  nombreDeArchivo: (ruta: string) => ruta.split('/').pop()?.replace(/^\d+-[a-z0-9]+-/, '') ?? ruta,
}))
vi.mock('../../shared/Dialog', () => ({ notify: h.notify, confirm: h.confirm }))

const { default: ContratosTab } = await import('../tabs/ContratosTab')

const base = {
  company_id: 'c1', codigo: null, tipo_detalle: null, estado: 'activa', direccion: null, ciudad: null, project_id: null, unidad_id: null,
  propietario_nombre: null, propietario_telefono: null, propietario_email: null, habitaciones: null, banos: null,
  capacidad: null, area_m2: null, tarifa_base: null, comision_pct: null, notas: null, created_at: '', updated_at: '',
}
const propiedades = [
  { ...base, id: 'str', nombre: 'Apto 5B', tipo_renta: 'corto_plazo', comision_pct: 20 },
  { ...base, id: 'lp', nombre: 'Apto 3A', tipo_renta: 'largo_plazo', tarifa_base: 15700 },
] as PropiedadRenta[]
const contrato = (extra: Partial<ContratoRenta> = {}): ContratoRenta => ({
  id: 'k1', company_id: 'c1', propiedad_id: 'lp', inquilino_nombre: 'Dilma Arevalo', inquilino_identificacion: null,
  inquilino_telefono: null, inquilino_email: null, fecha_inicio: '2026-12-02', fecha_fin: '2027-02-28', renta_mensual: 15700,
  deposito: 0, moneda: 'GTQ', dia_pago: 1, estado: 'vigente', notas: null, created_at: '', updated_at: '', ...extra,
})
const administracion = contrato({
  id: 'a1', propiedad_id: 'str', inquilino_nombre: 'Carlos Dueño', tipo: 'administracion', renta_mensual: 0, deposito: null,
  dia_pago: null, moneda: 'USD', fecha_inicio: '2026-01-01', fecha_fin: null, documento_url: 'c1/str/contrato.pdf',
  comision_tarifas: [{ desde: '2026-01-01', pct: 20 }, { desde: '2026-04-01', pct: 18 }],
})
const todos = { ver: true, crear: true, editar: true, eliminar: true }

function montar(contratos: ContratoRenta[] = [contrato(), administracion]) {
  return render(<ContratosTab propiedades={propiedades} contratos={contratos} companyId="c1" hoy="2026-12-02" permisos={todos} />)
}
const dialogo = () => screen.getByRole('dialog')
const opciones = () => [...(within(dialogo()).getByLabelText('Propiedad *') as HTMLSelectElement).options].map(o => o.textContent)

beforeEach(() => { vi.clearAllMocks() })
afterEach(cleanup)

describe('lista', () => {
  it('muestra el tipo, la contraparte, el PDF y la comisión por tramos', () => {
    montar()
    const fila = screen.getByText('Carlos Dueño').closest('tr') as HTMLElement
    expect(within(fila).getByText(/Administración · propietario/)).toBeTruthy()
    expect(within(fila).getByText('Comisión 20% → 18% desde 01/04/2026')).toBeTruthy()
    expect(within(fila).getByText(/Ver PDF/)).toBeTruthy()
    const arriendo = screen.getByText('Dilma Arevalo').closest('tr') as HTMLElement
    expect(within(arriendo).getByText(/Arrendamiento · inquilino/)).toBeTruthy()
  })

  it('filtra por tipo de contrato', () => {
    montar()
    fireEvent.change(screen.getByRole('combobox', { name: 'Filtrar por tipo de contrato' }), { target: { value: 'administracion' } })
    expect(screen.getByText('Carlos Dueño')).toBeTruthy()
    expect(screen.queryByText('Dilma Arevalo')).toBeNull()
  })
})

describe('filtro por propiedad («Ver en Contratos» del Calendario)', () => {
  const finalizado = contrato({ id: 'k0', inquilino_nombre: 'Inquilino Anterior', estado: 'finalizado', fecha_inicio: '2025-01-01', fecha_fin: '2025-12-31' })

  it('llega con la propiedad elegida y con todos los estados a la vista', () => {
    render(<ContratosTab propiedades={propiedades} contratos={[contrato(), finalizado, administracion]} companyId="c1" hoy="2026-12-02"
      permisos={todos} propiedadInicial="lp" />)
    expect((screen.getByRole('combobox', { name: 'Filtrar por propiedad' }) as HTMLSelectElement).value).toBe('lp')
    expect(screen.getByText('Dilma Arevalo')).toBeTruthy()
    expect(screen.getByText('Inquilino Anterior')).toBeTruthy()
    expect(screen.queryByText('Carlos Dueño')).toBeNull()
  })

  it('sin propiedad inicial muestra las vigentes de todas', () => {
    render(<ContratosTab propiedades={propiedades} contratos={[contrato(), finalizado, administracion]} companyId="c1" hoy="2026-12-02" permisos={todos} />)
    expect((screen.getByRole('combobox', { name: 'Filtrar por propiedad' }) as HTMLSelectElement).value).toBe('')
    expect(screen.getByText('Dilma Arevalo')).toBeTruthy()
    expect(screen.getByText('Carlos Dueño')).toBeTruthy()
    expect(screen.queryByText('Inquilino Anterior')).toBeNull()
  })
})

describe('nuevo contrato de administración', () => {
  it('se ofrece para cualquier propiedad (el arrendamiento no, para la de corto plazo) y guarda los tramos', async () => {
    montar([contrato()])
    fireEvent.click(screen.getAllByRole('button', { name: '+ Nuevo contrato' })[0])
    expect(opciones().some(o => o?.startsWith('Apto 5B'))).toBe(false)
    fireEvent.click(within(dialogo()).getByLabelText('Administración (comisión)'))
    expect(opciones().some(o => o?.startsWith('Apto 5B'))).toBe(true)
    // La de largo plazo admite su contrato de administración aunque tenga arrendamiento vigente.
    expect(opciones().find(o => o?.startsWith('Apto 3A'))).not.toMatch(/ya tiene/)

    fireEvent.change(within(dialogo()).getByLabelText('Propiedad *'), { target: { value: 'str' } })
    // Propone el % de la propiedad como primera tarifa.
    expect((within(dialogo()).getByLabelText('% comisión') as HTMLInputElement).value).toBe('20')
    fireEvent.change(within(dialogo()).getByLabelText('Propietario *'), { target: { value: 'Carlos Dueño' } })
    fireEvent.change(within(dialogo()).getByLabelText('Inicio *'), { target: { value: '2027-01-01' } })
    fireEvent.click(within(dialogo()).getByRole('button', { name: '+ Cambio de tarifa' }))
    const desdes = within(dialogo()).getAllByLabelText('Desde') as HTMLInputElement[]
    expect(desdes[0].value).toBe('2027-01-01')
    expect(desdes[0].disabled).toBe(true)
    fireEvent.change(desdes[1], { target: { value: '2027-05-01' } })
    fireEvent.change(within(dialogo()).getAllByLabelText('% comisión')[1], { target: { value: '18' } })
    expect(within(dialogo()).queryByLabelText(/Renta mensual/)).toBeNull()
    fireEvent.click(within(dialogo()).getByRole('button', { name: 'Guardar' }))

    await waitFor(() => expect(h.crear).toHaveBeenCalled())
    expect(h.crear.mock.calls[0][0]).toMatchObject({
      tipo: 'administracion', propiedad_id: 'str', inquilino_nombre: 'Carlos Dueño', fecha_inicio: '2027-01-01',
      renta_mensual: 0, deposito: null, dia_pago: null,
      comision_tarifas: [{ desde: '2027-01-01', pct: 20 }, { desde: '2027-05-01', pct: 18 }],
    })
  })

  it('tramos fuera de orden no llegan al servidor', async () => {
    montar([])
    fireEvent.click(screen.getAllByRole('button', { name: '+ Nuevo contrato' })[0])
    fireEvent.click(within(dialogo()).getByLabelText('Administración (comisión)'))
    fireEvent.change(within(dialogo()).getByLabelText('Propiedad *'), { target: { value: 'str' } })
    fireEvent.change(within(dialogo()).getByLabelText('Propietario *'), { target: { value: 'X' } })
    fireEvent.change(within(dialogo()).getByLabelText('Inicio *'), { target: { value: '2027-01-01' } })
    fireEvent.click(within(dialogo()).getByRole('button', { name: '+ Cambio de tarifa' }))
    // Una fecha anterior al inicio la frena el propio campo (min); la del inicio, la validación.
    fireEvent.change(within(dialogo()).getAllByLabelText('Desde')[1], { target: { value: '2027-01-01' } })
    fireEvent.change(within(dialogo()).getAllByLabelText('% comisión')[1], { target: { value: '18' } })
    fireEvent.click(within(dialogo()).getByRole('button', { name: 'Guardar' }))
    await waitFor(() => expect(h.notify).toHaveBeenCalledWith(expect.objectContaining({ variant: 'error', title: 'El tramo 2 debe empezar después del anterior' })))
    expect(h.crear).not.toHaveBeenCalled()
  })
})

describe('propietario propuesto en un contrato de administración', () => {
  const props = [
    ...propiedades,
    { ...base, id: 'enl', nombre: 'Apto 1A', tipo_renta: 'corto_plazo', project_id: 'p1', unidad_id: 'u1' },
    { ...base, id: 'cdatos', nombre: 'Casa Lago', tipo_renta: 'corto_plazo', propietario_nombre: 'Lucía Dueña', propietario_telefono: '4444-1111', propietario_email: 'lucia@prueba.test' },
  ] as PropiedadRenta[]
  const unidades = [{ id: 'u1', propietario_nombre: 'Pedro Unidad', propietario_telefono: '3333-2222', propietario_email: '', cliente_id: 'cl1' }]
  const abrirAdmin = () => {
    render(<ContratosTab propiedades={props} contratos={[]} unidades={unidades} companyId="c1" hoy="2026-12-02" permisos={todos} />)
    fireEvent.click(screen.getAllByRole('button', { name: '+ Nuevo contrato' })[0])
    fireEvent.click(within(dialogo()).getByLabelText('Administración (comisión)'))
  }
  const valor = (etiqueta: string) => (within(dialogo()).getByLabelText(etiqueta) as HTMLInputElement).value

  it('toma los datos del propietario registrados en la propiedad', () => {
    abrirAdmin()
    fireEvent.change(within(dialogo()).getByLabelText('Propiedad *'), { target: { value: 'cdatos' } })
    expect(valor('Propietario *')).toBe('Lucía Dueña')
    expect(valor('Teléfono')).toBe('4444-1111')
    expect(valor('Correo')).toBe('lucia@prueba.test')
    expect(q.cliente).not.toHaveBeenCalled()
  })

  it('en una enlazada usa la unidad y completa con el cliente del padrón (identificación incluida)', async () => {
    abrirAdmin()
    fireEvent.change(within(dialogo()).getByLabelText('Propiedad *'), { target: { value: 'enl' } })
    expect(valor('Propietario *')).toBe('Pedro Unidad')
    expect(q.cliente).toHaveBeenCalledWith('cl1')
    await waitFor(() => expect(valor('Identificación')).toBe('1234 56789 0101'))
    expect(valor('Propietario *')).toBe('Pedro Unidad')
    expect(valor('Teléfono')).toBe('3333-2222')
    expect(valor('Correo')).toBe('cliente@prueba.test')
  })

  it('no pisa lo que el operario escribió; lo propuesto sí cambia con otra propiedad', () => {
    abrirAdmin()
    fireEvent.change(within(dialogo()).getByLabelText('Propietario *'), { target: { value: 'Escrito a mano' } })
    fireEvent.change(within(dialogo()).getByLabelText('Propiedad *'), { target: { value: 'cdatos' } })
    expect(valor('Propietario *')).toBe('Escrito a mano')
    expect(valor('Teléfono')).toBe('4444-1111')
    fireEvent.change(within(dialogo()).getByLabelText('Propiedad *'), { target: { value: 'str' } })
    expect(valor('Teléfono')).toBe('')
  })

  it('un arrendamiento no propone al propietario como inquilino', () => {
    render(<ContratosTab propiedades={props} contratos={[]} unidades={unidades} companyId="c1" hoy="2026-12-02" permisos={todos} />)
    fireEvent.click(screen.getAllByRole('button', { name: '+ Nuevo contrato' })[0])
    fireEvent.change(within(dialogo()).getByLabelText('Propiedad *'), { target: { value: 'lp' } })
    expect(valor('Inquilino *')).toBe('')
  })
})

describe('PDF del contrato', () => {
  const pdf = () => new File(['%PDF-1.4'], 'contrato firmado.pdf', { type: 'application/pdf' })

  it('se sube a la carpeta de la propiedad y viaja con el contrato; el arrendamiento manda tramos nulos', async () => {
    montar([])
    fireEvent.click(screen.getAllByRole('button', { name: '+ Nuevo contrato' })[0])
    fireEvent.change(within(dialogo()).getByLabelText('Propiedad *'), { target: { value: 'lp' } })
    fireEvent.change(within(dialogo()).getByLabelText('Inquilino *'), { target: { value: 'Dilma' } })
    fireEvent.change(within(dialogo()).getByLabelText('PDF del contrato'), { target: { files: [pdf()] } })
    await waitFor(() => expect(h.subir).toHaveBeenCalled())
    expect(h.subir.mock.calls[0][0]).toBe('rentas-contratos')
    await screen.findByRole('button', { name: 'Quitar PDF' })
    fireEvent.click(within(dialogo()).getByRole('button', { name: 'Guardar' }))
    await waitFor(() => expect(h.crear).toHaveBeenCalled())
    expect(h.crear.mock.calls[0][0]).toMatchObject({
      tipo: 'arrendamiento', renta_mensual: 15700, comision_tarifas: null,
      documento_url: 'c1/lp/123-abc-contrato firmado.pdf',
    })
    expect(h.retirar).toHaveBeenCalledWith([])
  })

  it('cancelar retira lo subido; el PDF que ya tenía el contrato se queda', async () => {
    montar()
    fireEvent.click(screen.getByRole('button', { name: 'Editar el contrato de Carlos Dueño' }))
    fireEvent.click(within(dialogo()).getByRole('button', { name: 'Quitar PDF' }))
    fireEvent.change(within(dialogo()).getByLabelText('PDF del contrato'), { target: { files: [pdf()] } })
    await screen.findByRole('button', { name: 'Quitar PDF' })
    fireEvent.click(within(dialogo()).getByRole('button', { name: 'Cancelar' }))
    expect(h.retirar).toHaveBeenCalledWith(['c1/str/123-abc-contrato firmado.pdf'])
  })

  it('reemplazarlo y guardar retira el anterior', async () => {
    montar()
    fireEvent.click(screen.getByRole('button', { name: 'Editar el contrato de Carlos Dueño' }))
    fireEvent.click(within(dialogo()).getByRole('button', { name: 'Quitar PDF' }))
    fireEvent.change(within(dialogo()).getByLabelText('PDF del contrato'), { target: { files: [pdf()] } })
    await screen.findByRole('button', { name: 'Quitar PDF' })
    fireEvent.click(within(dialogo()).getByRole('button', { name: 'Guardar' }))
    await waitFor(() => expect(h.actualizar).toHaveBeenCalled())
    expect(h.retirar).toHaveBeenCalledWith(['c1/str/contrato.pdf'])
  })
})

describe('finalizar', () => {
  it('un contrato de administración se cierra hoy y suelta las tarifas que aún no empezaban', async () => {
    montar([{ ...administracion, comision_tarifas: [...(administracion.comision_tarifas ?? []), { desde: '2027-03-01', pct: 15 }] }])
    fireEvent.click(screen.getByRole('button', { name: 'Finalizar el contrato de Carlos Dueño' }))
    await waitFor(() => expect(h.actualizar).toHaveBeenCalled())
    expect(h.actualizar.mock.calls[0][0]).toEqual({
      id: 'a1',
      patch: { estado: 'finalizado', fecha_fin: '2026-12-02', comision_tarifas: [{ desde: '2026-01-01', pct: 20 }, { desde: '2026-04-01', pct: 18 }] },
    })
  })

  it('un arrendamiento sólo cambia de estado', async () => {
    montar([contrato()])
    fireEvent.click(screen.getByRole('button', { name: 'Finalizar el contrato de Dilma Arevalo' }))
    await waitFor(() => expect(h.actualizar).toHaveBeenCalledWith({ id: 'k1', patch: { estado: 'finalizado' } }))
  })
})
