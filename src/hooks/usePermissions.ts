import { useMemo } from 'react'
import type { UserSession } from '../types'
import {
  EXEMPT_ROLES, NON_CONFIGURABLE_MODULES, WATER_MODULE_KEYS, RENTAS_MODULE_KEYS, RENTAS_DATA_MODULE_KEYS,
  rentasPermissionKey, type ModuleAction,
} from '../lib/moduleConfig'
import { PERMISO_CORREGIR_LECTURAS } from '../lib/aguaPermissions'

export interface PermissionsAPI {
  /** ¿El usuario puede ver este módulo en el sidebar? */
  canViewModule: (moduleKey: string) => boolean
  /** ¿El usuario puede crear registros nuevos en este módulo? */
  canCreate: (moduleKey: string) => boolean
  /** ¿El usuario puede editar registros existentes en este módulo? */
  canEdit: (moduleKey: string) => boolean
  /** ¿El usuario puede cambiar estados en este módulo? */
  canChangeStatus: (moduleKey: string) => boolean
  /** ¿El usuario puede autorizar/denegar (aprobaciones) en este módulo? */
  canApprove: (moduleKey: string) => boolean
  /** ¿El usuario puede eliminar registros en este módulo? */
  canDelete: (moduleKey: string) => boolean
  /**
   * ¿Puede corregir el valor de una lectura ya capturada (Historial)? Dueño y
   * admin por su rol; el resto, con el permiso «Corregir lecturas». El servidor
   * (`agua_lectura_corregir`) es quien decide: esto sólo enseña u oculta el botón.
   */
  canCorregirLecturas: boolean
}

// Sidebar keys for condominios shortcuts → corresponding condominios tab ids.
// Visibility falls back to checking `condominios.tab.<tabId>` for these.
const CONDOMINIOS_SIDEBAR_TAB_MAP: Record<string, string> = {
  condominios_visitantes: 'visitantes',
  condominios_cuotas: 'cuotas',
  condominios_mantenimiento: 'mantenimiento',
}

/**
 * Hook que expone helpers para verificar permisos de módulo del usuario actual.
 *
 * - super_admin / company_owner / cliente → siempre true (bypass)
 * - admin / operator / viewer / collector → consulta session.permissions (RBAC)
 *
 * Permission key convention:
 *   - water modules (WATER_MODULE_KEYS) → 'agua.<module>.<action>'
 *   - condominios sidebar shortcuts (condominios_dashboard, condominios_visitantes,
 *     condominios_cuotas, condominios_mantenimiento) → resolved against the
 *     fine-grained 'condominios.tab.<tab_id>' keys granted by condominios roles
 *   - condominios parent ('condominios') → visible if user has any
 *     'condominios.tab.*' permission (avoids requiring the broader
 *     platform.condominios.view to be granted explicitly)
 *   - rentas modules (RENTAS_MODULE_KEYS) → 'rentas.<módulo>.<action>', sólo
 *     si la empresa tiene contratado el servicio (session.servicio_rentas)
 *   - other platform modules (clientes/unidades/configuracion/comunicacion)
 *     → 'platform.<module>.<action>'
 */
export function usePermissions(session: UserSession | null): PermissionsAPI {
  return useMemo(() => {
    const role = session?.role
    const perms = session?.permissions

    const isExempt = !!role && EXEMPT_ROLES.includes(role)

    function permissionKey(moduleKey: string, action: ModuleAction): string {
      if (RENTAS_MODULE_KEYS.has(moduleKey)) return rentasPermissionKey(moduleKey, action)
      const prefix = WATER_MODULE_KEYS.has(moduleKey) ? 'agua' : 'platform'
      return `${prefix}.${moduleKey}.${action}`
    }

    function has(moduleKey: string, action: ModuleAction): boolean {
      return perms?.has(permissionKey(moduleKey, action)) ?? false
    }

    function hasAnyCondominiosTab(): boolean {
      if (!perms) return false
      for (const key of perms) {
        if (key.startsWith('condominios.tab.')) return true
      }
      return false
    }

    function canViewModule(moduleKey: string): boolean {
      if ((NON_CONFIGURABLE_MODULES as readonly string[]).includes(moduleKey)) return true
      // Manejo de Rentas es un servicio aparte: sin contratarlo no se ve NADA,
      // tampoco con un rol exento (dueño / admin), ni por deep-link a /rentas.
      // El portal del residente ('cliente', exento) no tiene este módulo.
      if (RENTAS_MODULE_KEYS.has(moduleKey)) {
        if (session?.servicio_rentas !== true || role === 'cliente') return false
        if (isExempt) return true
        if (moduleKey === 'rentas_panel') return RENTAS_DATA_MODULE_KEYS.some(k => has(k, 'view'))
        return has(moduleKey, 'view')
      }

      if (isExempt) return true

      // Lecturas pendientes no es un módulo con permisos propios: la ve quien
      // ve Nueva Lectura o Rutas (lo mismo que exige la RLS de la tabla).
      if (moduleKey === 'lecturas_pendientes') return has('lecturas', 'view') || has('rutas', 'view')

      // Condominios shortcuts in the sidebar map to fine-grained tab permissions.
      const condTab = CONDOMINIOS_SIDEBAR_TAB_MAP[moduleKey]
      if (condTab) return perms?.has(`condominios.tab.${condTab}`) ?? false

      // Panel / Módulo Completo are visible whenever the user has any
      // condominios tab granted — they're entry points, not specific tabs.
      if (moduleKey === 'condominios_dashboard') return hasAnyCondominiosTab()
      if (moduleKey === 'condominios') {
        return has('condominios', 'view') || hasAnyCondominiosTab()
      }

      return has(moduleKey, 'view')
    }

    // Regla común de acciones: exento pasa; si no, exige .view + la acción.
    const canDo = (action: ModuleAction) => (moduleKey: string): boolean => {
      if (RENTAS_MODULE_KEYS.has(moduleKey) && (session?.servicio_rentas !== true || role === 'cliente')) return false
      return isExempt || (has(moduleKey, 'view') && has(moduleKey, action))
    }

    return {
      canViewModule,
      canCreate: canDo('create'),
      canEdit: canDo('edit'),
      canChangeStatus: canDo('change_status'),
      canApprove: canDo('approve'),
      canDelete: canDo('delete'),
      // 'cliente' es exento para su portal, pero no corrige lecturas.
      canCorregirLecturas: role !== 'cliente'
        && (isExempt || (has('tabla', 'view') && (perms?.has(PERMISO_CORREGIR_LECTURAS) ?? false))),
    }
  }, [session?.role, session?.permissions, session?.servicio_rentas])
}
