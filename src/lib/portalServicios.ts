// lib/portalServicios.ts — Qué portal (Agua, Condominios o los dos) ve un
// residente y qué unidades entran en cada uno. Módulo puro: la regla se prueba
// sin montar los portales ni la sesión.
//
// La fuente es portal_mis_unidades() (20261127000000): una fila por unidad con
// `servicio_agua` y `servicio_condominios` ya cruzados — la empresa lo contrató
// (companies.servicio_*) Y el proyecto de la unidad lo tiene encendido
// (projects.modulo_*). Siempre trae los dos flags como booleanos.
//
// Antes la sesión sólo ponía `true` cuando alguna unidad tenía el servicio y lo
// dejaba `undefined` en los demás casos; App leía `servicio_agua !== false`, así
// que un residente de un condominio sin Agua (o de una empresa que no la
// contrata) seguía viendo el botón «Agua» y entraba a un portal vacío.

export type ServicioPortal = 'agua' | 'condominios'

/** Módulo del selector superior del portal. 'str' es el estado mensual de renta corta. */
export type ModuloPortal = 'condominios' | 'agua' | 'str'

export interface ServiciosResidente {
  servicio_agua: boolean
  servicio_condominios: boolean
  /**
   * Alguna unidad tiene estado mensual STR que ESTA persona puede ver: es su
   * propietario (o un familiar al que se lo dio) y la unidad está en renta de
   * corto plazo (20261231001900, `servicio_str` de portal_mis_unidades).
   */
  servicio_str: boolean
}

type FilaServicios = { servicio_agua?: unknown; servicio_condominios?: unknown; servicio_str?: unknown }

function filasDe(raw: unknown): FilaServicios[] | null {
  if (!Array.isArray(raw)) return null
  return raw.filter((x): x is FilaServicios => typeof x === 'object' && x !== null)
}

/**
 * Servicios del residente según sus unidades: un servicio está activo si al
 * menos una unidad lo tiene. Devuelve `null` si la lectura no llegó (error o
 * dato que no es una lista): la sesión no inventa flags y el portal conserva su
 * comportamiento de respaldo.
 */
export function serviciosDelResidente(raw: unknown): ServiciosResidente | null {
  const filas = filasDe(raw)
  if (!filas) return null
  return {
    servicio_agua: filas.some(u => u.servicio_agua === true),
    servicio_condominios: filas.some(u => u.servicio_condominios === true),
    servicio_str: filas.some(u => u.servicio_str === true),
  }
}

/**
 * Los módulos del selector superior, en orden: Condominios, Agua y STR.
 *   · Condominios y STR, sólo con `true` (un dato que falta no los enciende).
 *   · Agua sale salvo `false` explícito, y es el respaldo histórico: sin
 *     ningún otro módulo se entra a Agua aunque esté apagado (como antes).
 * Con más de uno, el portal muestra el selector; con uno, entra directo.
 */
export function modulosDelCliente(flags: { servicio_agua?: boolean; servicio_condominios?: boolean; servicio_str?: boolean }): ModuloPortal[] {
  const modulos: ModuloPortal[] = []
  if (flags.servicio_condominios === true) modulos.push('condominios')
  if (flags.servicio_agua !== false) modulos.push('agua')
  if (flags.servicio_str === true) modulos.push('str')
  return modulos.length > 0 ? modulos : ['agua']
}

/** ¿La unidad entra al portal STR? Sólo con `servicio_str === true`. */
export function unidadConStr(unidad: object): boolean {
  return (unidad as FilaServicios).servicio_str === true
}

/**
 * ¿La unidad entra al portal de este servicio? Sólo un `false` explícito la
 * saca: una fila sin el flag (dato viejo o degradado) se queda, para que el
 * portal nunca pierda unidades por un dato que no entiende.
 */
export function unidadConServicio(unidad: object, servicio: ServicioPortal): boolean {
  const flag = (unidad as FilaServicios)[servicio === 'agua' ? 'servicio_agua' : 'servicio_condominios']
  return flag !== false
}

/**
 * Proyectos de las unidades del residente en los que el servicio está apagado
 * (lo apagó el proyecto o la empresa no lo contrata). `null` si la lectura no
 * llegó: quien lo use no filtra nada.
 *
 * Un proyecto cuenta como apagado sólo si NINGUNA de sus unidades trae el
 * servicio (el flag es del proyecto y de la empresa, así que en la práctica
 * todas coinciden).
 */
export function proyectosSinServicio(raw: unknown, servicio: ServicioPortal): Set<string> | null {
  const filas = filasDe(raw)
  if (!filas) return null
  const apagados = new Set<string>()
  const encendidos = new Set<string>()
  for (const u of filas) {
    const pid = (u as { project_id?: unknown }).project_id
    if (typeof pid !== 'string' || !pid) continue
    if (unidadConServicio(u, servicio)) encendidos.add(pid)
    else apagados.add(pid)
  }
  for (const pid of encendidos) apagados.delete(pid)
  return apagados
}
