import { useState, useEffect, useCallback, useMemo, useRef } from 'react'
import { fetchCondominiosPortalData, fetchPortalUnidadesResidente, fetchPortalPaymentConfig, fetchPortalRecargoTarjeta, fetchPortalFuncionesPlan, marcarAnunciosLeidos } from '../../domain/portal/queries'
import { PORTAL_TABS, FUNCIONES_PLAN_PORTAL, tabsVisiblesPortal, normalizarTabsOcultos, type PortalTab } from '../../lib/portalTabs'
import { unidadConServicio } from '../../lib/portalServicios'
import { DIAS_AVISO_RENOVACION_DEFAULT, estaVencida, necesitaRenovacion, normalizarDiasAviso, tieneRenovacionSolicitada } from '../../lib/visitasFrecuentes'
import type { RecargoTarjetaRow } from '../../lib/businessPagos'
import { confirmarPagoCuota } from '../../domain/portal/mutations'
import { notify } from '../shared/Dialog'
import { BrandLogo } from '../shared/BrandLogo'
import { EditModal } from '../shared/EditModal'
import { NotificationBell } from '../layout/NotificationBell'
import type {
  UserSession, Unidad, CuotaCondominio, Amenidad,
  ReservaAmenidad, BloqueoAmenidad, PrestamoEquipo, TicketMantenimiento,
  AnuncioComunidad, Visitante, VisitaFrecuente, MensajePortal, SolicitudRentaUnidad, PaqueteRecibido, PiezaRecepcion,
  ComunicadoCondominio,
} from '../../types'
import { PortalReservasTab }   from '../condominios/tabs/PortalReservasTab'
import { PortalMiCuentaTab }   from '../condominios/tabs/PortalMiCuentaTab'
import { PortalCargosSaldoFavor } from './PortalCargosSaldoFavor'
import { PortalMisTicketsTab } from '../condominios/tabs/PortalMisTicketsTab'
import { PortalMiUnidadTab }   from '../condominios/tabs/PortalMiUnidadTab'
import { EliminarCuenta } from '../perfil/EliminarCuenta'
import { fetchMisAccesosEnPausa, type AccesoEnPausa } from '../../domain/portal/inquilinos'
import { InstalarAppEnlace } from '../shared/InstalarApp'
import { PortalVisitantesTab } from '../condominios/tabs/PortalVisitantesTab'
import { PortalAnunciosTab }   from '../condominios/tabs/PortalAnunciosTab'
import { PortalRentasTab }     from '../condominios/tabs/PortalRentasTab'
import { PortalMudanzaTab }    from '../condominios/tabs/PortalMudanzaTab'
import { PortalMascotasTab }   from '../condominios/tabs/PortalMascotasTab'
import { PortalVehiculosTab }  from '../condominios/tabs/PortalVehiculosTab'
import { PortalPaquetesTab, type VistaPaquetes } from '../condominios/tabs/PortalPaquetesTab'
import { piezasPorRetirar, salidasRetiradasRecientes } from '../../domain/condominios/recepcion'
import { PortalCorrespondenciaTab } from '../condominios/tabs/PortalCorrespondenciaTab'
import { MediaScopeProvider }  from '../shared/MediaScopeContext'
// F3.12: Portal residente ampliado (asambleas + transparencia)
import { PortalAsambleasTab }     from '../condominios/tabs/PortalAsambleasTab'
import { PortalTransparenciaTab } from '../condominios/tabs/PortalTransparenciaTab'
import { avisoConfirmacionPago } from '../../domain/portal/avisoConfirmacionPago'

interface Props {
  currentUser: UserSession
  onLogout: () => void
}

// Unidad del portal: la fila de `unidades` más el rol del residente y flags de
// servicio que agrega portal_mis_unidades() (20260822000000). El rol decide qué
// tabs se muestran para ESA unidad (un cliente puede ser propietario en un
// proyecto e inquilino en otro).
// `accesos` y `servicio_str` llegan de portal_mis_unidades (20261231001900):
// lo que el propietario le dio a esta persona y si ve el estado mensual STR.
type UnidadPortal = Unidad & { rol?: string; accesos?: unknown; servicio_str?: boolean }

// `user_notifications.seccion` es texto libre: los productores escriben tanto
// secciones de la app de staff ('condominios', 'cobros') como destinos del
// portal ('anuncios', 'paquetes'). Se traduce lo que tiene equivalente aquí y se
// ignora el resto — antes sólo se atendía 'paquetes' y todo lo demás, incluido
// el aviso de anuncio nuevo que 20260801000500 ya emitía, no llevaba a ninguna
// parte.
const SECCION_A_TAB: Record<string, PortalTab> = {
  paquetes: 'paquetes',
  correspondencia: 'correspondencia',
  anuncios: 'anuncios',
  condominios: 'mi_unidad',
  condominios_dashboard: 'mi_unidad',
  condominios_cuotas: 'cuenta',
  cobros: 'cuenta',
  condominios_mantenimiento: 'tickets',
  condominios_visitantes: 'visitantes',
  // Resolución de la administración sobre un registro (20261031000500).
  mascotas: 'mascotas',
  vehiculos: 'vehiculos',
}

// PORTAL_TABS y la visibilidad (por rol y por las pestañas que la empresa apagó
// en el condominio) viven en lib/portalTabs (módulo puro, testeable sin montar
// el portal).

// Aviso de paquetería al entrar. Lo que espera al residente en portería se le
// recuerda una vez por sesión hasta que lo retire (sessionStorage); que ya
// recogieron lo que él dejó es una noticia, se le da una sola vez (localStorage).
const PAQ_PENDIENTES_VISTOS = 'paq_popup_seen'
const PAQ_RETIROS_VISTOS = 'paq_retiros_vistos'
// Aviso de visitas frecuentes por renovar: una vez por sesión por autorización.
const VF_RENOVACION_VISTOS = 'vf_renovacion_vistos'

function leerIdsVistos(store: () => Storage, clave: string): string[] {
  try {
    const v: unknown = JSON.parse(store().getItem(clave) ?? '[]')
    return Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : []
  } catch { return [] }
}

