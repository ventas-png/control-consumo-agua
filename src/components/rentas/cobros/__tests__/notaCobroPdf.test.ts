import { describe, it, expect } from 'vitest'
import { contenidoNotaCobro } from '../notaCobroPdf'

describe('contenido de la nota de cobro en PDF', () => {
  it('folio, estado, propietario, líneas y total', () => {
    const c = contenidoNotaCobro({
      propiedad: { nombre: 'Apto 5B' }, proyecto: 'Edificio SQ', propietario: 'Juan Dueño',
      nota: { numero: 7, estado: 'pagada', periodo: '2026-12', moneda: 'USD', total: 65, notas: ' Gracias ',
        emitida_en: '2026-12-31T10:00:00Z', pagada_en: '2027-01-05',
        lineas: [
          { tipo: 'comision', descripcion: 'Comisión de administración (20%)', fecha: null, cantidad: 1, precio: 40, monto: 40 },
          { tipo: 'limpieza', descripcion: 'Limpieza de salida', fecha: '2026-12-04', cantidad: 1, precio: 25, monto: 25 },
        ] },
    })
    expect(c.folio).toBe('NC-0007')
    expect(c.estado).toBe('Pagada')
    expect(c.lugar).toBe('Edificio SQ · diciembre de 2026')
    expect(c.fecha).toBe('31/12/2026')
    expect(c.pagada).toBe('05/01/2027')
    expect(c.filas[1].slice(0, 4)).toEqual(['Limpieza de salida', 'Limpieza de salida', '04/12/2026', '1'])
    expect(c.total).toMatch(/65[.,]00/)
    expect(c.notas).toBe('Gracias')
    expect(c.archivo).toBe('nota_cobro_apto_5b_2026-12_nc-0007.pdf')
  })

  it('un borrador sin propietario', () => {
    const c = contenidoNotaCobro({ propiedad: { nombre: 'Casa Lago' }, fecha: '2026-12-15',
      nota: { numero: null, estado: 'borrador', periodo: '2026-12', moneda: 'USD', total: 0, notas: null, emitida_en: null, pagada_en: null, lineas: [] } })
    expect(c.folio).toBe('Borrador')
    expect(c.propietario).toBe('Sin propietario registrado')
    expect(c.lugar).toBe('Propiedad independiente · diciembre de 2026')
    expect(c.archivo).toBe('nota_cobro_casa_lago_2026-12_borrador.pdf')
  })
})
