// Componentes auxiliares del shell de la app (P1 #4, extraídos de App.tsx con
// el JSX intacto): splash de auth, barra de presencia y portal dual de cliente.
import { useState } from 'react'
import type { AppSection, UserSession } from '../../types'
import { BrandLogo } from '../shared/BrandLogo'
import { PresenceIndicator } from '../shared/PresenceIndicator'
import { useSession } from '../shared/SessionContext'
import { usePresence } from '../../hooks/usePresence'
import { CondominiosClientPortal, CustomerPortal, StrClientPortal } from './lazySections'
import type { ModuloPortal } from '../../lib/portalServicios'

// Splash compartido entre el initial-load y los Suspense fallbacks de las
// pantallas de auth lazy. Mismo visual que cuando `loading=true` del useAuth.
export function AuthSplash() {
  return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'linear-gradient(135deg, var(--at-primary-hover) 0%, var(--at-primary) 55%, var(--at-primary-2) 100%)' }}>
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '18px' }}>
        <div style={{ filter: 'drop-shadow(0 10px 24px rgba(0,0,0,0.35))' }}>
          <BrandLogo size={64} />
        </div>
        <div style={{
          width: '40px', height: '40px',
          border: '3px solid rgba(255,255,255,0.25)',
          borderTop: '3px solid white',
          borderRadius: '50%',
          animation: 'spin 0.8s linear infinite',
        }} />
      </div>
    </div>
  )
}

// F4.4.2: muestra avatares de otros usuarios de la misma company viendo la
// misma seccion. Se monta justo bajo el Topbar. Si no hay nadie mas, se
// auto-oculta. Se inyecta el hook aqui (y no en App directo) para evitar
// re-renders del arbol grande cuando llegan eventos Realtime cada 30s.
export function PresenceBar({ activeSection }: { activeSection: AppSection }) {
  const currentUser = useSession()
  const { others } = usePresence({
    companyId: currentUser.company_id ?? null,
    userId: currentUser.user_id,
    section: activeSection,
  })
  if (others.length === 0) return null
  return (
    <div style={{
      padding: '6px 16px',
      borderBottom: '1px solid var(--at-line)',
      background: 'var(--at-surface-2)',
      display: 'flex', alignItems: 'center', gap: '10px',
    }}>
      <span style={{ fontSize: '11px', color: 'var(--at-ink-3)', fontWeight: 600 }}>
        Activos aquí:
      </span>
      <PresenceIndicator others={others} />
    </div>
  )
}

// Selector superior del portal del residente cuando tiene más de un módulo:
// Condominios, Agua y —si alguna unidad suya está en renta de corto plazo y él
// puede ver su estado— STR (ver lib/portalServicios.modulosDelCliente).
const MODULO_BOTON: Record<ModuloPortal, { label: string; fondo: string }> = {
  condominios: { label: '🏢 Condominios', fondo: 'linear-gradient(135deg, var(--at-accent), var(--at-accent))' },
  agua:        { label: '💧 Agua',        fondo: 'linear-gradient(135deg, var(--at-cta), var(--at-cta-2))' },
  str:         { label: '🏨 STR',         fondo: 'linear-gradient(135deg, var(--at-cta), var(--at-cta-hover))' },
}

export function DualServicePortal({ currentUser, onLogout, modulos = ['condominios', 'agua'] }: {
  currentUser: UserSession
  onLogout: () => void
  modulos?: readonly ModuloPortal[]
}) {
  const [activeService, setActiveService] = useState<ModuloPortal>(modulos[0] ?? 'condominios')
  const activo = modulos.includes(activeService) ? activeService : modulos[0] ?? 'condominios'
  return (
    <div>
      {/* portal-service-switch: la clase la usa index.css para reservar el
          safe-area superior de iOS — ver el bloque ≤767px. Sin eso los
          chips quedan debajo del reloj y la batería, y no se pueden tocar. */}
      <div className="portal-service-switch" role="tablist" aria-label="Servicios del portal" style={{
        position: 'sticky', top: 0, zIndex: 200,
        background: 'var(--at-surface)',
        borderBottom: '2px solid var(--at-line)',
        display: 'flex', justifyContent: 'center', gap: '6px', flexWrap: 'wrap',
        padding: '8px 16px',
        boxShadow: '0 2px 8px rgba(0,0,0,0.08)',
      }}>
        {modulos.map(m => (
          <button
            key={m}
            role="tab"
            aria-selected={activo === m}
            onClick={() => setActiveService(m)}
            style={{
              padding: '7px 22px', borderRadius: '20px', border: 'none',
              background: activo === m ? MODULO_BOTON[m].fondo : 'var(--at-chip)',
              color: activo === m ? 'white' : 'var(--at-ink-3)',
              fontWeight: 600, fontSize: '13px', cursor: 'pointer',
              transition: 'all 0.18s',
            }}
          >{MODULO_BOTON[m].label}</button>
        ))}
      </div>
      {activo === 'condominios'
        ? <CondominiosClientPortal currentUser={currentUser} onLogout={onLogout} />
        : activo === 'str'
          ? <StrClientPortal currentUser={currentUser} onLogout={onLogout} />
          : <CustomerPortal currentUser={currentUser} onLogout={onLogout} />
      }
    </div>
  )
}
