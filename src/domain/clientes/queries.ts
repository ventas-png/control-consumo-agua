// domain/clientes/queries.ts — Lecturas del módulo clientes. T7/PR3: el acceso
// directo a Supabase sale de los componentes (ClientesSection, ClienteRentasModal,
// ImportClientesModal) hacia la capa domain. Lecturas imperativas (no-hook).
import { reportDegradedQuery } from '../queryFetch'
import { supabase } from '../../lib/supabase'
import type { Cliente, ClienteLookupResult, ContratoArrendamiento, ReservaSTR } from '../../types'

/** Entrada activo de company_clientes para un cliente (id del link + flag). */
export interface CompanyClienteActivo {
  ccId: string
  activo: boolean
}

/** Cuenta del portal de un cliente: existe, y si la empresa la tiene activa. */
export interface CuentaPortalCliente {
  activo: boolean
}

/**
 * Mapa clienteId → cuenta del portal (app_users con role = cliente) de los ids
 * dados. Va por la RPC `clientes_con_cuenta_portal` (20261123000000): leer
 * app_users directo devolvía vacío para el staff, porque la policy de lectura
 * sólo abre las filas con su company_id y las cuentas de cliente llevan
 * company_id NULL a propósito (20260801000400) — por eso la pantalla decía
 * «Sin cuenta» para todos. La RPC acota a los clientes vinculados a la empresa
 * del llamador y al permiso de ver Clientes; sólo dice «existe» y «activa».
 */
export async function fetchClienteAccountMap(clienteIds: string[]): Promise<Record<string, CuentaPortalCliente>> {
  if (clienteIds.length === 0) return {}
  const { data, error } = await supabase.rpc('clientes_con_cuenta_portal', { p_cliente_ids: clienteIds })
  reportDegradedQuery('clientes.fetchClienteAccountMap', error)
  const map: Record<string, CuentaPortalCliente> = {}
  for (const row of (data ?? []) as { cliente_id: string | null; activo: boolean | null }[]) {
    if (row.cliente_id) map[row.cliente_id] = { activo: row.activo ?? true }
  }
  return map
}

/**
 * Mapa clienteId → { ccId, activo } desde company_clientes para la empresa dada.
 * `activo` ausente se interpreta como `true`.
 */
/** Ids por petición cuando van en la URL: 100 uuid son ~3,7 KB. */
const LOTE_IDS_EN_URL = 100

export async function fetchCompanyClientesActivoMap(
  companyId: string,
  clienteIds: string[],
): Promise<Record<string, CompanyClienteActivo>> {
  const map: Record<string, CompanyClienteActivo> = {}
  // Por lotes: los ids viajan en la URL (`cliente_id=in.(…)`) y con unos cientos
  // la petición pasa del tamaño que acepta el servidor y vuelve «Bad Request»
  // (Sentry PINK-RIBBON-2J: una empresa con 649 clientes).
  const lotes: string[][] = []
  for (let i = 0; i < clienteIds.length; i += LOTE_IDS_EN_URL) lotes.push(clienteIds.slice(i, i + LOTE_IDS_EN_URL))
  const respuestas = await Promise.all(lotes.map(lote => supabase
    .from('company_clientes')
    .select('id, cliente_id, activo')
    .eq('company_id', companyId)
    .in('cliente_id', lote)))
  for (const { data, error } of respuestas) {
    reportDegradedQuery('clientes.fetchCompanyClientesActivoMap', error)
    data?.forEach((row: { id: string; cliente_id: string; activo: boolean | null }) => {
      map[row.cliente_id] = { ccId: row.id, activo: row.activo ?? true }
    })
  }
  return map
}

/** Parámetros del onboarding por triple-match (CUI/DUI + fecha nac + email). */
export interface BuscarClienteParams {
  cuiDui: string
  fechaNac: string
  email: string
}

/**
 * Busca un cliente para onboarding vía la RPC `buscar_cliente_para_onboarding`
 * (match_count 0..3 + campos discordantes). Devuelve el contrato `{ data, error }`.
 */
export async function buscarClienteParaOnboarding(
  params: BuscarClienteParams,
): Promise<{ data: ClienteLookupResult | null; error: string | null }> {
  const { data, error } = await supabase.rpc('buscar_cliente_para_onboarding', {
    p_cui_dui: params.cuiDui,
    p_fecha_nac: params.fechaNac,
    p_email: params.email,
  })
  return { data: (data as ClienteLookupResult) ?? null, error: error?.message ?? null }
}

/** Trae el registro completo de un cliente por id (o `null`). */
export async function fetchClienteById(id: string): Promise<Cliente | null> {
  const { data, error } = await supabase.from('clientes').select('*').eq('id', id).single()
  reportDegradedQuery('clientes.fetchClienteById', error)
  return (data as Cliente) ?? null
}

/**
 * Trae TODOS los clientes (campos mínimos id/codigo/cui_dui) para detección de
 * duplicados global en el import. Devuelve `{ data, error }`.
 */
export async function fetchClientesForDedup(): Promise<{ data: Cliente[] | null; error: string | null }> {
  const { data, error } = await supabase
    .from('clientes')
    .select('id, codigo, cui_dui')
    .order('codigo')
  return { data: (data as Cliente[]) ?? null, error: error?.message ?? null }
}

/** Contratos de arrendamiento de un conjunto de unidades (recientes primero). */
export async function fetchContratosByUnidades(unidadIds: string[]): Promise<ContratoArrendamiento[]> {
  const { data, error } = await supabase
    .from('contratos_arrendamiento')
    .select('*')
    .in('unidad_id', unidadIds)
    .order('created_at', { ascending: false })
  reportDegradedQuery('clientes.fetchContratosByUnidades', error)
  return (data as ContratoArrendamiento[]) ?? []
}

/** Reservas STR de un conjunto de unidades (por fecha de entrada, recientes primero). */
export async function fetchReservasByUnidades(unidadIds: string[]): Promise<ReservaSTR[]> {
  const { data, error } = await supabase
    .from('reservas_str')
    .select('*')
    .in('unidad_id', unidadIds)
    .order('fecha_entrada', { ascending: false })
  reportDegradedQuery('clientes.fetchReservasByUnidades', error)
  return (data as ReservaSTR[]) ?? []
}
