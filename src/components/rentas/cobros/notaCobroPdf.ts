// Nota de cobro al propietario en PDF: encabezado con la propiedad y el folio,
// datos del propietario y del periodo, las líneas (comisión, limpiezas,
// servicios) y el total. Con los mismos datos sale siempre el mismo documento.
// jsPDF se importa al generar, no al abrir la pestaña.
import type { NotaCobroRenta, PropiedadRenta } from '../../../types'
import { ESTADO_NOTA_LABEL, TIPO_LINEA_LABEL, folioNota } from '../../../domain/rentas/cobros'
import { nombreMes } from '../../../domain/rentas/finanzas'
import { formatCurrency, formatFechaCalendario, hoyLocalISO } from '../../../lib/format'

export interface DatosNotaCobro {
  nota: Pick<NotaCobroRenta, 'numero' | 'estado' | 'periodo' | 'moneda' | 'lineas' | 'total' | 'notas' | 'emitida_en' | 'pagada_en'>
  propiedad: Pick<PropiedadRenta, 'nombre'>
  /** Condominio de la propiedad; null = independiente. */
  proyecto?: string | null
  /** El propietario al que se le cobra (del contrato de administración o de la propiedad). */
  propietario?: string | null
  empresa?: string | null
  /** Fecha del documento (AAAA-MM-DD); por omisión la de emisión, o hoy. */
  fecha?: string
}

/** Las fuentes estándar del PDF no tienen «−» (U+2212). */
const pdfTexto = (t: string) => t.replace(/−/g, '-')
const sinAcentosArchivo = (t: string) => t.normalize('NFD').replace(/[̀-ͯ]/g, '')
  .toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '')

/** Lo que dice el documento (puro, para probarlo sin jsPDF). */
export function contenidoNotaCobro(d: DatosNotaCobro) {
  const { nota } = d
  const $ = (n: number) => formatCurrency(n, nota.moneda)
  const folio = folioNota(nota.numero)
  const fecha = d.fecha ?? (nota.emitida_en ? nota.emitida_en.slice(0, 10) : hoyLocalISO())
  return {
    titulo: 'NOTA DE COBRO',
    folio,
    estado: ESTADO_NOTA_LABEL[nota.estado],
    propiedad: d.propiedad.nombre,
    lugar: `${d.proyecto || 'Propiedad independiente'} · ${nombreMes(nota.periodo)}`,
    propietario: d.propietario || 'Sin propietario registrado',
    empresa: d.empresa ?? null,
    fecha: formatFechaCalendario(fecha),
    pagada: nota.pagada_en ? formatFechaCalendario(nota.pagada_en) : null,
    encabezado: ['Concepto', 'Detalle', 'Fecha', 'Cant.', 'Precio', 'Monto'],
    filas: nota.lineas.map(l => [
      TIPO_LINEA_LABEL[l.tipo], l.descripcion, l.fecha ? formatFechaCalendario(l.fecha) : '—',
      String(l.cantidad), $(l.precio), $(l.monto),
    ]),
    total: $(nota.total),
    notas: nota.notas?.trim() || null,
    archivo: `nota_cobro_${sinAcentosArchivo(d.propiedad.nombre)}_${nota.periodo}${nota.numero ? `_${folio.toLowerCase()}` : '_borrador'}.pdf`,
  }
}

const VERDE: [number, number, number] = [27, 59, 54]
const VERDE_CLARO: [number, number, number] = [238, 242, 236]
const TINTA: [number, number, number] = [21, 41, 31]
const GRIS: [number, number, number] = [126, 147, 137]
const LINEA: [number, number, number] = [225, 221, 208]

export async function descargarNotaCobro(d: DatosNotaCobro): Promise<void> {
  const { doc, archivo } = await construirNotaCobro(d)
  doc.save(archivo)
}

/** Arma el documento sin guardarlo. */
export async function construirNotaCobro(d: DatosNotaCobro) {
  const c = contenidoNotaCobro(d)
  const { default: jsPDF } = await import('jspdf')
  const { default: autoTable } = await import('jspdf-autotable')
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'letter' })
  const PW = doc.internal.pageSize.getWidth()
  const M = 14
  const t = (texto: string, x: number, y: number, o?: { align?: 'left' | 'right' | 'center'; maxWidth?: number }) =>
    doc.text(pdfTexto(texto), x, y, o)
  const fuente = (estilo: 'normal' | 'bold', tam: number, color: [number, number, number] = TINTA) => {
    doc.setFont('helvetica', estilo); doc.setFontSize(tam); doc.setTextColor(...color)
  }

  // Encabezado
  doc.setFillColor(...VERDE); doc.rect(0, 0, PW, 34, 'F')
  fuente('bold', 8, [200, 220, 210]); t(c.titulo, M, 11)
  fuente('bold', 20, [255, 255, 255]); t(c.propiedad, M, 21)
  fuente('normal', 10, [220, 232, 226]); t(c.lugar, M, 28)
  fuente('bold', 14, [255, 255, 255]); t(c.folio, PW - M, 14, { align: 'right' })
  fuente('normal', 8, [200, 220, 210])
  t(`${c.estado} · ${c.fecha}`, PW - M, 21, { align: 'right' })
  if (c.empresa) t(`Administra: ${c.empresa}`, PW - M, 28, { align: 'right' })

  // Datos
  let y = 44
  fuente('bold', 9, GRIS); t('COBRAR A', M, y)
  fuente('bold', 11); t(c.propietario, M, y + 6, { maxWidth: 110 })
  if (c.pagada) { fuente('bold', 9, VERDE); t(`Pagada el ${c.pagada}`, PW - M, y + 6, { align: 'right' }) }
  y += 14

  autoTable(doc, {
    startY: y,
    head: [c.encabezado],
    body: c.filas.map(f => f.map(pdfTexto)),
    margin: { left: M, right: M },
    styles: { font: 'helvetica', fontSize: 8.5, cellPadding: 2.2, textColor: TINTA, lineColor: LINEA, lineWidth: 0.2 },
    headStyles: { fillColor: VERDE_CLARO, textColor: VERDE, fontStyle: 'bold' },
    columnStyles: { 0: { cellWidth: 38 }, 2: { cellWidth: 22 }, 3: { cellWidth: 12, halign: 'right' }, 4: { cellWidth: 26, halign: 'right' }, 5: { cellWidth: 28, halign: 'right', fontStyle: 'bold' } },
    foot: [['', '', '', '', pdfTexto('Total a pagar'), pdfTexto(c.total)]],
    footStyles: { fillColor: VERDE, textColor: [255, 255, 255], fontStyle: 'bold', halign: 'right' },
  })
  const fin = (doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? y
  if (c.notas) {
    fuente('bold', 9, GRIS); t('NOTAS', M, fin + 10)
    fuente('normal', 9); doc.text(doc.splitTextToSize(pdfTexto(c.notas), PW - 2 * M) as string[], M, fin + 16)
  }
  return { doc, archivo: c.archivo }
}
