// ============================================================================
// informe-proyectos — informe periódico en PDF para el propietario de la empresa
// ============================================================================
// Arma un PDF con el comportamiento de cada proyecto (Agua, Condominios, Rentas
// y actividad del equipo) en un periodo CERRADO (mes o semana anterior), lo
// guarda en el bucket privado `informes-propietario` y encola un correo con el
// enlace de descarga para el propietario y sus correos extra.
//
// QUIÉN LA LLAMA
//   · pg_cron → dispatch_informes_propietario() → aquí, con el service role en
//     el Bearer y body { company_id, frecuencia, desde }.
//   · El propietario desde Empresa › Informe para el propietario, con su JWT:
//       { accion: 'enviar', frecuencia? }      genera y envía ahora
//       { accion: 'descargar', envio_id }      enlace firmado de un informe previo
//     (un super_admin puede añadir company_id).
//
// AISLAMIENTO. Corre con service_role (sin RLS), así que CADA consulta va
// acotada a mano por company_id o por los project_id de esa empresa. Con JWT, la
// empresa sale de app_users del que llama, nunca del body (salvo super_admin).
//
// Reparto: logic.ts decide periodo y cifras · render.ts maqueta · pdf.ts
// escribe el archivo. Aquí sólo hay E/S.

import { createClient, type SupabaseClient } from 'https://esm.sh/@supabase/supabase-js@2'
import { requireUser, timingSafeEqualSecret } from '../_shared/auth.ts'
import { getCorsHeaders } from '../_shared/cors.ts'
import {
  destacadosDe, destinatarios, dinero, entero, esFecha, hoyEnZona, inicioDiaUtc,
  periodoAnterior, periodoDesde, resumirActividad, resumirAgua, resumirCondominios,
  resumirRentas, rutaArchivo, totalizar,
  type ConteosCondominio, type FilaBitacora, type FilaConcepto, type FilaContrato, type FilaCuota,
  type FilaLiquidacion, type FilaPago, type FilaRegistro, type FilaReserva, type Frecuencia,
  type Informe, type InformeProyecto, type Periodo,
} from './logic.ts'
import { renderInforme } from './render.ts'

const BUCKET = 'informes-propietario'
const DIAS_ENLACE = 7
/** Un informe manual por empresa cada 2 minutos: generar uno recorre todas las tablas de la empresa. */
const ESPERA_MANUAL_MS = 2 * 60 * 1000
const PAGINA = 1000
const TECHO = 200_000

interface Cuerpo {
  accion?: 'enviar' | 'descargar'
  company_id?: string
  frecuencia?: string
  desde?: string
  envio_id?: string
}

interface Empresa {
  id: string
  nombre: string
  timezone: string | null
  servicio_agua: boolean | null
  servicio_condominios: boolean | null
  servicio_rentas: boolean | null
}

interface Proyecto {
  id: string
  nombre: string
  moneda: string | null
  moneda_condominios: string | null
  modulo_agua: boolean | null
  modulo_condominios: boolean | null
  modulo_rentas: boolean | null
}

interface Propiedad { id: string; project_id: string | null; unidad_id: string | null }

class ErrorConsulta extends Error {}

// El cliente va sin tipos generados: los constructores de PostgREST se manejan
// como `Consulta` (lo justo que se usa aquí) en vez de pelear con la inferencia.
// deno-lint-ignore no-explicit-any
type Consulta = any

/** Trae TODAS las filas por ventanas de 1000 (PostgREST corta en silencio). `armar` debe ordenar de forma estable. */
async function todas<T>(tabla: string, armar: () => Consulta): Promise<T[]> {
  const filas: T[] = []
  for (let desde = 0; desde < TECHO; desde += PAGINA) {
    const { data, error } = await armar().range(desde, desde + PAGINA - 1)
    if (error) throw new ErrorConsulta(`${tabla}: ${error.message}`)
    const lote = (data ?? []) as T[]
    filas.push(...lote)
    if (lote.length < PAGINA) return filas
  }
  throw new ErrorConsulta(`${tabla}: más de ${TECHO} filas; el informe quedaría incompleto`)
}

async function contar(tabla: string, consulta: Consulta): Promise<number> {
  const { count, error } = await consulta
  if (error) throw new ErrorConsulta(`${tabla}: ${error.message}`)
  return count ?? 0
}

