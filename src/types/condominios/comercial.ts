// Tipos del módulo Condominios — sub-dominio: comercial.
// Particionado de types/condominios.ts (auditoría P1); el barrel
// ./index.ts re-exporta todo, así que la superficie pública no cambia.

// ━━ Fase 7: STR, locales comerciales, housekeeping ━━
// ── Fase 7: STR, Locales Comerciales, Housekeeping ────────────────────────────
export type PlataformaSTR = 'airbnb' | 'booking' | 'vrbo' | 'directo' | 'otro'
export type EstadoSTR = 'confirmada' | 'en_curso' | 'completada' | 'cancelada'
export type PoliticaCancelacionSTR = 'flexible' | 'moderada' | 'estricta' | 'no_reembolsable' | 'na' | 'otra'
export interface ReservaSTR {
  id: string
  company_id: string
  project_id: string
  unidad_id?: string | null
  huesped_nombre: string
  huesped_email?: string | null
  huesped_telefono?: string | null
  codigo_confirmacion?: string | null
  /** País de procedencia: ISO 3166-1 alfa-2. Lo captura Manejo de Rentas. */
  huesped_pais?: string | null
  fecha_reservacion?: string | null
  fecha_entrada: string
  fecha_salida: string
  hora_llegada_estimada?: string | null
  hora_salida_estimada?: string | null
  num_adultos: number
  num_ninos: number
  num_bebes: number
  plataforma: PlataformaSTR
  monto_noche?: number | null
  monto_total?: number | null
  estado: EstadoSTR
  politica_cancelacion?: PoliticaCancelacionSTR | null
  mascotas: boolean
  notas?: string | null
  foto_url?: string | null
  foto_documento_url?: string | null
  created_at: string
  unidad_nombre?: string
}

// ── Carga masiva de reservas STR (20261031000100) ────────────────────────────
export interface FilaImportacionSTR {
  fila: number
  origen: Record<string, string>
  /** Datos normalizados por el servidor; null si la fila tiene errores. */
  datos: {
    unidad_id: string
    unidad: string
    huesped_nombre: string
    huesped_email: string | null
    huesped_telefono: string | null
    /** ISO 3166-1 alfa-2 (20261231000800); null = sin país. */
    huesped_pais?: string | null
    fecha_entrada: string
    fecha_salida: string
    noches: number
    hora_llegada_estimada: string | null
    hora_salida_estimada: string | null
    num_adultos: number
    num_ninos: number
    num_bebes: number
    plataforma: PlataformaSTR
    codigo_confirmacion: string | null
    fecha_reservacion: string | null
    monto_noche: number | null
    monto_total: number | null
    politica_cancelacion: PoliticaCancelacionSTR
    mascotas: boolean
    notas: string | null
    estado: 'confirmada'
  } | null
  errores: { campo: string; mensaje: string }[]
  advertencias: { campo: string; mensaje: string }[]
}

export interface VistaPreviaImportacionSTR {
  lote_id: string
  project_id: string
  resumen: { total: number; validas: number; con_error: number; duplicado_de_lote_aplicado: boolean }
  filas: FilaImportacionSTR[]
}

export interface ResultadoImportacionSTR {
  lote_id: string
  project_id: string
  reservas_creadas: number
  reserva_ids: string[]
  reutilizada: boolean
}

export type GiroLocal = 'restaurante' | 'oficina' | 'comercio' | 'servicio' | 'otro'
export type EstadoLocal = 'disponible' | 'ocupado' | 'en_remodelacion'
export interface LocalComercial {
  id: string
  company_id: string
  project_id: string
  numero_local: string
  piso?: string | null
  area_m2?: number | null
  giro: GiroLocal
  inquilino_nombre?: string | null
  inquilino_telefono?: string | null
  fecha_inicio?: string | null
  fecha_fin?: string | null
  renta_base?: number | null
  porcentaje_cam?: number | null
  cuota_cam?: number | null
  estado: EstadoLocal
  notas?: string | null
  created_at: string
}

