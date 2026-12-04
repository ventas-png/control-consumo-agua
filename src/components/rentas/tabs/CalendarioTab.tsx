import { useMemo, useState, type CSSProperties, type ReactNode } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import type { EstadoReservaRenta, LiquidacionRenta, PropiedadRenta, Proyecto, ReservaUnificada } from '../../../types'
import { ESTADO_RESERVA_LABEL, ESTADOS_RESERVA, PLATAFORMA_LABEL, gruposDePropiedades, mesesDeReservas, noches } from '../../../domain/rentas/logica'
import {
  carriles, diasDeVentana, mesesDeVentana, moverDias, resumenVentana, tramoEnVentana, type TramoEstancia,
} from '../../../domain/rentas/calendario'
import { monedaDeReserva } from '../../../domain/rentas/finanzas'
import { etiquetaPais } from '../../../domain/shared/paises'
import { formatCurrency, formatFechaCalendario } from '../../../lib/format'
import { MESES, diaISOSemana, moverMes } from '../../../lib/calendario'
import { Button } from '../../shared/Button'
import { EditModal } from '../../shared/EditModal'
import { EmptyState } from '../../shared/EmptyState'
import { FilterChips } from '../../shared/FilterChips'
import { StatusBadge } from '../../shared/StatusBadge'
import { tint } from '../../shared/statusTone'
import { OpcionesPropiedad } from '../OpcionesPropiedad'
import { TONO_RESERVA, barraFiltros, campo, encabezadoTab, tenue } from '../ui'

interface Props {
  propiedades: PropiedadRenta[]
  reservas: ReservaUnificada[]
  proyectos: Proyecto[]
  /** Para la moneda del total de cada reserva. */
  liquidaciones: Map<string, LiquidacionRenta>
  hoy: string
  cargando?: boolean
}

type Vista = '14' | '31' | '61'
/** Días a la vista, ancho mínimo de un día (px) y cuánto avanzan las flechas. */
const VISTAS: Record<Vista, { label: string; dias: number; minDia: number; paso: number }> = {
  '14': { label: '2 semanas', dias: 14, minDia: 60, paso: 7 },
  '31': { label: 'Mes', dias: 31, minDia: 38, paso: 14 },
  '61': { label: '2 meses', dias: 61, minDia: 24, paso: 30 },
}
/** «Todos los condominios», un proyecto, o las propiedades sin proyecto. */
const INDEPENDIENTES = '__independientes'
/** La columna de las propiedades: se estrecha en el teléfono. */
const COL_NOMBRE = 'clamp(118px, 26vw, 230px)'
const ALTO_CARRIL = 42
const LETRA_DIA = ['L', 'M', 'M', 'J', 'V', 'S', 'D'] as const

/** Colores de la barra por estado: las vigentes resaltan, las pasadas se apagan. */
const BARRA: Record<EstadoReservaRenta, CSSProperties> = {
  en_curso:   { background: 'var(--at-primary)', color: 'var(--at-on-status)', border: '1px solid var(--at-primary)' },
  confirmada: { background: 'var(--at-info)', color: 'var(--at-on-status)', border: '1px solid var(--at-info)' },
  completada: { background: 'var(--at-chip)', color: 'var(--at-ink-2)', border: '1px solid var(--at-line-strong)' },
  cancelada:  { background: 'var(--at-danger-tint)', color: 'var(--at-danger-strong)', border: '1px dashed var(--at-danger-border)', textDecoration: 'line-through' },
}
/** Rayado de los días en que la propiedad no se puede rentar (en mantenimiento). */
const RAYADO = 'repeating-linear-gradient(135deg, transparent 0 7px, var(--at-line-strong) 7px 8px)'

/** «Diciembre 2026» para un AAAA-MM. */
function etiquetaMes(mes: string): string {
  const [y, m] = mes.split('-').map(Number)
  return MESES[m - 1] ? `${MESES[m - 1]} ${y}` : mes
}

/** «Dic» para un AAAA-MM (encabezado de un mes del que se ven pocos días). */
const mesCorto = (mes: string) => etiquetaMes(mes).slice(0, 3)

const fechaCorta = (f: string) => formatFechaCalendario(f, { day: 'numeric', month: 'short' })

interface Fila {
  propiedad: PropiedadRenta
  barras: { reserva: ReservaUnificada; tramo: TramoEstancia; carril: number }[]
  carriles: number
}

