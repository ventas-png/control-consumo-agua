// Sincroniza la frecuencia de uso de pantallas (lib/usoSecciones) con la fila
// propia de user_preferences, para que el orden de los accesos rápidos siga al
// usuario entre dispositivos.
//
// localStorage sigue siendo la fuente inmediata (el panel ordena sin esperar
// red y funciona sin conexión). Sincronizar = leer lo guardado en la cuenta,
// fusionarlo con lo local y escribir el resultado en ambos lados. Todo fallo
// (sin red, columna aún no migrada) se ignora: el orden local sigue valiendo.
import { supabase } from '../../lib/supabase'
import type { Json } from '../../types/database.types'
import {
  claveUsoCondominios, fusionarUso, guardarUso, leerUso, normalizarUso, usoIgual, type UsoMapa,
} from '../../lib/usoSecciones'

/** Devuelve el historial fusionado, o null si no se pudo consultar la cuenta. */
export async function sincronizarUsoCondominios(userId: string): Promise<UsoMapa | null> {
  try {
    const { data, error } = await supabase
      .from('user_preferences').select('uso_secciones').eq('user_id', userId).maybeSingle()
    if (error) return null
    const remoto = normalizarUso(data?.uso_secciones)
    const clave = claveUsoCondominios(userId)
    // Se relee lo local DESPUÉS de la consulta: una visita registrada mientras
    // la red respondía no debe perderse.
    const fusion = fusionarUso(leerUso(clave), remoto, Date.now())
    guardarUso(clave, fusion)
    if (!usoIgual(fusion, remoto)) {
      await supabase.from('user_preferences')
        .upsert({ user_id: userId, uso_secciones: fusion as unknown as Json }, { onConflict: 'user_id' })
    }
    return fusion
  } catch {
    return null
  }
}

const ESPERA_MS = 3000
let pendiente: ReturnType<typeof setTimeout> | null = null

/** Sincroniza tras una pausa, agrupando varias visitas seguidas en una escritura. */
export function programarSincronizacionUso(userId: string): void {
  if (pendiente) clearTimeout(pendiente)
  pendiente = setTimeout(() => {
    pendiente = null
    void sincronizarUsoCondominios(userId)
  }, ESPERA_MS)
}
