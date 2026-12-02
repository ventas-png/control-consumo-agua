// Lógica de la revisión del inventario (20261231001700): orden del recorrido,
// qué se manda a registrar, el borrador del dispositivo y cuándo toca revisar.
import { describe, it, expect } from 'vitest'
import type { ArticuloInventarioRenta, RevisionInventarioRenta } from '../../../types'
import {
  SIN_AMBIENTE, agruparPorAmbiente, avanceRevision, cambia, claveBorrador, confirmarPendientes, itemsDeBorrador,
  leerBorrador, marcaActual, situacionRevision, ultimasRevisiones,
} from '../inventarioRevision'

const art = (id: string, extra: Partial<ArticuloInventarioRenta> = {}): ArticuloInventarioRenta => ({
  id, company_id: 'c1', propiedad_id: 'p1', nombre: id, categoria: 'mobiliario', ambiente: null, cantidad: 1, estado: 'bueno',
  valor_unitario: null, numero_serie: null, fecha_revision: null, notas: null, fotos: [], requiere_reemplazo: false,
  nota_revision: null, created_at: '', updated_at: '', ...extra,
})

describe('agruparPorAmbiente', () => {
  it('recorre ambiente por ambiente y, dentro, por nombre; lo que no tiene ambiente va al final', () => {
    const g = agruparPorAmbiente([
      art('1', { nombre: 'Sofá', ambiente: 'Sala' }), art('2', { nombre: 'Extintor', ambiente: null }),
      art('3', { nombre: 'Cafetera', ambiente: 'Cocina' }), art('4', { nombre: 'Alfombra', ambiente: 'Sala' }),
      art('5', { nombre: 'Llaves', ambiente: '   ' }),
    ])
    expect(g.map(x => x.ambiente)).toEqual(['Cocina', 'Sala', SIN_AMBIENTE])
    expect(g[1].articulos.map(a => a.nombre)).toEqual(['Alfombra', 'Sofá'])
    expect(g[2].articulos.map(a => a.nombre)).toEqual(['Extintor', 'Llaves'])
  })
  it('«cocina», «Cocina» y « Cocina » son el mismo ambiente; «Habitación 2» va antes que «Habitación 10»', () => {
    const g = agruparPorAmbiente([
      art('1', { ambiente: 'cocina' }), art('2', { ambiente: ' Cocina ' }),
      art('3', { ambiente: 'Habitación 10' }), art('4', { ambiente: 'Habitación 2' }),
    ])
    expect(g.map(x => [x.ambiente, x.articulos.length])).toEqual([['cocina', 2], ['Habitación 2', 1], ['Habitación 10', 1]])
  })
})

describe('marcas y avance', () => {
  const articulos = [
    art('a', { estado: 'bueno' }), art('b', { estado: 'regular', requiere_reemplazo: true, nota_revision: 'Rayado' }),
    art('c'), art('d'),
  ]
  it('confirmar «como está» parte del estado, la marca de reemplazo y la nota guardados', () => {
    expect(marcaActual(articulos[1])).toEqual({ estado: 'regular', requiere_reemplazo: true, nota: 'Rayado' })
    expect(cambia(articulos[1], marcaActual(articulos[1]))).toBe(false)
  })
  it('cambia si cambia el estado O la marca de reemplazo; la nota sola no es un cambio', () => {
    expect(cambia(articulos[0], { estado: 'danado', requiere_reemplazo: false, nota: '' })).toBe(true)
    expect(cambia(articulos[0], { estado: 'bueno', requiere_reemplazo: true, nota: '' })).toBe(true)
    expect(cambia(articulos[0], { estado: 'bueno', requiere_reemplazo: false, nota: 'todo bien' })).toBe(false)
  })
  it('cuenta revisados, pendientes, cambios y lo que pide atención; ignora marcas de artículos que ya no existen', () => {
    const avance = avanceRevision(articulos, {
      a: { estado: 'danado', requiere_reemplazo: true, nota: '' },
      b: { estado: 'regular', requiere_reemplazo: true, nota: 'Rayado' },
      c: { estado: 'faltante', requiere_reemplazo: false, nota: '' },
      borrado: { estado: 'danado', requiere_reemplazo: true, nota: '' },
    })
    expect(avance).toEqual({ total: 4, revisados: 3, pendientes: 1, cambios: 2, porReemplazar: 2, danados: 1, faltantes: 1 })
  })
  it('«lo demás está igual» marca sólo lo pendiente y no pisa lo ya revisado', () => {
    const b = confirmarPendientes(articulos, { a: { estado: 'danado', requiere_reemplazo: false, nota: 'x' } })
    expect(Object.keys(b).sort()).toEqual(['a', 'b', 'c', 'd'])
    expect(b.a).toEqual({ estado: 'danado', requiere_reemplazo: false, nota: 'x' })
    expect(b.b).toEqual({ estado: 'regular', requiere_reemplazo: true, nota: 'Rayado' })
    expect(avanceRevision(articulos, b).pendientes).toBe(0)
  })
})

