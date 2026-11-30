import { useMemo, type ReactNode } from 'react'
import type { PropiedadRenta, Proyecto } from '../../types'
import { gruposDePropiedades } from '../../domain/rentas/logica'

interface Props {
  propiedades: readonly PropiedadRenta[]
  proyectos: readonly Pick<Proyecto, 'id' | 'nombre'>[]
  /** Para una opción con algo más que el nombre (deshabilitada, con aviso…). */
  opcion?: (p: PropiedadRenta) => ReactNode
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
  const una = (p: PropiedadRenta) => opcion ? opcion(p) : <option key={p.id} value={p.id}>{p.nombre}</option>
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
