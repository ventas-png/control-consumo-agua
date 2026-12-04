// Revisión del inventario de una propiedad (20261231001700): el recorrido
// artículo por artículo, qué se registra al terminar, el borrador que sobrevive
// a cerrar la ventana, y el panel de la pestaña (imprimir, periodicidad,
// historial y a qué propiedades les toca).
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, fireEvent, cleanup, waitFor, within } from '@testing-library/react'
import type { ArticuloInventarioRenta, PropiedadRenta, RevisionInventarioRenta } from '../../../types'

const h = vi.hoisted(() => ({
  registrar: vi.fn(async (_v: unknown) => 'rev-nueva'),
  actualizarArticulo: vi.fn(async (_v: unknown) => undefined),
  actualizarPropiedad: vi.fn(async (_v: unknown) => undefined),
  items: vi.fn(async (_id: string) => [] as unknown[]),
  avisoActivo: false,
  avisoCargando: false,
  avisoCambiar: vi.fn(async (v: boolean) => v),
  hoja: vi.fn(async (_d: unknown) => undefined),
  acta: vi.fn(async (_d: unknown) => undefined),
  notify: vi.fn(),
  confirm: vi.fn(async (_o?: unknown) => ({ isConfirmed: true })),
}))

vi.mock('../../../domain/rentas/mutations', () => {
  const m = (fn: unknown) => ({ isPending: false, mutateAsync: fn })
  return {
    useInventarioRentaMutations: () => ({ crear: m(vi.fn()), actualizar: m(h.actualizarArticulo), eliminar: m(vi.fn()) }),
    usePropiedadesRentaMutations: () => ({ crear: m(vi.fn()), actualizar: m(h.actualizarPropiedad), eliminar: m(vi.fn()) }),
    useRegistrarRevisionInventario: () => m(h.registrar),
    useAvisoRevisionCorreoMutation: () => m(h.avisoCambiar),
    retirarFotosInventario: vi.fn(),
  }
})
vi.mock('../../../domain/rentas/queries', () => ({
  fetchItemsRevisionInventario: h.items,
  useAvisoRevisionCorreoQuery: () => ({ data: h.avisoActivo, isLoading: h.avisoCargando }),
}))
vi.mock('../inventario/inventarioPdf', () => ({ descargarHojaInventario: h.hoja, descargarActaRevision: h.acta }))
vi.mock('../../shared/Dialog', () => ({ notify: h.notify, confirm: h.confirm }))
vi.mock('../../shared/ImageUploader', () => ({ MultiImageUploader: () => null }))
vi.mock('../../shared/ImageGallery', () => ({ ImageGallery: () => <span>foto</span> }))

const { default: InventarioTab } = await import('../tabs/InventarioTab')
const { RevisionInventarioModal } = await import('../inventario/RevisionInventarioModal')
const { claveBorrador } = await import('../../../domain/rentas/inventarioRevision')

const base = {
  company_id: 'c1', codigo: null, tipo_detalle: null, estado: 'activa', direccion: null, ciudad: null,
  propietario_nombre: null, propietario_telefono: null, propietario_email: null, habitaciones: null, banos: null,
  capacidad: null, area_m2: null, tarifa_base: null, comision_pct: null, notas: null, created_at: '', updated_at: '',
  tipo_renta: 'corto_plazo', project_id: null, unidad_id: null,
}
const apto = { ...base, id: 'p1', nombre: 'Apto. 2A', inventario_revision_dias: 90 } as PropiedadRenta
const lago = { ...base, id: 'p2', nombre: 'Casa Lago', inventario_revision_dias: 30 } as PropiedadRenta
const libre = { ...base, id: 'p3', nombre: 'Local 5', inventario_revision_dias: null } as PropiedadRenta
const art = (id: string, extra: Partial<ArticuloInventarioRenta> = {}): ArticuloInventarioRenta => ({
  id, company_id: 'c1', propiedad_id: 'p1', nombre: id, categoria: 'mobiliario', ambiente: 'Sala', cantidad: 1, estado: 'bueno',
  valor_unitario: 100, numero_serie: null, fecha_revision: '2026-08-30', notas: null, fotos: [], requiere_reemplazo: false,
  nota_revision: null, created_at: '', updated_at: '', ...extra,
})
const articulos = [
  art('cafetera', { nombre: 'Cafetera', ambiente: 'Cocina' }),
  art('bancos', { nombre: 'Bancos', ambiente: 'Cocina', cantidad: 2, estado: 'regular' }),
  art('sofa', { nombre: 'Sofá' }),
]
const rev = (id: string, extra: Partial<RevisionInventarioRenta> = {}): RevisionInventarioRenta => ({
  id, company_id: 'c1', propiedad_id: 'p1', fecha: '2026-08-30', realizada_por: 'u1', realizada_por_nombre: 'María López', notas: null,
  articulos: 3, buenos: 3, regulares: 0, danados: 0, faltantes: 0, por_reemplazar: 0, cambios: 0, created_at: `${extra.fecha ?? '2026-08-30'}T10:00:00Z`, ...extra,
})
const TODO = { ver: true, crear: true, editar: true, eliminar: true }
const CLAVE = claveBorrador('c1', 'p1')

