// ============================================================================
// usoSecciones — frecuencia de uso de pantallas, para ordenar accesos rápidos.
// ============================================================================
// Cada visita a una pantalla suma 1 punto a su marcador, y el marcador pierde
// la mitad de su valor cada VIDA_MEDIA_DIAS. Así el orden refleja el hábito
// ACTUAL: lo que alguien usó a diario hace tres meses no le gana a lo que usa
// esta semana, y un cambio de puesto se refleja solo, sin "reiniciar".
//
// Se guarda en localStorage por usuario (y por dispositivo): es una preferencia
// de comodidad, no un dato del negocio, y así el panel ordena sin esperar red.
// Las funciones de cálculo son puras (reciben `ahora`) para poder probarlas.

export interface UsoEntrada {
  /** Puntos acumulados, ya decaídos hasta `t`. */
  p: number
  /** Marca de tiempo (ms) de la última visita. */
  t: number
}

export type UsoMapa = Record<string, UsoEntrada>

export const VIDA_MEDIA_DIAS = 14
const VIDA_MEDIA_MS = VIDA_MEDIA_DIAS * 24 * 60 * 60 * 1000
// Por debajo de esto la entrada ya no influye en el orden y se descarta.
const PUNTAJE_MINIMO = 0.01

export function claveUsoCondominios(userId: string): string {
  return `at_uso_condominios_v1:${userId}`
}

/** Puntaje de una entrada traído al instante `ahora`. */
export function puntajeActual(e: UsoEntrada | undefined, ahora: number): number {
  if (!e) return 0
  const transcurrido = Math.max(0, ahora - e.t)
  return e.p * Math.pow(0.5, transcurrido / VIDA_MEDIA_MS)
}

/** Devuelve un mapa nuevo con una visita más a `id`. No muta el original. */
export function sumarUso(mapa: UsoMapa, id: string, ahora: number): UsoMapa {
  const siguiente: UsoMapa = {}
  for (const [k, e] of Object.entries(mapa)) {
    if (k === id || puntajeActual(e, ahora) >= PUNTAJE_MINIMO) siguiente[k] = e
  }
  siguiente[id] = { p: puntajeActual(mapa[id], ahora) + 1, t: ahora }
  return siguiente
}

/**
 * Ordena `ids` del más usado al menos usado. Los que nunca se usaron (o
 * empatan) conservan el orden en que venían, así el llamador decide el orden
 * por defecto con solo pasar la lista ya acomodada.
 */
export function ordenarPorUso(ids: readonly string[], mapa: UsoMapa, ahora: number): string[] {
  return ids
    .map((id, i) => ({ id, i, s: puntajeActual(mapa[id], ahora) }))
    .sort((a, b) => (b.s - a.s) || (a.i - b.i))
    .map(x => x.id)
}

export function leerUso(clave: string): UsoMapa {
  if (typeof window === 'undefined') return {}
  try {
    const raw = window.localStorage.getItem(clave)
    if (!raw) return {}
    const parsed = JSON.parse(raw) as unknown
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {}
    const limpio: UsoMapa = {}
    for (const [k, v] of Object.entries(parsed as Record<string, unknown>)) {
      const e = v as Partial<UsoEntrada> | null
      if (e && typeof e.p === 'number' && typeof e.t === 'number' && Number.isFinite(e.p) && Number.isFinite(e.t)) {
        limpio[k] = { p: e.p, t: e.t }
      }
    }
    return limpio
  } catch {
    return {}
  }
}

/** Registra una visita. Falla en silencio si no hay almacenamiento. */
export function registrarUso(clave: string, id: string, ahora: number = Date.now()): void {
  if (typeof window === 'undefined') return
  try {
    window.localStorage.setItem(clave, JSON.stringify(sumarUso(leerUso(clave), id, ahora)))
  } catch {
    // Cuota llena, modo privado, etc.
  }
}
