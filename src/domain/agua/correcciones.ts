// domain/agua/correcciones.ts — Corrección de una lectura capturada con error
// (migración 20261231000500).
//
// La lectura y su cálculo son inmutables por UPDATE. Corregirla es una RPC que
// exige el permiso «Corregir lecturas», un motivo, y que la lectura siga
// pendiente; recalcula consumo e importe en el servidor y deja una fila en
// `agua_lecturas_correcciones` con lo que había, lo que quedó, quién y por qué.
import { supabase } from '../../lib/supabase'
import type { Registro } from '../../types'
import { formatNumber } from '../../lib/format'

/**
 * Una lectura de medidor tal como está guardada: con sus decimales si los
 * tiene (hasta 3) y sin ceros de relleno. Donde se compara el valor guardado
 * con la foto no se puede redondear: 1153,6 no es 1154.
 */
export function formatLectura(valor: number | null | undefined): string {
  const n = Number(valor)
  if (valor === null || valor === undefined || Number.isNaN(n)) return '0'
  const redondeado = Math.round(n * 1000) / 1000
  const decimales = (String(redondeado).split('.')[1] ?? '').length
  return formatNumber(redondeado, Math.min(decimales, 3))
}

/** Mínimo de caracteres del motivo. El servidor exige lo mismo. */
export const MOTIVO_CORRECCION_MIN = 10

export interface CorreccionLectura {
  id: string
  registro_id: string
  motivo: string
  lectura_antes: number
  lectura_despues: number
  consumo_antes: number | null
  consumo_despues: number
  monto_antes: number | null
  monto_despues: number
  /** La lectura posterior del mismo contador, si la corrección la recalculó. */
  siguiente_registro_id: string | null
  /** Importe de esa lectura posterior antes y después de recalcularla. */
  siguiente_monto_antes: number | null
  siguiente_monto_despues: number | null
  corregido_por: string
  corregido_por_nombre: string | null
  corregido_at: string
}

/** Una fila de `registros` tal como la devuelve la RPC (sin la foto). */
export type RegistroCorregido = Partial<Registro> & { id: string }

export interface ResultadoCorreccion {
  registro: RegistroCorregido
  /** La lectura siguiente del contador, ya recalculada; `null` si no había. */
  siguiente: RegistroCorregido | null
}

const NUMERICOS = [
  'lectura_anterior', 'lectura_actual', 'consumo', 'tarifa_aplicada',
  'tarifa_exceso_aplicada', 'canon_aplicado', 'monto_calculado',
] as const

/** Los `numeric` de Postgres pueden llegar como texto: se dejan como número. */
function normalizar(fila: Record<string, unknown> | null | undefined): RegistroCorregido | null {
  if (!fila || typeof fila.id !== 'string') return null
  const out: Record<string, unknown> = { ...fila }
  for (const k of NUMERICOS) {
    if (out[k] !== null && out[k] !== undefined) out[k] = Number(out[k])
  }
  return out as RegistroCorregido
}

/**
 * Corrige el valor de una lectura pendiente. Sólo viajan el valor correcto y el
 * motivo: consumo, importe y la lectura siguiente los resuelve el servidor.
 * `error` trae el mensaje del servidor, que ya dice qué regla no se cumplió.
 */
export async function corregirLectura(
  registroId: string,
  lecturaCorrecta: number,
  motivo: string,
): Promise<{ data: ResultadoCorreccion | null; error: string | null }> {
  const { data, error } = await supabase.rpc('agua_lectura_corregir', {
    p_registro_id: registroId,
    p_lectura_correcta: lecturaCorrecta,
    p_motivo: motivo,
  })
  if (error) return { data: null, error: error.message }
  const cuerpo = (data ?? {}) as { registro?: Record<string, unknown>; siguiente?: Record<string, unknown> | null }
  const registro = normalizar(cuerpo.registro)
  if (!registro) return { data: null, error: 'El servidor no devolvió la lectura corregida.' }
  return { data: { registro, siguiente: normalizar(cuerpo.siguiente) }, error: null }
}

const COLS = 'id, registro_id, motivo, lectura_antes, lectura_despues, consumo_antes, consumo_despues, '
  + 'monto_antes, monto_despues, siguiente_registro_id, siguiente_monto_antes, siguiente_monto_despues, '
  + 'corregido_por, corregido_por_nombre, corregido_at'

function aCorreccion(r: Record<string, unknown>): CorreccionLectura {
  const num = (v: unknown) => (v === null || v === undefined ? null : Number(v))
  return {
    id: String(r.id),
    registro_id: String(r.registro_id),
    motivo: String(r.motivo ?? ''),
    lectura_antes: Number(r.lectura_antes),
    lectura_despues: Number(r.lectura_despues),
    consumo_antes: num(r.consumo_antes),
    consumo_despues: Number(r.consumo_despues),
    monto_antes: num(r.monto_antes),
    monto_despues: Number(r.monto_despues),
    siguiente_registro_id: (r.siguiente_registro_id as string | null) ?? null,
    siguiente_monto_antes: num(r.siguiente_monto_antes),
    siguiente_monto_despues: num(r.siguiente_monto_despues),
    corregido_por: String(r.corregido_por),
    corregido_por_nombre: (r.corregido_por_nombre as string | null) ?? null,
    corregido_at: String(r.corregido_at),
  }
}

/**
 * Correcciones que tocaron una lectura, de la más reciente a la más vieja: las
 * de su propio valor (`registro_id`) y las de la lectura ANTERIOR del contador
 * que la recalcularon (`siguiente_registro_id`). Sin las segundas, una lectura
 * cuyo importe cambió por corregir la anterior no diría quién ni por qué. Si la tabla
 * todavía no existe (la migración no se aplicó) o la consulta falla, vacío.
 */
export async function fetchCorreccionesDeRegistro(registroId: string): Promise<CorreccionLectura[]> {
  // El rastro es un complemento del detalle: si no se puede leer, el detalle
  // se muestra igual, sin el bloque.
  try {
    const { data, error } = await supabase
      .from('agua_lecturas_correcciones')
      .select(COLS)
      .or(`registro_id.eq.${registroId},siguiente_registro_id.eq.${registroId}`)
      .order('corregido_at', { ascending: false })
    if (error) return []
    return ((data ?? []) as unknown as Record<string, unknown>[]).map(aCorreccion)
  } catch {
    return []
  }
}