const COLS_REGISTRO = 'fecha, contador_id, consumo, monto_calculado, total_a_pagar, monto_pagado, estado, factura_estado'
const COLS_CUOTA = 'monto, total_a_pagar, estado, cuota_estado, unidad_id'
const COLS_RESERVA = 'id, fecha_entrada, fecha_salida, estado, monto_total'

interface Ventana { periodo: Periodo; inicio: string; fin: string; inicioPrevio: string }

async function datosAgua(db: SupabaseClient, p: Proyecto, v: Ventana, pagos: FilaPago[]) {
  const [registros, abiertos, contadoresActivos] = await Promise.all([
    todas<FilaRegistro>('registros', () => db.from('registros').select(COLS_REGISTRO)
      .eq('project_id', p.id).is('deleted_at', null)
      .gte('fecha', v.inicioPrevio).lt('fecha', v.fin).order('id')),
    todas<FilaRegistro>('registros', () => db.from('registros').select(COLS_REGISTRO)
      .eq('project_id', p.id).is('deleted_at', null)
      .in('estado', ['pendiente', 'mora']).order('id')),
    contar('contadores', db.from('contadores').select('id', { count: 'exact', head: true })
      .eq('project_id', p.id).eq('activo', true)),
  ])
  return resumirAgua({ moneda: p.moneda || 'Q', registros, inicioUtc: v.inicio, abiertos, contadoresActivos, pagos })
}

async function datosCondominios(db: SupabaseClient, p: Proyecto, v: Ventana, pagos: FilaPago[]) {
  const { desde, hasta } = v.periodo
  const n = (tabla: string) => db.from(tabla).select('id', { count: 'exact', head: true }).eq('project_id', p.id)
  const [emitidas, abiertas, ...c] = await Promise.all([
    todas<FilaCuota>('cuotas_condominio', () => db.from('cuotas_condominio').select(COLS_CUOTA)
      .eq('project_id', p.id).is('deleted_at', null)
      .gte('created_at', v.inicio).lt('created_at', v.fin).order('id')),
    todas<FilaCuota>('cuotas_condominio', () => db.from('cuotas_condominio').select(COLS_CUOTA)
      .eq('project_id', p.id).is('deleted_at', null)
      .in('estado', ['pendiente', 'moroso']).order('id')),
    contar('reservas_amenidades', n('reservas_amenidades').gte('fecha', desde).lt('fecha', hasta).neq('estado', 'cancelada')),
    contar('tickets_mantenimiento', n('tickets_mantenimiento').is('deleted_at', null).gte('created_at', v.inicio).lt('created_at', v.fin)),
    contar('tickets_mantenimiento', n('tickets_mantenimiento').is('deleted_at', null).gte('fecha_cierre', v.inicio).lt('fecha_cierre', v.fin)),
    contar('tickets_mantenimiento', n('tickets_mantenimiento').is('deleted_at', null).in('estado', ['abierto', 'en_proceso'])),
    contar('solicitudes_residente', n('solicitudes_residente').gte('created_at', v.inicio).lt('created_at', v.fin)),
    contar('reclamos_condominio', n('reclamos_condominio').gte('created_at', v.inicio).lt('created_at', v.fin)),
    contar('visitantes', n('visitantes').gte('hora_entrada', v.inicio).lt('hora_entrada', v.fin)),
    contar('paquetes_recibidos', n('paquetes_recibidos').gte('hora_recepcion', v.inicio).lt('hora_recepcion', v.fin)),
    contar('rondas_seguridad', n('rondas_seguridad').gte('inicio', v.inicio).lt('inicio', v.fin)),
    contar('rondas_seguridad', n('rondas_seguridad').gte('inicio', v.inicio).lt('inicio', v.fin).eq('estado', 'completada')),
  ])
  const conteos: ConteosCondominio = {
    reservasAmenidades: c[0] as number, ticketsNuevos: c[1] as number, ticketsResueltos: c[2] as number,
    ticketsAbiertos: c[3] as number, solicitudes: c[4] as number, reclamos: c[5] as number,
    visitantes: c[6] as number, paquetes: c[7] as number, rondas: c[8] as number, rondasCompletadas: c[9] as number,
  }
  return resumirCondominios({
    moneda: p.moneda_condominios || p.moneda || 'Q',
    emitidas: emitidas as FilaCuota[], abiertas: abiertas as FilaCuota[], pagos, conteos,
  })
}

