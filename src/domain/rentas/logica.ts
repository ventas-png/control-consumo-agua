// Manejo de Rentas — lógica pura (sin red ni React): etiquetas, ocupación
// derivada, reservas unificadas, solapes y los números del panel.
import type {
  ArticuloInventarioRenta, CategoriaInventarioRenta, ContratoRenta, EstadoArticuloRenta,
  EstadoContratoRenta, EstadoPropiedadRenta, EstadoReservaRenta, PlataformaRenta,
  PropiedadRenta, ReservaRenta, ReservaSTR, ReservaUnificada, TarifaComision, TipoContratoRenta, TipoPropiedadRenta,
} from '../../types'

export const TIPOS_RENTA: readonly TipoPropiedadRenta[] = ['corto_plazo', 'largo_plazo', 'local_comercial', 'otro']
export const TIPO_RENTA_LABEL: Record<TipoPropiedadRenta, string> = {
  corto_plazo: 'Corto plazo (STR)',
  largo_plazo: 'Largo plazo',
  local_comercial: 'Local comercial',
  otro: 'Otro',
}
export const TIPO_RENTA_ICONO: Record<TipoPropiedadRenta, string> = {
  corto_plazo: '🏖️', largo_plazo: '🏠', local_comercial: '🏬', otro: '📦',
}

export const ESTADO_PROPIEDAD_LABEL: Record<EstadoPropiedadRenta, string> = {
  activa: 'Activa', mantenimiento: 'En mantenimiento', inactiva: 'Inactiva',
}

export const ESTADOS_RESERVA: readonly EstadoReservaRenta[] = ['confirmada', 'en_curso', 'completada', 'cancelada']
export const ESTADO_RESERVA_LABEL: Record<EstadoReservaRenta, string> = {
  confirmada: 'Confirmada', en_curso: 'En curso', completada: 'Completada', cancelada: 'Cancelada',
}
export const PLATAFORMAS: readonly PlataformaRenta[] = ['directo', 'airbnb', 'booking', 'vrbo', 'otro']
export const PLATAFORMA_LABEL: Record<PlataformaRenta, string> = {
  directo: 'Directo', airbnb: 'Airbnb', booking: 'Booking', vrbo: 'Vrbo', otro: 'Otro',
}

export const TIPOS_CONTRATO: readonly TipoContratoRenta[] = ['arrendamiento', 'administracion']
export const TIPO_CONTRATO_LABEL: Record<TipoContratoRenta, string> = {
  arrendamiento: 'Arrendamiento', administracion: 'Administración',
}
export const ESTADOS_CONTRATO: readonly EstadoContratoRenta[] = ['vigente', 'finalizado', 'cancelado']
export const ESTADO_CONTRATO_LABEL: Record<EstadoContratoRenta, string> = {
  vigente: 'Vigente', finalizado: 'Finalizado', cancelado: 'Cancelado',
}

export const CATEGORIAS_INVENTARIO: readonly CategoriaInventarioRenta[] =
  ['mobiliario', 'electrodomestico', 'electronica', 'blancos', 'menaje', 'decoracion', 'otro']
export const CATEGORIA_INVENTARIO_LABEL: Record<CategoriaInventarioRenta, string> = {
  mobiliario: 'Mobiliario', electrodomestico: 'Electrodomésticos', electronica: 'Electrónica',
  blancos: 'Blancos', menaje: 'Menaje y cocina', decoracion: 'Decoración', otro: 'Otro',
}
export const ESTADOS_ARTICULO: readonly EstadoArticuloRenta[] = ['bueno', 'regular', 'danado', 'faltante']
export const ESTADO_ARTICULO_LABEL: Record<EstadoArticuloRenta, string> = {
  bueno: 'Bueno', regular: 'Regular', danado: 'Dañado', faltante: 'Faltante',
}

/** Días que faltan para que un contrato cuente como «por vencer». */
export const DIAS_AVISO_VENCIMIENTO = 60

const MS_DIA = 86_400_000
/** Días de calendario entre dos fechas `AAAA-MM-DD` (b − a). NaN si alguna no es fecha. */
export function diasEntre(a: string, b: string): number {
  const da = Date.parse(`${a.slice(0, 10)}T00:00:00Z`)
  const db = Date.parse(`${b.slice(0, 10)}T00:00:00Z`)
  return Math.round((db - da) / MS_DIA)
}

