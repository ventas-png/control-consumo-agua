// Escritor de PDF mínimo y SIN dependencias para informe-proyectos.
//
// POR QUÉ A MANO. El PDF programado quedó «parqueado» en process-scheduled-reports
// porque las librerías de PDF para Deno pesan y encarecen el arranque en frío.
// Un informe de texto, tablas y barras no las necesita: un PDF es una lista de
// objetos numerados más una tabla de posiciones (xref). Aquí se escriben los
// justos — catálogo, páginas, dos fuentes estándar y un flujo de dibujo por
// página —, igual que buildXlsx escribe el ZIP de un .xlsx sin librería.
//
// QUÉ SOPORTA: Helvetica y Helvetica-Bold (fuentes estándar: todo lector las
// trae, no se incrustan), texto alineado a izquierda/derecha/centro, ajuste de
// línea, rectángulos y líneas. Codificación WinAnsi (cp1252): cubre el español
// completo (á é í ó ú ñ ü ¿ ¡ º ª €). Lo que no exista en cp1252 sale como «?».
//
// Módulo puro: sin APIs de Deno ni de Node → corre igual en vitest.

/** Color RGB con componentes 0–1. */
export type Rgb = readonly [number, number, number]

export function hex(color: string): Rgb {
  const h = color.replace('#', '')
  const n = parseInt(h.length === 3 ? h.split('').map(c => c + c).join('') : h, 16)
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255]
}

// ─── Métricas (anchos en milésimas de em, ASCII 32–126) ─────────────────────
// De los AFM de Adobe para Helvetica / Helvetica-Bold. Sin ellas no se puede
// alinear a la derecha ni partir líneas.

const W_REGULAR = [
  278, 278, 355, 556, 556, 889, 667, 191, 333, 333, 389, 584, 278, 333, 278, 278,
  556, 556, 556, 556, 556, 556, 556, 556, 556, 556, 278, 278, 584, 584, 584, 556,
  1015, 667, 667, 722, 722, 667, 611, 778, 722, 278, 500, 667, 556, 833, 722, 778,
  667, 778, 722, 667, 611, 722, 667, 944, 667, 667, 611, 278, 278, 278, 469, 556,
  333, 556, 556, 500, 556, 556, 278, 556, 556, 222, 222, 500, 222, 833, 556, 556,
  556, 556, 333, 500, 278, 556, 500, 722, 500, 500, 500, 334, 260, 334, 584,
]

const W_BOLD = [
  278, 333, 474, 556, 556, 889, 722, 238, 333, 333, 389, 584, 278, 333, 278, 278,
  556, 556, 556, 556, 556, 556, 556, 556, 556, 556, 333, 333, 584, 584, 584, 611,
  975, 722, 722, 722, 722, 667, 611, 778, 722, 278, 556, 722, 611, 833, 722, 778,
  667, 778, 722, 667, 611, 722, 667, 944, 667, 667, 611, 333, 278, 333, 584, 556,
  333, 556, 611, 556, 611, 556, 333, 611, 611, 278, 278, 556, 278, 889, 611, 611,
  611, 611, 389, 556, 333, 611, 556, 778, 556, 556, 500, 389, 280, 389, 584,
]

/** Anchos de los signos fuera de ASCII que usa un informe en español. */
const W_EXTRA: Record<string, number> = {
  '¿': 611, '¡': 333, '°': 400, 'º': 365, 'ª': 370, '·': 278, '•': 350,
  '–': 556, '—': 1000, '€': 556, '«': 556, '»': 556, '²': 333, '³': 333,
  '±': 584, '×': 584, '…': 1000, '“': 333, '”': 333, '‘': 222, '’': 222,
}

function anchoCaracter(ch: string, bold: boolean): number {
  const tabla = bold ? W_BOLD : W_REGULAR
  const code = ch.charCodeAt(0)
  if (code >= 32 && code <= 126) return tabla[code - 32]
  const extra = W_EXTRA[ch]
  if (extra !== undefined) return extra
  // Letra acentuada: mide lo mismo que su letra base (á = a, Ñ = N).
  const base = ch.normalize('NFD').charCodeAt(0)
  if (base >= 32 && base <= 126) return tabla[base - 32]
  return 556
}

