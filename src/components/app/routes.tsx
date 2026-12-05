// Registro declarativo de rutas de la app autenticada (P1 #4, extraído de
// App.tsx). Cada entrada declara sus guards (módulo y/o roles) y el nombre de
// sección para el ErrorBoundary; `renderAppRoute` compone los wrappers en el
// mismo orden que tenía el JSX original:
//   ErrorBoundary(sectionName) > RoleGuard(allowedRoles) > (módulo ? render : AccessDenied)
// El JSX de cada sección se movió intacto; los datos vienen de `ctx.agua`
// (useAguaData) y los permisos/navegación del resto del contexto.
import type { ReactNode } from 'react'
import type { AppSection, Proyecto, Ruta, UserRole, UserSession } from '../../types'
import { ErrorBoundary } from '../ErrorBoundary'
import { RoleGuard, AccessDenied } from '../shared/AccessDenied'
import { SinProyectoAsignado } from '../condominios/SinProyectoAsignado'
import type { AguaData } from '../../hooks/useAguaData'
import { esRutaDePendientes } from '../../lib/lecturasOmitidasReglas'
import {
  AdminClientDashboard, CalidadSection, ClientesSection, CobrosSection,
  ComunicacionSection, CondominiosDashboard, CondominiosSection,
  ContabilidadSection, ContadoresSection, ConfiguracionSection,
  DashboardSection, EmpresaSection, HistorialSection, LecturasPendientesSection, LecturasSection,
  MapaSection, PerfilSection, RentasSection, RutasSection, ServiciosEnergiaSection,
  SuperAdminSection, TarifasSection, UnidadesSection,
} from './lazySections'

export interface AppRoutesCtx {
  currentUser: UserSession
  canViewModule: (moduleKey: string) => boolean
  canCreate: (moduleKey: string) => boolean
  canEdit: (moduleKey: string) => boolean
  canChangeStatus: (moduleKey: string) => boolean
  canApprove: (moduleKey: string) => boolean
  canDelete: (moduleKey: string) => boolean
  canCorregirLecturas: boolean
  agua: AguaData
  /**
   * `agua` acotado a los proyectos que operan en Manejo Agua (módulos por
   * proyecto). Es lo que reciben las secciones de ese módulo; las compartidas
   * (clientes, unidades, comunicación, panel del dueño) usan `agua`.
   */
  aguaModulo: AguaData
  /** Proyectos que operan en Manejo Condominios: los que ofrece su selector. */
  proyectosCondominios: Proyecto[]
  condominiosSinProyecto: boolean
  navigateSection: (section: AppSection) => void
  handleLogout: () => void
  updateProfile: (newName: string) => Promise<string | null>
  rutaActivaParaLecturas: Ruta | null
  clearRutaActiva: () => void
  onEjecutarRuta: (ruta: Ruta) => void
}

export interface AppRouteDef {
  path: string
  /** Nombre de sección para el ErrorBoundary (sin él, la ruta no se envuelve). */
  sectionName?: string
  /**
   * Guard de rol DURO: envuelve en <RoleGuard allowedRoles>. Reservado a los
   * módulos NO configurables (NON_CONFIGURABLE_MODULES) y a las secciones que
   * se controlan solo por rol: /superadmin, /empresa, /admin-dashboard.
   * NO usarlo en módulos configurables: el sidebar los muestra por permiso RBAC
   * (Sidebar.isTabVisible → canViewModule) y un RoleGuard encima haría que un
   * rol con el permiso otorgado viera el tab y recibiera "Acceso Denegado".
   */
  allowedRoles?: UserRole[]
  /** Guard de módulo: si canViewModule(module) es falso renderiza <AccessDenied>. */
  module?: string
  /**
   * Roles base que pasan el guard de módulo aunque no tengan el permiso RBAC.
   * Compatibilidad con roles legacy cuyo acceso nunca se modeló como permiso
   * (p. ej. 'collector' en /cobros). Los roles exentos ya pasan por
   * canViewModule, no hace falta listarlos.
   */
  moduleRoleBypass?: UserRole[]
  render: (ctx: AppRoutesCtx) => ReactNode
}

/** Compone los guards declarados sobre el render de la ruta. */
export function renderAppRoute(def: AppRouteDef, ctx: AppRoutesCtx): ReactNode {
  const moduleOk = !def.module
    || ctx.canViewModule(def.module)
    || (def.moduleRoleBypass?.includes(ctx.currentUser.role) ?? false)
  let element: ReactNode = moduleOk ? def.render(ctx) : <AccessDenied />
  if (def.allowedRoles) element = <RoleGuard allowedRoles={def.allowedRoles}>{element}</RoleGuard>
  if (def.sectionName) element = <ErrorBoundary sectionName={def.sectionName}>{element}</ErrorBoundary>
  return element
}