/** Rentas de un grupo de propiedades: las enlazadas a un proyecto (reservas_str) o las independientes (rentas_reservas). */
async function datosRentas(
  db: SupabaseClient, companyId: string, propiedades: Propiedad[], proyectoId: string | null,
  v: Ventana, conceptos: FilaConcepto[],
) {
  const { desde, hasta } = v.periodo
  const ids = propiedades.map(x => x.id)
  let reservas: FilaReserva[] = []
  if (proyectoId) {
    const unidades = propiedades.map(x => x.unidad_id).filter((u): u is string => !!u)
    if (unidades.length > 0) {
      const filas = await todas<Omit<FilaReserva, 'origen'>>('reservas_str', () => db.from('reservas_str').select(COLS_RESERVA)
        .eq('company_id', companyId).eq('project_id', proyectoId).in('unidad_id', unidades)
        .lt('fecha_entrada', hasta).gt('fecha_salida', desde).order('id'))
      reservas = filas.map(f => ({ ...f, origen: 'condominio' as const }))
    }
  } else {
    const filas = await todas<Omit<FilaReserva, 'origen'>>('rentas_reservas', () => db.from('rentas_reservas').select(COLS_RESERVA)
      .eq('company_id', companyId).in('propiedad_id', ids)
      .lt('fecha_entrada', hasta).gt('fecha_salida', desde).order('id'))
    reservas = filas.map(f => ({ ...f, origen: 'rentas' as const }))
  }
  const [liquidaciones, contratos] = await Promise.all([
    todas<FilaLiquidacion>('rentas_liquidaciones', () => db.from('rentas_liquidaciones')
      .select('reserva_id, reserva_str_id, moneda, importes, cancelacion_tipo, cancelacion_ingreso')
      .eq('company_id', companyId).in('propiedad_id', ids).order('id')),
    todas<FilaContrato>('rentas_contratos', () => db.from('rentas_contratos')
      .select('renta_mensual, moneda, fecha_inicio, fecha_fin, estado')
      .eq('company_id', companyId).in('propiedad_id', ids).order('id')),
  ])
  return resumirRentas({ periodo: v.periodo, propiedades: propiedades.length, reservas, liquidaciones, conceptos, contratos })
}

