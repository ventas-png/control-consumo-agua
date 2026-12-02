// El escritor de PDF es código propio (sin librería), así que lo que se prueba
// es la ESTRUCTURA que un lector exige —cabecera, objetos, tabla xref con las
// posiciones exactas— y las dos cosas en que un informe en español se rompe:
// los acentos (cp1252) y la medida del texto (alinear y partir líneas).
import { describe, it, expect } from 'vitest'
import { PdfDoc, anchoTexto, hex, literalPdf, partirLineas, recortar } from '../pdf'

const texto = (bytes: Uint8Array): string => Array.from(bytes, b => String.fromCharCode(b)).join('')

describe('literalPdf', () => {
  it('escapa paréntesis y barra invertida', () => {
    expect(literalPdf('a(b)c\\d')).toBe('(a\\(b\\)c\\\\d)')
  })
  it('codifica el español en cp1252 (octal), no en UTF-8', () => {
    // ñ = 0xF1 = \361 · ó = 0xF3 = \363 · ¿ = 0xBF = \277
    expect(literalPdf('¿ñó')).toBe('(\\277\\361\\363)')
  })
  it('usa la posición de cp1252 para € y las rayas; lo que no existe sale como ?', () => {
    expect(literalPdf('€')).toBe('(\\200)')
    expect(literalPdf('–')).toBe('(\\226)')
    expect(literalPdf('日')).toBe('(?)')
  })
})

describe('medida del texto', () => {
  it('usa las métricas de Helvetica: «Hola» a 10 pt mide 20.56 pt', () => {
    // H 722 + o 556 + l 222 + a 556 = 2056 milésimas
    expect(anchoTexto('Hola', 10)).toBeCloseTo(20.56, 5)
  })
  it('la negrita es más ancha y una letra acentuada mide lo que su base', () => {
    expect(anchoTexto('informe', 10, true)).toBeGreaterThan(anchoTexto('informe', 10))
    expect(anchoTexto('á', 10)).toBe(anchoTexto('a', 10))
    expect(anchoTexto('Ñ', 10)).toBe(anchoTexto('N', 10))
  })
  it('parte por palabras sin pasarse del ancho y respeta los saltos de línea', () => {
    const lineas = partirLineas('uno dos tres cuatro cinco seis\nsiete', 60, 10)
    expect(lineas.length).toBeGreaterThan(2)
    expect(lineas.at(-1)).toBe('siete')
    for (const l of lineas) expect(anchoTexto(l, 10)).toBeLessThanOrEqual(60)
    expect(lineas.join(' ').replace(/\s+/g, ' ')).toBe('uno dos tres cuatro cinco seis siete')
  })
  it('una palabra más ancha que la línea no se pierde', () => {
    expect(partirLineas('supercalifragilístico', 20, 10)).toEqual(['supercalifragilístico'])
  })
  it('recortar deja el texto intacto si cabe y pone … si no', () => {
    expect(recortar('corto', 200, 10)).toBe('corto')
    const r = recortar('Residencial Las Flores de la Montaña', 80, 10)
    expect(r.endsWith('…')).toBe(true)
    expect(anchoTexto(r, 10)).toBeLessThanOrEqual(80)
  })
})

describe('hex', () => {
  it('convierte #rrggbb y #rgb a componentes 0–1', () => {
    expect(hex('#ffffff')).toEqual([1, 1, 1])
    expect(hex('#000')).toEqual([0, 0, 0])
    expect(hex('#ff0000')[0]).toBe(1)
  })
})

describe('PdfDoc.build', () => {
  const doc = new PdfDoc()
  doc.text('Página uno — año', 40, 50, { size: 12, bold: true })
  doc.rect(40, 60, 100, 20, { fill: hex('#0d9488') })
  doc.line(40, 90, 200, 90)
  doc.addPage()
  doc.text('derecha', 572, 50, { align: 'right' })
  const bytes = doc.build({ titulo: 'Informe (prueba)' })
  const s = texto(bytes)

  it('empieza y termina como un PDF', () => {
    expect(s.startsWith('%PDF-1.4\n')).toBe(true)
    expect(s.trimEnd().endsWith('%%EOF')).toBe(true)
  })

  it('es de 7 bits: longitud en caracteres = longitud en bytes (de eso dependen /Length y xref)', () => {
    expect(bytes.every(b => b < 128)).toBe(true)
  })

  it('declara las dos páginas y las dos fuentes estándar con WinAnsi', () => {
    expect(s).toContain('/Type /Pages /Count 2')
    expect(s.match(/\/Type \/Page /g)).toHaveLength(2)
    expect(s).toContain('/BaseFont /Helvetica /Encoding /WinAnsiEncoding')
    expect(s).toContain('/BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding')
    expect(s).toContain('/Title (Informe \\(prueba\\))')
  })

  it('cada posición de la tabla xref apunta al inicio de su objeto', () => {
    const inicio = Number(/startxref\n(\d+)\n/.exec(s)![1])
    expect(s.slice(inicio, inicio + 4)).toBe('xref')
    const filas = s.slice(inicio).split('\n').filter(l => /^\d{10} 00000 n $/.test(l))
    expect(filas.length).toBe(9) // catálogo, páginas, 2 fuentes, info, 2 × (página + contenido)
    filas.forEach((fila, i) => {
      const pos = Number(fila.slice(0, 10))
      expect(s.slice(pos, pos + `${i + 1} 0 obj`.length)).toBe(`${i + 1} 0 obj`)
    })
  })

  it('el /Length de cada flujo coincide con su contenido', () => {
    const re = /<< \/Length (\d+) >>\nstream\n([\s\S]*?)\nendstream/g
    let m: RegExpExecArray | null, n = 0
    while ((m = re.exec(s))) { expect(m[2].length).toBe(Number(m[1])); n++ }
    expect(n).toBe(2)
  })

  it('convierte la y de hoja (desde arriba) a la de PDF (desde abajo) y alinea a la derecha', () => {
    expect(s).toContain('40 742 Td') // 792 − 50
    const ancho = anchoTexto('derecha', 10)
    expect(s).toContain(`${Math.round((572 - ancho) * 100) / 100} 742 Td`)
  })

  it('irAPagina permite volver a dibujar en una página anterior (pies «Página X de Y»)', () => {
    const d = new PdfDoc()
    d.addPage()
    d.irAPagina(0)
    d.text('pie-de-la-primera', 40, 780)
    const out = texto(d.build())
    const primera = /stream\n([\s\S]*?)\nendstream/.exec(out)![1]
    expect(primera).toContain('pie-de-la-primera')
  })
})
