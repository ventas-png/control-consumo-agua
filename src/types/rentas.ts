// Manejo de Rentas (20261125000000): catálogo de propiedades en renta a nivel
// empresa, sus reservas por noche, contratos mensuales e inventario.

export type TipoPropiedadRenta = 'corto_plazo' | 'largo_plazo' | 'local_comercial' | 'otro'
/** Estado OPERATIVO que se guarda. «Ocupada» se deriva (ver ocupacionDePropiedad). */
export type EstadoPropiedadRenta = 'activa' | 'mantenimiento' | 'inactiva'

export interface PropiedadRenta {
  id: string
  company_id: string
  /** Proyecto y unidad a los que está enlazada; null = propiedad independiente. */
  project_id: string | null
  unidad_id: string | null
  nombre: string
  codigo: string | null
  tipo_renta: TipoPropiedadRenta
  /** Para tipo «otro»: bodega, parqueo, salón… */
  tipo_detalle: string | null
  estado: EstadoPropiedadRenta
  direccion: string | null
  ciudad: string | null
  propietario_nombre: string | null
  propietario_telefono: string | null
  propietario_email: string | null
  habitaciones: number | null
  banos: number | null
  capacidad: number | null
  area_m2: number | null
  /** Por noche en corto plazo; por mes en el resto. */
  tarifa_base: number | null
  /** Precio de una limpieza de salida que se cobra al propietario (nota de cobro). */
  tarifa_limpieza?: number | null
  comision_pct: number | null
  /** Horario de la propiedad, `HH:MM[:SS]` (20261231001200): se preselecciona en una reserva nueva. */
  hora_check_in?: string | null
  hora_check_out?: string | null
  /** Cada cuántos días toca revisar su inventario; null = sin programar (20261231001700). */
  inventario_revision_dias?: number | null
  notas: string | null
  creado_por?: string | null
  created_at: string
  updated_at: string
}

export type EstadoReservaRenta = 'confirmada' | 'en_curso' | 'completada' | 'cancelada'
export type PlataformaRenta = 'airbnb' | 'booking' | 'vrbo' | 'directo' | 'otro'
/** El mismo catálogo de la pestaña STR de Condominios. */
export type PoliticaCancelacionRenta = 'flexible' | 'moderada' | 'estricta' | 'no_reembolsable' | 'na' | 'otra'

/** Reserva por noche de una propiedad INDEPENDIENTE (tabla rentas_reservas). */
export interface ReservaRenta {
  id: string
  company_id: string
  propiedad_id: string
  huesped_nombre: string
  huesped_email: string | null
  huesped_telefono: string | null
  fecha_entrada: string
  fecha_salida: string
  num_huespedes: number
  plataforma: PlataformaRenta
  codigo_confirmacion: string | null
  monto_noche: number | null
  monto_total: number | null
  estado: EstadoReservaRenta
  notas: string | null
  politica_cancelacion: PoliticaCancelacionRenta | null
  num_mascotas: number
  /** País de procedencia del huésped: ISO 3166-1 alfa-2 ('GT'). */
  huesped_pais: string | null
  /** Día en que se hizo la reserva. */
  fecha_reservacion: string | null
  /** `HH:MM[:SS]`. */
  hora_llegada_estimada: string | null
  hora_salida_estimada: string | null
  num_ninos: number
  num_bebes: number
  /** Rutas en el bucket privado `rentas-huespedes`. */
  foto_url: string | null
  foto_documento_url: string | null
  created_at: string
  updated_at: string
}

/**
 * Una reserva tal como la muestra Manejo de Rentas, venga de `rentas_reservas`
 * (propiedad independiente) o de `reservas_str` (propiedad enlazada a una
 * unidad de un condominio). `origen` decide a qué tabla se escribe.
 */
export interface ReservaUnificada {
  id: string
  origen: 'rentas' | 'condominio'
  propiedad_id: string
  huesped_nombre: string
  huesped_email: string | null
  huesped_telefono: string | null
  fecha_entrada: string
  fecha_salida: string
  num_huespedes: number
  plataforma: PlataformaRenta
  codigo_confirmacion: string | null
  monto_noche: number | null
  monto_total: number | null
  estado: EstadoReservaRenta
  notas: string | null
  politica_cancelacion: PoliticaCancelacionRenta | null
  num_mascotas: number
  /** País de procedencia del huésped: ISO 3166-1 alfa-2 ('GT'). */
  huesped_pais: string | null
  /** Día en que se hizo la reserva. */
  fecha_reservacion: string | null
  /** `HH:MM[:SS]`. */
  hora_llegada_estimada: string | null
  hora_salida_estimada: string | null
  /** `num_huespedes` = adultos + niños + bebés. */
  num_adultos: number
  num_ninos: number
  num_bebes: number
  /** Rutas: en `condominios-media` si la propiedad está enlazada, en `rentas-huespedes` si es independiente. */
  foto_url: string | null
  foto_documento_url: string | null
}

