// Los dos documentos del inventario. Se prueba lo que DICEN (contenido puro) y
// que el PDF se arma de verdad con jsPDF, con sus páginas numeradas.
import { describe, it, expect } from 'vitest'
import type { ArticuloInventarioRenta, PropiedadRenta, RevisionInventarioItem, RevisionInventarioRenta } from '../../../../types'
import { construirActaRevision, construirHojaInventario, contenidoActaRevision, contenidoHojaInventario } from '../inventarioPdf'

const propiedad = {
  id: 'p1', company_id: 'c1', project_id: 'x', unidad_id: 'u', nombre: 'Apto. 2A', direccion: '12 calle 3-45', ciudad: 'Guatemala',
} as PropiedadRenta
const art = (id: string, extra: Partial<ArticuloInventarioRenta>): ArticuloInventarioRenta => ({
  id, company_id: 'c1', propiedad_id: 'p1', nombre: id, categoria: 'mobiliario', ambiente: null, cantidad: 1, estado: 'bueno',
  valor_unitario: null, numero_serie: null, fecha_revision: null, notas: null, fotos: [], requiere_reemplazo: false,
  nota_revision: null, created_at: '', updated_at: '', ...extra,
})
const articulos = [
  art('1', { nombre: 'Sofá', ambiente: 'Sala', cantidad: 4, valor_unitario: 1900 }),
  art('2', { nombre: 'Cafetera', ambiente: 'Cocina', categoria: 'electronica', valor_unitario: 360, estado: 'danado', requiere_reemplazo: true, nota_revision: 'No calienta', numero_serie: 'CF-1' }),
  art('3', { nombre: 'Control TV', ambiente: 'Sala', valor_unitario: 120, estado: 'faltante' }),
  art('4', { nombre: 'Extintor' }),
]

describe('hoja de inventario', () => {
  const c = contenidoHojaInventario({
    empresa: 'Administradora', proyecto: 'Torre Mirador', propiedad, articulos, moneda: 'GTQ', emitido: '2026-12-02',
    ultimaRevision: { fecha: '2026-11-30', realizada_por_nombre: 'María López' },
  })

  it('encabezado: propiedad, dónde está, cuándo se emite y la última revisión', () => {
    expect(c.encabezado).toMatchObject({
      titulo: 'INVENTARIO DE LA PROPIEDAD', propiedad: 'Apto. 2A', lugar: 'Torre Mirador · 12 calle 3-45 · Guatemala',
      empresa: 'Administradora', fecha: 'Emitido el 02/12/2026', detalle: 'Última revisión: 30/11/2026 · María López',
    })
  })
  it('una propiedad sin condominio se rotula independiente; sin revisiones lo dice', () => {
    const d = contenidoHojaInventario({ propiedad: { ...propiedad, project_id: null, direccion: null, ciudad: null }, articulos: [], moneda: 'GTQ', emitido: '2026-12-02' })
    expect(d.encabezado.lugar).toBe('Propiedad independiente')
    expect(d.encabezado.detalle).toBe('Sin revisiones registradas')
    expect(d.vacio).toBe('Esta propiedad no tiene artículos registrados.')
    expect(d.grupos).toEqual([])
  })
  it('los totales coinciden con la pantalla: lo faltante no suma al valor', () => {
    expect(c.kpis.map(k => k.valor)).toEqual(['4', expect.stringContaining('7,960.00'), '2', '1'])
    expect(c.kpis[0].nota).toBe('7 unidades')
  })
  it('agrupa por ambiente; cada fila trae total por línea, estado, marca de reemplazo y la nota de la revisión', () => {
    expect(c.grupos.map(g => [g.ambiente, g.filas.length, g.unidades])).toEqual([['Cocina', 1, 1], ['Sala', 2, 5], ['Sin ambiente', 1, 1]])
    expect(c.grupos[0].filas[0]).toEqual(['Cafetera\nSerie CF-1', 'Electrónica', '1', expect.stringContaining('360.00'), 'Dañado\nReemplazar', 'No calienta'])
    expect(c.grupos[1].filas[1]).toEqual(['Sofá', 'Mobiliario', '4', expect.stringContaining('7,600.00'), 'Bueno', ''])
    expect(c.grupos[2].filas[0][3]).toBe('—') // sin valor registrado
  })
  it('lleva firmas de entrega y recepción, y un nombre de archivo sin caracteres raros', () => {
    expect(c.firmas).toEqual(['Entrega', 'Recibe'])
    expect(c.archivo).toBe('inventario_apto_2a_2026-12-02.pdf')
  })
  it('se arma el PDF, y un inventario largo pagina', async () => {
    const corto = await construirHojaInventario({ propiedad, articulos, moneda: 'GTQ', emitido: '2026-12-02' })
    expect(corto.doc.getNumberOfPages()).toBe(1)
    expect(Buffer.from(corto.doc.output('arraybuffer')).subarray(0, 5).toString()).toBe('%PDF-')
    const muchos = Array.from({ length: 120 }, (_, i) => art(`m${i}`, { nombre: `Artículo ${i}`, ambiente: `Ambiente ${i % 6}` }))
    const largo = await construirHojaInventario({ propiedad, articulos: muchos, moneda: 'GTQ', emitido: '2026-12-02' })
    expect(largo.doc.getNumberOfPages()).toBeGreaterThan(2)
  })
})

