// Maquetación del informe: convierte el modelo `Informe` (logic.ts) en un PDF
// (pdf.ts). Módulo puro: recibe datos ya calculados, no consulta nada.
//
// ESTRUCTURA
//   Página 1   · encabezado, resumen de la empresa (totales por moneda) y una
//                tabla con una fila por proyecto.
//   Siguientes · una sección por proyecto: «lo más relevante», y un bloque por
//                módulo activo (Agua, Condominios, Rentas) más la actividad del equipo.
//   Pie        · empresa, periodo y «Página X de Y» en todas.

import { PdfDoc, hex, recortar, partirLineas, type Rgb } from './pdf.ts'
import { dinero, entero, type Informe, type InformeProyecto, type ResumenActividad } from './logic.ts'

const C = {
  marca: hex('#0d9488'),
  marcaOscura: hex('#0f766e'),
  tinta: hex('#0f172a'),
  tinta2: hex('#475569'),
  tinta3: hex('#94a3b8'),
  linea: hex('#e2e8f0'),
  fondo: hex('#f1f5f9'),
  alerta: hex('#b45309'),
  alertaFondo: hex('#fffbeb'),
  blanco: [1, 1, 1] as Rgb,
  agua: hex('#0284c7'),
  condominio: hex('#7c3aed'),
  rentas: hex('#db2777'),
  equipo: hex('#475569'),
}

const MARGEN = 40
const PIE = 46

interface Lienzo { doc: PdfDoc; y: number; ancho: number }

function nuevaPagina(l: Lienzo): void {
  l.doc.addPage()
  l.y = MARGEN + 8
}

/** Garantiza `alto` puntos libres antes del pie; si no caben, salta de página. */
function reservar(l: Lienzo, alto: number): void {
  if (l.y + alto > l.doc.height - PIE) nuevaPagina(l)
}

function tituloBloque(l: Lienzo, texto: string, color: Rgb): void {
  reservar(l, 60)
  l.doc.rect(MARGEN, l.y, 3, 13, { fill: color })
  l.doc.text(texto.toUpperCase(), MARGEN + 9, l.y + 10.5, { size: 9.5, bold: true, color })
  l.y += 22
}

interface Indicador { etiqueta: string; valor: string; nota?: string; alerta?: boolean }

/** Fila de tarjetas de indicador, repartidas en `columnas` iguales. */
function indicadores(l: Lienzo, items: Indicador[], columnas = 4): void {
  const hueco = 8
  const w = (l.ancho - hueco * (columnas - 1)) / columnas
  const alto = 46
  for (let i = 0; i < items.length; i += columnas) {
    reservar(l, alto + 8)
    items.slice(i, i + columnas).forEach((it, j) => {
      const x = MARGEN + j * (w + hueco)
      l.doc.rect(x, l.y, w, alto, { fill: it.alerta ? C.alertaFondo : C.fondo })
      l.doc.text(recortar(it.etiqueta, w - 16, 7.5), x + 8, l.y + 13, { size: 7.5, color: C.tinta2 })
      l.doc.text(recortar(it.valor, w - 16, 13, true), x + 8, l.y + 29, { size: 13, bold: true, color: it.alerta ? C.alerta : C.tinta })
      if (it.nota) l.doc.text(recortar(it.nota, w - 16, 7), x + 8, l.y + 40, { size: 7, color: C.tinta3 })
    })
    l.y += alto + 8
  }
  l.y += 4
}

interface Columna { titulo: string; ancho: number; derecha?: boolean }

function tabla(l: Lienzo, columnas: Columna[], filas: string[][], opts: { negritaUltima?: boolean } = {}): void {
  const total = columnas.reduce((s, c) => s + c.ancho, 0)
  const escala = l.ancho / total
  const anchos = columnas.map(c => c.ancho * escala)
  const altoFila = 17
  const cabecera = () => {
    l.doc.rect(MARGEN, l.y, l.ancho, altoFila, { fill: C.marcaOscura })
    let x = MARGEN
    columnas.forEach((c, i) => {
      const t = recortar(c.titulo, anchos[i] - 10, 7.5, true)
      l.doc.text(t, c.derecha ? x + anchos[i] - 6 : x + 6, l.y + 11.5, { size: 7.5, bold: true, color: C.blanco, align: c.derecha ? 'right' : 'left' })
      x += anchos[i]
    })
    l.y += altoFila
  }
  reservar(l, altoFila * 2 + 4)
  cabecera()
  filas.forEach((fila, n) => {
    if (l.y + altoFila > l.doc.height - PIE) { nuevaPagina(l); cabecera() }
    if (n % 2 === 1) l.doc.rect(MARGEN, l.y, l.ancho, altoFila, { fill: C.fondo })
    const negrita = opts.negritaUltima === true && n === filas.length - 1
    let x = MARGEN
    columnas.forEach((c, i) => {
      const t = recortar(fila[i] ?? '', anchos[i] - 10, 8.5, negrita)
      l.doc.text(t, c.derecha ? x + anchos[i] - 6 : x + 6, l.y + 11.5, { size: 8.5, bold: negrita, color: C.tinta, align: c.derecha ? 'right' : 'left' })
      x += anchos[i]
    })
    l.y += altoFila
  })
  l.doc.line(MARGEN, l.y, MARGEN + l.ancho, l.y, { color: C.linea })
  l.y += 14
}

