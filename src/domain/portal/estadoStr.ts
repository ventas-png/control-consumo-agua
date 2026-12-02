// domain/portal/estadoStr.ts — El estado mensual STR de una unidad para su
// propietario (portal_str_estado_mes, 20261231001900). La autorización vive en
// la RPC (propietario de la unidad, o familiar al que se lo dio); aquí solo se
// baja el acceso a datos. El cálculo es el de Finanzas: ver lib/portalStr.
import { supabase } from '../../lib/supabase'
import { leerEstadoStr, type EstadoStrPayload } from '../../lib/portalStr'

export async function fetchEstadoStrMes(
  unidadId: string,
  mes: string,
): Promise<{ data: EstadoStrPayload | null; error: string | null }> {
  const { data, error } = await supabase.rpc('portal_str_estado_mes', {
    p_unidad_id: unidadId,
    p_mes: mes,
  })
  if (error) return { data: null, error: error.message }
  const estado = leerEstadoStr(data)
  return { data: estado, error: estado ? null : 'La respuesta del estado mensual no se pudo leer.' }
}
