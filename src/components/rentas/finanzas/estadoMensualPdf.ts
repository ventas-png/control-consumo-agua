// Estado mensual de una propiedad en PDF, para enviárselo al propietario. Se ve
// como la pantalla de Finanzas: encabezado, cuatro mosaicos (ocupación,
// estadías, acreditación y lo que se acredita en su cuenta), las tarjetas de
// ocupación, ingresos del mes y estado de cuenta, y la tabla de reservas.
// No se guarda: con los mismos datos sale siempre el mismo documento.
// jsPDF se importa al generar, no al abrir la pestaña.
import type { CargoReservaRenta, ConceptoRenta, GastoRenta, LiquidacionRenta, PropiedadRenta, ReservaUnificada } from '../../../types'
import { CATEGORIA_CARGO_LABEL, TIPO_CARGO_LABEL, etiquetaReserva } from '../../../domain/rentas/cargos'
import {
  CARGO_GASTO_LABEL, CATEGORIA_GASTO_LABEL, claveReserva, etiquetaComisionPct, nombreMes, tieneDesglose, totalesDesglose, type ResumenMes,
} from '../../../domain/rentas/finanzas'
import { noches } from '../../../domain/rentas/logica'
import { nombrePais } from '../../../domain/shared/paises'
import { formatCurrency, formatFechaCalendario, hoyLocalISO } from '../../../lib/format'

export interface DatosEstadoMensual {
  /** Nombre de la administradora, si se conoce. */
  empresa?: string | null
  /** Condominio de la propiedad; null = independiente. */
  proyecto?: string | null
  propiedad: PropiedadRenta
  resumen: ResumenMes
  /** Reservas no canceladas que ENTRAN en el mes. */
  reservas: ReservaUnificada[]
  liquidaciones: Map<string, LiquidacionRenta>
  conceptos: ConceptoRenta[]
  /** Gastos de la propiedad en el mes. */
  gastos: GastoRenta[]
  /** Adicionales y reclamos COBRADOS en el mes (ya sumados en el resumen), con su reserva si se conoce. */
  cargos?: { cargo: CargoReservaRenta; reserva: Pick<ReservaUnificada, 'huesped_nombre' | 'codigo_confirmacion' | 'fecha_entrada' | 'fecha_salida'> | null }[]
  moneda: string
  /** Fecha de emisión (AAAA-MM-DD); por omisión, hoy. */
  emitido?: string
}

/** Lo que se recibe en la cuenta del propietario: el nombre que ve en pantalla y en el PDF. */
export const ETIQUETA_A_RECIBIR = 'Acreditación a recibir en cuenta'

/**
 * Las fuentes estándar del PDF no tienen «−» (U+2212): se imprimía como comillas
 * con las letras separadas. En el documento se usa el guion común.
 */
const pdfTexto = (t: string) => t.replace(/−/g, '-')