// serv:S1/S3 — Energía 1er nivel; la sección se auto-gestiona via queries propias.
// `/energia` (tab por defecto) + `/energia/:tab` deep-linkable comparten elemento.
const renderEnergia = () => <ServiciosEnergiaSection />

export const APP_ROUTES: AppRouteDef[] = [
  {
    path: '/clientes', sectionName: 'clientes', module: 'clientes',
    render: ({ currentUser, agua }) => (
      <ClientesSection
        clientes={agua.clientes}
        unidades={agua.unidades}
        userId={currentUser.user_id}
        companyId={currentUser.company_id}
        onClienteAdded={agua.addCliente}
        onClienteUpdated={agua.updateCliente}
        onClienteDeleted={agua.deleteCliente}
      />
    ),
  },
  {
    path: '/lecturas', sectionName: 'lecturas', module: 'lecturas',
    render: ({ aguaModulo: agua, rutaActivaParaLecturas, clearRutaActiva, navigateSection }) => (
      <LecturasSection
        clientes={agua.clientes}
        unidades={agua.unidades}
        contadores={agua.contadores}
        registros={agua.registros}
        tarifas={agua.tarifas}
        moneda={agua.moneda}
        onRegistroAdded={agua.addRegistro}
        proyectos={agua.proyectos}
        rutaActiva={rutaActivaParaLecturas}
        onClearRuta={clearRutaActiva}
        onRutaCompletada={id => {
          // La ruta de pendientes vive sólo en memoria: no hay fila que
          // marcar; al terminarla se vuelve a la lista de pendientes.
          if (esRutaDePendientes({ id })) { navigateSection('lecturas_pendientes'); return }
          // Las rutas recurrentes no se marcan como completadas: cada
          // ocurrencia se completa por separado y la ruta sigue activa.
          const r = agua.rutas.find(x => x.id === id)
          if (!r || (r.frecuencia ?? 'unica') === 'unica') agua.updateRuta(id, { completada: true })
        }}
      />
    ),
  },
  {
    path: '/lecturas-pendientes', sectionName: 'lecturas_pendientes', module: 'lecturas_pendientes',
    render: ({ aguaModulo: agua, canCreate, canEdit, onEjecutarRuta }) => (
      <LecturasPendientesSection
        unidades={agua.unidades}
        contadores={agua.contadores}
        clientes={agua.clientes}
        rutas={agua.rutas}
        proyectos={agua.proyectos}
        registros={agua.registros}
        onRecorrer={onEjecutarRuta}
        canTomar={canCreate('lecturas')}
        canDescartar={canEdit('rutas')}
      />
    ),
  },
  {
    path: '/historial', sectionName: 'historial', module: 'tabla',
    render: ({ currentUser, aguaModulo: agua, canCreate, canEdit, canChangeStatus, canDelete, canCorregirLecturas }) => (
      <HistorialSection
        registros={agua.registros}
        clientes={agua.clientes}
        proyectos={agua.proyectos}
        unidades={agua.unidades}
        contadores={agua.contadores}
        userRole={currentUser.role}
        moneda={agua.moneda}
        onEstadoUpdated={agua.updateRegistroEstado}
        onRegistroDeleted={agua.deleteRegistro}
        onRegistroCorregido={agua.reemplazarRegistro}
        canCorregir={canCorregirLecturas}
        canEdit={canEdit('tabla')}
        canChangeStatus={canChangeStatus('tabla')}
        canDelete={canDelete('tabla')}
        canCargarLecturas={canCreate('lecturas')}
        tarifas={agua.tarifas}
        onRegistroAdded={agua.addRegistro}
        onContadorUpdated={agua.updateContador}
      />
    ),
  },
  {
    // 'collector' conserva su acceso legacy por rol; el resto entra por
    // agua.cobros.view, que es lo que el sidebar ya evalúa.
    path: '/cobros', sectionName: 'cobros',
    module: 'cobros', moduleRoleBypass: ['collector'],
    render: ({ aguaModulo: agua }) => (
      <CobrosSection
        registros={agua.registros}
        clientes={agua.clientes}
        moneda={agua.moneda}
        proyectos={agua.proyectos}
        onEstadoUpdated={agua.updateRegistroEstado}
        onRegistroUpdated={(id, partial) => {
          if (partial.monto_pagado !== undefined) {
            agua.updateRegistroEstado(id, partial.estado ?? 'pendiente')
          }
        }}
      />
    ),
  },
  {
    path: '/dashboard', sectionName: 'dashboard', module: 'dashboard',
    render: ({ aguaModulo: agua, currentUser }) => (
      <DashboardSection registros={agua.registros} moneda={agua.moneda} isLoading={agua.dataLoading} companyId={currentUser.company_id ?? undefined} />
    ),
  },
  {
    // Solo guard de módulo: los roles exentos (admin / super_admin /
    // company_owner) ya pasan por canViewModule, y un rol RBAC con
    // platform.contabilidad.view entra — antes el RoleGuard lo negaba pese a
    // que el sidebar sí le mostraba el tab.
    path: '/contabilidad', sectionName: 'contabilidad', module: 'contabilidad',
    render: () => <ContabilidadSection />,
  },
  {
    path: '/admin-dashboard', sectionName: 'admin_dashboard',
    allowedRoles: ['company_owner'],
    render: ({ currentUser, agua, navigateSection }) => (
      <AdminClientDashboard
        currentUser={currentUser}
        data={{
          clientes: agua.clientes,
          registros: agua.registros,
          proyectos: agua.proyectos,
          contadores: agua.contadores,
          fuentesAgua: agua.fuentesAgua,
          registrosCalidad: agua.registrosCalidad,
          rutas: agua.rutas,
          tarifas: agua.tarifas,
          unidades: agua.unidades,
        }}
        moneda={agua.moneda}
        isLoading={agua.dataLoading}
        onDataRefresh={agua.refrescarDatos}
        onNavigateSection={navigateSection}
      />
    ),
  },
  {
    path: '/mapa', sectionName: 'mapa', module: 'mapa',
    render: ({ currentUser, aguaModulo: agua }) => (
      <MapaSection
        clientes={agua.clientes}
        registros={agua.registros}
        companyId={currentUser.company_id}
        canConfigurar={currentUser.role === 'company_owner' || currentUser.role === 'super_admin'}
      />
    ),
  },
  {
    path: '/rutas', sectionName: 'rutas', module: 'rutas',
    render: ({ currentUser, aguaModulo: agua, canCreate, canEdit, canDelete, onEjecutarRuta }) => (
      <RutasSection
        clientes={agua.clientes}
        contadores={agua.contadores}
        unidades={agua.unidades}
        proyectos={agua.proyectos}
        rutas={agua.rutas}
        userRole={currentUser.role}
        companyId={currentUser.company_id}
        onRutaAdded={agua.addRuta}
        onRutaUpdated={agua.updateRuta}
        onRutaDeleted={agua.deleteRuta}
        onEjecutarRuta={onEjecutarRuta}
        canCreate={canCreate('rutas')}
        canEdit={canEdit('rutas')}
        canDelete={canDelete('rutas')}
      />
    ),
  },
  {
    path: '/calidad', sectionName: 'calidad', module: 'calidad',
    render: ({ currentUser, agua, canCreate, canEdit }) => (
      <CalidadSection
        fuentesAgua={agua.fuentesAgua}
        registrosCalidad={agua.registrosCalidad}
        empresa={agua.empresa}
        userId={currentUser.user_id}
        onFuentesUpdated={agua.setFuentesAgua}
        onRegistrosCalidadUpdated={agua.setRegistrosCalidad}
        canCreate={canCreate('calidad')}
        canEdit={canEdit('calidad')}
      />
    ),
  },
  {
    path: '/configuracion', sectionName: 'configuracion', module: 'configuracion',
    render: ({ handleLogout }) => <ConfiguracionSection onLogout={handleLogout} />,
  },
  {
    path: '/perfil', sectionName: 'perfil',
    render: ({ currentUser, updateProfile }) => (
      <PerfilSection currentUser={currentUser} onUpdateProfile={updateProfile} />
    ),
  },
  {
    path: '/empresa', sectionName: 'empresa',
    allowedRoles: ['company_owner'],
    render: ({ currentUser }) => <EmpresaSection currentUser={currentUser} />,
  },
  {
    path: '/tarifas', sectionName: 'tarifas', module: 'tarifas',
    render: ({ aguaModulo: agua }) => (
      <TarifasSection
        tarifas={agua.tarifas}
        proyectos={agua.proyectos}
        moneda={agua.moneda}
        onTarifaAdded={agua.addTarifa}
        onTarifaUpdated={agua.updateTarifa}
        onTarifaDeleted={agua.deleteTarifa}
      />
    ),
  },
  {
    path: '/unidades', sectionName: 'unidades', module: 'unidades',
    render: ({ agua }) => (
      <UnidadesSection
        unidades={agua.unidades}
        contadores={agua.contadores}
        clientes={agua.clientes}
        proyectos={agua.proyectos}
        maxUnidadesPorTipo={agua.maxUnidadesPorTipo}
        onUnidadAdded={agua.addUnidad}
        onUnidadUpdated={agua.updateUnidad}
        onUnidadDeleted={agua.deleteUnidad}
        onContadorUpdated={agua.updateContador}
      />
    ),
  },
  {
    path: '/contadores', sectionName: 'contadores', module: 'contadores',
    render: ({ aguaModulo: agua, canDelete }) => (
      <ContadoresSection
        contadores={agua.contadores}
        tarifas={agua.tarifas}
        unidades={agua.unidades}
        proyectos={agua.proyectos}
        moneda={agua.moneda}
        onContadorAdded={agua.addContador}
        onContadorUpdated={agua.updateContador}
        onContadorDeleted={agua.deleteContador}
        canDelete={canDelete('contadores')}
      />
    ),
  },
  {
    path: '/superadmin', sectionName: 'superadmin',
    allowedRoles: ['super_admin'],
    render: () => <SuperAdminSection />,
  },
  {
    // Mismo desalineo que tenía /contabilidad, en el sentido inverso: el
    // sidebar ya ocultaba Comunicación a quien no tiene
    // platform.comunicacion.view, pero la ruta no comprobaba nada y el
    // deep-link montaba la sección y disparaba sus queries.
    path: '/comunicacion', sectionName: 'comunicacion', module: 'comunicacion',
    render: ({ currentUser, agua, canCreate, canEdit }) => (
      <ComunicacionSection
        currentUser={currentUser}
        clientes={agua.clientes}
        proyectos={agua.proyectos}
        unidades={agua.unidades}
        registros={agua.registros}
        scope={agua.projectScope}
        canCreate={canCreate('comunicacion')}
        canEdit={canEdit('comunicacion')}
      />
    ),
  },
  { path: '/energia', sectionName: 'servicios_energia', module: 'servicios_energia', render: renderEnergia },
  { path: '/energia/:tab', sectionName: 'servicios_energia', module: 'servicios_energia', render: renderEnergia },
  // Manejo de Rentas: una ruta por pestaña, cada una con el guard de SU módulo
  // (canViewModule exige además el servicio contratado). El panel se ve con
  // cualquier permiso de lectura de Rentas.
  { path: '/rentas', sectionName: 'rentas', module: 'rentas_panel', render: () => <RentasSection tab="panel" /> },
  { path: '/rentas/propiedades', sectionName: 'rentas', module: 'rentas_propiedades', render: () => <RentasSection tab="propiedades" /> },
  { path: '/rentas/reservas', sectionName: 'rentas', module: 'rentas_reservas', render: () => <RentasSection tab="reservas" /> },
  { path: '/rentas/calendario', sectionName: 'rentas', module: 'rentas_reservas', render: () => <RentasSection tab="calendario" /> },
  { path: '/rentas/contratos', sectionName: 'rentas', module: 'rentas_contratos', render: () => <RentasSection tab="contratos" /> },
  { path: '/rentas/inventario', sectionName: 'rentas', module: 'rentas_inventario', render: () => <RentasSection tab="inventario" /> },
  { path: '/rentas/finanzas', sectionName: 'rentas', module: 'rentas_finanzas', render: () => <RentasSection tab="finanzas" /> },
  // Comisiones y servicios (notas de cobro al propietario): con los permisos de Finanzas.
  { path: '/rentas/comisiones', sectionName: 'rentas', module: 'rentas_finanzas', render: () => <RentasSection tab="comisiones" /> },
  // Adicionales y reclamos de las reservas: con los permisos de Reservas.
  { path: '/rentas/cargos', sectionName: 'rentas', module: 'rentas_reservas', render: () => <RentasSection tab="cargos" /> },
  // cond:A1 sub-rutas: `/condominios/panel` es el selector de proyecto
  // (CondominiosDashboard). Cualquier otro segmento se interpreta como un tab
  // del registry; tabs desconocidos caen a 'panel'. `/condominios` (sin
  // segmento) entra al tab por defecto del registry. El guard de "sin proyecto
  // asignado" es propio de estas rutas, por eso va dentro del render.
  {
    path: '/condominios/panel',
    render: ({ currentUser, agua, proyectosCondominios, condominiosSinProyecto }) => (
      condominiosSinProyecto ? <SinProyectoAsignado /> : (
        <CondominiosDashboard
          currentUser={currentUser}
          proyectos={proyectosCondominios}
          unidades={agua.unidades}
        />
      )
    ),
  },
  {
    path: '/condominios/:tab',
    render: ({ currentUser, agua, proyectosCondominios, condominiosSinProyecto }) => (
      condominiosSinProyecto ? <SinProyectoAsignado /> : (
        <ErrorBoundary sectionName="condominios">
          <CondominiosSection proyectos={proyectosCondominios} unidades={agua.unidades} currentUser={currentUser} />
        </ErrorBoundary>
      )
    ),
  },
  {
    path: '/condominios',
    render: ({ currentUser, agua, proyectosCondominios, condominiosSinProyecto }) => (
      condominiosSinProyecto ? <SinProyectoAsignado /> : (
        <ErrorBoundary sectionName="condominios">
          <CondominiosSection
            proyectos={proyectosCondominios}
            unidades={agua.unidades}
            currentUser={currentUser}
          />
        </ErrorBoundary>
      )
    ),
  },
]
