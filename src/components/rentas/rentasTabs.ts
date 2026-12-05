// Pestañas de Manejo de Rentas. Cada una es una ruta propia (`/rentas/<tab>`)
// y un módulo con su permiso; el Panel vive en `/rentas`.
import type { AppSection } from '../../types'

export type RentasTab = 'panel' | 'propiedades' | 'reservas' | 'calendario' | 'contratos' | 'inventario' | 'finanzas' | 'comisiones' | 'cargos'

export const RENTAS_TABS: readonly { id: RentasTab; label: string; icon: string; modulo: AppSection }[] = [
  { id: 'panel',       label: 'Panel',       icon: '📊', modulo: 'rentas_panel' },
  { id: 'propiedades', label: 'Propiedades', icon: '🏘️', modulo: 'rentas_propiedades' },
  { id: 'reservas',    label: 'Reservas',    icon: '📅', modulo: 'rentas_reservas' },
  // Las mismas reservas en una rejilla propiedad × día: con los permisos de Reservas.
  { id: 'calendario',  label: 'Calendario',  icon: '🗓️', modulo: 'rentas_reservas' },
  { id: 'contratos',   label: 'Contratos',   icon: '📝', modulo: 'rentas_contratos' },
  { id: 'inventario',  label: 'Inventario',  icon: '🛋️', modulo: 'rentas_inventario' },
  { id: 'finanzas',    label: 'Finanzas',    icon: '💵', modulo: 'rentas_finanzas' },
  // Notas de cobro al propietario: mismos permisos que Finanzas.
  { id: 'comisiones',  label: 'Comisiones',  icon: '🧾', modulo: 'rentas_finanzas' },
  // Adicionales por cobrar y reclamos de las reservas: con los permisos de Reservas.
  { id: 'cargos',      label: 'Adicionales y reclamos', icon: '📌', modulo: 'rentas_reservas' },
]

export function rentasTabToPath(tab: RentasTab): string {
  return tab === 'panel' ? '/rentas' : `/rentas/${tab}`
}