/** Barras horizontales «nombre ▬▬▬ 12» en una columna de ancho `w` a partir de `x`. Devuelve la y final. */
function barras(l: Lienzo, x: number, y: number, w: number, titulo: string, datos: Array<[string, number]>, color: Rgb): number {
  l.doc.text(titulo, x, y + 8, { size: 8, bold: true, color: C.tinta2 })
  let cursor = y + 16
  const max = Math.max(1, ...datos.map(d => d[1]))
  const wEtiqueta = w * 0.42
  const wBarra = w - wEtiqueta - 34
  for (const [nombre, n] of datos) {
    l.doc.text(recortar(nombre, wEtiqueta - 6, 8), x, cursor + 8, { size: 8, color: C.tinta })
    l.doc.rect(x + wEtiqueta, cursor + 1.5, wBarra, 8, { fill: C.fondo })
    l.doc.rect(x + wEtiqueta, cursor + 1.5, Math.max(1.5, (wBarra * n) / max), 8, { fill: color })
    l.doc.text(entero(n), x + w, cursor + 8, { size: 8, bold: true, color: C.tinta, align: 'right' })
    cursor += 14
  }
  return cursor
}

function variacion(pct: number | null): string {
  if (pct === null) return 'sin periodo anterior para comparar'
  if (pct === 0) return 'igual que el periodo anterior'
  return `${pct > 0 ? '+' : '–'}${Math.abs(pct)}% frente al periodo anterior`
}

const pctDe = (parte: number, total: number): string => (total > 0 ? `${Math.round((parte / total) * 100)}% de lo facturado` : '')

function bloqueActividad(l: Lienzo, a: ResumenActividad): void {
  tituloBloque(l, 'Actividad del equipo', C.equipo)
  if (a.total === 0) {
    l.doc.text('Sin acciones registradas en la bitácora durante el periodo.', MARGEN, l.y + 8, { size: 9, color: C.tinta2 })
    l.y += 22
    return
  }
  const filas = Math.max(a.porUsuario.length, a.porModulo.length)
  reservar(l, 30 + filas * 14)
  l.doc.text(`${entero(a.total)} ${a.total === 1 ? 'acción registrada' : 'acciones registradas'}: ${a.porAccion.map(([n, c]) => `${n.toLowerCase()} ${entero(c)}`).join(' · ')}`,
    MARGEN, l.y + 8, { size: 8.5, color: C.tinta2 })
  l.y += 18
  const w = (l.ancho - 24) / 2
  const y1 = barras(l, MARGEN, l.y, w, 'Por persona', a.porUsuario, C.equipo)
  const y2 = barras(l, MARGEN + w + 24, l.y, w, 'Por módulo', a.porModulo, C.marca)
  l.y = Math.max(y1, y2) + 10
}

