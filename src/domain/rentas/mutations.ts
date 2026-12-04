import { useMutation, useQueryClient } from '@tanstack/react-query'
import type {
  ArticuloInventarioRenta, CargoReservaRenta, ConceptoRenta, ContratoRenta, EstadoReservaRenta, GastoRenta, ImportesRenta, NotaCobroRenta,
  PoliticaCancelacionRenta, PropiedadRenta, ReservaUnificada,
} from '../../types'
import { supabase } from '../../lib/supabase'
import { QueryError, runQuery } from '../queryFetch'
import { removeMedia } from '../shared/storage'
import { BUCKET_RENTAS_CONTRATOS, BUCKET_RENTAS_INVENTARIO } from '../shared/buckets'
import { MONEDA_DEFECTO, type DatosCancelacion } from './finanzas'
import { rentasKeys } from './keys'

type Tabla = 'rentas_propiedades' | 'rentas_contratos' | 'rentas_inventario' | 'rentas_gastos' | 'rentas_conceptos' | 'rentas_notas_cobro'
  | 'rentas_cargos_reserva'

// Las tres tablas de catálogo comparten forma de escritura. `creado_por`,
// `created_at` y `updated_at` los sella la base: no viajan.
type Editable<T> = Omit<T, 'id' | 'created_at' | 'updated_at' | 'creado_por'>

/**
 * Un UPDATE o DELETE que la RLS no deja pasar NO da error: afecta 0 filas.
 * Se pide la fila de vuelta para distinguirlo de un guardado real.
 */
function exigirFila(filas: { id: string }[] | null, accion: string): void {
  if (!filas || filas.length === 0) {
    throw new QueryError(`No se pudo ${accion}: el registro ya no existe o no tienes permiso.`)
  }
}

function useGuardar<T extends { id: string }>(tabla: Tabla, claves: (c?: string) => readonly unknown[][], companyId?: string) {
  const qc = useQueryClient()
  const invalidar = () => { for (const k of claves(companyId)) void qc.invalidateQueries({ queryKey: k }) }
  const crear = useMutation({
    mutationFn: async (payload: Editable<T>) => {
      const fila = await runQuery<{ id: string }>((signal) =>
        supabase.from(tabla as 'rentas_propiedades').insert(payload as never).select('id').abortSignal(signal).single())
      if (!fila) throw new QueryError('No se pudo guardar')
      return fila.id
    },
    onSuccess: invalidar,
  })
  const actualizar = useMutation({
    mutationFn: async (vars: { id: string; patch: Partial<Editable<T>> }) => {
      const filas = await runQuery<{ id: string }[]>((signal) =>
        supabase.from(tabla as 'rentas_propiedades').update(vars.patch as never).eq('id', vars.id).select('id').abortSignal(signal))
      exigirFila(filas, 'guardar el cambio')
    },
    onSuccess: invalidar,
  })
  const eliminar = useMutation({
    mutationFn: async (id: string) => {
      const filas = await runQuery<{ id: string }[]>((signal) =>
        supabase.from(tabla as 'rentas_propiedades').delete().eq('id', id).select('id').abortSignal(signal))
      exigirFila(filas, 'eliminar')
    },
    onSuccess: invalidar,
  })
  return { crear, actualizar, eliminar }
}

/** Borrar una propiedad arrastra sus reservas, contratos e inventario: se refresca todo. */
export function usePropiedadesRentaMutations(companyId?: string) {
  return useGuardar<PropiedadRenta>('rentas_propiedades', () => [rentasKeys.all as unknown as unknown[]], companyId)
}
export function useContratosRentaMutations(companyId?: string) {
  return useGuardar<ContratoRenta>('rentas_contratos', c => [rentasKeys.contratos(c) as unknown as unknown[]], companyId)
}
export function useInventarioRentaMutations(companyId?: string) {
  return useGuardar<ArticuloInventarioRenta>('rentas_inventario', c => [rentasKeys.inventario(c) as unknown as unknown[]], companyId)
}

/** Un artículo de la revisión, como lo recibe `rentas_inventario_registrar_revision`. */
export interface ItemRevisionPayload {
  articulo_id: string
  estado: ArticuloInventarioRenta['estado']
  requiere_reemplazo: boolean
  nota: string | null
}

/**
 * Registra una revisión del inventario de una propiedad (20261231001700). La
 * base crea el historial y actualiza los artículos en una sola transacción:
 * o queda todo, o no queda nada.
 */