export function noches(entrada: string, salida: string): number {
  const n = diasEntre(entrada, salida)
  return Number.isFinite(n) && n > 0 ? n : 0
}

const PLATAFORMAS_SET = new Set<string>(PLATAFORMAS)
const ESTADOS_RESERVA_SET = new Set<string>(ESTADOS_RESERVA)

/**
 * Junta en una sola lista las reservas de las propiedades independientes
 * (`rentas_reservas`) y las de `reservas_str` cuya unidad está enlazada a una
 * propiedad. Una reserva STR de una unidad que no es propiedad en renta no
 * entra: no es de esta cartera.
 */
export function unificarReservas(
  propiedades: PropiedadRenta[],
  reservasRentas: ReservaRenta[],
  reservasStr: ReservaSTR[],
): ReservaUnificada[] {
  const porUnidad = new Map<string, string>()
  for (const p of propiedades) if (p.unidad_id) porUnidad.set(p.unidad_id, p.id)
  const ids = new Set(propiedades.map(p => p.id))

  const propias: ReservaUnificada[] = reservasRentas
    .filter(r => ids.has(r.propiedad_id))
    .map(r => ({
      id: r.id, origen: 'rentas', propiedad_id: r.propiedad_id,
      huesped_nombre: r.huesped_nombre, huesped_email: r.huesped_email, huesped_telefono: r.huesped_telefono,
      fecha_entrada: r.fecha_entrada, fecha_salida: r.fecha_salida, num_huespedes: r.num_huespedes,
      plataforma: r.plataforma, codigo_confirmacion: r.codigo_confirmacion,
      monto_noche: r.monto_noche, monto_total: r.monto_total, estado: r.estado, notas: r.notas,
      politica_cancelacion: r.politica_cancelacion ?? null, num_mascotas: r.num_mascotas ?? 0,
      huesped_pais: r.huesped_pais ?? null,
      fecha_reservacion: r.fecha_reservacion ?? null,
      hora_llegada_estimada: r.hora_llegada_estimada ?? null, hora_salida_estimada: r.hora_salida_estimada ?? null,
      num_adultos: Math.max(1, r.num_huespedes - (r.num_ninos ?? 0) - (r.num_bebes ?? 0)),
      num_ninos: r.num_ninos ?? 0, num_bebes: r.num_bebes ?? 0,
      foto_url: r.foto_url ?? null, foto_documento_url: r.foto_documento_url ?? null,
    }))

  const enlazadas: ReservaUnificada[] = []
  for (const r of reservasStr) {
    const propiedadId = r.unidad_id ? porUnidad.get(r.unidad_id) : undefined
    if (!propiedadId) continue
    enlazadas.push({
      id: r.id, origen: 'condominio', propiedad_id: propiedadId,
      huesped_nombre: r.huesped_nombre, huesped_email: r.huesped_email ?? null, huesped_telefono: r.huesped_telefono ?? null,
      fecha_entrada: r.fecha_entrada, fecha_salida: r.fecha_salida,
      num_huespedes: (r.num_adultos ?? 0) + (r.num_ninos ?? 0) + (r.num_bebes ?? 0),
      plataforma: PLATAFORMAS_SET.has(r.plataforma) ? (r.plataforma as PlataformaRenta) : 'otro',
      codigo_confirmacion: r.codigo_confirmacion ?? null,
      monto_noche: r.monto_noche ?? null, monto_total: r.monto_total ?? null,
      estado: ESTADOS_RESERVA_SET.has(r.estado) ? (r.estado as EstadoReservaRenta) : 'confirmada',
      notas: r.notas ?? null,
      politica_cancelacion: r.politica_cancelacion ?? null, num_mascotas: r.mascotas ? 1 : 0,
      huesped_pais: r.huesped_pais ?? null,
      fecha_reservacion: r.fecha_reservacion ?? null,
      hora_llegada_estimada: r.hora_llegada_estimada ?? null, hora_salida_estimada: r.hora_salida_estimada ?? null,
      num_adultos: r.num_adultos ?? 0, num_ninos: r.num_ninos ?? 0, num_bebes: r.num_bebes ?? 0,
      foto_url: r.foto_url ?? null, foto_documento_url: r.foto_documento_url ?? null,
    })
  }

  return [...propias, ...enlazadas].sort((a, b) => b.fecha_entrada.localeCompare(a.fecha_entrada))
}

