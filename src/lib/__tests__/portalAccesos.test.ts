import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import {
  ACCESOS_OPERATIVOS, ACCESO_DEF, PORTAL_ACCESOS,
  accesosAGuardar, accesosEfectivos, accesosOfrecibles, accesosPorDefecto, accesosSugeridosInquilino,
  mensajeErrorAccesos, normalizarAccesos, resumenAccesos,
} from '../portalAccesos'
import { PORTAL_TABS, tabsForRol, esTabSoloPropietario, tabsVisiblesPortal, type PortalTab } from '../portalTabs'

// Qué ve cada persona a la que el propietario da acceso (20261231001900).

const migracion = readFileSync(resolve('supabase/migrations/20261231001900_portal_accesos_por_miembro_y_str.sql'), 'utf8')
const literal = (desde: string) => {
  const i = migracion.indexOf(desde)
  const arr = migracion.slice(migracion.indexOf('ARRAY[', i), migracion.indexOf(']', migracion.indexOf('ARRAY[', i)) + 1)
  return [...arr.matchAll(/'([a-z_]+)'/g)].map(m => m[1])
}

describe('catálogo de accesos', () => {
  it('es espejo de portal_accesos_operativos() y del CHECK de la columna', () => {
    expect(literal('CREATE OR REPLACE FUNCTION public.portal_accesos_operativos()')).toEqual([...ACCESOS_OPERATIVOS])
    expect(literal('OR accesos <@ ARRAY[')).toEqual([...PORTAL_ACCESOS])
  })

  it('las operativas son exactamente lo que ve un no-propietario, sin «Mi unidad»', () => {
    expect([...ACCESOS_OPERATIVOS]).toEqual(tabsForRol('arrendatario').filter(t => t !== 'mi_unidad'))
  })

  it('no se delega nada que sea sólo del propietario', () => {
    for (const id of ACCESOS_OPERATIVOS) expect(esTabSoloPropietario(id as PortalTab)).toBe(false)
  })

  it('cada acceso tiene etiqueta e ícono (los de su pestaña)', () => {
    for (const id of ACCESOS_OPERATIVOS) {
      const t = PORTAL_TABS.find(x => x.id === id)!
      expect(ACCESO_DEF[id]).toEqual({ id, label: t.label, icon: t.icon })
    }
    expect(ACCESO_DEF.str.label).toBe('Estado mensual STR')
  })
})

describe('normalizarAccesos / accesosEfectivos', () => {
  it('NULL o un dato que no es lista → null («lo de siempre»)', () => {
    expect(normalizarAccesos(null)).toBeNull()
    expect(normalizarAccesos(undefined)).toBeNull()
    expect(normalizarAccesos('cuenta')).toBeNull()
  })

  it('filtra lo desconocido, quita repetidos y ordena como el catálogo', () => {
    expect(normalizarAccesos(['vehiculos', 'str', 'rentas', 'cuenta', 'cuenta', 3])).toEqual(['cuenta', 'vehiculos', 'str'])
    expect(normalizarAccesos([])).toEqual([])
  })

  it('el propietario lo ve todo; los demás sin selección, lo operativo sin STR', () => {
    expect(accesosEfectivos('propietario', ['tickets'])).toEqual([...PORTAL_ACCESOS])
    expect(accesosEfectivos(undefined, null)).toEqual([...PORTAL_ACCESOS])
    expect(accesosEfectivos('familiar', null)).toEqual([...ACCESOS_OPERATIVOS])
    expect(accesosEfectivos('arrendatario', ['tickets'])).toEqual(['tickets'])
    expect(accesosEfectivos('familiar', [])).toEqual([])
  })
})

describe('accesosOfrecibles', () => {
  const todas = tabsForRol('propietario')

  it('a su familia: lo operativo que él ve y, con STR, el estado mensual', () => {
    expect(accesosOfrecibles({ para: 'familia', tabsDelPropietario: todas, tieneStr: true })).toEqual([...PORTAL_ACCESOS])
    expect(accesosOfrecibles({ para: 'familia', tabsDelPropietario: todas, tieneStr: false })).toEqual([...ACCESOS_OPERATIVOS])
  })

  it('lo que la empresa apagó (y el propietario no ve) no se ofrece', () => {
    const sinPaquetes = tabsVisiblesPortal('propietario', ['paquetes', 'mascotas'])
    const ofrecidos = accesosOfrecibles({ para: 'familia', tabsDelPropietario: sinPaquetes, tieneStr: false })
    expect(ofrecidos).not.toContain('paquetes')
    expect(ofrecidos).not.toContain('mascotas')
    expect(ofrecidos).toContain('tickets')
  })

  it('al inquilino nunca el estado STR', () => {
    expect(accesosOfrecibles({ para: 'inquilino', tabsDelPropietario: todas, tieneStr: true })).not.toContain('str')
  })

  it('a la familia del inquilino, sólo lo que ve el inquilino (y nunca STR)', () => {
    const r = accesosOfrecibles({ para: 'familia_inquilino', tabsDelPropietario: todas, tieneStr: true, topeInquilino: ['tickets', 'visitantes'] })
    expect(r).toEqual(['tickets', 'visitantes'])
    // Inquilino sin selección: su tope es lo operativo.
    expect(accesosOfrecibles({ para: 'familia_inquilino', tabsDelPropietario: todas, tieneStr: true, topeInquilino: null }))
      .toEqual([...ACCESOS_OPERATIVOS])
  })
})

