import { useQuery } from '@tanstack/react-query'
import type {
  ArticuloInventarioRenta, CargoReservaRenta, ConceptoRenta, ContratoRenta, GastoRenta, LiquidacionRenta, NotaCobroRenta, PropiedadRenta, ReservaRenta, ReservaSTR,
  RevisionInventarioItem, RevisionInventarioRenta,
} from '../../types'
import { supabase } from '../../lib/supabase'
import { runQuery } from '../queryFetch'
import { rentasKeys } from './keys'

// Cada lista se pide sólo si la persona puede ver ese módulo (`enabled`): sin
// el permiso la RLS devolvería vacío igual, pero no hace falta el viaje.

export function usePropiedadesRentaQuery(companyId?: string, enabled = true) {
  return useQuery({
    queryKey: rentasKeys.propiedades(companyId),
    queryFn: async () =>
      (await runQuery<PropiedadRenta[]>((signal) =>
        supabase.from('rentas_propiedades').select('*').eq('company_id', companyId ?? '')
          .order('nombre', { ascending: true }).abortSignal(signal)
          .overrideTypes<PropiedadRenta[], { merge: false }>())) ?? [],
    enabled: !!companyId && enabled,
  })
}

export function useReservasRentaQuery(companyId?: string, enabled = true) {
  return useQuery({
    queryKey: rentasKeys.reservas(companyId),
    queryFn: async () =>
      (await runQuery<ReservaRenta[]>((signal) =>
        supabase.from('rentas_reservas').select('*').eq('company_id', companyId ?? '')
          .order('fecha_entrada', { ascending: false }).abortSignal(signal)
          .overrideTypes<ReservaRenta[], { merge: false }>())) ?? [],
    enabled: !!companyId && enabled,
  })
}

/**
 * Reservas de `reservas_str` de las unidades enlazadas a una propiedad en
 * renta. Las lee bajo la RLS de Condominios: quien no tiene la pestaña STR
 * recibe una lista vacía (y un error de la consulta no tumba la pantalla de
 * Rentas: sus propias reservas se siguen viendo).
 */
export function useReservasStrEnlazadasQuery(companyId: string | undefined, unidadIds: string[], enabled = true) {
  const ids = [...unidadIds].sort()
  return useQuery({
    queryKey: rentasKeys.reservasStr(companyId, ids),
    queryFn: async () =>
      (await runQuery<ReservaSTR[]>((signal) =>
        supabase.from('reservas_str').select('*').eq('company_id', companyId ?? '').in('unidad_id', ids)
          .order('fecha_entrada', { ascending: false }).abortSignal(signal)
          .overrideTypes<ReservaSTR[], { merge: false }>())) ?? [],
    enabled: !!companyId && enabled && ids.length > 0,
  })
}

export function useContratosRentaQuery(companyId?: string, enabled = true) {
  return useQuery({
    queryKey: rentasKeys.contratos(companyId),
    queryFn: async () =>
      (await runQuery<ContratoRenta[]>((signal) =>
        supabase.from('rentas_contratos').select('*').eq('company_id', companyId ?? '')
          .order('fecha_inicio', { ascending: false }).abortSignal(signal)
          .overrideTypes<ContratoRenta[], { merge: false }>())) ?? [],
    enabled: !!companyId && enabled,
  })
}

export function useInventarioRentaQuery(companyId?: string, enabled = true) {
  return useQuery({
    queryKey: rentasKeys.inventario(companyId),
    queryFn: async () =>
      // `fotos ?? []`: el front puede llegar a producción minutos antes que
      // 20261202000000; sin la columna, la pestaña no debe romperse.
      ((await runQuery<ArticuloInventarioRenta[]>((signal) =>
        supabase.from('rentas_inventario').select('*').eq('company_id', companyId ?? '')
          .order('nombre', { ascending: true }).abortSignal(signal)
          .overrideTypes<ArticuloInventarioRenta[], { merge: false }>())) ?? [])
        .map(a => ({ ...a, fotos: a.fotos ?? [], requiere_reemplazo: a.requiere_reemplazo ?? false, nota_revision: a.nota_revision ?? null })),
    enabled: !!companyId && enabled,
  })
}

/** Tope de revisiones que trae la pestaña (las más recientes de la empresa). */
export const MAX_REVISIONES_INVENTARIO = 300

/** Historial de revisiones del inventario (20261231001700), de la más reciente a la más antigua. */
export function useRevisionesInventarioQuery(companyId?: string, enabled = true) {
  return useQuery({
    queryKey: rentasKeys.revisionesInventario(companyId),
    queryFn: async () => {
      try {
        return (await runQuery<RevisionInventarioRenta[]>((signal) =>
          supabase.from('rentas_inventario_revisiones').select('*').eq('company_id', companyId ?? '')
            .order('created_at', { ascending: false }).limit(MAX_REVISIONES_INVENTARIO).abortSignal(signal)
            .overrideTypes<RevisionInventarioRenta[], { merge: false }>())) ?? []
      } catch {
        // El front puede llegar a producción minutos antes que la migración: sin
        // la tabla, el inventario sigue funcionando con el historial vacío.
        return []
      }
    },
    enabled: !!companyId && enabled,
  })
}

