// La maquetación se prueba por lo que el propietario lee: que cada cifra del
// modelo llegue al PDF, que haya una sección por proyecto y que el pie numere
// todas las páginas. El texto se extrae de los flujos de dibujo (van sin comprimir).
import { describe, it, expect } from 'vitest'
import { renderInforme } from '../render'
import { destacadosDe, periodoDesde, resumirActividad, totalizar, type Informe, type InformeProyecto } from '../logic'

/** Texto dibujado, página por página (deshace el escape octal de cp1252). */
function paginas(pdf: Uint8Array): string[] {
  const s = Array.from(pdf, b => String.fromCharCode(b)).join('')
  const out: string[] = []
  const re = /stream\n([\s\S]*?)\nendstream/g
  let m: RegExpExecArray | null
  while ((m = re.exec(s))) {
    const trozos = [...m[1].matchAll(/\(((?:\\.|[^\\()])*)\) Tj/g)].map(t =>
      t[1].replace(/\\(\d{3})/g, (_, o: string) => String.fromCharCode(parseInt(o, 8))).replace(/\\([()\\])/g, '$1'))
    out.push(trozos.join('\n'))
  }
  return out
}

function informe(proyectos: Array<Omit<InformeProyecto, 'destacados'>>): Informe {
  const conDestacados = proyectos.map(p => ({ ...p, destacados: destacadosDe(p) }))
  return {
    empresa: 'Administradora Ñandú', periodo: periodoDesde('mensual', '2026-11-01'),
    generadoEn: '2 de diciembre de 2026, 06:10', proyectos: conDestacados, ...totalizar(conDestacados),
  }
}

const actividad = resumirActividad([
  { usuario_nombre: 'María López', modulo: 'Agua', accion: 'crear' },
  { usuario_nombre: 'María López', modulo: 'Tickets', accion: 'cerrar' },
])

const flores: Omit<InformeProyecto, 'destacados'> = {
  id: '1', nombre: 'Residencial Las Flores', actividad,
  agua: { moneda: 'Q', lecturas: 412, contadoresActivos: 430, contadoresSinLectura: 18, consumo: 6240, consumoPrevio: 5480,
    variacionConsumoPct: 14, facturado: 98450.5, cobrado: 76210, porCobrar: 41300.75, recibosPendientes: 96, recibosEnMora: 23 },
  condominios: { moneda: 'Q', cuotasEmitidas: 430, montoEmitido: 215000, cobrado: 188400, porCobrar: 64200, cuotasMorosas: 31,
    montoMoroso: 22300, unidadesConDeuda: 27, reservasAmenidades: 44, ticketsNuevos: 19, ticketsResueltos: 15, ticketsAbiertos: 7,
    solicitudes: 12, reclamos: 2, visitantes: 1380, paquetes: 214, rondas: 120, rondasCompletadas: 117 },
}
const mirador: Omit<InformeProyecto, 'destacados'> = {
  id: '2', nombre: 'Torre Mirador', actividad: resumirActividad([]),
  rentas: { propiedades: 6, estadias: 14, nochesOcupadas: 96, ocupacionPct: 53, cancelaciones: 2, ingresos: { USD: 12840.5 } },
}

describe('renderInforme', () => {
  const pdf = renderInforme(informe([flores, mirador]))
  const pags = paginas(pdf)

  it('es un PDF con portada + una página por proyecto', () => {
    expect(String.fromCharCode(...pdf.slice(0, 8))).toBe('%PDF-1.4')
    expect(pags).toHaveLength(3)
  })

  it('la portada lleva empresa (con sus acentos), periodo, totales por moneda y una fila por proyecto', () => {
    const p = pags[0]
    expect(p).toContain('Administradora Ñandú')
    expect(p).toContain('Mensual · noviembre de 2026')
    expect(p).toContain('Q313,450.50')   // 98,450.50 de agua + 215,000 de cuotas
    expect(p).toContain('Q105,500.75')   // por cobrar: 41,300.75 + 64,200
    expect(p).toContain('Rentas, acreditado en el periodo: USD 12,840.50')
    expect(p).toContain('Residencial Las Flores')
    expect(p).toContain('Torre Mirador')
  })

  it('la sección del proyecto trae lo más relevante y las cifras de cada módulo', () => {
    const p = pags[1]
    expect(p).toContain('Residencial Las Flores')
    expect(p).toContain('LO MÁS RELEVANTE')
    expect(p).toContain('subió 14% frente al periodo anterior')
    expect(p).toContain('AGUA')
    expect(p).toContain('6,240 m³')
    expect(p).toContain('+14% frente al periodo anterior')
    expect(p).toContain('Q76,210.00')
    expect(p).toContain('77% de lo facturado')
    expect(p).toContain('CONDOMINIO')
    expect(p).toContain('15 resueltos · 7 abiertos a hoy')
    expect(p).toContain('ACTIVIDAD DEL EQUIPO')
    expect(p).toContain('María López')
  })

  it('un proyecto sólo muestra los módulos que tiene', () => {
    const p = pags[2]
    expect(p).toContain('RENTAS')
    expect(p).toContain('53%')
    expect(p).toContain('USD 12,840.50')
    expect(p).not.toContain('AGUA')
    expect(p).not.toContain('CONDOMINIO')
    expect(p).toContain('Sin acciones registradas en la bitácora durante el periodo.')
  })

  it('todas las páginas llevan el pie con su número', () => {
    pags.forEach((p, i) => {
      expect(p).toContain(`Página ${i + 1} de 3`)
      expect(p).toContain('generado el 2 de diciembre de 2026, 06:10')
    })
  })

  it('la fila de un proyecto con Agua y Condominio en monedas DISTINTAS no las suma', () => {
    const mixto = { ...flores, condominios: { ...flores.condominios!, moneda: 'USD' } }
    const p = paginas(renderInforme(informe([mixto])))[0]
    expect(p).toContain('Q98,450.50')         // sólo Agua en la fila del proyecto
    expect(p).not.toContain('Q313,450.50')
    expect(p).toContain('USD 215,000.00')     // el condominio aparece en su propia fila de totales
  })

  it('una empresa sin proyectos produce igualmente un informe de una página', () => {
    const vacio = paginas(renderInforme(informe([])))
    expect(vacio).toHaveLength(1)
    expect(vacio[0]).toContain('Página 1 de 1')
  })

  it('una tabla larga salta de página repitiendo la cabecera y sin perder filas', () => {
    const muchos = Array.from({ length: 60 }, (_, i) => ({ id: String(i), nombre: `Proyecto ${i + 1}`, actividad: resumirActividad([]) }))
    const pp = paginas(renderInforme(informe(muchos)))
    expect(pp).toHaveLength(2 + 60) // la tabla de la portada ocupa dos páginas
    const portada = `${pp[0]}\n${pp[1]}`
    for (let i = 1; i <= 60; i++) expect(portada).toContain(`Proyecto ${i}\n`)
    expect(pp[1].split('\n').filter(l => l === 'Proyecto')).toHaveLength(1) // cabecera repetida
  })
})