/**
 * Calendario de reservas de toda la cartera de corto plazo: una fila por
 * propiedad (agrupadas por condominio) y una barra por estancia, como el
 * multicalendario de las plataformas. Se filtra por condominio o por
 * propiedad; tocar una barra abre el detalle de la reserva.
 */
export default function CalendarioTab({ propiedades, reservas, proyectos, liquidaciones, hoy, cargando }: Props) {
  const navigate = useNavigate()
  const [vista, setVista] = useState<Vista>('31')
  const [inicio, setInicio] = useState(() => moverDias(hoy, -2))
  const [proyectoFiltro, setProyectoFiltro] = useState('')
  const [propiedadFiltro, setPropiedadFiltro] = useState('')
  const [verCanceladas, setVerCanceladas] = useState(false)
  const [detalle, setDetalle] = useState<ReservaUnificada | null>(null)

  const { dias: n, minDia, paso } = VISTAS[vista]
  const dias = useMemo(() => diasDeVentana(inicio, n), [inicio, n])
  const meses = useMemo(() => mesesDeVentana(dias), [dias])
  const fin = dias[dias.length - 1] ?? inicio

  const nombreProyecto = useMemo(() => new Map(proyectos.map(p => [p.id, p.nombre])), [proyectos])
  const deCortoPlazo = useMemo(() => propiedades.filter(p => p.tipo_renta === 'corto_plazo'), [propiedades])
  const propiedadPorId = useMemo(() => new Map(propiedades.map(p => [p.id, p])), [propiedades])

  // Condominios que tienen alguna propiedad de corto plazo (y las independientes, si hay).
  const opcionesProyecto = useMemo(() => {
    const ids = new Set(deCortoPlazo.map(p => p.project_id))
    const conProyecto = proyectos.filter(p => ids.has(p.id)).sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'))
    return { conProyecto, hayIndependientes: ids.has(null) }
  }, [deCortoPlazo, proyectos])

  const enProyecto = useMemo(() => deCortoPlazo.filter(p =>
    proyectoFiltro === '' || (proyectoFiltro === INDEPENDIENTES ? p.project_id === null : p.project_id === proyectoFiltro)),
  [deCortoPlazo, proyectoFiltro])

  // Reservas de cada propiedad que se ven en la ventana.
  const porPropiedad = useMemo(() => {
    const m = new Map<string, { reserva: ReservaUnificada; tramo: TramoEstancia }[]>()
    for (const r of reservas) {
      if (r.estado === 'cancelada' && !verCanceladas) continue
      const tramo = tramoEnVentana(r, inicio, n)
      if (!tramo) continue
      const lista = m.get(r.propiedad_id) ?? []
      lista.push({ reserva: r, tramo })
      m.set(r.propiedad_id, lista)
    }
    return m
  }, [reservas, verCanceladas, inicio, n])

  // Las inactivas no se rentan: sólo salen si tienen algo en la ventana.
  const visibles = useMemo(() => enProyecto.filter(p =>
    (propiedadFiltro === '' || p.id === propiedadFiltro) && (p.estado !== 'inactiva' || porPropiedad.has(p.id))),
  [enProyecto, propiedadFiltro, porPropiedad])

  const grupos = useMemo(() => gruposDePropiedades(visibles, nombreProyecto).map(g => ({
    ...g,
    filas: g.propiedades.map((p): Fila => {
      const lista = porPropiedad.get(p.id) ?? []
      const { carril, total } = carriles(lista.map(x => x.tramo))
      return { propiedad: p, barras: lista.map((x, i) => ({ ...x, carril: carril[i] })), carriles: total }
    }),
  })), [visibles, nombreProyecto, porPropiedad])

  const resumen = useMemo(
    () => resumenVentana(visibles.map(p => p.id), reservas, inicio, n, hoy),
    [visibles, reservas, inicio, n, hoy])

  // Para saltar a un mes: de un año atrás a uno adelante, más los que tengan reservas.
  const opcionesMes = useMemo(() => {
    const [y, m] = hoy.split('-').map(Number)
    const set = new Set(mesesDeReservas(reservas))
    for (let d = -12; d <= 12; d++) {
      const x = moverMes(y, m - 1, d)
      set.add(`${x.year}-${String(x.month + 1).padStart(2, '0')}`)
    }
    set.add(inicio.slice(0, 7))
    return [...set].sort()
  }, [reservas, hoy, inicio])

  const plantilla: CSSProperties = {
    display: 'grid',
    gridTemplateColumns: `${COL_NOMBRE} repeat(${2 * n}, minmax(${minDia / 2}px, 1fr))`,
    minWidth: `calc(${COL_NOMBRE} + ${n * minDia}px)`,
  }
  const celdaNombre: CSSProperties = {
    gridColumn: 1, gridRow: '1 / -1', position: 'sticky', left: 0, zIndex: 2,
    background: 'var(--at-surface)', borderRight: '1px solid var(--at-line-strong)',
    padding: '0.4rem 0.6rem', display: 'flex', flexDirection: 'column', justifyContent: 'center', minWidth: 0,
  }
  const columnaDia = (i: number) => `${2 + 2 * i} / span 2`

  const irAReservas = (r: ReservaUnificada) => {
    const qs = new URLSearchParams({ propiedad: r.propiedad_id, mes: r.fecha_entrada.slice(0, 7) })
    navigate(`/rentas/reservas?${qs.toString()}`)
  }

  const conProyectoElegido = proyectoFiltro === '' ? deCortoPlazo : enProyecto

  return (
    <div>
      <div style={encabezadoTab}>
        <h2 style={{ margin: 0 }}>Calendario de reservas</h2>
      </div>

      <div style={barraFiltros}>
        <div style={{ display: 'flex', gap: '0.35rem', alignItems: 'center' }}>
          <Button size="sm" variant="secondary" onClick={() => setInicio(moverDias(inicio, -paso))} aria-label={`Retroceder ${paso} días`}>‹</Button>
          <Button size="sm" variant="secondary" onClick={() => setInicio(moverDias(hoy, -2))}>Hoy</Button>
          <Button size="sm" variant="secondary" onClick={() => setInicio(moverDias(inicio, paso))} aria-label={`Avanzar ${paso} días`}>›</Button>
        </div>
        <select value={inicio.slice(0, 7)} onChange={e => setInicio(`${e.target.value}-01`)} aria-label="Ir al mes"
          style={{ ...campo, maxWidth: '190px' }}>
          {opcionesMes.map(m => <option key={m} value={m}>{etiquetaMes(m)}</option>)}
        </select>
        <FilterChips<Vista>
          ariaLabel="Días a la vista"
          value={vista} onChange={setVista}
          options={(Object.keys(VISTAS) as Vista[]).map(v => ({ value: v, label: VISTAS[v].label }))}
        />
      </div>

      <div style={barraFiltros}>
        {(opcionesProyecto.conProyecto.length + (opcionesProyecto.hayIndependientes ? 1 : 0)) > 1 && (
          <select value={proyectoFiltro} aria-label="Filtrar por condominio"
            onChange={e => { setProyectoFiltro(e.target.value); setPropiedadFiltro('') }}
            style={{ ...campo, maxWidth: '240px' }}>
            <option value="">Todos los condominios</option>
            {opcionesProyecto.conProyecto.map(p => <option key={p.id} value={p.id}>🏢 {p.nombre}</option>)}
            {opcionesProyecto.hayIndependientes && <option value={INDEPENDIENTES}>🏠 Independientes</option>}
          </select>
        )}
        <select value={propiedadFiltro} onChange={e => setPropiedadFiltro(e.target.value)} aria-label="Filtrar por propiedad"
          style={{ ...campo, maxWidth: '260px' }}>
          <option value="">Todas las propiedades</option>
          <OpcionesPropiedad propiedades={conProyectoElegido} proyectos={proyectos} />
        </select>
        <label style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', fontSize: '14px', cursor: 'pointer' }}>
          <input type="checkbox" checked={verCanceladas} onChange={e => setVerCanceladas(e.target.checked)} />
          Mostrar canceladas
        </label>
      </div>

      {deCortoPlazo.length === 0 ? (
        cargando ? <p style={tenue}>Cargando…</p> : (
          <EmptyState icon="🗓️" title="No hay propiedades de corto plazo"
            description="El calendario muestra las reservas de las propiedades de tipo «Corto plazo (STR)». Registra una en la pestaña Propiedades." />
        )
      ) : (
        <>
          <p style={{ ...tenue, fontSize: '13px', margin: '0 0 0.6rem' }} aria-live="polite">
            <strong style={{ color: 'var(--at-ink)' }}>{fechaCorta(inicio)} – {formatFechaCalendario(fin, { day: 'numeric', month: 'short', year: 'numeric' })}</strong>
            {' · '}{visibles.length} propiedad{visibles.length === 1 ? '' : 'es'}
            {resumen.ocupacionPct !== null && <> · Ocupación <strong style={{ color: 'var(--at-ink)' }}>{resumen.ocupacionPct}%</strong> ({resumen.nochesOcupadas} de {resumen.nochesPosibles} noches)</>}
            {' · '}{resumen.llegadas} llegada{resumen.llegadas === 1 ? '' : 's'} · {resumen.salidas} salida{resumen.salidas === 1 ? '' : 's'}
            {resumen.libresHoy !== null && <> · {resumen.libresHoy} libre{resumen.libresHoy === 1 ? '' : 's'} hoy</>}
          </p>

          {visibles.length === 0 ? (
            <p style={{ ...tenue, fontStyle: 'italic' }}>Ninguna propiedad coincide con el filtro.</p>
          ) : (
            <div role="region" aria-label="Calendario de reservas" tabIndex={0}
              style={{
                overflow: 'auto', maxHeight: '72vh', border: '1px solid var(--at-line)', borderRadius: '12px',
                background: 'var(--at-surface)', overscrollBehaviorX: 'contain',
              }}>
              {/* Encabezado: meses y días. Fijo arriba al desplazar. */}
              <div style={{ ...plantilla, gridTemplateRows: '26px 46px', position: 'sticky', top: 0, zIndex: 3, background: 'var(--at-surface)', borderBottom: '1px solid var(--at-line-strong)' }}>
                <div style={{ ...celdaNombre, zIndex: 4, fontSize: '13px', fontWeight: 700 }}>
                  {visibles.length} propiedad{visibles.length === 1 ? '' : 'es'}
                </div>
                {meses.map(m => (
                  <div key={m.mes} style={{
                    gridColumn: `${2 + 2 * m.desde} / span ${2 * m.dias}`, gridRow: 1, minWidth: 0,
                    borderLeft: m.desde > 0 ? '1px solid var(--at-line-strong)' : undefined,
                  }}>
                    {/* Fija junto a la columna de propiedades mientras se ve algún día del mes. */}
                    <span style={{ position: 'sticky', left: COL_NOMBRE, display: 'inline-block', maxWidth: '100%', padding: '4px 8px 0', fontSize: '13px', fontWeight: 700, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                      {m.dias * minDia >= 120 ? etiquetaMes(m.mes) : mesCorto(m.mes)}
                    </span>
                  </div>
                ))}
                {dias.map((d, i) => {
                  const esHoy = d === hoy
                  return (
                    <div key={d} style={{
                      gridColumn: columnaDia(i), gridRow: 2, display: 'flex', flexDirection: 'column', alignItems: 'center',
                      justifyContent: 'center', gap: '1px', fontSize: '12px', color: d < hoy ? 'var(--at-ink-3)' : 'var(--at-ink-2)',
                    }}>
                      <span aria-hidden="true">{LETRA_DIA[diaISOSemana(d) - 1]}</span>
                      <span style={{
                        fontWeight: 700, fontVariantNumeric: 'tabular-nums', minWidth: '24px', height: '24px', lineHeight: '24px',
                        textAlign: 'center', borderRadius: '999px',
                        ...(esHoy ? { background: 'var(--at-primary)', color: 'var(--at-on-status)' } : { color: 'var(--at-ink)' }),
                      }} title={esHoy ? 'Hoy' : undefined}>
                        {Number(d.slice(8, 10))}
                      </span>
                    </div>
                  )
                })}
              </div>

              {grupos.map(g => (
                <div key={g.projectId ?? 'independientes'}>
                  {grupos.length > 1 && (
                    <div style={{ minWidth: plantilla.minWidth, background: 'var(--at-surface-2)', borderBottom: '1px solid var(--at-line)' }}>
                      <span style={{ position: 'sticky', left: 0, display: 'inline-block', padding: '0.35rem 0.6rem', fontSize: '12px', fontWeight: 700, color: 'var(--at-ink-2)' }}>
                        {g.projectId === null ? '🏠' : '🏢'} {g.etiqueta} · {g.filas.length}
                      </span>
                    </div>
                  )}
                  {g.filas.map(f => {
                    const p = f.propiedad
                    const enMantenimiento = p.estado === 'mantenimiento'
                    // Con el encabezado del grupo a la vista, repetir el condominio en cada fila sobra.
                    const segunda = p.codigo || (grupos.length > 1 ? null : p.project_id ? nombreProyecto.get(p.project_id) : 'Independiente')
                    return (
                      <div key={p.id} role="group"
                        aria-label={`${p.nombre}: ${f.barras.length} reserva${f.barras.length === 1 ? '' : 's'} en el periodo`}
                        style={{ ...plantilla, gridTemplateRows: `repeat(${f.carriles}, ${ALTO_CARRIL}px)`, borderBottom: '1px solid var(--at-line)' }}>
                        <div style={celdaNombre}>
                          <span style={{ fontWeight: 600, fontSize: '13px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }} title={p.nombre}>
                            {p.nombre}
                          </span>
                          {(enMantenimiento || p.estado === 'inactiva' || segunda) && (
                            <span style={{ ...tenue, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                              {enMantenimiento ? <span style={{ color: 'var(--at-warning-strong)' }}>En mantenimiento</span>
                                : p.estado === 'inactiva' ? 'Inactiva' : segunda}
                            </span>
                          )}
                        </div>
                        {dias.map((d, i) => (
                          <div key={d} aria-hidden="true" style={{
                            gridColumn: columnaDia(i), gridRow: '1 / -1', borderLeft: '1px solid var(--at-line)',
                            background: enMantenimiento && d >= hoy ? RAYADO
                              : d === hoy ? tint('var(--at-primary)', 9)
                              : d < hoy ? 'var(--at-surface-2)' : undefined,
                          }} />
                        ))}
                        {f.barras.map(({ reserva: r, tramo: t, carril }) => {
                          const diasVisibles = (t.hasta - t.desde) / 2
                          const conMonto = r.monto_total !== null && diasVisibles * minDia >= 170
                          const monto = r.monto_total === null ? '' : formatCurrency(r.monto_total, monedaDeReserva(r, liquidaciones))
                          const nN = noches(r.fecha_entrada, r.fecha_salida)
                          const resumenBarra = `${r.huesped_nombre} · ${fechaCorta(r.fecha_entrada)} → ${fechaCorta(r.fecha_salida)} (${nN} noche${nN === 1 ? '' : 's'}) · ${PLATAFORMA_LABEL[r.plataforma]} · ${ESTADO_RESERVA_LABEL[r.estado]}${monto ? ` · ${monto}` : ''}`
                          return (
                            <button key={`${r.origen}-${r.id}`} type="button" onClick={() => setDetalle(r)}
                              title={resumenBarra} aria-label={`Ver la reserva: ${resumenBarra}`}
                              style={{
                                ...BARRA[r.estado],
                                gridColumn: `${2 + t.desde} / ${2 + t.hasta}`, gridRow: carril + 1, zIndex: 1,
                                alignSelf: 'center', height: '30px', margin: '0 1px', minWidth: 0,
                                borderTopLeftRadius: t.cortaInicio ? 0 : '999px', borderBottomLeftRadius: t.cortaInicio ? 0 : '999px',
                                borderTopRightRadius: t.cortaFin ? 0 : '999px', borderBottomRightRadius: t.cortaFin ? 0 : '999px',
                                display: 'flex', alignItems: 'center', gap: '0.5rem', padding: '0 0.65rem',
                                font: 'inherit', fontSize: '12px', fontWeight: 600, cursor: 'pointer', overflow: 'hidden', textAlign: 'left',
                              }}>
                              <span style={{ flex: 1, minWidth: 0, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{r.huesped_nombre}</span>
                              {conMonto && <span style={{ flexShrink: 0, fontVariantNumeric: 'tabular-nums', opacity: 0.9 }}>{monto}</span>}
                            </button>
                          )
                        })}
                      </div>
                    )
                  })}
                </div>
              ))}
            </div>
          )}

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem 1rem', marginTop: '0.75rem', alignItems: 'center' }}>
            {ESTADOS_RESERVA.filter(e => e !== 'cancelada' || verCanceladas).map(e => (
              <span key={e} style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem', ...tenue }}>
                <span aria-hidden="true" style={{ ...BARRA[e], width: '22px', height: '12px', borderRadius: '999px', display: 'inline-block' }} />
                {ESTADO_RESERVA_LABEL[e]}
              </span>
            ))}
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem', ...tenue }}>
              <span aria-hidden="true" style={{ width: '22px', height: '12px', borderRadius: '3px', display: 'inline-block', background: RAYADO, border: '1px solid var(--at-line)' }} />
              En mantenimiento
            </span>
          </div>
          <p style={{ ...tenue, marginTop: '0.5rem' }}>
            Cada barra empieza la tarde del check-in y termina la mañana del check-out: una salida y una entrada el mismo día se ven seguidas.
          </p>
        </>
      )}

      {detalle && (
        <DetalleReserva
          r={detalle} propiedad={propiedadPorId.get(detalle.propiedad_id)} nombreProyecto={nombreProyecto}
          monto={detalle.monto_total === null ? null : formatCurrency(detalle.monto_total, monedaDeReserva(detalle, liquidaciones))}
          onCerrar={() => setDetalle(null)} onIrAReservas={() => irAReservas(detalle)}
        />
      )}
    </div>
  )
}

function DetalleReserva({ r, propiedad, nombreProyecto, monto, onCerrar, onIrAReservas }: {
  r: ReservaUnificada
  propiedad: PropiedadRenta | undefined
  nombreProyecto: ReadonlyMap<string, string>
  monto: string | null
  onCerrar: () => void
  onIrAReservas: () => void
}) {
  const n = noches(r.fecha_entrada, r.fecha_salida)
  const lugar = propiedad?.project_id ? `🏢 ${nombreProyecto.get(propiedad.project_id) ?? 'Condominio'}` : 'Independiente'
  const huespedes = [
    `${r.num_huespedes} huésped${r.num_huespedes === 1 ? '' : 'es'}`,
    r.num_ninos > 0 ? `${r.num_ninos} niño${r.num_ninos === 1 ? '' : 's'}` : null,
    r.num_bebes > 0 ? `${r.num_bebes} bebé${r.num_bebes === 1 ? '' : 's'}` : null,
    r.num_mascotas > 0 ? 'con mascota' : null,
  ].filter(Boolean).join(' · ')
  const hora = (h: string | null) => (h ? ` · ${h.slice(0, 5)}` : '')
  const filas: [string, ReactNode][] = [
    ['Propiedad', <>{propiedad?.nombre ?? 'Propiedad'} <span style={tenue}>({lugar})</span></>],
    ['Llegada', `${formatFechaCalendario(r.fecha_entrada, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })}${hora(r.hora_llegada_estimada)}`],
    ['Salida', `${formatFechaCalendario(r.fecha_salida, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })}${hora(r.hora_salida_estimada)}`],
    ['Noches', String(n)],
    ['Huéspedes', huespedes],
    ['Plataforma', `${PLATAFORMA_LABEL[r.plataforma]}${r.codigo_confirmacion ? ` · ${r.codigo_confirmacion}` : ''}`],
    ['Total', monto ?? '—'],
  ]
  if (r.huesped_pais || r.huesped_telefono) filas.push(['Contacto', [etiquetaPais(r.huesped_pais), r.huesped_telefono].filter(Boolean).join(' · ')])
  if (r.notas) filas.push(['Notas', r.notas])

  return (
    <EditModal title={r.huesped_nombre} subtitle={<StatusBadge tone={TONO_RESERVA[r.estado]}>{ESTADO_RESERVA_LABEL[r.estado]}</StatusBadge>}
      onClose={onCerrar} size="sm"
      footer={<>
        <Button variant="secondary" onClick={onCerrar}>Cerrar</Button>
        <Button onClick={onIrAReservas}>Ver en Reservas</Button>
      </>}>
      <dl style={{ display: 'grid', gridTemplateColumns: 'auto 1fr', gap: '0.5rem 1rem', margin: 0, fontSize: '14px' }}>
        {filas.map(([k, v]) => (
          <div key={k} style={{ display: 'contents' }}>
            <dt style={{ color: 'var(--at-ink-3)' }}>{k}</dt>
            <dd style={{ margin: 0 }}>{v}</dd>
          </div>
        ))}
      </dl>
      {r.origen === 'condominio' && (
        <p style={{ ...tenue, marginTop: '1rem' }}>
          🏢 Esta reserva es de una unidad de condominio: el check-in, los huéspedes y el housekeeping se llevan en{' '}
          <Link to="/condominios/str">Condominios › STR</Link>.
        </p>
      )}
    </EditModal>
  )
}