/** ¿La estancia cubre el día `hoy`? El día de salida ya no cuenta como ocupado. */
export function reservaCubre(r: Pick<ReservaUnificada, 'fecha_entrada' | 'fecha_salida' | 'estado'>, hoy: string): boolean {
  if (r.estado === 'cancelada' || r.estado === 'completada') return false
  return r.fecha_entrada <= hoy && hoy < r.fecha_salida
}

/**
 * Reservas no canceladas de la misma propiedad cuyas noches se cruzan con
 * [entrada, salida). Salir y entrar el mismo día NO es solape.
 */
export function reservasSolapadas(
  reservas: ReservaUnificada[], propiedadId: string, entrada: string, salida: string, excluirId?: string,
): ReservaUnificada[] {
  if (!entrada || !salida) return []
  return reservas.filter(r =>
    r.propiedad_id === propiedadId && r.id !== excluirId && r.estado !== 'cancelada'
    && r.fecha_entrada < salida && entrada < r.fecha_salida)
}

/** Primer día del mes siguiente a un AAAA-MM, como AAAA-MM-DD. */
function inicioMesSiguiente(mes: string): string {
  const [y, m] = mes.split('-').map(Number)
  return m === 12 ? `${y + 1}-01-01` : `${y}-${String(m + 1).padStart(2, '0')}-01`
}

/**
 * ¿La estancia tiene alguna noche dentro del mes `mes` (AAAA-MM)? Cuenta por
 * noches, igual que el solape: una salida el día 1 no mete la reserva en ese
 * mes. Una reserva sin noches (entrada = salida) cuenta en el mes de entrada.
 */
export function reservaEnMes(r: Pick<ReservaUnificada, 'fecha_entrada' | 'fecha_salida'>, mes: string): boolean {
  const inicio = `${mes}-01`
  const fin = inicioMesSiguiente(mes)
  if (r.fecha_entrada >= fin) return false
  return r.fecha_salida > inicio || r.fecha_entrada >= inicio
}

/** Los meses (AAAA-MM) con al menos una noche reservada, del más reciente al más viejo. */
export function mesesDeReservas(reservas: Pick<ReservaUnificada, 'fecha_entrada' | 'fecha_salida'>[]): string[] {
  const meses = new Set<string>()
  for (const r of reservas) {
    const primero = r.fecha_entrada.slice(0, 7)
    if (!/^\d{4}-\d{2}$/.test(primero)) continue
    meses.add(primero)
    // Tope de seguridad: una fecha de salida errónea no debe generar siglos de meses.
    let mes = primero
    for (let i = 0; i < 36; i++) {
      const siguiente = inicioMesSiguiente(mes)
      if (r.fecha_salida <= siguiente) break
      mes = siguiente.slice(0, 7)
      meses.add(mes)
    }
  }
  return [...meses].sort((a, b) => b.localeCompare(a))
}

export type Ocupacion = 'ocupada' | 'disponible' | 'mantenimiento' | 'inactiva'
export const OCUPACION_LABEL: Record<Ocupacion, string> = {
  ocupada: 'Ocupada', disponible: 'Disponible', mantenimiento: 'En mantenimiento', inactiva: 'Inactiva',
}

/**
 * Arrendamiento vigente y dentro de sus fechas el día `hoy`: ocupa la propiedad
 * y suma su renta. Un contrato vencido sin cerrar no ocupa; uno de
 * administración nunca (fija la comisión, no hay inquilino).
 */
export function contratoActivo(c: ContratoRenta, hoy: string): boolean {
  return c.tipo !== 'administracion'
    && c.estado === 'vigente' && c.fecha_inicio <= hoy && (c.fecha_fin === null || hoy <= c.fecha_fin)
}

/**
 * Ocupación de una propiedad el día `hoy`. El estado operativo manda
 * (inactiva / mantenimiento); si está activa, la ocupa una reserva que cubre
 * el día o un contrato vigente dentro de sus fechas.
 */