/** Ancho de `texto` en puntos al tamaño `size`. */
export function anchoTexto(texto: string, size: number, bold = false): number {
  let total = 0
  for (const ch of texto) total += anchoCaracter(ch, bold)
  return (total * size) / 1000
}

/** Parte `texto` en líneas que caben en `maxWidth` puntos (corta por palabras). */
export function partirLineas(texto: string, maxWidth: number, size: number, bold = false): string[] {
  const lineas: string[] = []
  for (const parrafo of String(texto).split('\n')) {
    let actual = ''
    for (const palabra of parrafo.split(/\s+/).filter(Boolean)) {
      const candidata = actual ? `${actual} ${palabra}` : palabra
      if (anchoTexto(candidata, size, bold) <= maxWidth || !actual) {
        actual = candidata
      } else {
        lineas.push(actual)
        actual = palabra
      }
    }
    lineas.push(actual)
  }
  return lineas
}

/** Recorta `texto` con «…» para que quepa en `maxWidth` puntos. */
export function recortar(texto: string, maxWidth: number, size: number, bold = false): string {
  if (anchoTexto(texto, size, bold) <= maxWidth) return texto
  let t = texto
  while (t.length > 1 && anchoTexto(`${t}…`, size, bold) > maxWidth) t = t.slice(0, -1)
  return `${t.trimEnd()}…`
}

// ─── Codificación WinAnsi (cp1252) ──────────────────────────────────────────

const CP1252: Record<string, number> = {
  '€': 0x80, '‚': 0x82, 'ƒ': 0x83, '„': 0x84, '…': 0x85, '†': 0x86, '‡': 0x87,
  'ˆ': 0x88, '‰': 0x89, 'Š': 0x8a, '‹': 0x8b, 'Œ': 0x8c, 'Ž': 0x8e,
  '‘': 0x91, '’': 0x92, '“': 0x93, '”': 0x94, '•': 0x95, '–': 0x96, '—': 0x97,
  '˜': 0x98, '™': 0x99, 'š': 0x9a, '›': 0x9b, 'œ': 0x9c, 'ž': 0x9e, 'Ÿ': 0x9f,
}

/** Cadena PDF literal `( … )` con los bytes de cp1252 escapados en octal. */
export function literalPdf(texto: string): string {
  let out = '('
  for (const ch of texto) {
    let code = ch.charCodeAt(0)
    if (code > 255 || (code >= 0x80 && code <= 0x9f)) code = CP1252[ch] ?? 0x3f
    if (code === 0x28 || code === 0x29 || code === 0x5c) out += `\\${String.fromCharCode(code)}`
    else if (code < 32 || code > 126) out += `\\${code.toString(8).padStart(3, '0')}`
    else out += String.fromCharCode(code)
  }
  return `${out})`
}

// ─── Documento ──────────────────────────────────────────────────────────────

export interface OpcionesTexto {
  size?: number
  bold?: boolean
  color?: Rgb
  align?: 'left' | 'right' | 'center'
}

const n = (v: number): string => (Math.round(v * 100) / 100).toString()

/**
 * Documento PDF. Las coordenadas son las de una hoja: origen ARRIBA a la
 * izquierda, `y` crece hacia abajo, unidades en puntos (72 por pulgada). El PDF
 * nativo mide desde abajo; la conversión se hace aquí y en ningún otro sitio.
 */
export class PdfDoc {
  readonly width: number
  readonly height: number
  private paginas: string[][] = []

  constructor(opts: { width?: number; height?: number } = {}) {
    this.width = opts.width ?? 612   // Carta
    this.height = opts.height ?? 792
    this.addPage()
  }

  get numPaginas(): number { return this.paginas.length }

  addPage(): void { this.paginas.push([]) }

  /** Dirige el dibujo a una página ya creada (para pies «Página X de Y»). */
  private actual = -1
  irAPagina(indice: number): void { this.actual = indice }
  private get ops(): string[] {
    return this.paginas[this.actual >= 0 ? this.actual : this.paginas.length - 1]
  }

  /** Texto en una línea. `y` es la LÍNEA BASE. */
  text(texto: string, x: number, y: number, o: OpcionesTexto = {}): void {
    const size = o.size ?? 10
    const bold = o.bold ?? false
    const [r, g, b] = o.color ?? [0, 0, 0]
    const ancho = anchoTexto(texto, size, bold)
    const x0 = o.align === 'right' ? x - ancho : o.align === 'center' ? x - ancho / 2 : x
    this.ops.push(
      `BT /${bold ? 'F2' : 'F1'} ${n(size)} Tf ${n(r)} ${n(g)} ${n(b)} rg ` +
      `${n(x0)} ${n(this.height - y)} Td ${literalPdf(texto)} Tj ET`,
    )
  }