export type EstadoContratoRenta = 'vigente' | 'finalizado' | 'cancelado'
/**
 * arrendamiento: un inquilino paga renta mensual.
 * administracion: contrato de servicios con el PROPIETARIO que fija la comisión
 * de la administradora por tramos de fechas (sin renta, depósito ni día de pago).
 */
export type TipoContratoRenta = 'arrendamiento' | 'administracion'
/** Un tramo de la comisión: rige desde `desde` hasta el `desde` del siguiente (o el fin del contrato). */
export interface TarifaComision { desde: string; pct: number }

export interface ContratoRenta {
  id: string
  company_id: string
  propiedad_id: string
  inquilino_nombre: string
  inquilino_identificacion: string | null
  inquilino_telefono: string | null
  inquilino_email: string | null
  fecha_inicio: string
  /** null = plazo indefinido. */
  fecha_fin: string | null
  renta_mensual: number
  deposito: number | null
  /** Moneda de la renta y el depósito (ISO 4217, mayúsculas). */
  moneda: string
  dia_pago: number | null
  estado: EstadoContratoRenta
  notas: string | null
  /** Ausente en filas viejas en memoria: se lee como 'arrendamiento'. */
  tipo?: TipoContratoRenta
  /** Sólo administración: tramos de la comisión, el primero desde fecha_inicio. */
  comision_tarifas?: TarifaComision[] | null
  /** Ruta del PDF del contrato en el bucket rentas-contratos. */
  documento_url?: string | null
  created_at: string
  updated_at: string
}

export type CategoriaInventarioRenta =
  | 'mobiliario' | 'electrodomestico' | 'electronica' | 'blancos' | 'menaje' | 'decoracion' | 'otro'
export type EstadoArticuloRenta = 'bueno' | 'regular' | 'danado' | 'faltante'

export interface ArticuloInventarioRenta {
  id: string
  company_id: string
  propiedad_id: string
  nombre: string
  categoria: CategoriaInventarioRenta
  /** Sala, cocina, habitación 1… */
  ambiente: string | null
  cantidad: number
  estado: EstadoArticuloRenta
  valor_unitario: number | null
  numero_serie: string | null
  fecha_revision: string | null
  notas: string | null
  /** Rutas en el bucket privado `rentas-inventario` (`<empresa>/<propiedad>/…`), hasta 6 (20261202000000). */
  fotos: string[]
  /** Hay que reponerlo (lo marca la revisión o quien edita el artículo). 20261231001700. */
  requiere_reemplazo?: boolean
  /** Observación de la última revisión sobre este artículo. */
  nota_revision?: string | null
  created_at: string
  updated_at: string
}

// ── Revisiones del inventario (20261231001700) ───────────────────────────────

/** Una revisión del inventario de una propiedad. Sólo la escribe `rentas_inventario_registrar_revision`. */
export interface RevisionInventarioRenta {
  id: string
  company_id: string
  propiedad_id: string
  /** AAAA-MM-DD en la zona de la empresa. */
  fecha: string
  realizada_por: string | null
  realizada_por_nombre: string
  notas: string | null
  articulos: number
  buenos: number
  regulares: number
  danados: number
  faltantes: number
  por_reemplazar: number
  /** Artículos cuyo estado o marca de reemplazo cambió en la revisión. */
  cambios: number
  created_at: string
}

/** Foto de un artículo en una revisión: se conserva aunque el artículo se elimine (`articulo_id` null). */
export interface RevisionInventarioItem {
  id: string
  revision_id: string
  articulo_id: string | null
  nombre: string
  categoria: CategoriaInventarioRenta
  ambiente: string | null
  cantidad: number
  estado_anterior: EstadoArticuloRenta
  estado: EstadoArticuloRenta
  requiere_reemplazo: boolean
  nota: string | null
}

// ── Finanzas (20261128000000) ────────────────────────────────────────────────

/** huesped = lo que la plataforma le cobró al huésped; anfitrion = lo que recibió el anfitrión. */
export type BloqueConceptoRenta = 'huesped' | 'anfitrion'

/** Una columna del desglose de cobro de una reserva, configurable por empresa. */
export interface ConceptoRenta {
  id: string
  company_id: string
  codigo: string
  nombre: string
  bloque: BloqueConceptoRenta
  /** 1 suma al total del bloque; -1 resta (descuentos, comisión de la plataforma). */
  signo: 1 | -1
  /** Sólo bloque anfitrión: entra en la base de la comisión de administración. */
  comisionable: boolean
  orden: number
  activo: boolean
  created_at: string
  updated_at: string
}