/**
 * ¿Esta persona activó el aviso de revisión por correo? (20261231002700). La
 * fila es suya: existe = activado. Sin la tabla (front antes que la migración)
 * se lee como desactivado.
 */
export function useAvisoRevisionCorreoQuery(userId?: string, enabled = true) {
  return useQuery({
    queryKey: rentasKeys.avisoRevisionCorreo(userId),
    queryFn: async () => {
      try {
        const filas = await runQuery<{ user_id: string }[]>((signal) =>
          supabase.from('rentas_inventario_avisos_correo').select('user_id').eq('user_id', userId ?? '')
            .abortSignal(signal).overrideTypes<{ user_id: string }[], { merge: false }>())
        return (filas ?? []).length > 0
      } catch {
        return false
      }
    },
    enabled: !!userId && enabled,
  })
}

/** Los artículos de UNA revisión (para su acta). Se piden al imprimir, no al abrir la pestaña. */
export async function fetchItemsRevisionInventario(revisionId: string): Promise<RevisionInventarioItem[]> {
  return (await runQuery<RevisionInventarioItem[]>((signal) =>
    supabase.from('rentas_inventario_revision_items').select('*').eq('revision_id', revisionId)
      .order('ambiente', { ascending: true }).order('nombre', { ascending: true }).abortSignal(signal)
      .overrideTypes<RevisionInventarioItem[], { merge: false }>())) ?? []
}

// ── Finanzas ─────────────────────────────────────────────────────────────────

/** Conceptos del desglose, activos e inactivos (los inactivos siguen sumando en reservas viejas). */
export function useConceptosRentaQuery(companyId?: string, enabled = true) {
  return useQuery({
    queryKey: rentasKeys.conceptos(companyId),
    queryFn: async () =>
      (await runQuery<ConceptoRenta[]>((signal) =>
        supabase.from('rentas_conceptos').select('*').eq('company_id', companyId ?? '')
          .order('orden', { ascending: true }).abortSignal(signal)
          .overrideTypes<ConceptoRenta[], { merge: false }>())) ?? [],
    enabled: !!companyId && enabled,
  })
}

export function useLiquidacionesRentaQuery(companyId?: string, enabled = true) {
  return useQuery({
    queryKey: rentasKeys.liquidaciones(companyId),
    queryFn: async () =>
      (await runQuery<LiquidacionRenta[]>((signal) =>
        supabase.from('rentas_liquidaciones').select('*').eq('company_id', companyId ?? '')
          .abortSignal(signal)
          .overrideTypes<LiquidacionRenta[], { merge: false }>())) ?? [],
    enabled: !!companyId && enabled,
  })
}

export function useGastosRentaQuery(companyId?: string, enabled = true) {
  return useQuery({
    queryKey: rentasKeys.gastos(companyId),
    queryFn: async () =>
      (await runQuery<GastoRenta[]>((signal) =>
        supabase.from('rentas_gastos').select('*').eq('company_id', companyId ?? '')
          .order('fecha', { ascending: false }).abortSignal(signal)
          .overrideTypes<GastoRenta[], { merge: false }>())) ?? [],
    enabled: !!companyId && enabled,
  })
}

/** Adicionales y reclamos de las reservas, de la fecha más reciente a la más vieja. */
export function useCargosReservaQuery(companyId?: string, enabled = true) {
  return useQuery({
    queryKey: rentasKeys.cargosReserva(companyId),
    queryFn: async () =>
      (await runQuery<CargoReservaRenta[]>((signal) =>
        supabase.from('rentas_cargos_reserva').select('*').eq('company_id', companyId ?? '')
          .order('fecha', { ascending: false }).abortSignal(signal)
          .overrideTypes<CargoReservaRenta[], { merge: false }>())) ?? [],
    enabled: !!companyId && enabled,
  })
}

/** Notas de cobro al propietario (comisión + limpiezas + servicios), del periodo más reciente al más viejo. */
export function useNotasCobroQuery(companyId?: string, enabled = true) {
  return useQuery({
    queryKey: rentasKeys.notasCobro(companyId),
    queryFn: async () =>
      (await runQuery<NotaCobroRenta[]>((signal) =>
        supabase.from('rentas_notas_cobro').select('*').eq('company_id', companyId ?? '')
          .order('periodo', { ascending: false }).abortSignal(signal)
          .overrideTypes<NotaCobroRenta[], { merge: false }>())) ?? [],
    enabled: !!companyId && enabled,
  })
}

/**
 * El cliente del padrón dueño de una unidad, para proponer los datos del
 * propietario en un contrato de administración. Sólo lo que hace falta; null si
 * no existe o la RLS no deja verlo (entonces simplemente no se propone nada).
 */
export async function clientePropietarioDeUnidad(clienteId: string): Promise<{ nombre: string | null; cui_dui: string | null; telefono: string | null; email: string | null } | null> {
  const { data, error } = await supabase.from('clientes').select('nombre, cui_dui, telefono, email').eq('id', clienteId).maybeSingle()
  return error ? null : data
}