function guardarIdsVistos(store: () => Storage, clave: string, ids: string[]) {
  try { store().setItem(clave, JSON.stringify(ids)) } catch { /* ignore */ }
}

// Los estilos .condo-skeleton/.condo-tab (y keyframes) viven ahora en
// src/styles/runtime.css (I24).

export function CondominiosClientPortal({ currentUser, onLogout }: Props) {
  const clienteId = currentUser.cliente_id ?? ''

  const [loading, setLoading]                     = useState(true)
  const [tab, setTab]                             = useState<PortalTab>('mi_unidad')
  // La pestaña activa se trae a la vista dentro de la tira (que desliza en
  // horizontal en el teléfono). Misma receta que <TabStrip> y el portal de
  // Agua: `block: 'nearest'` no mueve el scroll vertical; `?.()` porque jsdom
  // no implementa scrollIntoView.
  const tabStripRef = useRef<HTMLDivElement>(null)
  useEffect(() => {
    tabStripRef.current?.querySelector('.condo-tab.active')
      ?.scrollIntoView?.({ inline: 'nearest', block: 'nearest' })
  }, [tab])
  const [unidades, setUnidades]                   = useState<UnidadPortal[]>([])
  const [accesosEnPausa, setAccesosEnPausa]       = useState<AccesoEnPausa[]>([])
  const [selectedUnidadId, setSelectedUnidadId]   = useState('')
  const [resolvedCompanyId, setResolvedCompanyId] = useState(currentUser.company_id ?? '')
  const [moneda, setMoneda]                       = useState('Q')
  // Recargo por pago con tarjeta + canal efectivo (desglose pre-pago del modal
  // de cuotas; el cobro real lo sella el edge server-side).
  const [recargoRows, setRecargoRows]             = useState<RecargoTarjetaRow[]>([])
  const [canalPago, setCanalPago]                 = useState('sandbox')
  const [cuotas, setCuotas]                       = useState<CuotaCondominio[]>([])
  const [amenidades, setAmenidades]               = useState<Amenidad[]>([])
  const [reservas, setReservas]                   = useState<ReservaAmenidad[]>([])
  const [bloqueos, setBloqueos]                   = useState<BloqueoAmenidad[]>([])
  const [prestamos, setPrestamos]                 = useState<PrestamoEquipo[]>([])
  const [tickets, setTickets]                     = useState<TicketMantenimiento[]>([])
  const [anuncios, setAnuncios]                   = useState<AnuncioComunidad[]>([])
  const [visitantes, setVisitantes]               = useState<Visitante[]>([])
  const [visitasFrecuentes, setVisitasFrecuentes] = useState<VisitaFrecuente[]>([])
  // Días de aviso de renovación de visitas frecuentes, por condominio.
  const [diasAvisoPorProyecto, setDiasAvisoPorProyecto] = useState<Record<string, number>>({})
  const [mensajes, setMensajes]                   = useState<MensajePortal[]>([])
  const [solicitudesRenta, setSolicitudesRenta]   = useState<SolicitudRentaUnidad[]>([])
  const [paquetes, setPaquetes]                   = useState<PaqueteRecibido[]>([])
  const [correspondencia, setCorrespondencia]     = useState<PiezaRecepcion[]>([])
  const [comunicados, setComunicados]             = useState<ComunicadoCondominio[]>([])
  const [popupOpen, setPopupOpen]                 = useState(false)
  const [retirosVistos, setRetirosVistos]         = useState<string[]>(() => leerIdsVistos(() => localStorage, PAQ_RETIROS_VISTOS))
  const [vistaPaquetes, setVistaPaquetes]         = useState<VistaPaquetes>('recibidos')
  // Pestañas que la empresa apagó, por condominio (project_id → ids). Un
  // residente puede tener unidades en varios condominios con distinta config.
  const [pestanasOcultas, setPestanasOcultas]     = useState<Record<string, PortalTab[]>>({})
  // Funciones del plan de la empresa de cada condominio (project_id → códigos):
  // Asambleas y Transparencia sólo se ofrecen si el plan las incluye.
  const [funcionesPlan, setFuncionesPlan]         = useState<Record<string, string[]>>({})
  // La barra de pestañas espera a la primera carga: antes no se sabe ni el rol
  // de la unidad ni qué apagó la empresa, y se verían pestañas que luego se van.
  const [pestanasListas, setPestanasListas]       = useState(false)

  const cargarDatos = useCallback(async () => {
    if (!clienteId) { setLoading(false); return }
    setLoading(true)
    try {
      // Batch 1: unidades del residente (RPC dual: incluye las que tiene como
      // inquilino vía unidad_residentes, no solo las propias por cliente_id).
      // Sólo las unidades cuyo condominio opera en Condominios: la empresa lo
      // contrata Y el proyecto lo tiene encendido (portal_mis_unidades ya trae
      // el flag cruzado). Una unidad de un proyecto de sólo Agua no entra aquí.
      const uData = await fetchPortalUnidadesResidente()
      const unidadesList = ((uData as UnidadPortal[]) ?? []).filter(u => unidadConServicio(u, 'condominios'))
      setUnidades(unidadesList)

      if (unidadesList.length === 0) return

      setSelectedUnidadId(prev => prev || unidadesList[0].id)

      const unidadIds  = unidadesList.map(u => u.id)
      const projectIds = [...new Set(unidadesList.map(u => u.project_id).filter(Boolean))] as string[]

      // Batch 2: all condominios data in parallel (los caps de tiempo viven en la
      // capa domain; el portal muestra actividad reciente, el admin tiene su loader).
      const {
        projData, amenidadesData, cuotasData, reservasData, bloqueosData, prestamosData,
        ticketsData, anunciosData, visitantesData, visitasFrecuentesData, mensajesData,
        solicitudesRentaData, paquetesData, correspondenciaData, comunicadosData,
        pestanasData,
      } = await fetchCondominiosPortalData(projectIds, unidadIds)

      const proyectos = (projData as { id: string; company_id: string; moneda_condominios: string | null; moneda: string }[] | null) ?? []
      const proj = proyectos[0]
      if (proj) {
        setMoneda(proj.moneda_condominios ?? proj.moneda ?? 'Q')
        // Resolve company_id from project when client doesn't have one set directly
        if (!currentUser.company_id && proj.company_id) {
          setResolvedCompanyId(proj.company_id)
        }
      }

      setAmenidades((amenidadesData as Amenidad[]) ?? [])
      setCuotas((cuotasData as CuotaCondominio[]) ?? [])
      setReservas((reservasData as ReservaAmenidad[]) ?? [])
      setBloqueos((bloqueosData as BloqueoAmenidad[]) ?? [])
      setPrestamos((prestamosData as PrestamoEquipo[]) ?? [])
      setTickets((ticketsData as TicketMantenimiento[]) ?? [])
      setAnuncios((anunciosData as AnuncioComunidad[]) ?? [])
      setVisitantes((visitantesData as Visitante[]) ?? [])
      setVisitasFrecuentes((visitasFrecuentesData as VisitaFrecuente[]) ?? [])
      setMensajes((mensajesData as MensajePortal[]) ?? [])
      setSolicitudesRenta((solicitudesRentaData as SolicitudRentaUnidad[]) ?? [])
      setPaquetes(((paquetesData as (PaqueteRecibido & { unidades?: { nombre: string } | null })[]) ?? [])
        .map(r => ({ ...r, unidad_nombre: r.unidades?.nombre })))
      setCorrespondencia(((correspondenciaData as (PiezaRecepcion & { unidades?: { nombre: string } | null })[]) ?? [])
        .map(r => ({ ...r, unidad_nombre: r.unidades?.nombre })))
      setComunicados((comunicadosData as ComunicadoCondominio[]) ?? [])
      setPestanasOcultas(Object.fromEntries(
        ((pestanasData as { id: string; portal_tabs_ocultos?: unknown }[] | null) ?? [])
          .map(p => [p.id, normalizarTabsOcultos(p.portal_tabs_ocultos)]),
      ))
      setDiasAvisoPorProyecto(Object.fromEntries(
        ((pestanasData as { id: string; visitas_frecuentes_dias_aviso?: unknown }[] | null) ?? [])
          .map(p => [p.id, normalizarDiasAviso(p.visitas_frecuentes_dias_aviso)]),
      ))
      // El plan es de la empresa del condominio (no del residente, que no tiene
      // empresa): se pregunta por cada empresa y se reparte por proyecto.
      const porEmpresa = await fetchPortalFuncionesPlan(proyectos.map(p => p.company_id), FUNCIONES_PLAN_PORTAL)
      setFuncionesPlan(Object.fromEntries(proyectos.map(p => [p.id, porEmpresa[p.company_id] ?? []])))
    } finally {
      setLoading(false)
      setPestanasListas(true)
    }
  }, [clienteId, currentUser.company_id])

  useEffect(() => { cargarDatos() }, [cargarDatos])

  // Recargo por pago con tarjeta + canal efectivo del tenant, para el desglose
  // pre-pago del modal de cuotas (el cobro real lo sella create-charge).
  useEffect(() => {
    if (!resolvedCompanyId) return
    let cancelado = false
    void Promise.all([
      fetchPortalPaymentConfig(resolvedCompanyId),
      fetchPortalRecargoTarjeta(resolvedCompanyId),
    ]).then(([cfg, rows]) => {
      if (cancelado) return
      setCanalPago(cfg?.proveedor_pago || 'sandbox')
      setRecargoRows(rows)
    })
    return () => { cancelado = true }
  }, [resolvedCompanyId])

  // F1 pago en línea: retorno del checkout hospedado (?pago=ok|cancelado). En 'ok'
  // confirma+concilia server-side el pago guardado antes de redirigir. Corre una
  // sola vez al montar; limpia el query param para no re-disparar en refresh.
  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    const pago = params.get('pago')
    if (!pago) return
    params.delete('pago')
    window.history.replaceState({}, '', window.location.pathname + (params.toString() ? `?${params}` : '') + window.location.hash)
    if (pago === 'cancelado') {
      notify({ variant: 'warning', title: 'Pago cancelado', text: 'No se completó el pago. Podés intentarlo de nuevo.' })
      return
    }
    if (pago !== 'ok') return
    let prId: string | null = null
    try { prId = sessionStorage.getItem('pago_pr_id'); sessionStorage.removeItem('pago_pr_id') } catch { /* no-op */ }
    if (!prId) return
    void (async () => {
      const conf = await confirmarPagoCuota(prId)
      if (conf.error) { notify({ variant: 'error', title: 'Pago no confirmado', text: conf.error }); return }
      notify(avisoConfirmacionPago(
        { estado: conf.estado, liquidado: conf.cuotaLiquidada, saldoRestante: conf.saldoRestante },
        { moneda, tituloPagado: 'Cuota pagada', textoAlDia: 'Tu cuota quedó al día.' }))
      if (conf.estado === 'aprobado') cargarDatos()
    })()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Acuse de lectura: al abrir Anuncios se sella la lectura de los que se le
  // muestran. Best-effort y idempotente (UNIQUE anuncio_id+cliente_id), así que
  // volver al tab no re-marca ni duplica. No bloquea el render.
  useEffect(() => {
    if (tab !== 'anuncios' || loading) return
    // El proyecto se deriva aquí (y no de `proyectoId`, que se calcula más
    // abajo, después del guard de "sin unidades"): los hooks van todos arriba.
    const pid = unidades.find(u => u.id === selectedUnidadId)?.project_id ?? unidades[0]?.project_id
    if (!pid || !clienteId || !resolvedCompanyId) return
    const visibles = anuncios.filter(a => a.project_id === pid && a.activo).map(a => a.id)
    if (visibles.length === 0) return
    void marcarAnunciosLeidos(visibles, clienteId, resolvedCompanyId)
  }, [tab, loading, anuncios, unidades, selectedUnidadId, clienteId, resolvedCompanyId])

  // Sin unidades: ¿es familia del propietario en pausa porque la unidad está
  // rentada (20261231002200)? Entonces se le explica, en vez del genérico
  // «sin unidades». Si la consulta falla, queda el genérico.
  useEffect(() => {
    if (loading || unidades.length > 0) return
    let vigente = true
    void fetchMisAccesosEnPausa().then(r => { if (vigente) setAccesosEnPausa(r) })
    return () => { vigente = false }
  }, [loading, unidades.length])

  // Pestañas que ve el residente en una unidad: por su rol, por lo que la
  // empresa apagó en ese condominio, por lo que incluye el plan de la empresa
  // y —familia o inquilino— por lo que el propietario le dio (lib/portalAccesos).
  // Mientras no se sabe el plan, las que dependen de él no se ofrecen.
  const visiblesDe = useCallback((u: UnidadPortal | null | undefined) => {
    const pid = u?.project_id ?? ''
    return tabsVisiblesPortal(u?.rol, pestanasOcultas[pid], funcionesPlan[pid] ?? [], u?.accesos)
  }, [pestanasOcultas, funcionesPlan])

  // Paquetes de las unidades cuyo condominio muestra Paquetería. Si la empresa
  // apagó la pestaña, el aviso al entrar tampoco sale: llevaría a un lugar que
  // el residente no tiene.
  const paquetesAvisables = useMemo(() => {
    const conPaqueteria = new Set(unidades
      .filter(u => visiblesDe(u).includes('paquetes'))
      .map(u => u.id))
    return paquetes.filter(p => !!p.unidad_id && conPaqueteria.has(p.unidad_id))
  }, [paquetes, unidades, visiblesDe])

  // Aviso al entrar (una vez por sesión): visitas frecuentes del residente que
  // ya vencieron o vencen dentro de los días de aviso de su condominio y aún
  // no tienen renovación pedida. Lleva a la pestaña Visitantes de la unidad.
  useEffect(() => {
    if (loading) return
    const vistos = leerIdsVistos(() => sessionStorage, VF_RENOVACION_VISTOS)
    const porRenovar = visitasFrecuentes.filter(v => {
      const u = unidades.find(x => x.id === v.unidad_id)
      if (!u || !visiblesDe(u).includes('visitantes')) return false
      return necesitaRenovacion(v, diasAvisoPorProyecto[u.project_id ?? ''] ?? DIAS_AVISO_RENOVACION_DEFAULT) && !tieneRenovacionSolicitada(v) && !vistos.includes(v.id)
    })
    if (porRenovar.length === 0) return
    guardarIdsVistos(() => sessionStorage, VF_RENOVACION_VISTOS, porRenovar.map(v => v.id))
    const primera = porRenovar[0]
    const texto = porRenovar.length === 1
      ? `${primera.nombre} ${estaVencida(primera) ? 'ya venció' : `vence el ${primera.vigente_hasta?.slice(0, 10)}`}. Solicite la renovación en Visitantes → Visitas frecuentes para que siga entrando sin consulta.`
      : `${porRenovar.length} autorizaciones vencieron o están por vencer. Solicite su renovación en Visitantes → Visitas frecuentes.`
    notify({ variant: 'warning', title: 'Visitas frecuentes por renovar', text: texto, duration: 12000 })
  }, [loading, visitasFrecuentes, unidades, visiblesDe, diasAvisoPorProyecto])

  // Pop-up de aviso: los envíos que esperan al residente en portería (una vez
  // por sesión) y los que él dejó para un tercero y ya se retiraron (una sola
  // vez). Solo cuentan las ENTRADAS como "por recoger": lo que el residente
  // dejó también está 'pendiente' mientras nadie lo retira, y antes el aviso le
  // pedía que fuera a buscar su propio paquete.
  useEffect(() => {
    if (loading) return
    const pendVistos = leerIdsVistos(() => sessionStorage, PAQ_PENDIENTES_VISTOS)
    const hayPendientes = piezasPorRetirar(paquetesAvisables).some(p => !pendVistos.includes(p.id))
    const hayRetiros = salidasRetiradasRecientes(paquetesAvisables, new Date().toISOString()).some(p => !retirosVistos.includes(p.id))
    if (hayPendientes || hayRetiros) setPopupOpen(true)
  }, [loading, paquetesAvisables, retirosVistos])

  // Visibilidad por rol y por condominio: si el tab activo no está permitido
  // para la unidad seleccionada (p.ej. el cliente pasó de una unidad propia a
  // una donde es inquilino, o la empresa apagó la pestaña), volver a Mi Unidad.
  // El selector de unidad ya resetea a mi_unidad al cambiar; esto cubre el
  // resto de caminos.
  useEffect(() => {
    const u = unidades.find(x => x.id === selectedUnidadId) ?? unidades[0]
    if (!visiblesDe(u).includes(tab)) setTab('mi_unidad')
  }, [tab, unidades, selectedUnidadId, visiblesDe])

  // No services guard (only after initial load)
  if (!loading && unidades.length === 0) {
    return (
      <div style={{
        minHeight: '100vh',
        background: 'linear-gradient(135deg, var(--at-accent-hover) 0%, var(--at-accent) 50%, var(--at-accent-light) 100%)',
        display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '24px',
      }}>
        <div style={{
          background: 'var(--at-surface)', borderRadius: '24px', padding: '48px 40px',
          maxWidth: '480px', width: '100%', textAlign: 'center',
          boxShadow: '0 24px 64px rgba(0,0,0,0.16)',
        }}>
          {accesosEnPausa.length > 0 ? (
            <>
              <div style={{ fontSize: '56px', marginBottom: '20px' }}>⏸️</div>
              <h2 style={{ margin: '0 0 12px', fontSize: '22px', fontWeight: 700, color: 'var(--at-ink)' }}>
                Tu acceso está en pausa
              </h2>
              <p style={{ margin: '0 0 8px', fontSize: '15px', color: 'var(--at-ink-2)', lineHeight: 1.6 }}>
                {accesosEnPausa.map(a => a.proyecto ? `${a.unidad} (${a.proyecto})` : a.unidad).join(', ')}{' '}
                {accesosEnPausa.length === 1 ? 'está rentada' : 'están rentadas'}. Mientras dure la renta, el acceso de la familia del propietario queda en pausa.
              </p>
              <p style={{ margin: '0 0 32px', fontSize: '13.5px', color: 'var(--at-ink-3)', lineHeight: 1.5 }}>
                Lo recuperas automáticamente, con lo que veías, cuando termine la renta. Si tienes dudas, consulta con el propietario.
              </p>
            </>
          ) : (
            <>
              <div style={{ fontSize: '56px', marginBottom: '20px' }}>🏢</div>
              <h2 style={{ margin: '0 0 12px', fontSize: '22px', fontWeight: 700, color: 'var(--at-ink)' }}>
                Sin unidades asociadas
              </h2>
              <p style={{ margin: '0 0 8px', fontSize: '15px', color: 'var(--at-ink-2)', lineHeight: 1.6 }}>
                No tiene unidades activas vinculadas a su cuenta en este condominio.
              </p>
              <p style={{ margin: '0 0 32px', fontSize: '13.5px', color: 'var(--at-ink-3)' }}>
                Si cree que esto es un error, comuníquese con la administración.
              </p>
            </>
          )}
          <div style={{ background: 'var(--at-chip)', borderRadius: '12px', padding: '16px', fontSize: '13px', color: 'var(--at-ink-3)', marginBottom: '28px' }}>
            <strong style={{ color: 'var(--at-ink-2)' }}>Sesión activa:</strong> {currentUser.name}<br />{currentUser.email}
          </div>
          <button
            onClick={onLogout}
            style={{
              padding: '12px 32px', background: 'linear-gradient(135deg, var(--at-accent-hover), var(--at-accent))',
              color: 'white', border: 'none', borderRadius: '12px',
              fontSize: '14px', fontWeight: 600, cursor: 'pointer',
            }}
          >Cerrar sesión</button>
          {/* App Store 5.1.1 v / Google Play «Account deletion»: también sin unidades se puede borrar la cuenta. */}
          <div style={{ marginTop: '18px' }}>
            <EliminarCuenta currentUser={currentUser} variant="enlace" />
          </div>
        </div>
      </div>
    )
  }

  const unidad     = unidades.find(u => u.id === selectedUnidadId) ?? unidades[0] ?? null
  const proyectoId = unidad?.project_id ?? ''

  // Tabs visibles según el rol del residente en ESTA unidad (propietario ve
  // todo; inquilino/familiar lo operativo que el propietario le dio) menos las
  // que la empresa apagó en su condominio y las que su plan no incluye — ver
  // lib/portalTabs.
  const idsVisibles   = visiblesDe(unidad)
  const tabsVisibles  = PORTAL_TABS.filter(t => idsVisibles.includes(t.id))

  // Data filtered to selected unit
  const cuotasU        = cuotas.filter(c => c.unidad_id === selectedUnidadId)
  const ticketsU       = tickets.filter(t => t.unidad_id === selectedUnidadId)
  const visitantesU    = visitantes.filter(v => v.unidad_id === selectedUnidadId)
  const visitasFrecuentesU = visitasFrecuentes.filter(v => v.unidad_id === selectedUnidadId)
  const paquetesU      = paquetes.filter(p => p.unidad_id === selectedUnidadId)
  const correspondenciaU = correspondencia.filter(c => c.unidad_id === selectedUnidadId)
  const mensajesU      = mensajes.filter(m => m.unidad_id === selectedUnidadId)
  const comunicadosU   = comunicados.filter(c => c.unidad_id === selectedUnidadId)
  const paquetesPendientes = piezasPorRetirar(paquetesAvisables)
  const retirosRecientes   = salidasRetiradasRecientes(paquetesAvisables, new Date().toISOString())
  const retirosNuevos      = retirosRecientes.filter(p => !retirosVistos.includes(p.id))

  function cerrarPopup(irA?: VistaPaquetes) {
    guardarIdsVistos(() => sessionStorage, PAQ_PENDIENTES_VISTOS, paquetesPendientes.map(p => p.id))
    // Solo los de la ventana: lo que sale de ella ya no se vuelve a avisar, así
    // que la lista no crece sin fin.
    const vistos = retirosRecientes.map(p => p.id)
    guardarIdsVistos(() => localStorage, PAQ_RETIROS_VISTOS, vistos)
    setRetirosVistos(vistos)
    setPopupOpen(false)
    if (!irA) return
    // El aviso junta todas las unidades del residente; si lo que lleva a ver es
    // de una sola, se abre esa (y no la que estaba seleccionada).
    const listados = irA === 'recibidos' ? paquetesPendientes : retirosNuevos
    const unidadesListadas = [...new Set(listados.map(p => p.unidad_id).filter((id): id is string => !!id))]
    if (unidadesListadas.length === 1 && unidades.some(u => u.id === unidadesListadas[0])) setSelectedUnidadId(unidadesListadas[0])
    setVistaPaquetes(irA)
    setTab('paquetes')
  }
  // Most recent rental authorization for the selected unit (null = none submitted)
  const solicitudRentaU = solicitudesRenta.find(s => s.unidad_id === selectedUnidadId) ?? null

  // Data filtered to selected unit's project
  const amenidadesP = amenidades.filter(a => a.project_id === proyectoId)
  const bloqueosP   = bloqueos.filter(b => b.project_id === proyectoId)
  const anunciosP   = anuncios.filter(a => a.project_id === proyectoId)

  // KPI values
  const cuotasPendientes = cuotasU.filter(c => c.estado === 'pendiente' || c.estado === 'moroso')
  const deudaTotal       = cuotasPendientes.reduce((s, c) => s + c.monto, 0)
  const ticketsAbiertos  = ticketsU.filter(t => t.estado === 'abierto' || t.estado === 'en_proceso').length
  const misReservas      = reservas.filter(r => r.unidad_id === selectedUnidadId)
  const reservasProx     = misReservas.filter(r => r.estado === 'confirmada' || r.estado === 'pendiente').length
  const anunciosNuevos   = anunciosP.filter(a => {
    const hace7 = new Date(); hace7.setDate(hace7.getDate() - 7)
    return new Date(a.created_at) >= hace7
  }).length

  // Cada tarjeta resume una pestaña; si la empresa la apagó, la tarjeta tampoco sale.
  const kpiCards = ([
    { tab: 'cuenta',   label: 'Deuda Pendiente',   value: loading ? '' : `${moneda} ${deudaTotal.toFixed(2)}`, icon: '💳', bg: deudaTotal > 0 ? 'linear-gradient(135deg, var(--at-warning), var(--at-warning))' : 'linear-gradient(135deg, var(--at-success), var(--at-success-strong))' },
    { tab: 'tickets',  label: 'Tickets Abiertos',  value: loading ? '' : String(ticketsAbiertos),              icon: '🔧', bg: 'linear-gradient(135deg, var(--at-accent), var(--at-accent-hover))' },
    { tab: 'reservas', label: 'Reservas Activas',  value: loading ? '' : String(reservasProx),                 icon: '🏊', bg: 'linear-gradient(135deg, var(--at-cta), var(--at-cta-hover))' },
    { tab: 'anuncios', label: 'Anuncios (7 días)', value: loading ? '' : String(anunciosNuevos),               icon: '📢', bg: 'linear-gradient(135deg, var(--at-accent), var(--at-accent-hover))' },
  ] satisfies { tab: PortalTab; label: string; value: string; icon: string; bg: string }[])
    .filter(card => !pestanasListas || idsVisibles.includes(card.tab))

  return (
    /* infra:I14 — provides the resident's unit project_id to condominios-media uploaders. */
    <MediaScopeProvider projectId={proyectoId}>
    <div className="portal-root" style={{ minHeight: '100vh', background: 'var(--at-accent-tint-2)' }}>

      {/* Header */}
      <div style={{
        background: 'linear-gradient(135deg, var(--at-accent-hover), var(--at-accent))',
        boxShadow: '0 2px 12px rgba(156, 87, 51,0.3)',
      }}>
        <div className="portal-header" style={{
          maxWidth: '960px', margin: '0 auto', padding: '16px 24px',
          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          gap: '12px', flexWrap: 'wrap',
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <div style={{ width: '38px', height: '38px', lineHeight: 0, flexShrink: 0 }}>
              <BrandLogo size={38} />
            </div>
            <div>
              <div style={{ color: 'white', fontWeight: 700, fontSize: '16px' }}>{currentUser.name}</div>
              <div style={{ color: 'rgba(255,255,255,0.8)', fontSize: '12px' }}>Portal del Residente</div>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
            {/* Unit selector (shown when multiple units) */}
            {unidades.length > 1 && (
              <select
                value={selectedUnidadId}
                onChange={e => { setSelectedUnidadId(e.target.value); setTab('mi_unidad') }}
                style={{
                  padding: '7px 12px', borderRadius: '9px', fontSize: '13px', fontWeight: 600,
                  border: '1.5px solid rgba(255,255,255,0.4)', background: 'rgba(255,255,255,0.15)',
                  color: 'white', cursor: 'pointer', outline: 'none',
                }}
              >
                {unidades.map(u => (
                  <option key={u.id} value={u.id} style={{ color: 'var(--at-ink)', background: 'var(--at-surface)' }}>
                    🏠 {u.nombre}
                  </option>
                ))}
              </select>
            )}
            {unidades.length === 1 && unidad && (
              <div style={{
                padding: '7px 14px', borderRadius: '9px', fontSize: '13px', fontWeight: 600,
                background: 'rgba(255,255,255,0.15)', color: 'white',
                border: '1.5px solid rgba(255,255,255,0.3)',
              }}>🏠 {unidad.nombre}</div>
            )}

            <NotificationBell
              userId={currentUser.user_id}
              onNavigate={s => {
                // Una notificación de una pestaña apagada no navega: se queda donde está.
                if (Object.prototype.hasOwnProperty.call(SECCION_A_TAB, s) && idsVisibles.includes(SECCION_A_TAB[s])) setTab(SECCION_A_TAB[s])
              }}
            />

            <button
              onClick={onLogout}
              style={{
                padding: '8px 18px', background: 'rgba(255,255,255,0.15)',
                color: 'white', border: '1.5px solid rgba(255,255,255,0.3)',
                borderRadius: '10px', fontSize: '13px', fontWeight: 500, cursor: 'pointer',
              }}
            >Cerrar sesión</button>
          </div>
        </div>

        {/* Tab navigation */}
        <div ref={tabStripRef} className="tab-strip-scrollable" style={{ maxWidth: '960px', margin: '0 auto', padding: '0 24px', display: 'flex', gap: '4px', overflowX: 'auto' }}>
          {pestanasListas && tabsVisibles.map(t => (
            <button
              key={t.id}
              className={`condo-tab${tab === t.id ? ' active' : ''}`}
              onClick={() => setTab(t.id)}
              style={{
                padding: '10px 16px', whiteSpace: 'nowrap', flexShrink: 0,
                background: tab === t.id ? 'var(--at-surface)' : 'transparent',
                color: tab === t.id ? 'var(--at-accent-hover)' : 'rgba(255,255,255,0.85)',
                border: 'none', borderRadius: '10px 10px 0 0',
                fontSize: '13px', fontWeight: 600, cursor: 'pointer', transition: 'all 0.15s',
              }}
            >
              {t.icon} {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* Main content */}
      <div className="portal-main" style={{ maxWidth: '960px', margin: '0 auto', padding: '24px 24px' }}>

        {/* KPI Cards — tarjeta compacta: valor arriba y el icono junto a la
         * etiqueta en una sola línea abajo. Antes el icono iba en su propio
         * renglón y con `minmax` de 185px las cuatro tarjetas caían a ancho
         * completo en móvil: ~113px de alto cada una, casi 500px antes de que
         * empezara el contenido del tab. Con esta caja (~65px) entran dos por
         * fila desde 360px y el bloque baja a ~141px, en la misma línea visual
         * que las tarjetas de resumen del portal de agua.
         *
         * El icono va en el renglón de la etiqueta —y no en un chip a la
         * izquierda como en agua— porque ahí el valor se queda sin ancho: en
         * una tarjeta de 150px un importe tipo "Q 1250.00" parte en dos
         * renglones. Con el valor a lo ancho de la tarjeta no envuelve.
         * Los gradientes de marca no cambian. */}
        {kpiCards.length > 0 && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '12px', marginBottom: '20px' }}>
          {kpiCards.map(card => (
            <div key={card.label} style={{
              background: card.bg, borderRadius: '14px', padding: '12px 14px',
              color: 'white', boxShadow: '0 4px 14px rgba(0,0,0,0.10)',
            }}>
              {loading ? (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '7px', padding: '2px 0' }}>
                  <div className="condo-skeleton" style={{ height: '18px', width: '62%' }} />
                  <div className="condo-skeleton" style={{ height: '11px', width: '80%' }} />
                </div>
              ) : (
                <>
                  <div style={{ fontSize: '18px', fontWeight: 700, lineHeight: 1.15 }}>{card.value}</div>
                  <div style={{
                    display: 'flex', alignItems: 'center', gap: '6px', marginTop: '3px',
                    fontSize: '11.5px', opacity: 0.9, lineHeight: 1.3,
                  }}>
                    <span style={{ fontSize: '13px', flexShrink: 0 }}>{card.icon}</span>
                    <span>{card.label}</span>
                  </div>
                </>
              )}
            </div>
          ))}
        </div>
        )}

        {/* Tab content */}
        {loading ? (
          <div style={{
            background: 'var(--at-surface)', borderRadius: '20px', padding: '48px',
            display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '14px',
            boxShadow: '0 4px 16px rgba(0,0,0,0.06)',
          }}>
            <div style={{
              width: '28px', height: '28px',
              border: '3px solid var(--at-line)', borderTop: '3px solid var(--at-accent-hover)',
              borderRadius: '50%', animation: 'spin 0.8s linear infinite',
            }} />
            <span style={{ fontSize: '14px', color: 'var(--at-ink-3)', fontWeight: 500 }}>Cargando información…</span>
          </div>
        ) : !unidad ? null : (
          <div className="portal-tab-card" style={{ background: 'var(--at-surface)', borderRadius: '20px', padding: '24px', boxShadow: '0 4px 16px rgba(0,0,0,0.06)' }}>
            {tab === 'mi_unidad' && (
              <PortalMiUnidadTab
                unidad={unidad}
                mensajes={mensajesU}
                proyectoId={proyectoId}
                companyId={resolvedCompanyId}
                isAdmin={false}
                esPropietario={(unidad.rol ?? 'propietario') === 'propietario'}
                tabsDelPropietario={idsVisibles}
                tieneStr={unidad.servicio_str === true}
                autorNombre={currentUser.name}
                autorUserId={currentUser.user_id}
                onRefresh={cargarDatos}
              />
            )}
            {tab === 'reservas' && (
              amenidadesP.length === 0 ? (
                <EmptyState icon="🏊" title="Sin amenidades disponibles" text="Este condominio no tiene amenidades configuradas para reservar." />
              ) : (
                <PortalReservasTab
                  amenidades={amenidadesP}
                  reservas={misReservas}
                  bloqueos={bloqueosP}
                  prestamos={prestamos.filter(p => p.unidad_id === selectedUnidadId)}
                  unidadId={selectedUnidadId}
                  moneda={moneda}
                  onRefresh={cargarDatos}
                />
              )
            )}
            {tab === 'cuenta' && (
              <>
                <PortalMiCuentaTab
                  cuotas={cuotasU}
                  moneda={moneda}
                  unidadNombre={unidad.nombre}
                  recargoRows={recargoRows}
                  canalPago={canalPago}
                  onPagado={cargarDatos}
                />
                {/* 20261011000000: cargos en línea, saldo a favor y solicitudes. */}
                <PortalCargosSaldoFavor unidadId={selectedUnidadId} moneda={moneda} />
              </>
            )}
            {tab === 'tickets' && (
              <PortalMisTicketsTab
                tickets={ticketsU}
                unidadId={selectedUnidadId}
                proyectoId={proyectoId}
                companyId={resolvedCompanyId}
                autorNombre={currentUser.name}
                autorUserId={currentUser.user_id}
                onRefresh={cargarDatos}
              />
            )}
            {tab === 'visitantes' && (
              <PortalVisitantesTab
                visitantes={visitantesU}
                visitasFrecuentes={visitasFrecuentesU}
                diasAvisoRenovacion={diasAvisoPorProyecto[proyectoId]}
                unidadId={selectedUnidadId}
                proyectoId={proyectoId}
                companyId={resolvedCompanyId}
                onRefresh={cargarDatos}
              />
            )}
            {tab === 'paquetes' && (
              <PortalPaquetesTab
                paquetes={paquetesU}
                unidadId={selectedUnidadId}
                nombrePrefill={currentUser.name}
                vista={vistaPaquetes}
                onVistaChange={setVistaPaquetes}
                onRefresh={cargarDatos}
              />
            )}
            {tab === 'correspondencia' && (
              <PortalCorrespondenciaTab correspondencia={correspondenciaU} />
            )}
            {tab === 'anuncios' && (
              anunciosP.length === 0 && comunicadosU.length === 0 ? (
                <EmptyState icon="📢" title="Sin anuncios" text="No hay anuncios publicados en este momento." />
              ) : (
                <PortalAnunciosTab anuncios={anunciosP} comunicados={comunicadosU} unidadNombre={unidad.nombre} />
              )
            )}
            {tab === 'rentas' && (
              <PortalRentasTab
                unidadId={selectedUnidadId}
                unidadNombre={unidad.nombre}
                proyectoId={proyectoId}
                companyId={resolvedCompanyId}
                solicitudRenta={solicitudRentaU}
                onSolicitudChange={cargarDatos}
                tabsDelPropietario={idsVisibles}
              />
            )}
            {tab === 'mudanza' && (
              <PortalMudanzaTab
                unidadId={selectedUnidadId}
                unidadNombre={unidad.nombre}
                proyectoId={proyectoId}
                companyId={resolvedCompanyId}
                clienteId={clienteId}
              />
            )}
            {tab === 'mascotas' && (
              <PortalMascotasTab
                unidadId={selectedUnidadId}
                unidadNombre={unidad.nombre}
                clienteId={clienteId}
                esPropietario={(unidad.rol ?? 'propietario') === 'propietario'}
              />
            )}
            {tab === 'vehiculos' && (
              <PortalVehiculosTab
                unidadId={selectedUnidadId}
                unidadNombre={unidad.nombre}
                clienteId={clienteId}
                esPropietario={(unidad.rol ?? 'propietario') === 'propietario'}
              />
            )}
            {/* Asambleas y Transparencia sólo llegan aquí si el plan de la
                empresa del condominio las incluye (visiblesDe): el residente
                no ve un «mejore su plan» que no le toca atender. */}
            {tab === 'asambleas' && (
              <PortalAsambleasTab unidadId={selectedUnidadId} />
            )}
            {tab === 'transparencia' && (
              <PortalTransparenciaTab
                proyectoId={proyectoId}
                moneda={moneda}
              />
            )}
          </div>
        )}

        {/* Pie del portal: eliminación de la propia cuenta (App Store 5.1.1 v / Google Play «Account deletion»).
            El portal de condominios no tiene pestaña de perfil, así que el enlace vive aquí, visible en todas las pestañas. */}
        <footer style={{
          display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '10px',
          padding: '18px 4px 8px', fontSize: '12.5px', color: 'var(--at-ink-3)',
        }}>
          <span>Sesión: {currentUser.email}</span>
          {/* Instalar la web como app (PWA); no aparece dentro de la app ya instalada. */}
          <InstalarAppEnlace separador={<span aria-hidden="true">·</span>} />
          <span aria-hidden="true">·</span>
          <EliminarCuenta currentUser={currentUser} variant="enlace" />
        </footer>
      </div>

      {popupOpen && (paquetesPendientes.length > 0 || retirosNuevos.length > 0) && (
        <EditModal
          title={paquetesPendientes.length === 0
            ? (retirosNuevos.length === 1 ? '✅ Ya recogieron tu paquete' : '✅ Ya recogieron tus paquetes')
            : retirosNuevos.length === 0 ? '📦 Tienes paquetes en portería' : '📦 Novedades de paquetería'}
          onClose={() => cerrarPopup()}
          maxWidth="440px"
        >
          {paquetesPendientes.length > 0 && (
            <>
              <p style={{ margin: '0 0 12px', fontSize: '14px', color: 'var(--at-ink-2)', lineHeight: 1.5 }}>
                {paquetesPendientes.length === 1 ? 'Hay un envío esperándote' : `Hay ${paquetesPendientes.length} envíos esperándote`} en portería. Al retirarlo podrás firmar la recepción desde tu portal.
              </p>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginBottom: '18px', maxHeight: '220px', overflowY: 'auto' }}>
                {paquetesPendientes.map(p => (
                  <AvisoPaqueteFila key={p.id} icono="📦" titulo={p.descripcion}
                    detalle={[p.unidad_nombre && `📍 ${p.unidad_nombre}`, p.remitente && `De: ${p.remitente}`].filter(Boolean).join(' · ')} />
                ))}
              </div>
            </>
          )}
          {retirosNuevos.length > 0 && (
            <>
              <p style={{ margin: '0 0 12px', fontSize: '14px', color: 'var(--at-ink-2)', lineHeight: 1.5 }}>
                {retirosNuevos.length === 1 ? 'La persona que autorizaste ya retiró lo que dejaste' : 'Las personas que autorizaste ya retiraron lo que dejaste'} en portería.
              </p>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginBottom: '18px', maxHeight: '220px', overflowY: 'auto' }}>
                {retirosNuevos.map(p => (
                  <AvisoPaqueteFila key={p.id} icono="✅" titulo={p.descripcion}
                    detalle={`Retirado por ${p.entregado_a_nombre || p.autorizado_nombre || 'la persona autorizada'}${p.hora_entrega ? ` · ${new Date(p.hora_entrega).toLocaleString('es', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })}` : ''}`} />
                ))}
              </div>
            </>
          )}
          <div style={{ display: 'flex', gap: '8px' }}>
            <button onClick={() => cerrarPopup(paquetesPendientes.length > 0 ? 'recibidos' : 'salidas')} style={{ flex: 1, padding: '11px', background: 'linear-gradient(135deg,var(--at-accent-hover),var(--at-accent))', color: 'white', border: 'none', borderRadius: '10px', fontSize: '14px', fontWeight: 600, cursor: 'pointer' }}>
              {paquetesPendientes.length > 0 ? 'Ver y firmar' : 'Ver detalle'}
            </button>
            <button onClick={() => cerrarPopup()} style={{ padding: '11px 18px', background: 'var(--at-chip)', color: 'var(--at-ink-2)', border: 'none', borderRadius: '10px', fontSize: '14px', fontWeight: 500, cursor: 'pointer' }}>
              {paquetesPendientes.length > 0 ? 'Después' : 'Entendido'}
            </button>
          </div>
        </EditModal>
      )}
    </div>
    </MediaScopeProvider>
  )
}