/** Concepto → monto (siempre ≥ 0; el signo lo pone el concepto). */
export type ImportesRenta = Record<string, number>

/** Desglose de una reserva: de `rentas_reservas` o de `reservas_str`, nunca de las dos. */
export interface LiquidacionRenta {
  id: string
  company_id: string
  propiedad_id: string
  reserva_id: string | null
  reserva_str_id: string | null
  importes: ImportesRenta
  /** Moneda de la reserva (ISO 4217, mayúsculas): aplica al total y a todo el desglose. */
  moneda: string
  /** Qué pasó con el dinero si la reserva se canceló (20261231001100); null = no registrado. */
  cancelacion_tipo?: TipoCancelacionRenta | null
  /** Lo que queda a favor del anfitrión: el ingreso por cancelación. */
  cancelacion_ingreso?: number | null
  /** Lo devuelto al huésped (sólo en un reembolso parcial). */
  cancelacion_devuelto?: number | null
  created_at: string
  updated_at: string
}

export type TipoCancelacionRenta = 'penalizacion' | 'reembolso_parcial' | 'reembolso_total'

export type CategoriaGastoRenta = 'limpieza' | 'mantenimiento' | 'servicios' | 'suministros' | 'impuestos' | 'comision' | 'otro'
export type CargoGastoRenta = 'propietario' | 'administradora'

export interface GastoRenta {
  id: string
  company_id: string
  propiedad_id: string
  fecha: string
  categoria: CategoriaGastoRenta
  descripcion: string
  proveedor: string | null
  monto: number
  /** ISO 4217, mayúsculas. */
  moneda: string
  /** propietario: se le descuenta en su estado mensual; administradora: lo absorbe la empresa. */
  a_cargo_de: CargoGastoRenta
  notas: string | null
  created_at: string
  updated_at: string
}

// ── Notas de cobro al propietario ────────────────────────────────────────────
export type TipoLineaNota = 'comision' | 'limpieza' | 'limpieza_extra' | 'servicio'
export interface LineaNotaCobro {
  tipo: TipoLineaNota
  descripcion: string
  /** AAAA-MM-DD; null si no aplica (la comisión). */
  fecha?: string | null
  cantidad: number
  precio: number
  /** round(cantidad × precio, 2). */
  monto: number
}
export type EstadoNotaCobro = 'borrador' | 'emitida' | 'pagada' | 'anulada'
export interface NotaCobroRenta {
  id: string
  company_id: string
  propiedad_id: string
  /** AAAA-MM. */
  periodo: string
  /** Correlativo por empresa; null en borrador. */
  numero: number | null
  estado: EstadoNotaCobro
  moneda: string
  lineas: LineaNotaCobro[]
  total: number
  notas: string | null
  emitida_en: string | null
  pagada_en: string | null
  created_at: string
  updated_at: string
}

/** adicional: algo que pidió el huésped y se le cobra; reclamo: daño o faltante que se reclama. */
export type TipoCargoReserva = 'adicional' | 'reclamo'
export type CategoriaCargoReserva =
  | 'limpieza' | 'early_checkin' | 'late_checkout' | 'compra' | 'mascota' // adicional
  | 'danio' | 'faltante' // reclamo
  | 'otro'
export type EstadoCargoReserva = 'pendiente' | 'en_proceso' | 'cobrado' | 'descartado'
/** Un adicional por cobrar o un reclamo de una reserva (20261231002400). */
export interface CargoReservaRenta {
  id: string
  company_id: string
  propiedad_id: string
  /** Exactamente uno de los dos, como en el desglose. */
  reserva_id: string | null
  reserva_str_id: string | null
  tipo: TipoCargoReserva
  categoria: CategoriaCargoReserva
  descripcion: string
  /** AAAA-MM-DD: del adicional o del incidente. */
  fecha: string
  /** Lo que se cobra o se reclama. */
  monto: number
  moneda: string
  estado: EstadoCargoReserva
  /** Sólo si está cobrado: entra al estado mensual del propietario en ESTE mes. */
  cobrado_en: string | null
  monto_cobrado: number | null
  /** Lo que la contraparte reconoció de lo reclamado (0..monto); null = sin respuesta (20261231002500). */
  monto_reconocido: number | null
  /** Por qué se reconoció ese monto; obligatoria si es menos de lo reclamado. */
  justificacion: string | null
  /** Lo cobrado lleva comisión de administración. */
  comisionable: boolean
  referencia: string | null
  notas: string | null
  created_at: string
  updated_at: string
}
