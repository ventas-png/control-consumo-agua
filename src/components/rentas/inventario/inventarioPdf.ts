// Los dos documentos del inventario de una propiedad:
//   · HOJA DE INVENTARIO — todo lo asignado a la propiedad, ambiente por
//     ambiente, con su estado y una columna en blanco para anotar a mano. Sirve
//     para entregar la propiedad, para colgarla en la unidad o para llevarla
//     impresa a una revisión. Lleva líneas de firma.
//   · ACTA DE REVISIÓN — lo que encontró una revisión ya registrada: cómo estaba
//     cada artículo, cómo quedó, qué hay que reponer.
// No se guardan: con los mismos datos sale siempre el mismo documento.
// jsPDF se importa al generar, no al abrir la pestaña.
import type { ArticuloInventarioRenta, PropiedadRenta, RevisionInventarioItem, RevisionInventarioRenta } from '../../../types'
import { CATEGORIA_INVENTARIO_LABEL, ESTADO_ARTICULO_LABEL, resumenInventario } from '../../../domain/rentas/logica'
import { agruparPorAmbiente, SIN_AMBIENTE } from '../../../domain/rentas/inventarioRevision'
import { formatCurrency, formatFechaCalendario, hoyLocalISO } from '../../../lib/format'

/** Las fuentes estándar del PDF no tienen «−» (U+2212). */
const pdfTexto = (t: string) => t.replace(/−/g, '-')
const archivoDe = (prefijo: string, nombre: string, fecha: string) =>
  `${prefijo}_${nombre.replace(/[^\p{L}\p{N}]+/gu, '_').replace(/^_|_$/g, '').toLowerCase()}_${fecha}.pdf`

interface Encabezado {
  titulo: string
  propiedad: string
  /** Condominio y dirección, o «Propiedad independiente». */
  lugar: string
  empresa: string | null
  /** Línea de la derecha: «Emitido el …» / «Revisado el …». */
  fecha: string
  /** Segunda línea de la derecha (quién revisó, propietario…). */
  detalle: string | null
}

function lugarDe(p: PropiedadRenta, proyecto?: string | null): string {
  return [proyecto || (p.project_id ? null : 'Propiedad independiente'), p.direccion, p.ciudad].filter(Boolean).join(' · ')
}

// ── Hoja de inventario ──────────────────────────────────────────────────────

export interface DatosHojaInventario {
  empresa?: string | null
  /** Condominio de la propiedad; null = independiente. */
  proyecto?: string | null
  propiedad: PropiedadRenta
  articulos: ArticuloInventarioRenta[]
  moneda: string
  /** Última revisión registrada de la propiedad, si la hay. */
  ultimaRevision?: Pick<RevisionInventarioRenta, 'fecha' | 'realizada_por_nombre'> | null
  /** Fecha de emisión (AAAA-MM-DD); por omisión, hoy. */
  emitido?: string
}

