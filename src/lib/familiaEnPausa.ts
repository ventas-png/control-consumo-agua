// lib/familiaEnPausa.ts — La familia del propietario mientras la unidad está
// rentada (20261231002200). El servidor la pone en pausa cuando hay un
// arrendatario activo en la unidad y se la devuelve, con lo que veía, cuando
// ya no queda ninguno. Aquí sólo se lee lo que trae portal_accesos_de_unidad
// para explicarlo en pantalla.

/** Lo que hace falta de una fila de portal_accesos_de_unidad. */
export interface MiembroDeUnidad {
  cliente_id: string
  tipo: string
  activo: boolean
  nucleo_cliente_id: string | null
  /** Ausente con una base todavía sin 20261231002200: nadie en pausa. */
  suspendido_por_renta?: boolean
}

/** ¿Está en pausa porque la unidad está rentada? */
export function enPausaPorRenta(m: Pick<MiembroDeUnidad, 'suspendido_por_renta'>): boolean {
  return m.suspendido_por_renta === true
}

/**
 * La familia del propietario en la unidad: cuántos tienen acceso hoy (lo
 * pierden mientras haya un inquilino con acceso) y cuántos están en pausa (lo
 * recuperan cuando termina la renta). Es familia del propietario todo familiar
 * con núcleo que no sea el de un arrendatario activo; las filas sin núcleo las
 * asigna el personal y el servidor no las pausa.
 */
export function familiaDelPropietario(miembros: readonly MiembroDeUnidad[]): { conAcceso: number; enPausa: number } {
  const inquilinos = new Set(miembros.filter(m => m.tipo === 'arrendatario' && m.activo).map(m => m.cliente_id))
  const propia = miembros.filter(m =>
    m.tipo === 'familiar' && m.nucleo_cliente_id !== null && !inquilinos.has(m.nucleo_cliente_id))
  return {
    conAcceso: propia.filter(m => m.activo).length,
    enPausa: propia.filter(enPausaPorRenta).length,
  }
}

/** «1 persona» / «3 personas». */
export function personas(n: number): string {
  return `${n} ${n === 1 ? 'persona' : 'personas'}`
}