export function ocupacionDePropiedad(
  p: PropiedadRenta, reservas: ReservaUnificada[], contratos: ContratoRenta[], hoy: string,
): Ocupacion {
  if (p.estado === 'inactiva') return 'inactiva'
  if (p.estado === 'mantenimiento') return 'mantenimiento'
  if (reservas.some(r => r.propiedad_id === p.id && reservaCubre(r, hoy))) return 'ocupada'
  if (contratos.some(c => c.propiedad_id === p.id && contratoActivo(c, hoy))) return 'ocupada'
  return 'disponible'
}

/** Datos del propietario tal como se capturan en un contrato de administración. */
export interface DatosPropietario { nombre: string; identificacion: string; telefono: string; email: string }

/** Cliente del padrón (la persona dueña de la unidad), con lo que sirve para el contrato. */
export interface ClientePropietario { nombre?: string | null; cui_dui?: string | null; telefono?: string | null; email?: string | null }

/**
 * El propietario que se propone para un contrato de administración: primero lo
 * registrado en la propiedad de Rentas, luego lo de la unidad del condominio a
 * la que está enlazada y, por último, el cliente del padrón dueño de esa unidad
 * (de él sale la identificación). Campo por campo: cada uno toma el primero que
 * exista.
 */
export function propietarioSugerido(
  propiedad: Pick<PropiedadRenta, 'propietario_nombre' | 'propietario_telefono' | 'propietario_email'> | undefined,
  unidad: { propietario_nombre?: string | null; propietario_telefono?: string | null; propietario_email?: string | null } | undefined,
  cliente?: ClientePropietario | null,
): DatosPropietario {
  const primero = (...v: (string | null | undefined)[]) => v.map(x => (x ?? '').trim()).find(x => x !== '') ?? ''
  return {
    nombre: primero(propiedad?.propietario_nombre, unidad?.propietario_nombre, cliente?.nombre),
    identificacion: primero(cliente?.cui_dui),
    telefono: primero(propiedad?.propietario_telefono, unidad?.propietario_telefono, cliente?.telefono),
    email: primero(propiedad?.propietario_email, unidad?.propietario_email, cliente?.email),
  }
}

/** Un tramo de comisión tal como se captura (el % es texto del formulario). */
export interface TramoForm { desde: string; pct: string }

/**
 * Los tramos del formulario, validados con las MISMAS reglas que el CHECK de la
 * base (rentas_tarifas_validas): el primero empieza con el contrato, las fechas
 * van en orden estricto y no pasan del fin, 0 ≤ % ≤ 100.
 */
export function tarifasDeFormulario(
  tramos: readonly TramoForm[], inicio: string, fin: string | null,
): { tarifas: TarifaComision[] } | { error: string } {
  if (tramos.length === 0) return { error: 'Indica el porcentaje de comisión' }
  const tarifas: TarifaComision[] = []
  for (const [i, t] of tramos.entries()) {
    const desde = i === 0 ? inicio : t.desde
    if (!desde) return { error: `Falta la fecha de inicio del tramo ${i + 1}` }
    const texto = t.pct.trim().replace('%', '').replace(',', '.')
    const pct = Number(texto)
    if (texto === '' || !Number.isFinite(pct) || pct < 0 || pct > 100) return { error: `El porcentaje del tramo ${i + 1} va de 0 a 100` }
    const anterior = tarifas[tarifas.length - 1]
    if (anterior && desde <= anterior.desde) return { error: `El tramo ${i + 1} debe empezar después del anterior` }
    if (fin && desde > fin) return { error: `El tramo ${i + 1} empieza después del fin del contrato` }
    tarifas.push({ desde, pct: Math.round(pct * 100) / 100 })
  }
  return { tarifas }
}

/**
 * Al finalizar un contrato de administración que sigue corriendo, su vigencia
 * se cierra HOY para que deje de fijar la comisión de lo que venga; los tramos
 * que aún no empezaban se descartan. null si no hace falta tocar las fechas
 * (ya terminó, o empieza hoy o después: el CHECK exige fin > inicio).
 */
export function cierreDeAdministracion(
  c: Pick<ContratoRenta, 'fecha_inicio' | 'fecha_fin' | 'comision_tarifas'>, hoy: string,
): { fecha_fin: string; comision_tarifas: TarifaComision[] } | null {
  if (c.fecha_fin !== null && c.fecha_fin <= hoy) return null
  if (hoy <= c.fecha_inicio) return null
  return { fecha_fin: hoy, comision_tarifas: (c.comision_tarifas ?? []).filter(t => t.desde <= hoy) }
}

