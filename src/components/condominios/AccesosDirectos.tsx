import { useEffect, useMemo, useState, type CSSProperties } from 'react'
import type { UserSession } from '../../types'
import { canViewCondominiosTabByPermission } from '../../lib/permissions'
import { claveUsoCondominios, leerUso, ordenarPorUso, puntajeActual, usoIgual } from '../../lib/usoSecciones'
import { sincronizarUsoCondominios } from '../../domain/preferencias/usoSecciones'
import { SECTIONS, condoTabPath, type SectionKey } from './sections'
import { SECTION_ICONS } from './sectionIcons'
import { TAB_BY_ID, type CondominioTab } from './tabRegistry'

// Accesos directos del panel de Condominios.
//
//   1. "Lo que más usas": las pantallas a las que el usuario tiene permiso,
//      ordenadas por frecuencia de uso (lib/usoSecciones). Quien todavía no
//      tiene historial ve PREDETERMINADAS, las de registro diario.
//   2. "Todas las secciones": las 11 secciones del módulo. Encendida si el
//      usuario puede ver al menos una pantalla de ella; apagada si no. Al
//      abrir una sección encendida se listan sus pantallas permitidas.
//
// El permiso es el mismo que usa el sidebar y el propio módulo
// (condominios.tab.<id>), así que un botón encendido nunca lleva a "Acceso
// denegado" y uno apagado nunca esconde algo que el sidebar sí muestra.

interface Props {
  currentUser: UserSession
  onNavigatePath: (path: string) => void
  /** Cuántas pantallas mostrar en "Lo que más usas". */
  maxFrecuentes?: number
}

// Orden inicial, antes de que haya historial: lo que se registra a diario.
const PREDETERMINADAS: string[] = [
  'visitantes', 'cuotas', 'mantenimiento', 'paqueteria',
  'amenidades', 'comunicados', 'reclamos', 'kanban_tickets',
]

const tituloStyle: CSSProperties = {
  fontSize: '13px', fontWeight: 700, color: 'var(--at-ink-3)', margin: 0,
  textTransform: 'uppercase', letterSpacing: '0.08em',
}
const gridStyle: CSSProperties = {
  display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(140px, 1fr))', gap: '12px',
}