export function useRegistrarRevisionInventario(companyId?: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (vars: { propiedadId: string; notas: string | null; items: ItemRevisionPayload[] }) => {
      const id = await runQuery<string>((signal) =>
        supabase.rpc('rentas_inventario_registrar_revision', {
          p_propiedad: vars.propiedadId, p_notas: vars.notas, p_items: vars.items,
        }).abortSignal(signal))
      if (!id) throw new QueryError('No se pudo registrar la revisión')
      return id
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: rentasKeys.inventario(companyId) })
      void qc.invalidateQueries({ queryKey: rentasKeys.revisionesInventario(companyId) })
    },
  })
}

/**
 * Activa o desactiva, para la persona que lo pide, el aviso de revisión de
 * inventario por correo (20261231002700). Activar = crear su fila; desactivar =
 * borrarla. La RLS sólo deja tocar la propia.
 */
export function useAvisoRevisionCorreoMutation(companyId?: string, userId?: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (activar: boolean) => {
      if (!companyId || !userId) throw new QueryError('Sesión incompleta')
      if (activar) {
        await runQuery<{ user_id: string }[]>((signal) =>
          supabase.from('rentas_inventario_avisos_correo')
            .upsert({ user_id: userId, company_id: companyId } as never, { onConflict: 'user_id', ignoreDuplicates: true })
            .select('user_id').abortSignal(signal))
      } else {
        await runQuery<{ user_id: string }[]>((signal) =>
          supabase.from('rentas_inventario_avisos_correo').delete().eq('user_id', userId).select('user_id').abortSignal(signal))
      }
      return activar
    },
    onSuccess: (activo) => { qc.setQueryData(rentasKeys.avisoRevisionCorreo(userId), activo) },
  })
}

/**
 * Retira fotos del inventario del bucket. Va DESPUÉS de guardar o borrar la
 * fila: la policy no deja borrar una foto que alguna fila nombra todavía. Sin
 * esperar ni avisar: si falla queda un archivo huérfano, nunca un artículo roto.
 */
export function retirarFotosInventario(rutas: readonly string[]): void {
  if (rutas.length > 0) void removeMedia(BUCKET_RENTAS_INVENTARIO, [...rutas])
}

/** Retira PDF de contratos del bucket, DESPUÉS de guardar o borrar la fila (misma regla que las fotos). */
export function retirarDocumentosContrato(rutas: readonly string[]): void {
  if (rutas.length > 0) void removeMedia(BUCKET_RENTAS_CONTRATOS, [...rutas])
}

/** Notas de cobro al propietario. El número y la fecha de emisión los pone la base al emitir. */
export function useNotasCobroMutations(companyId?: string) {
  return useGuardar<NotaCobroRenta>('rentas_notas_cobro', c => [rentasKeys.notasCobro(c) as unknown as unknown[]], companyId)
}

/** Adicionales y reclamos de una reserva. Lo cobrado no se borra (la base lo impide): primero se regresa a pendiente. */
export function useCargosReservaMutations(companyId?: string) {
  return useGuardar<CargoReservaRenta>('rentas_cargos_reserva', c => [rentasKeys.cargosReserva(c) as unknown as unknown[]], companyId)
}

export function useGastosRentaMutations(companyId?: string) {
  return useGuardar<GastoRenta>('rentas_gastos', c => [rentasKeys.gastos(c) as unknown as unknown[]], companyId)
}
/** Conceptos del desglose: se crean y se editan; no se eliminan (se desactivan). */
export function useConceptosRentaMutations(companyId?: string) {
  const { crear, actualizar } = useGuardar<ConceptoRenta>('rentas_conceptos', c => [rentasKeys.conceptos(c) as unknown as unknown[]], companyId)
  return { crear, actualizar }
}

// ── Reservas: dos tablas detrás de una sola pantalla ─────────────────────────

/**
 * Lo que el formulario de reserva captura, sea cual sea la tabla de destino.
 * `num_huespedes` es el TOTAL (adultos + niños + bebés).
 */