describe('acta de revisión', () => {
  const revision: RevisionInventarioRenta = {
    id: 'r1', company_id: 'c1', propiedad_id: 'p1', fecha: '2026-11-30', realizada_por: 'u1', realizada_por_nombre: 'María López',
    notas: 'Tras la salida del huésped', articulos: 4, buenos: 2, regulares: 0, danados: 1, faltantes: 1, por_reemplazar: 1, cambios: 2,
    created_at: '2026-11-30T16:00:00Z',
  }
  const item = (id: string, extra: Partial<RevisionInventarioItem>): RevisionInventarioItem => ({
    id, revision_id: 'r1', articulo_id: id, nombre: id, categoria: 'mobiliario', ambiente: null, cantidad: 1,
    estado_anterior: 'bueno', estado: 'bueno', requiere_reemplazo: false, nota: null, ...extra,
  })
  const items = [
    item('1', { nombre: 'Sofá', ambiente: 'Sala', cantidad: 4 }),
    item('2', { nombre: 'Cafetera', ambiente: 'Cocina', estado: 'danado', requiere_reemplazo: true, nota: 'No calienta' }),
    item('3', { nombre: 'Control TV', ambiente: 'Sala', estado: 'faltante', nota: 'No apareció' }),
    item('4', { nombre: 'Extintor', articulo_id: null }),
  ]
  const c = contenidoActaRevision({ proyecto: 'Torre Mirador', propiedad, revision, items })

  it('dice quién revisó y cuándo, y lleva las notas', () => {
    expect(c.encabezado).toMatchObject({ titulo: 'ACTA DE REVISIÓN DE INVENTARIO', fecha: 'Revisado el 30/11/2026', detalle: 'Por María López' })
    expect(c.notas).toBe('Tras la salida del huésped')
    expect(c.kpis.map(k => k.valor)).toEqual(['4', '2', '2', '1'])
  })
  it('lo que pide acción va primero, en su propia lista: reemplazos, dañados y faltantes', () => {
    expect(c.atencion.filas).toEqual([
      ['Cafetera (Cocina)', 'Reemplazar', 'No calienta'],
      ['Control TV (Sala)', 'Faltante', 'No apareció'],
    ])
  })
  it('cada artículo muestra cómo estaba y cómo quedó; los que cambiaron quedan señalados', () => {
    const sala = c.grupos.find(g => g.ambiente === 'Sala')!
    expect(sala.filas).toEqual([['Control TV', '1', 'Bueno', 'Faltante', '', 'No apareció'], ['Sofá', '4', 'Bueno', 'Bueno', '', '']])
    expect(sala.cambiaron).toEqual([0])
    expect(c.grupos.find(g => g.ambiente === 'Cocina')!.filas[0]).toEqual(['Cafetera', '1', 'Bueno', 'Dañado', 'Sí', 'No calienta'])
  })
  it('un artículo eliminado después de la revisión sigue en el acta', () => {
    expect(c.grupos.at(-1)).toMatchObject({ ambiente: 'Sin ambiente', filas: [['Extintor', '1', 'Bueno', 'Bueno', '', '']] })
  })
  it('se arma el PDF', async () => {
    const { doc, archivo } = await construirActaRevision({ propiedad, revision, items })
    expect(archivo).toBe('revision_inventario_apto_2a_2026-11-30.pdf')
    expect(doc.getNumberOfPages()).toBe(1)
  })
})