export function AccesosDirectos({ currentUser, onNavigatePath, maxFrecuentes = 8 }: Props) {
  const [abierta, setAbierta] = useState<SectionKey | null>(null)

  // El orden parte de lo guardado en este dispositivo (inmediato, sin red) y
  // se ajusta UNA vez si la cuenta trae historial de otro dispositivo. No se
  // relee después: el orden no debe saltar mientras se mira el panel. Las
  // visitas se registran en CondominiosSection, que es otra ruta, así que al
  // volver aquí el componente monta de nuevo.
  const userId = currentUser.user_id
  const [{ uso, ahora }, setEstado] = useState(() => ({
    uso: leerUso(claveUsoCondominios(userId)),
    ahora: Date.now(),
  }))
  useEffect(() => {
    let vigente = true
    void sincronizarUsoCondominios(userId).then(fusion => {
      if (!vigente || !fusion) return
      setEstado(prev => (usoIgual(prev.uso, fusion) ? prev : { uso: fusion, ahora: Date.now() }))
    })
    return () => { vigente = false }
  }, [userId])

  const secciones = useMemo(() => {
    const lista = SECTIONS.map(sec => {
      const tabs = sec.tabs.filter(t =>
        TAB_BY_ID[t as CondominioTab] && canViewCondominiosTabByPermission(currentUser, t))
      return {
        id: sec.id, label: sec.label,
        tabs: ordenarPorUso(tabs, uso, ahora),
        puntaje: tabs.reduce((s, t) => s + puntajeActual(uso[t], ahora), 0),
      }
    })
    // Encendidas primero y, entre ellas, la más usada adelante. El sort es
    // estable: sin historial queda el orden del sidebar.
    return lista.sort((a, b) =>
      (Number(b.tabs.length > 0) - Number(a.tabs.length > 0)) || (b.puntaje - a.puntaje))
  }, [currentUser, uso, ahora])

  const frecuentes = useMemo(() => {
    const permitidas = secciones.flatMap(s => s.tabs)
    const set = new Set(permitidas)
    const base = [
      ...PREDETERMINADAS.filter(t => set.has(t)),
      ...SECTIONS.flatMap(s => s.tabs).filter(t => set.has(t) && !PREDETERMINADAS.includes(t)),
    ]
    return ordenarPorUso(base, uso, ahora).slice(0, maxFrecuentes)
  }, [secciones, uso, ahora, maxFrecuentes])

  const hayHistorial = frecuentes.some(t => puntajeActual(uso[t], ahora) > 0)
  const seccionAbierta = secciones.find(s => s.id === abierta && s.tabs.length > 0)
  const seccionDe = (tab: string) => SECTIONS.find(s => s.tabs.includes(tab))?.label ?? ''

  if (secciones.every(s => s.tabs.length === 0)) {
    return (
      <div style={{ marginBottom: '32px', padding: '16px', borderRadius: '12px', border: '1px dashed var(--at-line)', color: 'var(--at-ink-3)', fontSize: '14px' }}>
        Tu usuario todavía no tiene pantallas de Condominios asignadas. Pide a un administrador que te dé acceso.
      </div>
    )
  }

  return (
    <div style={{ marginBottom: '32px' }}>
      {/* ── 1. Lo que más usas ─────────────────────────────────────────── */}
      <div style={{ display: 'flex', alignItems: 'baseline', gap: '4px 12px', flexWrap: 'wrap', marginBottom: '12px' }}>
        <h3 style={tituloStyle}>Acceso Rápido</h3>
        <span style={{ fontSize: '12px', color: 'var(--at-ink-3)' }}>
          {hayHistorial ? 'Ordenado según lo que más usas' : 'Se irá ordenando según lo que más uses'}
        </span>
      </div>
      <div style={{ ...gridStyle, marginBottom: '28px' }} data-testid="accesos-frecuentes">
        {frecuentes.map(tab => {
          const def = TAB_BY_ID[tab as CondominioTab]
          return (
            <button
              key={tab}
              type="button"
              className="at-acceso"
              onClick={() => onNavigatePath(condoTabPath(tab))}
              style={{ padding: '16px 12px', background: 'var(--at-surface)', border: '1px solid var(--at-line)', borderRadius: '12px', cursor: 'pointer', textAlign: 'center', minHeight: '104px', minWidth: 0 }}
            >
              <div style={{ fontSize: '28px', marginBottom: '6px' }} aria-hidden="true">{def.icon}</div>
              <div style={{ fontSize: '13px', fontWeight: 600, color: 'var(--at-ink)', overflowWrap: 'anywhere' }}>{def.label}</div>
              <div style={{ fontSize: '11px', color: 'var(--at-ink-3)', marginTop: '2px' }}>{seccionDe(tab)}</div>
            </button>
          )
        })}
      </div>

      {/* ── 2. Todas las secciones ─────────────────────────────────────── */}
      <h3 style={{ ...tituloStyle, marginBottom: '12px' }}>Todas las secciones</h3>
      {/* 160px y no 140: con el ícono al lado, "Operaciones" y "Comunicación" se partían a media palabra. */}
      <div style={{ ...gridStyle, gridTemplateColumns: 'repeat(auto-fill, minmax(160px, 1fr))' }} data-testid="accesos-secciones">
        {secciones.map(sec => {
          const encendida = sec.tabs.length > 0
          const activa = abierta === sec.id
          return (
            <button
              key={sec.id}
              type="button"
              className={encendida ? 'at-acceso' : undefined}
              disabled={!encendida}
              aria-expanded={encendida ? activa : undefined}
              title={encendida ? undefined : 'Tu rol no tiene acceso a esta sección'}
              onClick={() => setAbierta(activa ? null : sec.id)}
              style={{
                display: 'flex', alignItems: 'center', gap: '10px',
                padding: '10px 12px', minHeight: '56px', minWidth: 0, borderRadius: '12px', textAlign: 'left',
                border: `1px solid ${activa ? 'var(--at-primary)' : 'var(--at-line)'}`,
                background: encendida ? 'var(--at-surface)' : 'transparent',
                color: encendida ? 'var(--at-ink)' : 'var(--at-ink-3)',
                opacity: encendida ? 1 : 0.55,
                cursor: encendida ? 'pointer' : 'not-allowed',
              }}
            >
              <span aria-hidden="true" style={{
                display: 'grid', placeItems: 'center', width: '32px', height: '32px', borderRadius: '8px', flexShrink: 0,
                background: encendida ? 'var(--at-primary)' : 'var(--at-line)',
                color: encendida ? 'white' : 'var(--at-ink-3)',
              }}>
                {SECTION_ICONS[sec.id]}
              </span>
              <span style={{ minWidth: 0 }}>
                <span style={{ display: 'block', fontSize: '13px', fontWeight: 600, overflowWrap: 'anywhere' }}>{sec.label}</span>
                <span style={{ display: 'block', fontSize: '11px', color: 'var(--at-ink-3)' }}>
                  {encendida ? `${sec.tabs.length} ${sec.tabs.length === 1 ? 'pantalla' : 'pantallas'}` : 'Sin acceso'}
                </span>
              </span>
            </button>
          )
        })}
      </div>

      {seccionAbierta && (
        <div
          role="region"
          aria-label={`Pantallas de ${seccionAbierta.label}`}
          style={{ marginTop: '12px', padding: '14px', borderRadius: '12px', border: '1px solid var(--at-line)', background: 'var(--at-surface)' }}
        >
          <div style={{ fontSize: '12px', fontWeight: 700, color: 'var(--at-ink-2)', marginBottom: '10px' }}>{seccionAbierta.label}</div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
            {seccionAbierta.tabs.map(tab => {
              const def = TAB_BY_ID[tab as CondominioTab]
              return (
                <button
                  key={tab}
                  type="button"
                  className="at-acceso"
                  onClick={() => onNavigatePath(condoTabPath(tab))}
                  style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', padding: '8px 12px', minHeight: '40px', borderRadius: '999px', border: '1px solid var(--at-line)', background: 'var(--at-surface-2)', color: 'var(--at-ink)', fontSize: '13px', fontWeight: 500, cursor: 'pointer' }}
                >
                  <span aria-hidden="true">{def.icon}</span>{def.label}
                </button>
              )
            })}
          </div>
        </div>
      )}
    </div>
  )
}