/** Lo que dice el documento (puro, para probarlo sin jsPDF). */
export function contenidoEstadoMensual(d: DatosEstadoMensual) {
  const { resumen: r, moneda } = d
  const $ = (n: number) => formatCurrency(n, moneda)
  const personas = `${r.personas} persona${r.personas === 1 ? '' : 's'}${r.personasPromedio === null ? '' : ` · ${r.personasPromedio} por estadía`}`

  const kpis = [
    { etiqueta: 'Ocupación', valor: `${r.ocupacionPct}%`, nota: `${r.nochesOcupadas} noches ocupadas · ${r.nochesLibres} libres` },
    { etiqueta: 'Estadías', valor: String(r.estadias), nota: personas + (r.cancelaciones > 0 ? ` · ${r.cancelaciones} cancelada${r.cancelaciones === 1 ? '' : 's'}` : '') },
    { etiqueta: 'Acreditación del mes', valor: $(r.acreditado), nota: r.totalHuesped > 0 ? `Los huéspedes pagaron ${$(r.totalHuesped)}` : 'Recibido por el anfitrión' },
    { etiqueta: ETIQUETA_A_RECIBIR, valor: $(r.pagoPropietario), nota: d.propiedad.propietario_nombre || 'Sin propietario registrado' },
  ]

  const ocupacion = {
    pct: r.ocupacionPct,
    resumen: `${r.nochesOcupadas} noches ocupadas · ${r.nochesLibres} libres de ${r.dias}`,
    filas: [
      ['Estadías recibidas', String(r.estadias)],
      ['Personas recibidas', String(r.personas)],
      ['Personas por estadía', r.personasPromedio === null ? '—' : String(r.personasPromedio)],
      ...(r.cancelaciones > 0 ? [['Cancelaciones', String(r.cancelaciones)]] : []),
      // Estadías por país (sin bandera: las fuentes estándar del PDF no tienen emoji).
      ...(r.porPais.length > 0 ? [['Estadías por país', ''] as [string, string]] : []),
      ...r.porPais.map(x => [`   ${x.pais ? nombrePais(x.pais) : 'Sin país registrado'}`, String(x.estadias)] as [string, string]),
    ] as [string, string][],
  }

  const ingresos = r.porConcepto
    .filter(x => x.concepto.bloque === 'anfitrion' && x.total !== 0)
    .map(x => ({ nombre: x.concepto.nombre, monto: x.total, resta: x.concepto.signo === -1 }))
  if (r.rentaContratos > 0) ingresos.push({ nombre: 'Renta de contratos', monto: r.rentaContratos, resta: false })
  if (r.ingresoCancelaciones > 0) ingresos.push({ nombre: 'Ingresos por cancelación', monto: r.ingresoCancelaciones, resta: false })
  if (r.adicionalesCobrados > 0) ingresos.push({ nombre: 'Adicionales cobrados', monto: r.adicionalesCobrados, resta: false })
  if (r.reclamosCobrados > 0) ingresos.push({ nombre: 'Reclamos cobrados (daños y faltantes)', monto: r.reclamosCobrados, resta: false })

  const estado: [string, string][] = [['Acreditación del mes', $(r.acreditado)]]
  if (r.ingresoCancelaciones > 0) estado.push(['  incluye ingresos por cancelación', $(r.ingresoCancelaciones)])
  if (r.adicionalesCobrados + r.reclamosCobrados > 0) {
    estado.push(['  incluye adicionales y reclamos cobrados', $(r.adicionalesCobrados + r.reclamosCobrados)])
  }
  // La comisión no se resta sola: es un gasto más del mes cuando la administradora la registra.
  estado.push(['− Gastos a su cargo', $(r.gastosPropietario)])
  if (r.comisionRegistrada > 0) {
    estado.push([`  incluye comisión de administración${etiquetaComisionPct(r.comisionPct)}`, $(r.comisionRegistrada)])
  }

  const reservas = {
    encabezado: ['Entrada', 'Salida', 'Noches', 'Reserva', 'Huésp.', 'Pagado por el huésped', 'Total recibido'],
    filas: d.reservas.map(x => {
      const importes = d.liquidaciones.get(claveReserva(x))?.importes
      const t = tieneDesglose(importes) ? totalesDesglose(d.conceptos, importes) : null
      return [
        formatFechaCalendario(x.fecha_entrada), formatFechaCalendario(x.fecha_salida), String(noches(x.fecha_entrada, x.fecha_salida)),
        x.codigo_confirmacion ? `${x.codigo_confirmacion} · ${x.huesped_nombre}` : x.huesped_nombre, String(x.num_huespedes),
        t ? $(t.huesped) : '—', $(t ? t.anfitrion : x.monto_total ?? 0),
      ]
    }),
    pie: ['', '', '', 'Totales', String(r.personas), r.totalHuesped > 0 ? $(r.totalHuesped) : '', $(r.acreditadoReservas)],
  }

  return {
    titulo: 'ESTADO MENSUAL DE LA PROPIEDAD',
    propiedad: d.propiedad.nombre,
    subtitulo: `${d.propiedad.nombre} · ${nombreMes(r.mes)}`,
    lugar: [d.proyecto ?? 'Propiedad independiente', nombreMes(r.mes)].join(' · '),
    empresa: d.empresa ?? null,
    propietario: d.propiedad.propietario_nombre || '—',
    emitido: formatFechaCalendario(d.emitido ?? hoyLocalISO()),
    kpis,
    ocupacion,
    ingresos: { filas: ingresos, total: ['Acreditación del mes', $(r.acreditado)] as [string, string], formato: $ },
    estado: {
      filas: estado,
      total: [ETIQUETA_A_RECIBIR, $(r.pagoPropietario)] as [string, string],
      nota: 'Ingresos del mes menos los gastos a su cargo registrados (comisión de administración, limpiezas y otros), detallados abajo.',
    },
    reservas,
    gastos: d.gastos.filter(g => g.a_cargo_de === 'propietario').map(g => [
      formatFechaCalendario(g.fecha), g.descripcion, CATEGORIA_GASTO_LABEL[g.categoria], CARGO_GASTO_LABEL[g.a_cargo_de], $(g.monto),
    ]),
    cargos: (d.cargos ?? [])
      .filter(x => x.cargo.cobrado_en?.slice(0, 7) === r.mes && x.cargo.moneda === moneda)
      .sort((a, b) => (a.cargo.cobrado_en ?? '').localeCompare(b.cargo.cobrado_en ?? ''))
      .map(({ cargo, reserva }) => [
        formatFechaCalendario(cargo.cobrado_en ?? cargo.fecha),
        `${TIPO_CARGO_LABEL[cargo.tipo]} · ${CATEGORIA_CARGO_LABEL[cargo.categoria]}`,
        // Un reclamo cobrado por menos de lo reclamado explica al propietario cuánto se reconoció y por qué.
        cargo.tipo === 'reclamo' && cargo.monto_reconocido !== null && Number(cargo.monto_reconocido) < Number(cargo.monto)
          ? `${cargo.descripcion}\nReclamado ${$(Number(cargo.monto))}, reconocido ${$(Number(cargo.monto_reconocido))}`
            + (cargo.justificacion ? `: ${cargo.justificacion}` : '')
          : cargo.descripcion,
        reserva ? etiquetaReserva(reserva) : '—',
        $(Number(cargo.monto_cobrado ?? 0)),
      ]),
    archivo: `estado_${d.propiedad.nombre.replace(/[^\p{L}\p{N}]+/gu, '_').toLowerCase()}_${r.mes}.pdf`,
  }
}