async function armarInforme(db: SupabaseClient, empresa: Empresa, periodo: Periodo, zona: string, ahora: Date): Promise<Informe> {
  const v: Ventana = {
    periodo,
    inicio: inicioDiaUtc(periodo.desde, zona),
    fin: inicioDiaUtc(periodo.hasta, zona),
    inicioPrevio: inicioDiaUtc(periodo.desdePrevio, zona),
  }
  const conRentas = empresa.servicio_rentas === true

  const [proyectos, propiedades, conceptos] = await Promise.all([
    todas<Proyecto>('projects', () => db.from('projects')
      .select('id, nombre, moneda, moneda_condominios, modulo_agua, modulo_condominios, modulo_rentas')
      .eq('company_id', empresa.id).eq('estado', 'activo').order('nombre').order('id')),
    conRentas
      ? todas<Propiedad>('rentas_propiedades', () => db.from('rentas_propiedades').select('id, project_id, unidad_id')
          .eq('company_id', empresa.id).neq('estado', 'inactiva').order('id'))
      : Promise.resolve([] as Propiedad[]),
    conRentas
      ? todas<FilaConcepto>('rentas_conceptos', () => db.from('rentas_conceptos').select('id, bloque, signo')
          .eq('company_id', empresa.id).order('id'))
      : Promise.resolve([] as FilaConcepto[]),
  ])

  const bitacora = (proyectoId: string | null) => todas<FilaBitacora>('bitacora_acciones', () => {
    const q = db.from('bitacora_acciones').select('usuario_nombre, modulo, accion')
      .eq('company_id', empresa.id).gte('created_at', v.inicio).lt('created_at', v.fin)
    return (proyectoId ? q.eq('project_id', proyectoId) : q.is('project_id', null)).order('id')
  })

  const secciones: InformeProyecto[] = []
  // De a uno: cada proyecto ya lanza ~15 consultas en paralelo.
  for (const p of proyectos) {
    const conAgua = empresa.servicio_agua !== false && p.modulo_agua !== false
    const conCondominio = empresa.servicio_condominios === true && p.modulo_condominios !== false
    const suyas = conRentas && p.modulo_rentas !== false ? propiedades.filter(x => x.project_id === p.id) : []

    const pagos = conAgua || conCondominio
      ? await todas<FilaPago>('pagos', () => db.from('pagos').select('monto, registro_id, cuota_id, cargo_adicional_id')
          .eq('project_id', p.id).is('deleted_at', null).in('estado', ['verificado', 'aplicado'])
          .gte('created_at', v.inicio).lt('created_at', v.fin).order('id'))
      : []

    const [agua, condominios, rentas, filasBitacora] = await Promise.all([
      conAgua ? datosAgua(db, p, v, pagos) : Promise.resolve(undefined),
      conCondominio ? datosCondominios(db, p, v, pagos) : Promise.resolve(undefined),
      suyas.length > 0 ? datosRentas(db, empresa.id, suyas, p.id, v, conceptos) : Promise.resolve(undefined),
      bitacora(p.id),
    ])
    const base = { id: p.id, nombre: p.nombre, agua, condominios, rentas, actividad: resumirActividad(filasBitacora) }
    secciones.push({ ...base, destacados: destacadosDe(base) })
  }

  // Lo que no cuelga de ningún proyecto: propiedades en renta independientes y
  // acciones de la bitácora sin proyecto. Sólo aparece si hay algo que mostrar.
  const independientes = propiedades.filter(x => x.project_id === null)
  const [rentasSueltas, bitacoraSuelta] = await Promise.all([
    independientes.length > 0 ? datosRentas(db, empresa.id, independientes, null, v, conceptos) : Promise.resolve(undefined),
    bitacora(null),
  ])
  if (rentasSueltas || bitacoraSuelta.length > 0) {
    const base = { id: null, nombre: 'Empresa · sin proyecto asignado', rentas: rentasSueltas, actividad: resumirActividad(bitacoraSuelta) }
    secciones.push({ ...base, destacados: rentasSueltas ? destacadosDe(base).filter(d => d.startsWith('Rentas')) : [] })
  }

  let generadoEn: string
  try {
    generadoEn = new Intl.DateTimeFormat('es-GT', { timeZone: zona, dateStyle: 'long', timeStyle: 'short' }).format(ahora)
  } catch {
    generadoEn = ahora.toISOString().slice(0, 16).replace('T', ' ')
  }
  return { empresa: empresa.nombre, periodo, generadoEn, proyectos: secciones, ...totalizar(secciones) }
}

/** Correos de los propietarios activos de la empresa. app_users no guarda el correo: sale de auth.users. */
async function correosPropietarios(db: SupabaseClient, companyId: string): Promise<string[]> {
  const { data, error } = await db.from('app_users').select('id')
    .eq('company_id', companyId).eq('role', 'company_owner').eq('activo', true)
  if (error) throw new ErrorConsulta(`app_users: ${error.message}`)
  const correos: string[] = []
  for (const u of (data ?? []) as Array<{ id: string }>) {
    const { data: auth } = await db.auth.admin.getUserById(u.id)
    if (auth?.user?.email) correos.push(auth.user.email)
  }
  return correos
}

/** ¿Desde qué cuenta sale el correo? La de la empresa si la conectó; si no, la de la plataforma. */
async function remitente(db: SupabaseClient, companyId: string): Promise<'empresa' | 'plataforma' | null> {
  const { data: propia } = await db.from('company_email_configs').select('id')
    .eq('is_active', true).eq('company_id', companyId).limit(1)
  if ((propia ?? []).length > 0) return 'empresa'
  const { data: plataforma } = await db.from('company_email_configs').select('id')
    .eq('is_active', true).eq('is_superadmin', true).limit(1)
  return (plataforma ?? []).length > 0 ? 'plataforma' : null
}