beforeEach(() => {
  cleanup()
  localStorage.clear()
  Object.values(h).forEach(f => { if (typeof f === 'function') f.mockClear() })
  h.avisoActivo = false; h.avisoCargando = false
  h.avisoCambiar.mockImplementation(async (v: boolean) => v)
  h.registrar.mockResolvedValue('rev-nueva')
  h.confirm.mockResolvedValue({ isConfirmed: true })
})

const abrirModal = (extra: Partial<Parameters<typeof RevisionInventarioModal>[0]> = {}) => {
  const onClose = vi.fn(), onRegistrada = vi.fn()
  render(<RevisionInventarioModal propiedad={apto} articulos={articulos} companyId="c1" onClose={onClose} onRegistrada={onRegistrada} {...extra} />)
  return { onClose, onRegistrada }
}
const estado = (articulo: string, e: string) => within(screen.getByRole('radiogroup', { name: `Estado de ${articulo}` })).getByRole('radio', { name: e })
const terminar = () => fireEvent.click(screen.getByRole('button', { name: 'Terminar revisión' }))

describe('RevisionInventarioModal', () => {
  it('recorre por ambiente y arranca con todo pendiente', () => {
    abrirModal()
    expect(screen.getAllByRole('region').map(r => r.getAttribute('aria-label'))).toEqual(['Cocina', 'Sala'])
    expect(screen.getByText('0 de 3 revisados')).toBeTruthy()
    expect(screen.getByRole('progressbar').getAttribute('aria-valuenow')).toBe('0')
    // Sin marcar no hay casilla de reemplazo ni observación: primero se dice cómo está.
    expect(screen.queryByLabelText('Necesita reemplazo')).toBeNull()
  })

  it('registra lo marcado: estado, reemplazo y observación de cada artículo, más las notas generales', async () => {
    const { onClose, onRegistrada } = abrirModal()
    fireEvent.click(estado('Cafetera', 'Dañado'))
    const cafetera = screen.getByRole('radiogroup', { name: 'Estado de Cafetera' }).parentElement!
    fireEvent.click(within(cafetera).getByLabelText('Necesita reemplazo'))
    fireEvent.change(within(cafetera).getByLabelText('Observación de Cafetera'), { target: { value: ' No calienta ' } })
    fireEvent.click(estado('Bancos', 'Regular'))
    fireEvent.click(estado('Sofá', 'Bueno'))
    fireEvent.change(screen.getByLabelText('Notas generales de la revisión'), { target: { value: ' Tras la estancia ' } })
    expect(screen.getByText('3 de 3 revisados · 1 con cambios · 1 por reemplazar')).toBeTruthy()

    terminar()
    await waitFor(() => expect(h.registrar).toHaveBeenCalledTimes(1))
    expect(h.registrar).toHaveBeenCalledWith({
      propiedadId: 'p1', notas: 'Tras la estancia',
      items: [
        { articulo_id: 'cafetera', estado: 'danado', requiere_reemplazo: true, nota: 'No calienta' },
        { articulo_id: 'bancos', estado: 'regular', requiere_reemplazo: false, nota: null },
        { articulo_id: 'sofa', estado: 'bueno', requiere_reemplazo: false, nota: null },
      ],
    })
    expect(h.confirm).not.toHaveBeenCalled() // todo revisado: no hay nada que advertir
    await waitFor(() => expect(onClose).toHaveBeenCalled())
    expect(onRegistrada).toHaveBeenCalledWith('rev-nueva')
    expect(h.notify).toHaveBeenCalledWith(expect.objectContaining({ variant: 'success', text: '3 artículos revisados · 1 por reemplazar.' }))
    expect(localStorage.getItem(CLAVE)).toBeNull() // registrada: el borrador ya no hace falta
  })

  it('con pendientes avisa cuántos quedan y registra SÓLO los revisados', async () => {
    abrirModal()
    fireEvent.click(estado('Sofá', 'Faltante'))
    terminar()
    await waitFor(() => expect(h.confirm).toHaveBeenCalledWith(expect.objectContaining({ title: 'Quedan 2 sin revisar' })))
    await waitFor(() => expect(h.registrar).toHaveBeenCalledWith(expect.objectContaining({
      items: [{ articulo_id: 'sofa', estado: 'faltante', requiere_reemplazo: false, nota: null }],
    })))
  })

  it('si decide seguir revisando no se registra nada y el avance se conserva', async () => {
    h.confirm.mockResolvedValue({ isConfirmed: false })
    const { onClose } = abrirModal()
    fireEvent.click(estado('Sofá', 'Faltante'))
    terminar()
    await waitFor(() => expect(h.confirm).toHaveBeenCalled())
    expect(h.registrar).not.toHaveBeenCalled()
    expect(onClose).not.toHaveBeenCalled()
    expect(estado('Sofá', 'Faltante').getAttribute('aria-checked')).toBe('true')
  })

  it('sin nada revisado no hay revisión que registrar', () => {
    abrirModal()
    terminar()
    expect(h.registrar).not.toHaveBeenCalled()
    expect(h.notify).toHaveBeenCalledWith(expect.objectContaining({ variant: 'warning', title: 'Aún no revisas ningún artículo' }))
  })

  it('«Lo demás está igual» confirma lo pendiente como estaba, sin pisar lo ya marcado', async () => {
    abrirModal()
    fireEvent.click(estado('Cafetera', 'Dañado'))
    fireEvent.click(screen.getByRole('button', { name: 'Lo demás está igual (2)' }))
    expect(screen.getByText('3 de 3 revisados · 1 con cambios')).toBeTruthy()
    expect(estado('Bancos', 'Regular').getAttribute('aria-checked')).toBe('true') // como estaba
    expect(screen.queryByRole('button', { name: /Lo demás está igual/ })).toBeNull()
    terminar()
    await waitFor(() => expect(h.registrar).toHaveBeenCalled())
    expect((h.registrar.mock.calls[0][0] as { items: unknown[] }).items).toHaveLength(3)
  })

  it('«Deshacer» devuelve un artículo a pendiente', () => {
    abrirModal()
    fireEvent.click(estado('Sofá', 'Dañado'))
    fireEvent.click(screen.getByRole('button', { name: 'Quitar la revisión de Sofá' }))
    expect(screen.getByText('0 de 3 revisados')).toBeTruthy()
    expect(estado('Sofá', 'Dañado').getAttribute('aria-checked')).toBe('false')
  })

  it('«Ver solo lo pendiente» oculta lo ya revisado', () => {
    abrirModal()
    fireEvent.click(estado('Cafetera', 'Bueno'))
    fireEvent.click(estado('Bancos', 'Regular'))
    fireEvent.click(screen.getByLabelText('Ver solo lo pendiente'))
    expect(screen.queryByRole('radiogroup', { name: 'Estado de Cafetera' })).toBeNull()
    expect(screen.getAllByRole('region').map(r => r.getAttribute('aria-label'))).toEqual(['Sala'])
  })

  it('el avance se guarda en el dispositivo y se recupera al volver a abrir', () => {
    const { onClose } = abrirModal()
    fireEvent.click(estado('Cafetera', 'Dañado'))
    fireEvent.change(screen.getByLabelText('Notas generales de la revisión'), { target: { value: 'a medias' } })
    fireEvent.click(screen.getByRole('button', { name: 'Seguir después' }))
    expect(onClose).toHaveBeenCalled()
    expect(h.registrar).not.toHaveBeenCalled()
    expect(JSON.parse(localStorage.getItem(CLAVE)!)).toEqual({ notas: 'a medias', marcas: { cafetera: { estado: 'danado', requiere_reemplazo: false, nota: '' } } })

    cleanup()
    abrirModal()
    expect(screen.getByRole('status').textContent).toContain('Recuperamos una revisión sin terminar')
    expect(estado('Cafetera', 'Dañado').getAttribute('aria-checked')).toBe('true')
    expect((screen.getByLabelText('Notas generales de la revisión') as HTMLTextAreaElement).value).toBe('a medias')
  })

  it('«Empezar de cero» descarta el borrador recuperado', () => {
    localStorage.setItem(CLAVE, JSON.stringify({ notas: 'viejo', marcas: { sofa: { estado: 'faltante', requiere_reemplazo: true, nota: '' } } }))
    abrirModal()
    fireEvent.click(screen.getByRole('button', { name: 'Empezar de cero' }))
    expect(screen.getByText('0 de 3 revisados')).toBeTruthy()
    expect(localStorage.getItem(CLAVE)).toBeNull()
  })

  it('el borrador de una propiedad no aparece en otra', () => {
    localStorage.setItem(claveBorrador('c1', 'p2'), JSON.stringify({ notas: '', marcas: { sofa: { estado: 'faltante', requiere_reemplazo: false, nota: '' } } }))
    abrirModal()
    expect(screen.queryByRole('status')).toBeNull()
    expect(screen.getByText('0 de 3 revisados')).toBeTruthy()
  })

  it('si registrar falla, avisa con el motivo y NO pierde el avance', async () => {
    h.registrar.mockRejectedValue(new Error('RENTAS_REVISION_ARTICULO_AJENO: algún artículo ya no existe o no es de esta propiedad'))
    const { onClose } = abrirModal()
    fireEvent.click(screen.getByRole('button', { name: 'Lo demás está igual (3)' }))
    terminar()
    await waitFor(() => expect(h.notify).toHaveBeenCalledWith(expect.objectContaining({
      variant: 'error', text: 'Algún artículo ya no existe o no es de esta propiedad',
    })))
    expect(onClose).not.toHaveBeenCalled()
    expect(localStorage.getItem(CLAVE)).not.toBeNull()
  })
})