describe('itemsDeBorrador', () => {
  it('manda sólo lo revisado que sigue existiendo, con la nota recortada y vacía → null', () => {
    const articulos = [art('a'), art('b'), art('c')]
    expect(itemsDeBorrador(articulos, {
      a: { estado: 'danado', requiere_reemplazo: true, nota: '  No calienta  ' },
      c: { estado: 'bueno', requiere_reemplazo: false, nota: '   ' },
      eliminado: { estado: 'faltante', requiere_reemplazo: false, nota: '' },
    })).toEqual([
      { articulo_id: 'a', estado: 'danado', requiere_reemplazo: true, nota: 'No calienta' },
      { articulo_id: 'c', estado: 'bueno', requiere_reemplazo: false, nota: null },
    ])
  })
  it('acota la nota al tope de la base', () => {
    const [it0] = itemsDeBorrador([art('a')], { a: { estado: 'bueno', requiere_reemplazo: false, nota: 'x'.repeat(900) } })
    expect(it0.nota).toHaveLength(500)
  })
})

describe('borrador del dispositivo', () => {
  it('la clave separa por empresa y por propiedad', () => {
    expect(claveBorrador('c1', 'p1')).not.toBe(claveBorrador('c1', 'p2'))
    expect(claveBorrador('c1', 'p1')).not.toBe(claveBorrador('c2', 'p1'))
  })
  it('recupera las marcas válidas y descarta lo que no tiene la forma esperada', () => {
    const texto = JSON.stringify({
      notas: 'tras la estancia',
      marcas: {
        a: { estado: 'danado', requiere_reemplazo: true, nota: 'roto' },
        b: { estado: 'perfecto', requiere_reemplazo: false, nota: '' },
        c: { estado: 'bueno', requiere_reemplazo: 'sí', nota: 7 },
        d: null,
      },
    })
    expect(leerBorrador(texto)).toEqual({
      notas: 'tras la estancia',
      marcas: { a: { estado: 'danado', requiere_reemplazo: true, nota: 'roto' }, c: { estado: 'bueno', requiere_reemplazo: false, nota: '' } },
    })
  })
  it('nada guardado, JSON roto o sin marcas → null (se empieza de cero)', () => {
    expect(leerBorrador(null)).toBeNull()
    expect(leerBorrador('{no es json')).toBeNull()
    expect(leerBorrador('"texto"')).toBeNull()
    expect(leerBorrador('{"notas":"x"}')).toBeNull()
  })
})

describe('cuándo toca revisar', () => {
  it('sin periodicidad no hay aviso; con periodicidad y sin revisiones, «nunca»', () => {
    expect(situacionRevision('2026-01-01', null, '2026-12-02')).toEqual({ tipo: 'sin_programar' })
    expect(situacionRevision('2026-01-01', 0, '2026-12-02')).toEqual({ tipo: 'sin_programar' })
    expect(situacionRevision(null, 90, '2026-12-02')).toEqual({ tipo: 'nunca' })
  })
  it('al día, por vencer (≤ 7 días), hoy y vencida', () => {
    expect(situacionRevision('2026-11-01', 90, '2026-12-02')).toEqual({ tipo: 'al_dia', proxima: '2027-01-30', dias: 59 })
    expect(situacionRevision('2026-09-10', 90, '2026-12-02')).toEqual({ tipo: 'proxima', proxima: '2026-12-09', dias: 7 })
    expect(situacionRevision('2026-09-03', 90, '2026-12-02')).toEqual({ tipo: 'proxima', proxima: '2026-12-02', dias: 0 })
    expect(situacionRevision('2026-08-30', 90, '2026-12-02')).toEqual({ tipo: 'vencida', proxima: '2026-11-28', dias: 4 })
  })
  it('suma días de calendario cruzando mes y año', () => {
    expect(situacionRevision('2026-12-15', 30, '2026-12-16')).toMatchObject({ proxima: '2027-01-14' })
    expect(situacionRevision('2028-02-01', 30, '2028-02-02')).toMatchObject({ proxima: '2028-03-02' }) // bisiesto
  })
  it('la última revisión de cada propiedad es la más reciente, venga la lista en el orden que venga', () => {
    const r = (id: string, propiedad_id: string, created_at: string) => ({ id, propiedad_id, created_at, fecha: created_at.slice(0, 10) }) as RevisionInventarioRenta
    const m = ultimasRevisiones([r('1', 'p1', '2026-05-01T10:00:00Z'), r('2', 'p1', '2026-08-01T10:00:00Z'), r('3', 'p2', '2026-07-01T10:00:00Z'), r('4', 'p1', '2026-08-01T09:00:00Z')])
    expect(m.get('p1')?.id).toBe('2')
    expect(m.get('p2')?.id).toBe('3')
    expect(m.get('p3')).toBeUndefined()
  })
})