/** Lo que dice la hoja (puro, para probarlo sin jsPDF). */
export function contenidoHojaInventario(d: DatosHojaInventario) {
  const emitido = d.emitido ?? hoyLocalISO()
  const r = resumenInventario(d.articulos)
  const $ = (n: number) => formatCurrency(n, d.moneda)
  const grupos = agruparPorAmbiente(d.articulos).map(g => ({
    ambiente: g.ambiente,
    unidades: g.articulos.reduce((s, a) => s + a.cantidad, 0),
    filas: g.articulos.map(a => [
      a.nombre + (a.numero_serie ? `\nSerie ${a.numero_serie}` : ''),
      CATEGORIA_INVENTARIO_LABEL[a.categoria],
      String(a.cantidad),
      a.valor_unitario === null ? '—' : $(a.valor_unitario * a.cantidad),
      ESTADO_ARTICULO_LABEL[a.estado] + (a.requiere_reemplazo ? '\nReemplazar' : ''),
      // Columna para anotar a mano; si la última revisión dejó una nota, va impresa.
      a.nota_revision ?? '',
    ]),
  }))
  return {
    encabezado: {
      titulo: 'INVENTARIO DE LA PROPIEDAD',
      propiedad: d.propiedad.nombre,
      lugar: lugarDe(d.propiedad, d.proyecto),
      empresa: d.empresa ?? null,
      fecha: `Emitido el ${formatFechaCalendario(emitido)}`,
      detalle: d.ultimaRevision
        ? `Última revisión: ${formatFechaCalendario(d.ultimaRevision.fecha)} · ${d.ultimaRevision.realizada_por_nombre}`
        : 'Sin revisiones registradas',
    } satisfies Encabezado,
    kpis: [
      { etiqueta: 'Artículos', valor: String(r.articulos), nota: `${r.unidades} unidades` },
      { etiqueta: 'Valor del inventario', valor: $(r.valor), nota: 'Sin contar lo faltante' },
      { etiqueta: 'Dañados o faltantes', valor: String(r.danados + r.faltantes), nota: `Dañados: ${r.danados} · Faltantes: ${r.faltantes}` },
      { etiqueta: 'Por reemplazar', valor: String(r.porReemplazar), nota: r.porReemplazar === 0 ? 'Nada pendiente' : 'Marcados en la revisión' },
    ],
    columnas: ['Artículo', 'Categoría', 'Cant.', 'Valor', 'Estado', 'Observaciones'],
    grupos,
    vacio: d.articulos.length === 0 ? 'Esta propiedad no tiene artículos registrados.' : null,
    firmas: ['Entrega', 'Recibe'],
    archivo: archivoDe('inventario', d.propiedad.nombre, emitido),
  }
}

// ── Acta de revisión ────────────────────────────────────────────────────────

export interface DatosActaRevision {
  empresa?: string | null
  proyecto?: string | null
  propiedad: PropiedadRenta
  revision: RevisionInventarioRenta
  items: RevisionInventarioItem[]
}

const orden = (a: string, b: string) => a.localeCompare(b, 'es', { sensitivity: 'base', numeric: true })

/** Lo que dice el acta (puro). */
export function contenidoActaRevision(d: DatosActaRevision) {
  const { revision: r } = d
  const porAmbiente = new Map<string, RevisionInventarioItem[]>()
  for (const it of d.items) {
    const amb = (it.ambiente ?? '').trim() || SIN_AMBIENTE
    porAmbiente.set(amb, [...(porAmbiente.get(amb) ?? []), it])
  }
  const grupos = [...porAmbiente.entries()]
    .sort(([a], [b]) => (a === SIN_AMBIENTE ? 1 : 0) - (b === SIN_AMBIENTE ? 1 : 0) || orden(a, b))
    .map(([ambiente, items]) => ({
      ambiente,
      filas: [...items].sort((x, y) => orden(x.nombre, y.nombre)).map(it => [
        it.nombre,
        String(it.cantidad),
        ESTADO_ARTICULO_LABEL[it.estado_anterior],
        ESTADO_ARTICULO_LABEL[it.estado],
        it.requiere_reemplazo ? 'Sí' : '',
        it.nota ?? '',
      ]),
      /** Índices de fila cuyo estado cambió (se resaltan). */
      cambiaron: [...items].sort((x, y) => orden(x.nombre, y.nombre))
        .map((it, i) => (it.estado !== it.estado_anterior ? i : -1)).filter(i => i >= 0),
    }))
  // Lo que pide acción, en una lista aparte al principio: es lo que se lee primero.
  const atencion = d.items
    .filter(it => it.requiere_reemplazo || it.estado === 'danado' || it.estado === 'faltante')
    .sort((x, y) => orden(x.nombre, y.nombre))
    .map(it => [
      it.nombre + (it.ambiente ? ` (${it.ambiente})` : ''),
      it.requiere_reemplazo ? 'Reemplazar' : ESTADO_ARTICULO_LABEL[it.estado],
      it.nota ?? '',
    ])
  return {
    encabezado: {
      titulo: 'ACTA DE REVISIÓN DE INVENTARIO',
      propiedad: d.propiedad.nombre,
      lugar: lugarDe(d.propiedad, d.proyecto),
      empresa: d.empresa ?? null,
      fecha: `Revisado el ${formatFechaCalendario(r.fecha)}`,
      detalle: `Por ${r.realizada_por_nombre}`,
    } satisfies Encabezado,
    kpis: [
      { etiqueta: 'Artículos revisados', valor: String(r.articulos), nota: `Con cambios: ${r.cambios}` },
      { etiqueta: 'En buen estado', valor: String(r.buenos), nota: `Regulares: ${r.regulares}` },
      { etiqueta: 'Dañados o faltantes', valor: String(r.danados + r.faltantes), nota: `Dañados: ${r.danados} · Faltantes: ${r.faltantes}` },
      { etiqueta: 'Por reemplazar', valor: String(r.por_reemplazar), nota: r.por_reemplazar === 0 ? 'Nada pendiente' : 'Ver detalle abajo' },
    ],
    notas: r.notas,
    atencion: { columnas: ['Requiere atención', 'Acción', 'Observación'], filas: atencion },
    columnas: ['Artículo', 'Cant.', 'Estaba', 'Quedó', 'Reemplazar', 'Observación'],
    grupos,
    firmas: ['Revisó', 'Recibe conforme'],
    archivo: archivoDe('revision_inventario', d.propiedad.nombre, r.fecha),
  }
}