// Colores del tema de la app (src/index.css).
const VERDE: [number, number, number] = [27, 59, 54]      // --at-primary
const VERDE_CLARO: [number, number, number] = [238, 242, 236] // --at-primary-tint
const TINTA: [number, number, number] = [21, 41, 31]      // --at-ink
const GRIS: [number, number, number] = [126, 147, 137]    // --at-ink-3
const LINEA: [number, number, number] = [225, 221, 208]   // --at-line
const FONDO: [number, number, number] = [250, 247, 239]   // --at-surface-2

export async function descargarEstadoMensual(d: DatosEstadoMensual): Promise<void> {
  const { doc, archivo } = await construirEstadoMensual(d)
  doc.save(archivo)
}

/** Arma el documento sin guardarlo (lo usa la descarga; también sirve para revisarlo). */
export async function construirEstadoMensual(d: DatosEstadoMensual) {
  const c = contenidoEstadoMensual(d)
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
  /** Recorta un texto con «…» para que quepa en `ancho` mm. */
  const cabe = (texto: string, ancho: number) => {
    let s = pdfTexto(texto)
    if (doc.getTextWidth(s) <= ancho) return s
    while (s.length > 1 && doc.getTextWidth(`${s}…`) > ancho) s = s.slice(0, -1)
    return `${s.trimEnd()}…`
  }
  const tarjeta = (x: number, y: number, w: number, h: number) => {
    doc.setDrawColor(...LINEA); doc.setFillColor(255, 255, 255); doc.setLineWidth(0.3)
    doc.roundedRect(x, y, w, h, 2.5, 2.5, 'FD')
  }

  // ── Encabezado ──────────────────────────────────────────────────────────
  doc.setFillColor(...VERDE); doc.rect(0, 0, PW, 34, 'F')
  fuente('bold', 8, [200, 220, 210]); t(c.titulo, M, 11)
  fuente('bold', 20, [255, 255, 255]); t(c.propiedad, M, 21)
  fuente('normal', 10, [220, 232, 226]); t(c.lugar, M, 28)
  fuente('normal', 8, [200, 220, 210])
  if (c.empresa) t(`Administra: ${c.empresa}`, PW - M, 11, { align: 'right' })
  t(`Propietario: ${c.propietario}`, PW - M, 21, { align: 'right', maxWidth: 90 })
  t(`Emitido el ${c.emitido}`, PW - M, 28, { align: 'right' })

  // ── Mosaicos ────────────────────────────────────────────────────────────
  let y = 42
  const hueco = 4
  const wk = (ANCHO - hueco * 3) / 4
  const ALTO_KPI = 30
  c.kpis.forEach((k, i) => {
    const x = M + i * (wk + hueco)
    const destacado = i === c.kpis.length - 1
    tarjeta(x, y, wk, ALTO_KPI)
    if (destacado) { doc.setFillColor(...VERDE_CLARO); doc.roundedRect(x + 0.3, y + 0.3, wk - 0.6, ALTO_KPI - 0.6, 2.3, 2.3, 'F') }
    fuente('bold', 7, destacado ? VERDE : GRIS)
    doc.text((doc.splitTextToSize(pdfTexto(k.etiqueta), wk - 8) as string[]).slice(0, 2), x + 4, y + 6.5)
    fuente('bold', 15, destacado ? VERDE : TINTA); t(cabe(k.valor, wk - 8), x + 4, y + 18)
    fuente('normal', 6.8, GRIS)
    doc.text((doc.splitTextToSize(pdfTexto(k.nota), wk - 8) as string[]).slice(0, 2), x + 4, y + 23)
  })

  // ── Tarjetas: ocupación · ingresos · estado de cuenta ───────────────────
  y += ALTO_KPI + 6
  const wc = (ANCHO - hueco * 2) / 3
  // Filas del estado de cuenta: la etiqueta se parte en líneas si no cabe junto al monto.
  fuente('normal', 7.5)
  const filasEstado = c.estado.filas.map(([e, v]) => {
    const nota = e.startsWith('  ')
    const lineas = doc.splitTextToSize(pdfTexto(e.trim()), wc - 10 - 24 - (nota ? 3 : 0)) as string[]
    return { lineas, v, nota, alto: 3.4 * (lineas.length - 1) + 6 }
  })
  const altoEstado = filasEstado.reduce((a, f) => a + f.alto, 0)
  const FILA_INGRESO = 8.2
  // La más alta de las tres manda: ocupación (filas), ingresos (conceptos) o estado (filas + total + nota).
  const alto = Math.max(
    45 + c.ocupacion.filas.length * 5.6,
    27 + Math.max(1, c.ingresos.filas.length) * FILA_INGRESO,
    46 + altoEstado,
  )
  const xs = [M, M + wc + hueco, M + 2 * (wc + hueco)]
  xs.forEach(x => tarjeta(x, y, wc, alto))
  const titulo = (x: number, texto: string) => { fuente('bold', 9.5); t(texto, x + 5, y + 8) }

  // Ocupación
  {
    const x = xs[0]
    titulo(x, 'Ocupación')
    fuente('bold', 22); t(`${c.ocupacion.pct}%`, x + 5, y + 20)
    const wb = wc - 10
    doc.setFillColor(...LINEA); doc.roundedRect(x + 5, y + 24, wb, 3.2, 1.6, 1.6, 'F')
    if (c.ocupacion.pct > 0) { doc.setFillColor(...VERDE); doc.roundedRect(x + 5, y + 24, Math.max(3.2, wb * c.ocupacion.pct / 100), 3.2, 1.6, 1.6, 'F') }
    fuente('normal', 7.5); t(cabe(c.ocupacion.resumen, wb), x + 5, y + 33)
    c.ocupacion.filas.forEach(([e, v], i) => {
      const yy = y + 41 + i * 5.6
      fuente('normal', 7.5, GRIS); t(e, x + 5, yy)
      fuente('normal', 7.5); t(v, x + wc - 5, yy, { align: 'right' })
    })
  }

  // Ingresos del mes: nombre y monto en una línea, la barra debajo a todo el ancho.
  {
    const x = xs[1]
    titulo(x, 'Ingresos del mes')
    const maximo = Math.max(1, ...c.ingresos.filas.map(f => f.monto))
    const wb = wc - 10
    c.ingresos.filas.forEach((f, i) => {
      const yy = y + 16 + i * FILA_INGRESO
      const monto = `${f.resta ? '-' : ''}${c.ingresos.formato(f.monto)}`
      fuente('normal', 7.2)
      const wMonto = doc.getTextWidth(pdfTexto(monto))
      t(cabe(`${f.resta ? '− ' : ''}${f.nombre}`, wb - wMonto - 3), x + 5, yy)
      t(monto, x + wc - 5, yy, { align: 'right' })
      const wf = Math.max(0.8, wb * Math.min(1, f.monto / maximo))
      if (f.resta) { doc.setDrawColor(...VERDE); doc.setFillColor(...VERDE_CLARO); doc.setLineWidth(0.2); doc.roundedRect(x + 5, yy + 1.2, wf, 1.8, 0.9, 0.9, 'FD') }
      else { doc.setFillColor(...VERDE); doc.roundedRect(x + 5, yy + 1.2, wf, 1.8, 0.9, 0.9, 'F') }
    })
    const yt = y + 16 + Math.max(1, c.ingresos.filas.length) * FILA_INGRESO
    doc.setDrawColor(...LINEA); doc.setLineWidth(0.3); doc.line(x + 5, yt - 2.5, x + wc - 5, yt - 2.5)
    fuente('bold', 8); t(c.ingresos.total[0], x + 5, yt + 2.5)
    t(c.ingresos.total[1], x + wc - 5, yt + 2.5, { align: 'right' })
    if (c.ingresos.filas.length === 0) { fuente('normal', 7.5, GRIS); t('Sin ingresos este mes.', x + 5, y + 16) }
  }

  // Estado de cuenta del propietario
  {
    const x = xs[2]
    titulo(x, 'Estado del propietario')
    let yy = y + 16
    filasEstado.forEach(f => {
      fuente('normal', f.nota ? 6.8 : 7.5, f.nota ? GRIS : TINTA)
      doc.text(f.lineas, x + 5 + (f.nota ? 3 : 0), yy)
      t(f.v, x + wc - 5, yy, { align: 'right' })
      yy += f.alto
    })
    const yt = yy + 2
    doc.setFillColor(...VERDE_CLARO); doc.roundedRect(x + 3, yt - 4, wc - 6, 14, 1.8, 1.8, 'F')
    fuente('bold', 7.5, VERDE); t(c.estado.total[0], x + 6, yt + 1)
    fuente('bold', 12, VERDE); t(c.estado.total[1], x + wc - 6, yt + 7.5, { align: 'right' })
    fuente('normal', 6.5, GRIS)
    doc.text(doc.splitTextToSize(pdfTexto(c.estado.nota), wc - 10) as string[], x + 5, yt + 16)
  }

  // ── Reservas del mes ────────────────────────────────────────────────────
  y += alto + 9
  fuente('bold', 11); t('Reservas del mes', M, y)
  autoTable(doc, {
    startY: y + 3, margin: { left: M, right: M, bottom: 18 },
    head: [c.reservas.encabezado.map(pdfTexto)],
    body: c.reservas.filas.length > 0 ? c.reservas.filas.map(f => f.map(pdfTexto)) : [['Sin estadías que entren este mes', '', '', '', '', '', '']],
    foot: c.reservas.filas.length > 0 ? [c.reservas.pie.map(pdfTexto)] : undefined,
    theme: 'plain',
    styles: { fontSize: 8, cellPadding: { top: 2.2, bottom: 2.2, left: 2, right: 2 }, textColor: TINTA, lineColor: LINEA },
    headStyles: { fillColor: VERDE, textColor: 255, fontStyle: 'bold', fontSize: 7.5 },
    footStyles: { fillColor: VERDE_CLARO, textColor: VERDE, fontStyle: 'bold' },
    alternateRowStyles: { fillColor: FONDO },
    columnStyles: { 2: { halign: 'right' }, 4: { halign: 'right' }, 5: { halign: 'right' }, 6: { halign: 'right', fontStyle: 'bold' } },
    didParseCell: h => {
      if ((h.section === 'head' || h.section === 'foot') && [2, 4, 5, 6].includes(h.column.index)) h.cell.styles.halign = 'right'
    },
  })

  if (c.gastos.length > 0) {
    const yg = ultimaY() + 9
    fuente('bold', 11); t('Gastos a cargo del propietario', M, yg)
    autoTable(doc, {
      startY: yg + 3, margin: { left: M, right: M, bottom: 18 },
      head: [['Fecha', 'Gasto', 'Categoría', 'A cargo de', 'Monto']], body: c.gastos.map(f => f.map(pdfTexto)),
      theme: 'plain',
      styles: { fontSize: 8, cellPadding: 2, textColor: TINTA },
      headStyles: { fillColor: [90, 105, 98], textColor: 255, fontStyle: 'bold', fontSize: 7.5 },
      alternateRowStyles: { fillColor: FONDO },
      columnStyles: { 4: { halign: 'right' } },
      didParseCell: h => { if (h.section === 'head' && h.column.index === 4) h.cell.styles.halign = 'right' },
    })
  }

  if (c.cargos.length > 0) {
    const yc = ultimaY() + 9
    fuente('bold', 11); t('Adicionales y reclamos cobrados', M, yc)
    autoTable(doc, {
      startY: yc + 3, margin: { left: M, right: M, bottom: 18 },
      head: [['Cobrado el', 'Tipo', 'Concepto', 'Reserva', 'Monto']], body: c.cargos.map(f => f.map(pdfTexto)),
      theme: 'plain',
      styles: { fontSize: 8, cellPadding: 2, textColor: TINTA },
      headStyles: { fillColor: [90, 105, 98], textColor: 255, fontStyle: 'bold', fontSize: 7.5 },
      alternateRowStyles: { fillColor: FONDO },
      columnStyles: { 4: { halign: 'right' } },
      didParseCell: h => { if (h.section === 'head' && h.column.index === 4) h.cell.styles.halign = 'right' },
    })
  }

  // ── Pie de cada página ──────────────────────────────────────────────────
  const paginas = doc.getNumberOfPages()
  for (let p = 1; p <= paginas; p++) {
    doc.setPage(p)
    doc.setDrawColor(...LINEA); doc.setLineWidth(0.3); doc.line(M, PH - 12, PW - M, PH - 12)
    fuente('normal', 7, GRIS)
    t(`${c.subtitulo}${c.empresa ? ` · ${c.empresa}` : ''}`, M, PH - 7.5)
    t(`Página ${p} de ${paginas}`, PW - M, PH - 7.5, { align: 'right' })
  }
  return { doc, archivo: c.archivo }
}
