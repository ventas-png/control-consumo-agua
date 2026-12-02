// domain/empresa/informePropietario.ts — Acceso a datos del informe periódico de
// proyectos para el propietario (migración 20261231001500 + edge
// `informe-proyectos`). La configuración se lee y escribe directo en
// `informes_propietario_config` (RLS: sólo el propietario de la empresa);
// generar y descargar pasan por la función de borde, que es la única que toca
// el bucket privado.
//
// Usa `supabase` sin tipar: las dos tablas son nuevas y aún no están en
// database.types.ts (se regenera desde producción tras desplegar la migración).
import { supabase } from '../../lib/supabase'
import { extractFunctionError } from '../functionError'

export type FrecuenciaInforme = 'apagado' | 'semanal' | 'mensual'
export const FRECUENCIAS: readonly FrecuenciaInforme[] = ['apagado', 'semanal', 'mensual']
export const MAX_CORREOS_EXTRA = 10

export interface InformePropietarioConfig {
  frecuencia: FrecuenciaInforme
  correos_extra: string[]
}

export type EstadoEnvio = 'enviado' | 'sin_correo' | 'fallido'

export interface InformePropietarioEnvio {
  id: string
  periodo_tipo: 'semanal' | 'mensual'
  periodo_desde: string
  periodo_hasta: string
  origen: 'programado' | 'manual'
  estado: EstadoEnvio
  error: string | null
  archivo_path: string | null
  destinatarios: string[]
  proyectos: number
  created_at: string
}

// Espejo de la forma que exige el CHECK de la tabla y de `esCorreo` en la función de borde.
const RE_CORREO = /^[^\s@,;<>"']+@[^\s@,;<>"']+\.[^\s@,;<>"']+$/

export interface CorreosLeidos { correos: string[]; invalidos: string[]; sobran: number }

/**
 * Convierte lo que el propietario escribió (separado por comas, punto y coma,
 * espacios o saltos de línea) en la lista a guardar: sin repetidos, y dice
 * cuáles no parecen un correo y cuántos pasan del tope.
 */
export function leerCorreos(texto: string): CorreosLeidos {
  const vistos = new Set<string>()
  const correos: string[] = []
  const invalidos: string[] = []
  for (const crudo of texto.split(/[\s,;]+/)) {
    const c = crudo.trim()
    if (!c) continue
    if (!RE_CORREO.test(c) || c.length > 254) { invalidos.push(c); continue }
    const clave = c.toLowerCase()
    if (vistos.has(clave)) continue
    vistos.add(clave)
    correos.push(c)
  }
  return {
    correos: correos.slice(0, MAX_CORREOS_EXTRA),
    invalidos,
    sobran: Math.max(0, correos.length - MAX_CORREOS_EXTRA),
  }
}

const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre']

/** «noviembre de 2026» · «23 al 29 de noviembre de 2026» (hasta es el primer día excluido). */
export function etiquetaPeriodo(e: Pick<InformePropietarioEnvio, 'periodo_tipo' | 'periodo_desde' | 'periodo_hasta'>): string {
  const [a1, m1, d1] = e.periodo_desde.split('-').map(Number)
  if (e.periodo_tipo === 'mensual') return `${MESES[m1 - 1]} de ${a1}`
  // Día anterior a `hasta`, con aritmética UTC pura (son fechas de calendario, sin zona).
  const ultimo = new Date(Date.parse(`${e.periodo_hasta}T00:00:00Z`) - 86_400_000)
  const [a2, m2, d2] = [ultimo.getUTCFullYear(), ultimo.getUTCMonth() + 1, ultimo.getUTCDate()]
  return m1 === m2
    ? `${d1} al ${d2} de ${MESES[m2 - 1]} de ${a2}`
    : `${d1} de ${MESES[m1 - 1]} al ${d2} de ${MESES[m2 - 1]} de ${a2}`
}

export async function fetchInformePropietarioConfig(
  companyId: string,
): Promise<{ data: InformePropietarioConfig; error: string | null }> {
  const { data, error } = await supabase
    .from('informes_propietario_config')
    .select('frecuencia, correos_extra')
    .eq('company_id', companyId)
    .maybeSingle()
  const fila = data as Partial<InformePropietarioConfig> | null
  return {
    // Sin fila = apagado (es el estado de toda empresa hasta que su propietario lo enciende).
    data: {
      frecuencia: FRECUENCIAS.includes(fila?.frecuencia as FrecuenciaInforme) ? fila!.frecuencia! : 'apagado',
      correos_extra: Array.isArray(fila?.correos_extra) ? fila!.correos_extra! : [],
    },
    error: error?.message ?? null,
  }
}

export async function saveInformePropietarioConfig(
  companyId: string,
  config: InformePropietarioConfig,
): Promise<{ error: string | null }> {
  const { data: sesion } = await supabase.auth.getUser()
  const { error } = await supabase
    .from('informes_propietario_config')
    .upsert({
      company_id: companyId,
      frecuencia: config.frecuencia,
      correos_extra: config.correos_extra,
      updated_at: new Date().toISOString(),
      updated_by: sesion.user?.id ?? null,
    }, { onConflict: 'company_id' })
  return { error: error?.message ?? null }
}

export async function fetchInformePropietarioEnvios(
  companyId: string,
  limite = 8,
): Promise<{ data: InformePropietarioEnvio[]; error: string | null }> {
  const { data, error } = await supabase
    .from('informes_propietario_envios')
    .select('id, periodo_tipo, periodo_desde, periodo_hasta, origen, estado, error, archivo_path, destinatarios, proyectos, created_at')
    .eq('company_id', companyId)
    .order('created_at', { ascending: false })
    .limit(limite)
  return { data: (data ?? []) as InformePropietarioEnvio[], error: error?.message ?? null }
}

export interface ResultadoEnvio {
  estado: 'enviado' | 'sin_correo'
  envio_id: string | null
  destinatarios: string[]
}

/** Genera ahora el informe del último periodo cerrado y lo envía. */
export async function enviarInformePropietario(
  frecuencia: 'semanal' | 'mensual',
): Promise<{ data: ResultadoEnvio | null; error: string | null }> {
  const { data, error } = await supabase.functions.invoke('informe-proyectos', {
    body: { accion: 'enviar', frecuencia },
  })
  if (error) return { data: null, error: await extractFunctionError(error) }
  return { data: data as ResultadoEnvio, error: null }
}

/** Enlace firmado (10 minutos) al PDF de un informe ya generado. */
export async function urlInformePropietario(envioId: string): Promise<{ url: string | null; error: string | null }> {
  const { data, error } = await supabase.functions.invoke('informe-proyectos', {
    body: { accion: 'descargar', envio_id: envioId },
  })
  if (error) return { url: null, error: await extractFunctionError(error) }
  return { url: (data as { url?: string } | null)?.url ?? null, error: null }
}