Deno.serve(async (req: Request) => {
  const cors = getCorsHeaders(req.headers.get('origin'))
  const json = (body: unknown, status = 200) =>
    new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json' } })

  if (req.method === 'OPTIONS') return new Response(null, { headers: cors })
  if (req.method !== 'POST') return json({ error: 'method_not_allowed' }, 405)

  const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')
  const supabaseUrl = Deno.env.get('SUPABASE_URL')
  if (!serviceKey || !supabaseUrl) return json({ error: 'env_misconfigured' }, 500)

  let cuerpo: Cuerpo
  try {
    cuerpo = await req.json() as Cuerpo
  } catch {
    return json({ error: 'invalid_json' }, 400)
  }

  const db = createClient(supabaseUrl, serviceKey, { auth: { autoRefreshToken: false, persistSession: false } })

  // ── Quién llama ──────────────────────────────────────────────────────────
  const bearer = (req.headers.get('authorization') ?? '').replace(/^Bearer\s+/i, '').trim()
  const esCron = await timingSafeEqualSecret(bearer, serviceKey)
  let companyId: string
  let actor: string | null = null

  if (esCron) {
    if (!cuerpo.company_id) return json({ error: 'company_id requerido' }, 400)
    companyId = cuerpo.company_id
  } else {
    const auth = await requireUser(req, cors)
    if ('response' in auth) return auth.response
    const { data: perfil } = await db.from('app_users').select('role, company_id, activo').eq('id', auth.user.id).maybeSingle()
    const p = perfil as { role?: string; company_id?: string | null; activo?: boolean | null } | null
    const esPlataforma = p?.role === 'super_admin' || p?.role === 'superadmin'
    if (!p || p.activo === false || !(esPlataforma || p.role === 'company_owner')) {
      return json({ error: 'Sólo el propietario de la empresa puede generar este informe' }, 403)
    }
    // El propietario SIEMPRE opera sobre su empresa; el company_id del body sólo vale para la plataforma.
    const destino = esPlataforma ? (cuerpo.company_id ?? p.company_id) : p.company_id
    if (!destino) return json({ error: 'company_id requerido' }, 400)
    companyId = destino
    actor = auth.user.id
  }

  // ── Descargar un informe ya generado ─────────────────────────────────────
  if (!esCron && cuerpo.accion === 'descargar') {
    if (!cuerpo.envio_id) return json({ error: 'envio_id requerido' }, 400)
    const { data: envio } = await db.from('informes_propietario_envios').select('archivo_path')
      .eq('id', cuerpo.envio_id).eq('company_id', companyId).maybeSingle()
    const ruta = (envio as { archivo_path?: string | null } | null)?.archivo_path
    if (!ruta) return json({ error: 'Informe no encontrado' }, 404)
    const { data: firmado, error } = await db.storage.from(BUCKET).createSignedUrl(ruta, 10 * 60)
    if (error || !firmado?.signedUrl) return json({ error: 'No se pudo abrir el archivo' }, 500)
    return json({ url: firmado.signedUrl })
  }

  // ── Empresa, configuración y periodo ─────────────────────────────────────
  const { data: emp } = await db.from('companies')
    .select('id, nombre, timezone, servicio_agua, servicio_condominios, servicio_rentas')
    .eq('id', companyId).maybeSingle()
  if (!emp) return json({ error: 'Empresa no encontrada' }, 404)
  const empresa = emp as Empresa
  const zona = empresa.timezone || 'America/Guatemala'

  const { data: cfg } = await db.from('informes_propietario_config').select('frecuencia, correos_extra')
    .eq('company_id', companyId).maybeSingle()
  const config = (cfg as { frecuencia?: string; correos_extra?: string[] } | null) ?? {}

  const pedida = cuerpo.frecuencia ?? config.frecuencia
  const tipo: Frecuencia = pedida === 'semanal' ? 'semanal' : 'mensual'
  const ahora = new Date()
  let periodo: Periodo
  if (esCron) {
    // El cron manda el periodo que calculó; debe coincidir con el que rige hoy
    // para esa frecuencia (no se aceptan periodos arbitrarios ni apagados).
    if (config.frecuencia !== tipo || !esFecha(cuerpo.desde)) return json({ omitido: 'frecuencia no vigente' })
    periodo = periodoDesde(tipo, cuerpo.desde)
    if (periodo.desde !== cuerpo.desde) return json({ error: 'desde no es inicio de periodo' }, 400)
    const { data: previo } = await db.from('informes_propietario_envios').select('id')
      .eq('company_id', companyId).eq('periodo_tipo', tipo).eq('periodo_desde', periodo.desde)
      .eq('origen', 'programado').neq('estado', 'fallido').limit(1)
    if ((previo ?? []).length > 0) return json({ omitido: 'ya enviado' })
  } else {
    periodo = periodoAnterior(tipo, hoyEnZona(ahora, zona))
    const { data: reciente } = await db.from('informes_propietario_envios').select('id')
      .eq('company_id', companyId).eq('origen', 'manual')
      .gte('created_at', new Date(ahora.getTime() - ESPERA_MANUAL_MS).toISOString()).limit(1)
    if ((reciente ?? []).length > 0) {
      return json({ error: 'Ya se generó un informe hace un momento. Espera un par de minutos para pedir otro.' }, 429)
    }
  }

  const registrar = (fila: Record<string, unknown>) => db.from('informes_propietario_envios').insert({
    company_id: companyId, periodo_tipo: periodo.tipo, periodo_desde: periodo.desde, periodo_hasta: periodo.hasta,
    origen: esCron ? 'programado' : 'manual', created_by: actor, ...fila,
  }).select('id').maybeSingle()

  try {
    // ── Generar y guardar el PDF ───────────────────────────────────────────
    const informe = await armarInforme(db, empresa, periodo, zona, ahora)
    const pdf = renderInforme(informe)
    const ruta = rutaArchivo(companyId, periodo, ahora.toISOString())
    const { error: errSubida } = await db.storage.from(BUCKET)
      .upload(ruta, new Blob([pdf as BlobPart], { type: 'application/pdf' }), { contentType: 'application/pdf' })
    if (errSubida) throw new ErrorConsulta(`subida: ${errSubida.message}`)

    // ── A quién y desde dónde ──────────────────────────────────────────────
    const para = destinatarios(await correosPropietarios(db, companyId), config.correos_extra ?? [])
    const desde = await remitente(db, companyId)
    const proyectos = informe.proyectos.filter(p => p.id !== null).length

    if (para.length === 0 || desde === null) {
      const { data: fila } = await registrar({
        estado: 'sin_correo', archivo_path: ruta, destinatarios: para, proyectos,
        error: desde === null ? 'No hay una cuenta de correo conectada para enviar' : 'No hay destinatarios con correo válido',
      })
      return json({ estado: 'sin_correo', envio_id: (fila as { id?: string } | null)?.id ?? null, destinatarios: para })
    }

    const { data: firmado, error: errFirma } = await db.storage.from(BUCKET).createSignedUrl(ruta, DIAS_ENLACE * 86_400)
    if (errFirma || !firmado?.signedUrl) throw new ErrorConsulta(`firma: ${errFirma?.message ?? 'sin URL'}`)

    const porMoneda = (campo: 'facturado' | 'cobrado' | 'porCobrar') =>
      informe.totales.map(t => dinero(t[campo], t.moneda)).join(' · ')
    const vars = {
      empresa_nombre: empresa.nombre,
      frecuencia: periodo.tipo,
      periodo: periodo.etiqueta,
      proyectos: entero(proyectos),
      facturado: porMoneda('facturado'),
      cobrado: porMoneda('cobrado'),
      por_cobrar: porMoneda('porCobrar'),
      acciones: entero(informe.acciones),
      attachment_url: firmado.signedUrl,
      dias_enlace: String(DIAS_ENLACE),
    }
    const dePlataforma = desde === 'plataforma'
    const { error: errCola } = await db.from('email_send_queue').insert(para.map(correo => ({
      payload: { company_id: companyId, is_superadmin: dePlataforma, template_key: 'informe_proyectos', to_email: correo, vars },
      company_id: companyId,
      is_superadmin: dePlataforma,
      triggered_by: actor,
      status: 'pending',
    })))
    if (errCola) throw new ErrorConsulta(`cola de correo: ${errCola.message}`)

    const { data: fila } = await registrar({ estado: 'enviado', archivo_path: ruta, destinatarios: para, proyectos })
    return json({
      estado: 'enviado', envio_id: (fila as { id?: string } | null)?.id ?? null,
      destinatarios: para, proyectos, periodo: periodo.etiqueta,
    })
  } catch (e) {
    const mensaje = e instanceof Error ? e.message : String(e)
    console.error(`[informe-proyectos] ${companyId} ${periodo.tipo} ${periodo.desde}: ${mensaje}`)
    await registrar({ estado: 'fallido', error: mensaje.slice(0, 500) })
    return json({ error: 'No se pudo generar el informe', detalle: e instanceof ErrorConsulta ? mensaje : undefined }, 500)
  }
})