/** Días hasta el fin del contrato (negativo = ya venció). null si es indefinido o no está vigente. */
export function diasParaVencer(c: ContratoRenta, hoy: string): number | null {
  if (c.estado !== 'vigente' || !c.fecha_fin) return null
  return diasEntre(hoy, c.fecha_fin)
}

export interface ResumenInventario {
  articulos: number
  unidades: number
  valor: number
  danados: number
  faltantes: number
  /** Artículos marcados para reponer (20261231001700). */
  porReemplazar: number
}

export function resumenInventario(articulos: ArticuloInventarioRenta[]): ResumenInventario {
  const r: ResumenInventario = { articulos: articulos.length, unidades: 0, valor: 0, danados: 0, faltantes: 0, porReemplazar: 0 }
  for (const a of articulos) {
    r.unidades += a.cantidad
    // Lo que falta no está: no suma al valor de lo que hay en la propiedad.
    if (a.estado !== 'faltante') r.valor += a.cantidad * (a.valor_unitario ?? 0)
    if (a.estado === 'danado') r.danados += 1
    if (a.estado === 'faltante') r.faltantes += 1
    if (a.requiere_reemplazo) r.porReemplazar += 1
  }
  return r
}

// ── Fotos del inventario (20261202000000) ───────────────────────────────────

/** Tope de la base (`rentas_inventario_fotos_check`). */
export const MAX_FOTOS_ARTICULO = 6

/**
 * Qué fotos retirar del bucket al cerrar el formulario de UN artículo.
 *   · `originales`: las que la fila tenía al abrir.
 *   · `vistas`: toda ruta que pasó por la lista (también las subidas y quitadas).
 *   · `guardadas`: lo que quedó en la fila; null si no se guardó (cancelar).
 * Sin guardar sólo se van las subidas en esta edición; guardando, todo lo que
 * la fila ya no nombra. Las originales nunca se borran sin guardar: la fila
 * todavía apunta a ellas (y la policy del bucket tampoco lo dejaría).
 */
export function fotosPorBorrar(originales: readonly string[], vistas: Iterable<string>, guardadas: readonly string[] | null): string[] {
  const conservar = new Set(guardadas ?? originales)
  const fuera = new Set<string>()
  for (const r of [...(guardadas ? originales : []), ...vistas]) {
    if (!conservar.has(r)) fuera.add(r)
  }
  return [...fuera]
}

export interface ResumenCartera {
  propiedades: number
  porTipo: Record<TipoPropiedadRenta, number>
  ocupadas: number
  disponibles: number
  fueraDeServicio: number
  /** Ocupadas / (ocupadas + disponibles), 0–100. null si no hay ninguna en servicio. */
  ocupacionPct: number | null
  reservasEnCurso: number
  proximasLlegadas: number
  /** Reservas no canceladas que ENTRAN este mes + renta de los contratos activos hoy. */
  ingresoMes: number
  contratosVigentes: number
  contratosPorVencer: number
  contratosVencidos: number
  inventario: ResumenInventario
}

export function resumenCartera(
  propiedades: PropiedadRenta[], reservas: ReservaUnificada[], contratos: ContratoRenta[],
  inventario: ArticuloInventarioRenta[], hoy: string,
): ResumenCartera {
  const porTipo: Record<TipoPropiedadRenta, number> = { corto_plazo: 0, largo_plazo: 0, local_comercial: 0, otro: 0 }
  let ocupadas = 0, disponibles = 0, fuera = 0
  for (const p of propiedades) {
    porTipo[p.tipo_renta] += 1
    const o = ocupacionDePropiedad(p, reservas, contratos, hoy)
    if (o === 'ocupada') ocupadas += 1
    else if (o === 'disponible') disponibles += 1
    else fuera += 1
  }
  const mes = hoy.slice(0, 7)
  let ingresoMes = 0, enCurso = 0, proximas = 0
  for (const r of reservas) {
    if (r.estado === 'cancelada') continue
    if (r.fecha_entrada.slice(0, 7) === mes) ingresoMes += r.monto_total ?? 0
    if (reservaCubre(r, hoy)) enCurso += 1
    const faltan = diasEntre(hoy, r.fecha_entrada)
    if (r.estado === 'confirmada' && faltan >= 1 && faltan <= 7) proximas += 1
  }
  let vigentes = 0, porVencer = 0, vencidos = 0
  for (const c of contratos) {
    if (c.estado !== 'vigente') continue
    vigentes += 1
    if (contratoActivo(c, hoy)) ingresoMes += c.renta_mensual
    const d = diasParaVencer(c, hoy)
    if (d !== null && d < 0) vencidos += 1
    else if (d !== null && d <= DIAS_AVISO_VENCIMIENTO) porVencer += 1
  }
  const enServicio = ocupadas + disponibles
  return {
    propiedades: propiedades.length, porTipo, ocupadas, disponibles, fueraDeServicio: fuera,
    ocupacionPct: enServicio > 0 ? Math.round((ocupadas / enServicio) * 100) : null,
    reservasEnCurso: enCurso, proximasLlegadas: proximas, ingresoMes,
    contratosVigentes: vigentes, contratosPorVencer: porVencer, contratosVencidos: vencidos,
    inventario: resumenInventario(inventario),
  }
}