function seccionProyecto(l: Lienzo, p: InformeProyecto): void {
  nuevaPagina(l)
  l.doc.rect(MARGEN, l.y, l.ancho, 30, { fill: C.marca })
  l.doc.text(recortar(p.nombre, l.ancho - 24, 14, true), MARGEN + 12, l.y + 20, { size: 14, bold: true, color: C.blanco })
  l.y += 42

  if (p.destacados.length > 0) {
    const lineas = p.destacados.flatMap(d => partirLineas(`•  ${d}`, l.ancho - 28, 9))
    const alto = 26 + lineas.length * 12.5
    reservar(l, alto + 10)
    l.doc.rect(MARGEN, l.y, l.ancho, alto, { fill: C.alertaFondo })
    l.doc.rect(MARGEN, l.y, 3, alto, { fill: C.alerta })
    l.doc.text('LO MÁS RELEVANTE', MARGEN + 14, l.y + 15, { size: 8, bold: true, color: C.alerta })
    let y = l.y + 30
    for (const linea of lineas) { l.doc.text(linea, MARGEN + 14, y, { size: 9, color: C.tinta }); y += 12.5 }
    l.y += alto + 14
  }

  const a = p.agua
  if (a) {
    tituloBloque(l, 'Agua', C.agua)
    indicadores(l, [
      { etiqueta: 'Lecturas tomadas', valor: entero(a.lecturas), nota: `${entero(a.contadoresActivos)} contadores activos` },
      { etiqueta: 'Contadores sin lectura', valor: entero(a.contadoresSinLectura), alerta: a.contadoresSinLectura > 0 },
      { etiqueta: 'Consumo', valor: `${entero(a.consumo)} m³`, nota: variacion(a.variacionConsumoPct) },
      { etiqueta: 'Facturado', valor: dinero(a.facturado, a.moneda) },
      { etiqueta: 'Cobrado en el periodo', valor: dinero(a.cobrado, a.moneda), nota: pctDe(a.cobrado, a.facturado) },
      { etiqueta: 'Por cobrar (a hoy)', valor: dinero(a.porCobrar, a.moneda), nota: `${entero(a.recibosPendientes + a.recibosEnMora)} recibos abiertos` },
      { etiqueta: 'Recibos en mora', valor: entero(a.recibosEnMora), alerta: a.recibosEnMora > 0 },
    ])
  }

  const c = p.condominios
  if (c) {
    tituloBloque(l, 'Condominio', C.condominio)
    indicadores(l, [
      { etiqueta: 'Cuotas emitidas', valor: entero(c.cuotasEmitidas), nota: dinero(c.montoEmitido, c.moneda) },
      { etiqueta: 'Cobrado en el periodo', valor: dinero(c.cobrado, c.moneda) },
      { etiqueta: 'Por cobrar (a hoy)', valor: dinero(c.porCobrar, c.moneda), nota: `${entero(c.unidadesConDeuda)} unidades con deuda` },
      { etiqueta: 'Cuotas morosas', valor: entero(c.cuotasMorosas), nota: dinero(c.montoMoroso, c.moneda), alerta: c.cuotasMorosas > 0 },
    ])
    tabla(l, [
      { titulo: 'Operación del condominio', ancho: 3 },
      { titulo: 'En el periodo', ancho: 1, derecha: true },
      { titulo: 'Detalle', ancho: 3 },
    ], [
      ['Tickets de mantenimiento nuevos', entero(c.ticketsNuevos), `${entero(c.ticketsResueltos)} resueltos · ${entero(c.ticketsAbiertos)} abiertos a hoy`],
      ['Solicitudes de residentes', entero(c.solicitudes), `${entero(c.reclamos)} reclamos`],
      ['Reservas de amenidades', entero(c.reservasAmenidades), 'sin contar las canceladas'],
      ['Visitantes registrados', entero(c.visitantes), ''],
      ['Paquetes y correspondencia', entero(c.paquetes), ''],
      ['Rondas de seguridad', entero(c.rondas), `${entero(c.rondasCompletadas)} completadas`],
    ])
  }

  const r = p.rentas
  if (r) {
    tituloBloque(l, 'Rentas', C.rentas)
    const ingresos = Object.entries(r.ingresos)
    indicadores(l, [
      { etiqueta: 'Propiedades', valor: entero(r.propiedades) },
      { etiqueta: 'Estadías que iniciaron', valor: entero(r.estadias) },
      { etiqueta: 'Ocupación', valor: `${r.ocupacionPct}%`, nota: `${entero(r.nochesOcupadas)} noches ocupadas` },
      { etiqueta: 'Cancelaciones', valor: entero(r.cancelaciones), alerta: r.cancelaciones > 0 },
      ...(ingresos.length > 0
        ? ingresos.map(([m, v]) => ({ etiqueta: `Acreditado (${m})`, valor: dinero(v, m) }))
        : [{ etiqueta: 'Acreditado', valor: '—', nota: 'sin montos capturados' }]),
    ])
  }

  bloqueActividad(l, p.actividad)
}