// ── Dibujo ──────────────────────────────────────────────────────────────────

// Colores del tema de la app (src/index.css), los mismos del estado mensual.
const VERDE: [number, number, number] = [27, 59, 54]
const VERDE_CLARO: [number, number, number] = [238, 242, 236]
const TINTA: [number, number, number] = [21, 41, 31]
const GRIS: [number, number, number] = [126, 147, 137]
const LINEA: [number, number, number] = [225, 221, 208]
const AVISO: [number, number, number] = [180, 83, 9]
const AVISO_CLARO: [number, number, number] = [255, 247, 237]

interface Documento {
  encabezado: Encabezado
  kpis: Array<{ etiqueta: string; valor: string; nota: string }>
  notas?: string | null
  atencion?: { columnas: string[]; filas: string[][] }
  columnas: string[]
  grupos: Array<{ ambiente: string; unidades?: number; filas: string[][]; cambiaron?: number[] }>
  vacio?: string | null
  firmas: string[]
  /** Anchos de columna en mm; la que falta se reparte el resto. */
  anchos: Record<number, number>
  /** Columnas alineadas a la derecha. */
  derecha: number[]
  /** Columnas donde «Reemplazar», «Sí», «Dañado» o «Faltante» se pintan como aviso. */
  columnasAviso: number[]
}