/**
 * Mensaje para la persona a partir de un error del servidor: quita el código
 * `RENTAS_…:` y traduce los rechazos por índice único y por permisos.
 */
export function mensajeErrorRentas(e: unknown, porDefecto: string): string {
  const texto = e instanceof Error ? e.message : typeof e === 'string' ? e : ''
  if (!texto) return porDefecto
  if (texto.includes('rentas_propiedades_unidad_uq')) return 'Esa unidad ya está registrada como propiedad en renta.'
  if (texto.includes('rentas_contratos_vigente_uq')) return 'La propiedad ya tiene un contrato vigente. Finalízalo antes de registrar otro.'
  if (texto.includes('rentas_conceptos_codigo_uq')) return 'Ya existe un concepto con ese nombre en ese bloque.'
  if (texto.includes('plan_limit_reached')) {
    return 'La empresa alcanzó su límite de unidades. Las propiedades independientes cuentan como unidades: pide ampliar el límite para registrar más.'
  }
  if (/row-level security|permission denied/i.test(texto)) return 'No tienes permiso para hacer este cambio.'
  const m = /^RENTAS_[A-Z_]+:\s*(.+)$/.exec(texto)
  if (m) return m[1].charAt(0).toUpperCase() + m[1].slice(1)
  return texto
}

/** Texto → número ≥ 0 o null (vacío). undefined si no es un número válido. */
export function numeroONulo(v: string): number | null | undefined {
  const t = v.trim().replace(',', '.')
  if (t === '') return null
  const n = Number(t)
  return Number.isFinite(n) && n >= 0 ? n : undefined
}

/** Un grupo del selector de propiedad: un condominio, o las independientes. */
export interface GrupoPropiedades {
  /** null = propiedades independientes (sin proyecto). */
  projectId: string | null
  etiqueta: string
  propiedades: PropiedadRenta[]
}

const porNombre = new Intl.Collator('es', { numeric: true, sensitivity: 'base', ignorePunctuation: true })

/**
 * Propiedades agrupadas por el condominio al que pertenecen, para que en un
 * selector se distinga el «Apto 1A» de un edificio del de otro. Grupos por
 * nombre de proyecto y, al final, las independientes; dentro de cada grupo,
 * por nombre con orden natural (Apto 2 antes que Apto 10) y sin
 * contar la puntuación («Apto. 2A» antes que «Apto 5B»).
 */
export function gruposDePropiedades(
  propiedades: readonly PropiedadRenta[], nombreProyecto: ReadonlyMap<string, string>,
): GrupoPropiedades[] {
  const grupos = new Map<string | null, GrupoPropiedades>()
  for (const p of propiedades) {
    const clave = p.project_id ?? null
    let g = grupos.get(clave)
    if (!g) {
      g = { projectId: clave, etiqueta: clave === null ? 'Independientes' : nombreProyecto.get(clave) ?? 'Condominio', propiedades: [] }
      grupos.set(clave, g)
    }
    g.propiedades.push(p)
  }
  for (const g of grupos.values()) g.propiedades.sort((a, b) => porNombre.compare(a.nombre, b.nombre))
  return [...grupos.values()].sort((a, b) =>
    a.projectId === null ? 1 : b.projectId === null ? -1 : porNombre.compare(a.etiqueta, b.etiqueta))
}