describe('panel de revisiones en la pestaña', () => {
  const pestana = (extra: Partial<Parameters<typeof InventarioTab>[0]> = {}) => render(
    <InventarioTab propiedades={[apto, lago, libre]} inventario={[...articulos, art('mesa', { propiedad_id: 'p2', nombre: 'Mesa' })]}
      revisiones={[rev('r2', { fecha: '2026-08-30', danados: 1, por_reemplazar: 1, cambios: 1, notas: 'Tras la salida' }), rev('r1', { fecha: '2026-05-28', realizada_por_nombre: 'Carlos Pérez' })]}
      companyId="c1" moneda="GTQ" hoy="2026-12-02" permisos={TODO} puedeProgramar {...extra} />)
  const elegir = (id: string) => fireEvent.change(screen.getByLabelText('Propiedad'), { target: { value: id } })
  const panel = () => within(screen.getByRole('region', { name: 'Revisiones del inventario' }))

  it('con todas las propiedades: pide elegir una y lista a cuáles les toca (vencida primero, luego nunca revisada)', () => {
    pestana()
    expect(panel().getByText(/Elige una propiedad para imprimir su inventario o hacerle una revisión/)).toBeTruthy()
    const lista = within(panel().getByRole('list', { name: 'Propiedades a las que les toca revisión' })).getAllByRole('listitem')
    expect(lista.map(li => li.textContent)).toEqual(['Apto. 2ARevisión vencida hace 4 días', 'Casa LagoNunca revisada'])
    expect(panel().queryByRole('button', { name: /Revisar inventario/ })).toBeNull()
  })

  it('tocar una propiedad de la lista la elige', () => {
    pestana()
    fireEvent.click(panel().getByRole('button', { name: 'Casa Lago' }))
    expect((screen.getByLabelText('Propiedad') as HTMLSelectElement).value).toBe('p2')
    expect(panel().getByText('Todavía no se ha registrado ninguna revisión de esta propiedad.')).toBeTruthy()
  })

  it('con una propiedad: última revisión, estado, y su historial con lo que encontró cada una', () => {
    pestana()
    elegir('p1')
    expect(panel().getByText('Última revisión: 30/08/2026 por María López')).toBeTruthy()
    expect(panel().getByText('Revisión vencida hace 4 días')).toBeTruthy()
    expect(panel().getByText('María López · 3 revisados · 1 con cambios · Tras la salida')).toBeTruthy()
    expect(panel().getByText('Carlos Pérez · 3 revisados · sin cambios')).toBeTruthy()
    expect(panel().getByText('1 por reemplazar')).toBeTruthy()
  })

  it('«Imprimir inventario» arma la hoja con los artículos de ESA propiedad y su última revisión', async () => {
    pestana()
    elegir('p1')
    fireEvent.click(panel().getByRole('button', { name: /Imprimir inventario/ }))
    await waitFor(() => expect(h.hoja).toHaveBeenCalledTimes(1))
    const d = h.hoja.mock.calls[0][0] as { propiedad: PropiedadRenta; articulos: ArticuloInventarioRenta[]; ultimaRevision: { id: string }; emitido: string }
    expect(d.propiedad.id).toBe('p1')
    expect(d.articulos.map(a => a.id).sort()).toEqual(['bancos', 'cafetera', 'sofa'])
    expect(d.ultimaRevision.id).toBe('r2')
    expect(d.emitido).toBe('2026-12-02')
  })

  it('«Acta PDF» trae los artículos de esa revisión y arma su acta', async () => {
    h.items.mockResolvedValue([{ id: 'i1' }])
    pestana()
    elegir('p1')
    fireEvent.click(panel().getByRole('button', { name: 'Descargar el acta de la revisión del 28/05/2026' }))
    await waitFor(() => expect(h.acta).toHaveBeenCalledTimes(1))
    expect(h.items).toHaveBeenCalledWith('r1')
    expect(h.acta.mock.calls[0][0]).toMatchObject({ revision: { id: 'r1' }, propiedad: { id: 'p1' }, items: [{ id: 'i1' }] })
  })

  it('la periodicidad se guarda en la propiedad; «Sin programar» la deja en null', async () => {
    pestana()
    elegir('p1')
    const sel = panel().getByLabelText('Cada cuánto se revisa el inventario') as HTMLSelectElement
    expect(sel.value).toBe('90')
    fireEvent.change(sel, { target: { value: '180' } })
    await waitFor(() => expect(h.actualizarPropiedad).toHaveBeenCalledWith({ id: 'p1', patch: { inventario_revision_dias: 180 } }))
    fireEvent.change(sel, { target: { value: '' } })
    await waitFor(() => expect(h.actualizarPropiedad).toHaveBeenLastCalledWith({ id: 'p1', patch: { inventario_revision_dias: null } }))
  })

  it('sin permiso de editar propiedades no se ofrece cambiar la periodicidad', () => {
    pestana({ puedeProgramar: false })
    elegir('p1')
    expect(panel().queryByLabelText('Cada cuánto se revisa el inventario')).toBeNull()
  })

  it('quien sólo puede VER imprime, pero no revisa ni quita marcas', () => {
    pestana({ permisos: { ver: true, crear: false, editar: false, eliminar: false }, puedeProgramar: false,
      inventario: [art('cafetera', { nombre: 'Cafetera', requiere_reemplazo: true, nota_revision: 'No calienta' })] })
    elegir('p1')
    expect(panel().getByRole('button', { name: /Imprimir inventario/ })).toBeTruthy()
    expect(panel().queryByRole('button', { name: /Revisar inventario/ })).toBeNull()
    expect(screen.getByText('🔁 Reemplazar')).toBeTruthy()
    expect(screen.getByText('No calienta')).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Marcar Cafetera como repuesto' })).toBeNull()
  })

  it('«Revisar inventario» abre la revisión con los artículos de la propiedad elegida', () => {
    pestana()
    elegir('p1')
    fireEvent.click(panel().getByRole('button', { name: /Revisar inventario/ }))
    const dlg = within(screen.getByRole('dialog'))
    expect(dlg.getByText('0 de 3 revisados')).toBeTruthy()
    expect(dlg.queryByRole('radiogroup', { name: 'Estado de Mesa' })).toBeNull() // es de otra propiedad
  })

  it('lo marcado para reemplazo se cuenta, se filtra y se puede dar por repuesto', async () => {
    pestana({ inventario: [art('cafetera', { nombre: 'Cafetera', estado: 'danado', requiere_reemplazo: true, nota_revision: 'No calienta' }), art('sofa', { nombre: 'Sofá' })] })
    fireEvent.click(within(screen.getByRole('radiogroup', { name: 'Filtrar por estado' })).getByRole('radio', { name: /Por reemplazar/ }))
    expect(screen.getByText('Cafetera')).toBeTruthy()
    expect(screen.queryByText('Sofá')).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'Marcar Cafetera como repuesto' }))
    await waitFor(() => expect(h.actualizarArticulo).toHaveBeenCalledWith({ id: 'cafetera', patch: { requiere_reemplazo: false, nota_revision: null } }))
  })

  describe('aviso por correo', () => {
    const casilla = () => panel().getByRole('checkbox', { name: /Avisarme por correo cuando toque revisar/ }) as HTMLInputElement

    it('quien puede revisar ve la casilla, apagada por defecto, con o sin propiedad elegida', () => {
      pestana({ usuarioId: 'u1' })
      expect(casilla().checked).toBe(false)
      elegir('p1')
      expect(casilla().checked).toBe(false)
    })

    it('activarla guarda la preferencia de la persona y se lo confirma', async () => {
      pestana({ usuarioId: 'u1' })
      fireEvent.click(casilla())
      await waitFor(() => expect(h.avisoCambiar).toHaveBeenCalledWith(true))
      await waitFor(() => expect(h.notify).toHaveBeenCalledWith(expect.objectContaining({ variant: 'success', title: 'Aviso por correo activado' })))
    })

    it('si ya la tenía activada aparece marcada, y desmarcarla la desactiva', async () => {
      h.avisoActivo = true
      pestana({ usuarioId: 'u1' })
      expect(casilla().checked).toBe(true)
      fireEvent.click(casilla())
      await waitFor(() => expect(h.avisoCambiar).toHaveBeenCalledWith(false))
      await waitFor(() => expect(h.notify).toHaveBeenCalledWith(expect.objectContaining({ title: 'Aviso por correo desactivado' })))
    })

    it('si no se pudo guardar, lo dice', async () => {
      h.avisoCambiar.mockRejectedValue(new Error('permission denied for table rentas_inventario_avisos_correo'))
      pestana({ usuarioId: 'u1' })
      fireEvent.click(casilla())
      await waitFor(() => expect(h.notify).toHaveBeenCalledWith(expect.objectContaining({ variant: 'error', text: 'No tienes permiso para hacer este cambio.' })))
    })

    it('quien sólo puede VER el inventario no la tiene: no recibiría el correo', () => {
      pestana({ usuarioId: 'u1', permisos: { ver: true, crear: false, editar: false, eliminar: false } })
      expect(panel().queryByRole('checkbox', { name: /Avisarme por correo/ })).toBeNull()
    })

    it('mientras carga la preferencia no se puede tocar', () => {
      h.avisoCargando = true
      pestana({ usuarioId: 'u1' })
      expect(casilla().disabled).toBe(true)
    })
  })
})