async function construir(c: Documento) {
  const { default: jsPDF } = await import('jspdf')
  const { default: autoTable } = await import('jspdf-autotable')
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'letter' })
  const PW = doc.internal.pageSize.getWidth()
  const PH = doc.internal.pageSize.getHeight()
  const M = 14
  const ANCHO = PW - 2 * M
  const ultimaY = () => (doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? 0
  const t = (texto: string, x: number, y: number, o?: { align?: 'left' | 'right' | 'center'; maxWidth?: number }) =>
    doc.text(pdfTexto(texto), x, y, o)
  const fuente = (estilo: 'normal' | 'bold', tam: number, color: [number, number, number] = TINTA) => {
    doc.setFont('helvetica', estilo); doc.setFontSize(tam); doc.setTextColor(...color)
  }
  const cabe = (texto: string, ancho: number) => {
    let s = pdfTexto(texto)
    if (doc.getTextWidth(s) <= ancho) return s
    while (s.length > 1 && doc.getTextWidth(`${s}…`) > ancho) s = s.slice(0, -1)
    return `${s.trimEnd()}…`
  }

  // ── Encabezado ────────────────────────────────────────────────────────
  const e = c.encabezado
  doc.setFillColor(...VERDE); doc.rect(0, 0, PW, 34, 'F')
  fuente('bold', 8, [200, 220, 210]); t(e.titulo, M, 11)
  fuente('bold', 19, [255, 255, 255]); t(cabe(e.propiedad, ANCHO * 0.62), M, 21)
  fuente('normal', 9.5, [220, 232, 226]); t(cabe(e.lugar, ANCHO * 0.62), M, 28)
  fuente('normal', 8, [200, 220, 210])
  if (e.empresa) t(cabe(`Administra: ${e.empresa}`, ANCHO * 0.36), PW - M, 11, { align: 'right' })
  t(e.fecha, PW - M, 21, { align: 'right' })
  if (e.detalle) t(cabe(e.detalle, ANCHO * 0.36), PW - M, 28, { align: 'right' })

  // ── Mosaicos ──────────────────────────────────────────────────────────
  let y = 41
  const hueco = 4
  const wk = (ANCHO - hueco * 3) / 4
  c.kpis.forEach((k, i) => {
    const x = M + i * (wk + hueco)
    const aviso = i >= 2 && k.valor !== '0'
    doc.setDrawColor(...LINEA); doc.setFillColor(...(aviso ? AVISO_CLARO : [255, 255, 255] as [number, number, number])); doc.setLineWidth(0.3)
    doc.roundedRect(x, y, wk, 24, 2.5, 2.5, 'FD')
    fuente('bold', 7, GRIS); t(cabe(k.etiqueta, wk - 8), x + 4, y + 6.5)
    fuente('bold', 14, aviso ? AVISO : TINTA); t(cabe(k.valor, wk - 8), x + 4, y + 15)
    fuente('normal', 6.8, GRIS); t(cabe(k.nota, wk - 8), x + 4, y + 20.5)
  })
  y += 24 + 7

  if (c.notas) {
    fuente('bold', 8, GRIS); t('NOTAS DE LA REVISIÓN', M, y)
    fuente('normal', 9)
    const lineas = doc.splitTextToSize(pdfTexto(c.notas), ANCHO) as string[]
    doc.text(lineas, M, y + 5)
    y += 5 + lineas.length * 4.2 + 4
  }

  const estiloBase = { font: 'helvetica', fontSize: 8.5, textColor: TINTA, lineColor: LINEA, lineWidth: 0.2, cellPadding: 1.8, overflow: 'linebreak' as const, valign: 'top' as const }

  if (c.atencion && c.atencion.filas.length > 0) {
    autoTable(doc, {
      startY: y, margin: { left: M, right: M }, theme: 'grid',
      head: [c.atencion.columnas], body: c.atencion.filas.map(f => f.map(pdfTexto)),
      styles: estiloBase,
      headStyles: { fillColor: AVISO, textColor: [255, 255, 255], fontStyle: 'bold', fontSize: 8 },
      columnStyles: { 0: { cellWidth: 70 }, 1: { cellWidth: 28, fontStyle: 'bold', textColor: AVISO } },
    })
    y = ultimaY() + 7
  }

  if (c.vacio) { fuente('normal', 10, GRIS); t(c.vacio, M, y + 4); y += 12 }

  // ── Una tabla por ambiente ────────────────────────────────────────────
  const columnStyles: Record<number, { cellWidth?: number; halign?: 'right' | 'left' }> = {}
  for (const [i, w] of Object.entries(c.anchos)) columnStyles[Number(i)] = { cellWidth: w }
  for (const i of c.derecha) columnStyles[i] = { ...columnStyles[i], halign: 'right' }
  for (const g of c.grupos) {
    // El título del ambiente no se queda solo al pie de la página.
    if (y > PH - 45) { doc.addPage(); y = 18 }
    doc.setFillColor(...VERDE_CLARO); doc.rect(M, y, ANCHO, 7, 'F')
    fuente('bold', 9.5, VERDE); t(g.ambiente.toUpperCase(), M + 2.5, y + 4.9)
    fuente('normal', 8, GRIS)
    t(`${g.filas.length} artículo${g.filas.length === 1 ? '' : 's'}${g.unidades !== undefined ? ` · ${g.unidades} unidades` : ''}`, PW - M - 2.5, y + 4.9, { align: 'right' })
    const cambiaron = new Set(g.cambiaron ?? [])
    autoTable(doc, {
      startY: y + 7, margin: { left: M, right: M, bottom: 18 }, theme: 'grid',
      head: [c.columnas], body: g.filas.map(f => f.map(pdfTexto)),
      styles: estiloBase,
      headStyles: { fillColor: VERDE, textColor: [255, 255, 255], fontStyle: 'bold', fontSize: 8 },
      columnStyles,
      didParseCell: (h) => {
        if (h.section !== 'body') return
        if (cambiaron.has(h.row.index)) h.cell.styles.fillColor = AVISO_CLARO
        const texto = Array.isArray(h.cell.text) ? h.cell.text.join(' ') : String(h.cell.text)
        if (c.columnasAviso.includes(h.column.index) && /Reemplazar|Sí|Dañado|Faltante/.test(texto)) {
          h.cell.styles.textColor = AVISO; h.cell.styles.fontStyle = 'bold'
        }
      },
    })
    y = ultimaY() + 6
  }

  // ── Firmas ────────────────────────────────────────────────────────────
  if (y > PH - 48) { doc.addPage(); y = 24 }
  y = Math.max(y + 14, PH - 46)
  const wf = (ANCHO - 16) / c.firmas.length
  c.firmas.forEach((f, i) => {
    const x = M + i * (wf + 16)
    doc.setDrawColor(...TINTA); doc.setLineWidth(0.3); doc.line(x, y, x + wf, y)
    fuente('bold', 8.5); t(f, x, y + 4.5)
    fuente('normal', 7.5, GRIS); t('Nombre, firma y fecha', x, y + 8.5)
  })

  // ── Pie en todas las páginas ──────────────────────────────────────────
  const paginas = doc.getNumberOfPages()
  for (let p = 1; p <= paginas; p++) {
    doc.setPage(p)
    doc.setDrawColor(...LINEA); doc.setLineWidth(0.2); doc.line(M, PH - 11, PW - M, PH - 11)
    fuente('normal', 7, GRIS)
    t(cabe(`${e.propiedad} · ${e.fecha}`, ANCHO - 30), M, PH - 7)
    t(`Página ${p} de ${paginas}`, PW - M, PH - 7, { align: 'right' })
  }
  return doc
}