  /** Párrafo con ajuste de línea. Devuelve la `y` de la línea siguiente. */
  parrafo(texto: string, x: number, y: number, maxWidth: number, o: OpcionesTexto & { interlineado?: number } = {}): number {
    const size = o.size ?? 10
    const salto = o.interlineado ?? size * 1.35
    let cursor = y
    for (const linea of partirLineas(texto, maxWidth, size, o.bold)) {
      this.text(linea, x, cursor, o)
      cursor += salto
    }
    return cursor
  }

  rect(x: number, y: number, w: number, h: number, o: { fill?: Rgb; stroke?: Rgb; grosor?: number } = {}): void {
    const partes: string[] = []
    if (o.fill) partes.push(`${n(o.fill[0])} ${n(o.fill[1])} ${n(o.fill[2])} rg`)
    if (o.stroke) partes.push(`${n(o.stroke[0])} ${n(o.stroke[1])} ${n(o.stroke[2])} RG ${n(o.grosor ?? 0.5)} w`)
    partes.push(`${n(x)} ${n(this.height - y - h)} ${n(w)} ${n(h)} re`)
    partes.push(o.fill && o.stroke ? 'B' : o.fill ? 'f' : 'S')
    this.ops.push(partes.join(' '))
  }

  line(x1: number, y1: number, x2: number, y2: number, o: { color?: Rgb; grosor?: number } = {}): void {
    const [r, g, b] = o.color ?? [0, 0, 0]
    this.ops.push(
      `${n(r)} ${n(g)} ${n(b)} RG ${n(o.grosor ?? 0.5)} w ` +
      `${n(x1)} ${n(this.height - y1)} m ${n(x2)} ${n(this.height - y2)} l S`,
    )
  }

  /** Serializa el documento. Todo el contenido es de 7 bits, así que la longitud en caracteres ES la longitud en bytes. */
  build(meta: { titulo?: string; autor?: string } = {}): Uint8Array {
    const objetos: string[] = []
    const total = this.paginas.length
    // 1 catálogo · 2 árbol de páginas · 3 y 4 fuentes · 5 info · luego, por página: página + contenido
    const idPagina = (i: number) => 6 + i * 2
    objetos[1] = '<< /Type /Catalog /Pages 2 0 R >>'
    objetos[2] = `<< /Type /Pages /Count ${total} /Kids [${this.paginas.map((_, i) => `${idPagina(i)} 0 R`).join(' ')}] >>`
    objetos[3] = '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>'
    objetos[4] = '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>'
    objetos[5] = `<< /Title ${literalPdf(meta.titulo ?? '')} /Author ${literalPdf(meta.autor ?? '')} /Producer ${literalPdf('informe-proyectos')} >>`
    this.paginas.forEach((ops, i) => {
      const contenido = ops.join('\n')
      objetos[idPagina(i)] =
        `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${n(this.width)} ${n(this.height)}] ` +
        `/Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ${idPagina(i) + 1} 0 R >>`
      objetos[idPagina(i) + 1] = `<< /Length ${contenido.length} >>\nstream\n${contenido}\nendstream`
    })

    let salida = '%PDF-1.4\n'
    const posiciones: number[] = []
    for (let id = 1; id < objetos.length; id++) {
      posiciones[id] = salida.length
      salida += `${id} 0 obj\n${objetos[id]}\nendobj\n`
    }
    const inicioXref = salida.length
    salida += `xref\n0 ${objetos.length}\n0000000000 65535 f \n`
    for (let id = 1; id < objetos.length; id++) {
      salida += `${String(posiciones[id]).padStart(10, '0')} 00000 n \n`
    }
    salida += `trailer\n<< /Size ${objetos.length} /Root 1 0 R /Info 5 0 R >>\nstartxref\n${inicioXref}\n%%EOF\n`

    const bytes = new Uint8Array(salida.length)
    for (let i = 0; i < salida.length; i++) bytes[i] = salida.charCodeAt(i) & 0xff
    return bytes
  }
}
