// Pantalla del portal cuando la cuenta no tiene unidades ni contadores activos.
//
// Llegan aquí dos tipos de personas: el cliente de agua que aún no tiene un
// contador asignado y el ex-residente de un condominio (inquilino o familiar
// a quien el propietario quitó el acceso, o cuya renta terminó). A este último
// `portal_quitar_inquilino` le borra la fila de `unidad_residentes`, así que no
// queda nada que lo distinga y la sesión lo manda al portal de Agua por
// respaldo. Por eso el texto no da por hecho una «empresa de servicios de
// agua»: explica que el acceso de inquilinos y familiares termina y, cuando la
// cuenta está ligada a una sola empresa, la nombra para que sepa a quién
// acudir.
import type { UserSession } from '../../../types'
import type { CompanyInfo } from './ctx'
import { EliminarCuenta } from '../../perfil/EliminarCuenta'

interface Props {
  currentUser: UserSession
  companies: CompanyInfo[]
  onLogout: () => void
}

export function SinServicios({ currentUser, companies, onLogout }: Props) {
  const nombres = [...new Set(companies.map(c => c.nombre?.trim()).filter(Boolean))]
  const contacto = nombres.length === 1
    ? nombres[0]
    : 'la administración de su condominio o con su empresa de servicios'

  return (
    <div style={{
      minHeight: '100vh',
      background: 'linear-gradient(135deg, var(--at-primary) 0%, var(--at-accent-2) 50%, var(--at-accent-2) 100%)',
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      padding: '24px',
    }}>
      <div style={{
        background: 'var(--at-surface)', borderRadius: '24px', padding: '48px 40px',
        maxWidth: '480px', width: '100%', textAlign: 'center',
        boxShadow: '0 24px 64px rgba(0,0,0,0.16)',
      }}>
        <div aria-hidden="true" style={{ fontSize: '56px', marginBottom: '20px' }}>🏠</div>
        <h2 style={{ margin: '0 0 12px', fontSize: '22px', fontWeight: 700, color: 'var(--at-ink)' }}>
          Sin servicios activos
        </h2>
        <p style={{ margin: '0 0 16px', fontSize: '15px', color: 'var(--at-ink-2)', lineHeight: 1.6 }}>
          Por el momento su cuenta no tiene unidades ni contadores activos vinculados.
        </p>
        <p style={{ margin: '0 0 12px', fontSize: '13.5px', color: 'var(--at-ink-3)', lineHeight: 1.6 }}>
          Si era inquilino o familiar en una unidad, su acceso termina cuando el propietario lo retira
          o cuando finaliza la renta.
        </p>
        <p style={{ margin: '0 0 32px', fontSize: '13.5px', color: 'var(--at-ink-3)', lineHeight: 1.6 }}>
          Si cree que esto es un error, comuníquese con {contacto}.
        </p>
        <div style={{
          background: 'var(--at-chip)', borderRadius: '12px', padding: '16px',
          fontSize: '13px', color: 'var(--at-ink-3)', marginBottom: '28px',
        }}>
          <strong style={{ color: 'var(--at-ink-2)' }}>Sesión activa:</strong> {currentUser.name}
          <br />{currentUser.email}
        </div>
        <button
          onClick={onLogout}
          style={{
            padding: '12px 32px', background: 'linear-gradient(135deg, var(--at-cta), var(--at-cta-2))',
            color: 'white', border: 'none', borderRadius: '12px',
            fontSize: '14px', fontWeight: 600, cursor: 'pointer',
            boxShadow: '0 4px 14px rgba(27, 59, 54,0.35)',
          }}
        >
          Cerrar sesión
        </button>
        {/* App Store 5.1.1 v / Google Play «Account deletion»: también sin servicios se puede borrar la cuenta. */}
        <div style={{ marginTop: '18px' }}>
          <EliminarCuenta currentUser={currentUser} variant="enlace" />
        </div>
      </div>
    </div>
  )
}