/** Arma la hoja sin guardarla (la usa la descarga; también sirve para revisarla). */
export async function construirHojaInventario(d: DatosHojaInventario) {
  const c = contenidoHojaInventario(d)
  // Artículo · Categoría · Cant. · Valor · Estado · Observaciones (el resto del ancho)
  const doc = await construir({ ...c, anchos: { 1: 26, 2: 13, 3: 26, 4: 22, 5: 46 }, derecha: [2, 3], columnasAviso: [4] })
  return { doc, archivo: c.archivo }
}

export async function descargarHojaInventario(d: DatosHojaInventario): Promise<void> {
  const { doc, archivo } = await construirHojaInventario(d)
  doc.save(archivo)
}

export async function construirActaRevision(d: DatosActaRevision) {
  const c = contenidoActaRevision(d)
  // Artículo · Cant. · Estaba · Quedó · Reemplazar · Observación
  const doc = await construir({ ...c, anchos: { 1: 13, 2: 22, 3: 22, 4: 22, 5: 52 }, derecha: [1], columnasAviso: [3, 4] })
  return { doc, archivo: c.archivo }
}

export async function descargarActaRevision(d: DatosActaRevision): Promise<void> {
  const { doc, archivo } = await construirActaRevision(d)
  doc.save(archivo)
}