export type TipoHousekeeping = 'limpieza_estandar' | 'limpieza_profunda' | 'lavanderia' | 'mantenimiento_menor' | 'otro'
export type EstadoHousekeeping = 'pendiente' | 'en_proceso' | 'completado' | 'cancelado'
export interface ServicioHousekeeping {
  id: string
  company_id: string
  project_id: string
  unidad_id?: string | null
  tipo: TipoHousekeeping
  fecha: string
  hora_inicio?: string | null
  hora_fin?: string | null
  /** Texto anterior a 20261030000100 («responsable anterior sin vincular»). No se vincula por nombre. */
  responsable?: string | null
  /** Usuario responsable (elegible del proyecto; lo valida la BD). No concede acceso. */
  responsable_user_id?: string | null
  /** Sellados por la BD al cambiar responsable_user_id (trg_hk_responsable). */
  responsable_asignado_por?: string | null
  responsable_asignado_en?: string | null
  estado: EstadoHousekeeping
  costo?: number | null
  notas?: string | null
  /** Estado en que se encontró la unidad y eventualidades. Nunca se purga. */
  hallazgos_ingreso?: string | null
  /** Cómo quedó la unidad al terminar. Nunca se purga. */
  observaciones_cierre?: string | null
  /** Sellados por la BD en la transición de estado (trg_hk_sellar_ejecucion). */
  iniciado_por?: string | null
  iniciado_en?: string | null
  completado_por?: string | null
  completado_en?: string | null
  /** Reserva STR vinculada (20261031000000). La valida la BD (mismo proyecto, no cancelada). */
  reserva_str_id?: string | null
  /** Resumen de la reserva sellado por la BD al vincular; sobrevive al borrado de la reserva. */
  reserva_str_resumen?: ReservaSTRResumen | null
  /** Inconvenientes encontrados al ingresar (texto; fotos en la fase «inconvenientes»). */
  inconvenientes?: string | null
  /** Sellados por hk_notificar_informe al encolar el informe por correo. */
  informe_enviado_en?: string | null
  informe_enviado_por?: string | null
  created_at: string
  unidad_nombre?: string
}

/** Lo que la BD guarda de la reserva al vincularla (trg_hk_reserva). */
export interface ReservaSTRResumen {
  reserva_id: string
  codigo_confirmacion: string | null
  huesped_nombre: string | null
  huesped_telefono: string | null
  huesped_email: string | null
  fecha_entrada: string | null
  fecha_salida: string | null
  hora_llegada_estimada: string | null
  hora_salida_estimada: string | null
  estado: string | null
  plataforma: string | null
  unidad_id: string | null
  vinculado_en: string
}

/** Fila del catálogo hk_reservas_vinculables (reservas en curso o confirmadas del proyecto). */
export interface ReservaSTRVinculable {
  id: string
  codigo_confirmacion: string | null
  huesped_nombre: string
  fecha_entrada: string
  fecha_salida: string
  hora_llegada_estimada: string | null
  hora_salida_estimada: string | null
  estado: 'confirmada' | 'en_curso'
  unidad_id: string | null
  unidad_nombre: string | null
  plataforma: string
}

export type FaseFotoHousekeeping = 'ingreso' | 'inconvenientes' | 'cierre'
export interface FotoHousekeeping {
  id: string
  servicio_id: string
  fase: FaseFotoHousekeeping
  /** null = depurada por retención (90 días). */
  path: string | null
  created_at: string
  creado_por?: string | null
  /** Sólo en la fase «inconvenientes»: a cuál de los inconvenientes del servicio pertenece (20261124000000). */
  inconveniente_id?: string | null
}

/**
 * Un inconveniente reportado en el servicio (20261124000000): su propia descripción y sus
 * propias fotos (las de la fase «inconvenientes» con este `inconveniente_id`). El texto
 * `inconvenientes` del servicio lo deriva la base a partir de estos.
 */
export interface InconvenienteHousekeeping {
  id: string
  servicio_id: string
  /** Posición al crearlo (la asigna la base). El número que ve la persona sale de la posición en la lista, no de aquí. */
  orden: number
  descripcion: string
  created_at: string
  updated_at?: string
  creado_por?: string | null
}