export interface DatosReserva {
  huesped_nombre: string
  huesped_email: string | null
  huesped_telefono: string | null
  fecha_entrada: string
  fecha_salida: string
  num_huespedes: number
  plataforma: ReservaUnificada['plataforma']
  codigo_confirmacion: string | null
  monto_noche: number | null
  monto_total: number | null
  estado: EstadoReservaRenta
  notas: string | null
  politica_cancelacion: PoliticaCancelacionRenta | null
  num_mascotas: number
  /** País de procedencia (ISO alfa-2). Omitido = no se toca. */
  huesped_pais?: string | null
  /** Datos de la estancia. Quien no los captura (la carga masiva) los omite y no se tocan. */
  fecha_reservacion?: string | null
  hora_llegada_estimada?: string | null
  hora_salida_estimada?: string | null
  num_adultos?: number
  num_ninos?: number
  num_bebes?: number
  /** Rutas de las fotos del huésped principal, en el bucket que toca a la propiedad. */
  foto_url?: string | null
  foto_documento_url?: string | null
}

const definidos = <T extends Record<string, unknown>>(o: T): Partial<T> =>
  Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined)) as Partial<T>

/**
 * Columnas de `reservas_str` para lo que viene de Rentas. Allá el grupo se
 * lleva como adultos / niños / bebés y las mascotas como sí/no: si el
 * formulario trae el desglose se escribe; si sólo trae el total (carga masiva),
 * va a `num_adultos` únicamente al CREAR, para no pisar un desglose existente.
 */
function aReservaStr(d: Partial<DatosReserva>, alCrear: boolean) {
  const { num_huespedes, num_mascotas, num_adultos, ...resto } = d
  return definidos({
    ...resto,
    num_adultos: num_adultos ?? (alCrear ? num_huespedes : undefined),
    mascotas: num_mascotas === undefined ? undefined : num_mascotas > 0,
  })
}

/** Columnas de `rentas_reservas`: sin adultos (se derivan del total). */
function aReservaRentas(d: Partial<DatosReserva>) {
  const { num_adultos: _a, ...resto } = d
  return definidos(resto)
}

/** A qué fila de qué tabla apunta una reserva de Rentas. */
export type RefReserva = Pick<ReservaUnificada, 'id' | 'origen'>

/** Propiedad enlazada → `reservas_str` (la misma que ve Condominios › STR); independiente → `rentas_reservas`. */
export async function insertarReserva(p: PropiedadRenta, datos: DatosReserva): Promise<RefReserva> {
  if (p.unidad_id && p.project_id) {
    const fila = await runQuery<{ id: string }>((signal) =>
      supabase.from('reservas_str')
        .insert({ company_id: p.company_id, project_id: p.project_id as string, unidad_id: p.unidad_id, ...aReservaStr(datos, true) } as never)
        .select('id').abortSignal(signal).single())
    if (!fila) throw new QueryError('No se pudo guardar la reserva')
    return { id: fila.id, origen: 'condominio' }
  }
  const fila = await runQuery<{ id: string }>((signal) =>
    supabase.from('rentas_reservas')
      .insert({ company_id: p.company_id, propiedad_id: p.id, ...aReservaRentas(datos) } as never)
      .select('id').abortSignal(signal).single())
  if (!fila) throw new QueryError('No se pudo guardar la reserva')
  return { id: fila.id, origen: 'rentas' }
}

export async function actualizarReserva(reserva: RefReserva, datos: Partial<DatosReserva>): Promise<void> {
  const filas = reserva.origen === 'condominio'
    ? await runQuery<{ id: string }[]>((signal) =>
        supabase.from('reservas_str').update(aReservaStr(datos, false) as never).eq('id', reserva.id).select('id').abortSignal(signal))
    : await runQuery<{ id: string }[]>((signal) =>
        supabase.from('rentas_reservas').update(aReservaRentas(datos) as never).eq('id', reserva.id).select('id').abortSignal(signal))
  exigirFila(filas, 'guardar el cambio')
}

/** Guarda (crea o reemplaza) la ficha de una reserva: su moneda y su desglose de cobro. */
export async function guardarLiquidacion(
  p: Pick<PropiedadRenta, 'id' | 'company_id'>, reserva: RefReserva, importes: ImportesRenta, moneda: string = MONEDA_DEFECTO,
): Promise<void> {
  const columna = reserva.origen === 'condominio' ? 'reserva_str_id' : 'reserva_id'
  const filas = await runQuery<{ id: string }[]>((signal) =>
    supabase.from('rentas_liquidaciones')
      .upsert({ company_id: p.company_id, propiedad_id: p.id, [columna]: reserva.id, importes, moneda }, { onConflict: columna })
      .select('id').abortSignal(signal))
  exigirFila(filas, 'guardar el desglose')
}

