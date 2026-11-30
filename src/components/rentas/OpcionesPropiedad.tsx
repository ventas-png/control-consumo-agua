import { useMemo, type ReactNode } from 'react'
import type { PropiedadRenta, Proyecto } from '../../types'
import { gruposDePropiedades } from '../../domain/rentas/logica'

interface Props {
  propiedades: readonly PropiedadRenta[]
  proyectos: readonly Pick<Proyecto, 'id' | 'nombre'>[]
  /**
   * Para una opción con algo más que el nombre (deshabilitada, con aviso…).
   * `sufijo` es « — Condominio» cuando el nombre se repite en otro grupo (o
   * vacío): hay que ponerlo detrás del nombre, ver abajo.
   */
  opcion?: (p: PropiedadRenta, sufijo: string) => ReactNode
}

/**
 * Las `<option>` de un selector de propiedad, agrupadas con `<optgroup>` por
 * condominio («🏢 Edificio SQ») y con las independientes al final. Si todas
 * son del mismo grupo no se agrupa: el encabezado no aportaría nada.
 */
export function OpcionesPropiedad({ propiedades, proyectos, opcion }: Props) {
  const grupos = useMemo(
    () => gruposDePropiedades(propiedades, new Map(proyectos.map(p => [p.id, p.nombre]))),
    [propiedades, proyectos],
  )
  // El encabezado del grupo sólo se ve con la lista abierta: con el selector
  // cerrado queda el texto de la opción. Si dos condominios tienen un «Apto 1A»,
  // ese texto lleva también el condominio, o no se sabría cuál está elegido.
  const sufijos = useMemo(() => {
    const veces = new Map<string, number>()
    for (const g of grupos) for (const p of g.propiedades) veces.set(p.nombre, (veces.get(p.nombre) ?? 0) + 1)
    const out = new Map<string, string>()
    for (const g of grupos) {
      for (const p of g.propiedades) {
        if (grupos.length > 1 && (veces.get(p.nombre) ?? 0) > 1) out.set(p.id, ` — ${g.etiqueta}`)
      }
    }
    return out
  }, [grupos])
  const una = (p: PropiedadRenta) => {
    const sufijo = sufijos.get(p.id) ?? ''
    return opcion ? opcion(p, sufijo) : <option key={p.id} value={p.id}>{p.nombre}{sufijo}</option>
  }
  if (grupos.length <= 1) return <>{grupos.flatMap(g => g.propiedades).map(una)}</>
  return (
    <>
      {grupos.map(g => (
        <optgroup key={g.projectId ?? 'independientes'} label={g.projectId === null ? `🏠 ${g.etiqueta}` : `🏢 ${g.etiqueta}`}>
          {g.propiedades.map(una)}
        </optgroup>
      ))}
    </>
  )
}