describe('propuestas al dar acceso', () => {
  it('a la familia se propone todo lo operativo; el estado STR sólo marcándolo', () => {
    expect(accesosPorDefecto([...PORTAL_ACCESOS])).toEqual([...ACCESOS_OPERATIVOS])
  })

  it('al inquilino, «Mi cuenta» sólo si el mantenimiento lo paga él', () => {
    expect(accesosSugeridosInquilino(ACCESOS_OPERATIVOS, { resp_mantenimiento: 'propietario' })).not.toContain('cuenta')
    expect(accesosSugeridosInquilino(ACCESOS_OPERATIVOS, { resp_mantenimiento: 'inquilino' })).toContain('cuenta')
    // Solicitud sin responsables (anterior a la feature): como siempre.
    expect(accesosSugeridosInquilino(ACCESOS_OPERATIVOS, null)).toEqual([...ACCESOS_OPERATIVOS])
    // Lo del día a día va siempre.
    expect(accesosSugeridosInquilino(ACCESOS_OPERATIVOS, { resp_mantenimiento: 'propietario' }))
      .toEqual(ACCESOS_OPERATIVOS.filter(a => a !== 'cuenta'))
  })

  it('al inquilino no se le propone STR aunque se le ofreciera por error', () => {
    expect(accesosSugeridosInquilino([...PORTAL_ACCESOS], null)).not.toContain('str')
  })
})

describe('accesosAGuardar', () => {
  it('guarda lo marcado entre lo ofrecido y conserva lo que la pantalla no ofrece hoy', () => {
    // La empresa apagó Paquetería: la persona la tenía y el propietario no la ve.
    const ofrecidos = ACCESOS_OPERATIVOS.filter(a => a !== 'paquetes')
    expect(accesosAGuardar(['tickets'], ofrecidos, ['tickets', 'cuenta', 'paquetes'])).toEqual(['tickets', 'paquetes'])
  })

  it('ignora marcas fuera de lo ofrecido y ordena como el catálogo', () => {
    expect(accesosAGuardar(['vehiculos', 'str', 'reservas'], ['reservas', 'vehiculos'], [])).toEqual(['reservas', 'vehiculos'])
  })
})

describe('textos', () => {
  it('resume lo que ve alguien', () => {
    expect(resumenAccesos([])).toBe('Sólo «Mi unidad»')
    expect(resumenAccesos(ACCESOS_OPERATIVOS)).toBe('Todo lo de la unidad')
    expect(resumenAccesos(PORTAL_ACCESOS)).toBe('Todo, con el estado STR')
    expect(resumenAccesos(['tickets', 'str'])).toBe(`1 de ${ACCESOS_OPERATIVOS.length} secciones y el estado STR`)
  })

  it('quita el prefijo técnico de los errores del servidor', () => {
    expect(mensajeErrorAccesos('PORTAL_ACCESO_FUERA_DEL_INQUILINO: la familia del inquilino sólo puede ver lo que ve el inquilino.'))
      .toBe('la familia del inquilino sólo puede ver lo que ve el inquilino.')
    expect(mensajeErrorAccesos('No autorizado')).toBe('No autorizado')
  })
})

describe('tabsVisiblesPortal con la selección de la persona', () => {
  it('familia o inquilino con selección: sólo eso, y «Mi unidad» siempre', () => {
    expect(tabsVisiblesPortal('familiar', [], undefined, ['tickets', 'str'])).toEqual(['mi_unidad', 'tickets'])
    expect(tabsVisiblesPortal('arrendatario', [], undefined, [])).toEqual(['mi_unidad'])
  })

  it('sin selección (NULL) es lo de siempre de su rol', () => {
    expect(tabsVisiblesPortal('familiar', [], undefined, null)).toEqual(tabsForRol('familiar'))
    expect(tabsVisiblesPortal('arrendatario', [], undefined, undefined)).toEqual(tabsForRol('arrendatario'))
  })

  it('al propietario no lo toca', () => {
    expect(tabsVisiblesPortal('propietario', [], undefined, ['tickets'])).toEqual(tabsForRol('propietario'))
  })

  it('la selección no le da al inquilino lo que su rol no ve, ni enciende lo que la empresa apagó', () => {
    expect(tabsVisiblesPortal('arrendatario', ['tickets'], undefined, ['tickets', 'rentas', 'asambleas'])).toEqual(['mi_unidad'])
  })
})