/**
 * Lo que pasó con el dinero de una reserva cancelada, en su ficha. `null` lo borra (la reserva
 * dejó de estar cancelada). No toca el desglose ni la moneda de una ficha existente; si no hay
 * ficha y hay algo que guardar, la crea en la moneda indicada.
 */
export async function guardarCancelacion(
  p: Pick<PropiedadRenta, 'id' | 'company_id'>, reserva: RefReserva, datos: DatosCancelacion | null, moneda: string = MONEDA_DEFECTO,
): Promise<void> {
  const columna = reserva.origen === 'condominio' ? 'reserva_str_id' : 'reserva_id'
  const campos = {
    cancelacion_tipo: datos?.tipo ?? null,
    cancelacion_ingreso: datos ? datos.ingreso : null,
    cancelacion_devuelto: datos?.devuelto ?? null,
  }
  const actualizadas = await runQuery<{ id: string }[]>((signal) =>
    supabase.from('rentas_liquidaciones').update(campos).eq(columna, reserva.id).select('id').abortSignal(signal))
  if ((actualizadas?.length ?? 0) > 0 || datos === null) return
  const creadas = await runQuery<{ id: string }[]>((signal) =>
    supabase.from('rentas_liquidaciones')
      .insert({ company_id: p.company_id, propiedad_id: p.id, [columna]: reserva.id, importes: {}, moneda, ...campos })
      .select('id').abortSignal(signal))
  exigirFila(creadas, 'guardar la cancelación')
}

export function useReservasRentaMutations(companyId?: string) {
  const qc = useQueryClient()
  const invalidar = () => {
    void qc.invalidateQueries({ queryKey: rentasKeys.reservas(companyId) })
    void qc.invalidateQueries({ queryKey: [...rentasKeys.all, 'reservas_str'] })
    void qc.invalidateQueries({ queryKey: rentasKeys.liquidaciones(companyId) })
  }

  /**
   * `importes` (opcional) es el desglose de cobro y `moneda` la de la reserva:
   * van a su ficha, que se guarda después de la reserva. Al crear, la ficha
   * sólo se escribe si hay desglose o la moneda no es la de por defecto; al
   * editar, `importes: undefined` no la toca.
   */
  const crear = useMutation({
    mutationFn: async (vars: { propiedad: PropiedadRenta; datos: DatosReserva; importes?: ImportesRenta; moneda?: string; cancelacion?: DatosCancelacion }) => {
      const ref = await insertarReserva(vars.propiedad, vars.datos)
      const moneda = vars.moneda ?? MONEDA_DEFECTO
      if ((vars.importes && Object.keys(vars.importes).length > 0) || moneda !== MONEDA_DEFECTO) {
        await guardarLiquidacion(vars.propiedad, ref, vars.importes ?? {}, moneda)
      }
      if (vars.cancelacion) await guardarCancelacion(vars.propiedad, ref, vars.cancelacion, moneda)
      return ref
    },
    onSuccess: invalidar,
  })

  const actualizar = useMutation({
    mutationFn: async (vars: {
      reserva: RefReserva; datos: Partial<DatosReserva>
      propiedad?: Pick<PropiedadRenta, 'id' | 'company_id'>; importes?: ImportesRenta; moneda?: string
      /** Qué pasó con el dinero al cancelar; `null` lo borra, `undefined` no lo toca. Exige `propiedad`. */
      cancelacion?: DatosCancelacion | null
    }) => {
      await actualizarReserva(vars.reserva, vars.datos)
      if (vars.importes && vars.propiedad) await guardarLiquidacion(vars.propiedad, vars.reserva, vars.importes, vars.moneda)
      if (vars.cancelacion !== undefined && vars.propiedad) {
        await guardarCancelacion(vars.propiedad, vars.reserva, vars.cancelacion, vars.moneda)
      }
    },
    onSuccess: invalidar,
  })

  /** Sólo las de `rentas_reservas`: una reserva de condominio se cancela, o se elimina desde su pestaña STR. */
  const eliminar = useMutation({
    mutationFn: async (id: string) => {
      const filas = await runQuery<{ id: string }[]>((signal) =>
        supabase.from('rentas_reservas').delete().eq('id', id).select('id').abortSignal(signal))
      exigirFila(filas, 'eliminar')
    },
    onSuccess: invalidar,
  })

  return { crear, actualizar, eliminar }
}