function portada(l: Lienzo, inf: Informe): void {
  const { doc } = l
  doc.rect(0, 0, doc.width, 104, { fill: C.marca })
  doc.text('INFORME DE PROYECTOS', MARGEN, 38, { size: 9, bold: true, color: hex('#ccfbf1') })
  doc.text(recortar(inf.empresa, l.ancho, 22, true), MARGEN, 66, { size: 22, bold: true, color: C.blanco })
  doc.text(`${inf.periodo.tipo === 'mensual' ? 'Mensual' : 'Semanal'} · ${inf.periodo.etiqueta}`, MARGEN, 86, { size: 11, color: C.blanco })
  l.y = 126

  tituloBloque(l, 'Resumen de la empresa', C.marca)
  indicadores(l, [
    { etiqueta: 'Proyectos', valor: entero(inf.proyectos.filter(p => p.id !== null).length) },
    { etiqueta: 'Lecturas de agua', valor: entero(inf.lecturas) },
    { etiqueta: 'Consumo de agua', valor: `${entero(inf.consumo)} m³` },
    { etiqueta: 'Acciones del equipo', valor: entero(inf.acciones) },
  ])

  if (inf.totales.length > 0) {
    tabla(l, [
      { titulo: 'Agua y condominio', ancho: 2 },
      { titulo: 'Facturado', ancho: 2, derecha: true },
      { titulo: 'Cobrado en el periodo', ancho: 2, derecha: true },
      { titulo: 'Por cobrar (a hoy)', ancho: 2, derecha: true },
    ], inf.totales.map(t => [
      `En ${t.moneda}`, dinero(t.facturado, t.moneda), dinero(t.cobrado, t.moneda), dinero(t.porCobrar, t.moneda),
    ]))
  }
  const rentas = Object.entries(inf.rentas)
  if (rentas.length > 0) {
    doc.text(`Rentas, acreditado en el periodo: ${rentas.map(([m, v]) => dinero(v, m)).join(' · ')}`, MARGEN, l.y, { size: 9, color: C.tinta2 })
    l.y += 18
  }

  tituloBloque(l, 'Por proyecto', C.marca)
  tabla(l, [
    { titulo: 'Proyecto', ancho: 3 },
    { titulo: 'Lecturas', ancho: 1, derecha: true },
    { titulo: 'Consumo m³', ancho: 1.5, derecha: true },
    { titulo: 'Facturado', ancho: 1.8, derecha: true },
    { titulo: 'Cobrado', ancho: 1.8, derecha: true },
    { titulo: 'Por cobrar', ancho: 1.8, derecha: true },
    { titulo: 'Acciones', ancho: 1, derecha: true },
  ], inf.proyectos.map(p => {
    // Una fila mezcla Agua y Condominio sólo si comparten moneda; si no, se muestra Agua y el detalle va en su sección.
    const moneda = p.agua?.moneda ?? p.condominios?.moneda
    const misma = !p.agua || !p.condominios || p.agua.moneda === p.condominios.moneda
    const sum = (a = 0, c = 0) => (misma ? a + c : a)
    return [
      p.nombre,
      p.agua ? entero(p.agua.lecturas) : '—',
      p.agua ? entero(p.agua.consumo) : '—',
      moneda ? dinero(sum(p.agua?.facturado, p.condominios?.montoEmitido), moneda) : '—',
      moneda ? dinero(sum(p.agua?.cobrado, p.condominios?.cobrado), moneda) : '—',
      moneda ? dinero(sum(p.agua?.porCobrar, p.condominios?.porCobrar), moneda) : '—',
      entero(p.actividad.total),
    ]
  }))

  const nota = 'Cómo leer las cifras: «Facturado» y «Cobrado» son del periodo; «Por cobrar» es el saldo pendiente al momento de generar el informe. ' +
    'Los importes en monedas distintas no se suman entre sí. La actividad del equipo sale de la bitácora y no incluye procesos automáticos.'
  reservar(l, 40)
  l.y = doc.parrafo(nota, MARGEN, l.y + 4, l.ancho, { size: 7.5, color: C.tinta3 }) + 6
}

/** Devuelve los bytes del PDF. */
export function renderInforme(inf: Informe): Uint8Array {
  const doc = new PdfDoc()
  const l: Lienzo = { doc, y: MARGEN, ancho: doc.width - MARGEN * 2 }
  portada(l, inf)
  for (const p of inf.proyectos) seccionProyecto(l, p)

  const total = doc.numPaginas
  for (let i = 0; i < total; i++) {
    doc.irAPagina(i)
    const y = doc.height - 26
    doc.line(MARGEN, y - 10, doc.width - MARGEN, y - 10, { color: C.linea })
    doc.text(recortar(`${inf.empresa} · ${inf.periodo.etiqueta} · generado el ${inf.generadoEn}`, l.ancho - 90, 7.5), MARGEN, y, { size: 7.5, color: C.tinta3 })
    doc.text(`Página ${i + 1} de ${total}`, doc.width - MARGEN, y, { size: 7.5, color: C.tinta3, align: 'right' })
  }
  return doc.build({ titulo: `Informe de proyectos — ${inf.empresa} — ${inf.periodo.etiqueta}`, autor: inf.empresa })
}