function AvisoPaqueteFila({ icono, titulo, detalle }: { icono: string; titulo: string; detalle: string }) {
  return (
    <div style={{ display: 'flex', gap: '10px', alignItems: 'center', background: 'var(--at-surface-2)', border: '1px solid var(--at-line)', borderRadius: '10px', padding: '10px 12px' }}>
      <span aria-hidden="true" style={{ fontSize: '22px', flexShrink: 0 }}>{icono}</span>
      <div style={{ minWidth: 0 }}>
        <div style={{ fontSize: '13.5px', fontWeight: 600, color: 'var(--at-ink)' }}>{titulo}</div>
        {detalle && <div style={{ fontSize: '12px', color: 'var(--at-ink-3)' }}>{detalle}</div>}
      </div>
    </div>
  )
}

function EmptyState({ icon, title, text }: { icon: string; title: string; text: string }) {
  return (
    <div style={{ textAlign: 'center', padding: '48px 24px', color: 'var(--at-ink-3)' }}>
      <div style={{ fontSize: '48px', marginBottom: '14px' }}>{icon}</div>
      <div style={{ fontWeight: 700, fontSize: '15px', color: 'var(--at-ink-3)', marginBottom: '6px' }}>{title}</div>
      <div style={{ fontSize: '13px' }}>{text}</div>
    </div>
  )
}
