import { useEffect, useMemo, useState } from 'react'
import type { Unidad, UserSession } from '../../types'
import { fetchPortalUnidadesResidente } from '../../domain/portal/queries'
import { fetchEstadoStrMes } from '../../domain/portal/estadoStr'
import { unidadConStr } from '../../lib/portalServicios'
import {
  calcularEstadoStr, mensajeErrorStr, mesesConsultables, monedasDelEstado,
  type EstadoStrPayload,
} from '../../lib/portalStr'
import { MONEDA_DEFECTO, mesDesplazado, nombreMes } from '../../domain/rentas/finanzas'
import { contenidoEstadoMensual } from '../rentas/finanzas/estadoMensualPdf'
import { hoyLocalISO } from '../../lib/format'
import { notify } from '../shared/Dialog'
import { BrandLogo } from '../shared/BrandLogo'
import { EliminarCuenta } from '../perfil/EliminarCuenta'

/**
 * Portal STR: el estado mensual de renta de corto plazo de las unidades del
 * propietario (o del familiar al que él se lo dio), el mismo que la
 * administradora genera en Manejo de Rentas › Finanzas y le envía en PDF.
 * Se entra por el selector superior «🏨 STR» (lib/portalServicios). Los datos
 * los entrega portal_str_estado_mes (20261231001900): una unidad, un mes, sin
 * datos de contacto de los huéspedes y sólo los gastos a cargo del propietario.
 */

type UnidadStr = Unidad & { rol?: string; servicio_str?: boolean }

const tarjeta: React.CSSProperties = {
  background: 'var(--at-surface)', border: '1px solid var(--at-line)', borderRadius: '14px',
  padding: '16px', minWidth: 0,
}
const tituloTarjeta: React.CSSProperties = { margin: '0 0 10px', fontSize: '14px', fontWeight: 700, color: 'var(--at-ink)' }
const filaDato: React.CSSProperties = {
  display: 'flex', justifyContent: 'space-between', gap: '10px', fontSize: '13px',
  padding: '5px 0', borderBottom: '1px dashed var(--at-line)', color: 'var(--at-ink-2)',
}
const botonHeader: React.CSSProperties = {
  padding: '7px 12px', borderRadius: '9px', fontSize: '13px', fontWeight: 600,
  border: '1.5px solid rgba(255,255,255,0.4)', background: 'rgba(255,255,255,0.15)',
  color: 'white', cursor: 'pointer', outline: 'none',
}
const KPI_FONDOS = [
  'linear-gradient(135deg, var(--at-cta), var(--at-cta-hover))',
  'linear-gradient(135deg, var(--at-accent), var(--at-accent-hover))',
  'linear-gradient(135deg, var(--at-cta), var(--at-cta-hover))',
  'linear-gradient(135deg, var(--at-success), var(--at-success-strong))',
]

export function StrClientPortal({ currentUser, onLogout }: { currentUser: UserSession; onLogout: () => void }) {
  const mesActual = hoyLocalISO().slice(0, 7)
  const [unidades, setUnidades] = useState<UnidadStr[] | null>(null)
  const [unidadId, setUnidadId] = useState('')
  const [mes, setMes] = useState(mesActual)
  const [estado, setEstado] = useState<EstadoStrPayload | null>(null)
  const [primerMes, setPrimerMes] = useState<string | null>(null)
  const [cargando, setCargando] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [moneda, setMoneda] = useState<string | null>(null)
  const [generando, setGenerando] = useState(false)

  useEffect(() => {
    let cancelado = false
    void fetchPortalUnidadesResidente().then(data => {
      if (cancelado) return
      const conStr = ((data as UnidadStr[] | null) ?? []).filter(unidadConStr)
      setUnidades(conStr)
      setUnidadId(prev => prev || conStr[0]?.id || '')
    })
    return () => { cancelado = true }
  }, [])

  useEffect(() => {
    if (!unidadId) return
    let cancelado = false
    setCargando(true)
    setError(null)
    void fetchEstadoStrMes(unidadId, mes).then(({ data, error: e }) => {
      if (cancelado) return
      setCargando(false)
      if (e) { setEstado(null); setError(mensajeErrorStr(e)); return }
      setEstado(data)
      if (data) setPrimerMes(data.primer_mes)
    })
    return () => { cancelado = true }
  }, [unidadId, mes])

  const unidad = unidades?.find(u => u.id === unidadId) ?? null
  const propietarioNombre = unidad?.propietario_nombre
    || ((unidad?.rol ?? 'propietario') === 'propietario' ? currentUser.name : null)
  const monedas = useMemo(() => (estado ? monedasDelEstado(estado) : []), [estado])
  const monedaActiva = moneda && monedas.includes(moneda) ? moneda : monedas[0] ?? MONEDA_DEFECTO
  const calc = useMemo(
    () => (estado ? calcularEstadoStr(estado, monedaActiva, propietarioNombre) : null),
    [estado, monedaActiva, propietarioNombre])
  const datosPdf = useMemo(() => (estado && calc ? {
    empresa: estado.empresa, proyecto: estado.proyecto,
    propiedad: calc.propiedad, resumen: calc.resumen, reservas: calc.reservasDelMes,
    liquidaciones: calc.liquidaciones, conceptos: calc.conceptos, gastos: calc.gastosDelMes,
    cargos: calc.cargosDelMes, moneda: monedaActiva,
  } : null), [estado, calc, monedaActiva])
  const contenido = useMemo(() => (datosPdf ? contenidoEstadoMensual(datosPdf) : null), [datosPdf])
  const meses = mesesConsultables(primerMes, mesActual)
  const mesMinimo = meses[meses.length - 1]

  function cambiarUnidad(id: string) {
    setUnidadId(id)
    setMes(mesActual)
    setPrimerMes(null)
    setMoneda(null)
  }

  async function descargar() {
    if (!datosPdf || generando) return
    setGenerando(true)
    try {
      const { descargarEstadoMensual } = await import('../rentas/finanzas/estadoMensualPdf')
      await descargarEstadoMensual(datosPdf)
    } catch {
      notify({ variant: 'error', title: 'No se pudo generar el PDF', text: 'Intenta de nuevo.' })
    } finally {
      setGenerando(false)
    }
  }

  const r = calc?.resumen

  return (
    <div className="portal-root" style={{ minHeight: '100vh', background: 'var(--at-primary-tint)' }}>
      <div style={{ background: 'linear-gradient(135deg, var(--at-cta-hover), var(--at-cta))', boxShadow: '0 2px 12px rgba(27,59,54,0.3)' }}>
        <div className="portal-header" style={{
          maxWidth: '960px', margin: '0 auto', padding: '16px 24px',
          display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px', flexWrap: 'wrap',
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', minWidth: 0 }}>
            <div style={{ width: '38px', height: '38px', lineHeight: 0, flexShrink: 0 }}><BrandLogo size={38} /></div>
            <div style={{ minWidth: 0 }}>
              <div style={{ color: 'white', fontWeight: 700, fontSize: '16px', overflowWrap: 'anywhere' }}>{currentUser.name}</div>
              <div style={{ color: 'rgba(255,255,255,0.8)', fontSize: '12px' }}>Renta de corto plazo · Estado mensual</div>
            </div>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
            {unidades && unidades.length > 1 && (
              <select aria-label="Unidad" value={unidadId} onChange={e => cambiarUnidad(e.target.value)} style={botonHeader}>
                {unidades.map(u => (
                  <option key={u.id} value={u.id} style={{ color: 'var(--at-ink)', background: 'var(--at-surface)' }}>🏠 {u.nombre}</option>
                ))}
              </select>
            )}
            {unidades?.length === 1 && unidad && <div style={{ ...botonHeader, cursor: 'default' }}>🏠 {unidad.nombre}</div>}
            <button onClick={onLogout} style={{ ...botonHeader, fontWeight: 500, padding: '8px 18px' }}>Cerrar sesión</button>
          </div>
        </div>
      </div>

      <div className="portal-main" style={{ maxWidth: '960px', margin: '0 auto', padding: '24px' }}>
        {unidades === null ? (
          <p style={{ color: 'var(--at-ink-3)', fontSize: '14px' }}>Cargando…</p>
        ) : unidades.length === 0 ? (
          <div style={{ ...tarjeta, textAlign: 'center', padding: '40px 20px' }}>
            <div style={{ fontSize: '40px', marginBottom: '10px' }}>🏨</div>
            <div style={{ fontWeight: 700, color: 'var(--at-ink)', marginBottom: '6px' }}>Sin unidades en renta de corto plazo</div>
            <div style={{ fontSize: '13px', color: 'var(--at-ink-3)' }}>Cuando una unidad suya esté autorizada como STR, aquí verá su estado de cada mes.</div>
          </div>
        ) : (
          <>
            {/* Encabezado del mes */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', gap: '12px', flexWrap: 'wrap', marginBottom: '16px' }}>
              <div style={{ minWidth: 0 }}>
                <h1 style={{ margin: 0, fontSize: '20px', color: 'var(--at-ink)', overflowWrap: 'anywhere' }}>
                  {calc?.propiedad.nombre ?? unidad?.nombre}
                </h1>
                <div style={{ fontSize: '13px', color: 'var(--at-ink-3)', marginTop: '2px' }}>
                  {[estado?.proyecto, estado?.empresa ? `Administra: ${estado.empresa}` : null].filter(Boolean).join(' · ')}
                </div>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                <button aria-label="Mes anterior" disabled={mes <= mesMinimo} onClick={() => setMes(m => mesDesplazado(m, -1))} style={navBtn(mes <= mesMinimo)}>‹</button>
                <select aria-label="Mes" value={mes} onChange={e => setMes(e.target.value)} style={selectClaro}>
                  {meses.map(m => <option key={m} value={m}>{nombreMes(m)}</option>)}
                </select>
                <button aria-label="Mes siguiente" disabled={mes >= mesActual} onClick={() => setMes(m => mesDesplazado(m, 1))} style={navBtn(mes >= mesActual)}>›</button>
                {monedas.length > 1 && (
                  <select aria-label="Moneda" value={monedaActiva} onChange={e => setMoneda(e.target.value)} style={selectClaro}>
                    {monedas.map(m => <option key={m} value={m}>{m}</option>)}
                  </select>
                )}
                <button
                  onClick={descargar}
                  disabled={!datosPdf || generando || cargando}
                  style={{
                    padding: '8px 14px', borderRadius: '9px', border: 'none', fontSize: '13px', fontWeight: 600,
                    background: 'var(--at-cta)', color: 'white',
                    cursor: !datosPdf || generando || cargando ? 'not-allowed' : 'pointer',
                    opacity: !datosPdf || generando || cargando ? 0.6 : 1,
                  }}
                >{generando ? 'Generando…' : '⬇️ Descargar PDF'}</button>
              </div>
            </div>

            {error ? (
              <div role="alert" style={{ ...tarjeta, color: 'var(--at-danger)', fontSize: '13.5px' }}>{error}</div>
            ) : cargando && !contenido ? (
              <p style={{ color: 'var(--at-ink-3)', fontSize: '14px' }}>Cargando el estado del mes…</p>
            ) : contenido && r && calc ? (
              <div style={{ opacity: cargando ? 0.55 : 1, transition: 'opacity 0.15s' }}>
                {!calc.enRentas && (
                  <Aviso>
                    La administradora aún no lleva esta unidad en Manejo de Rentas: aquí ve la ocupación y el monto registrado en cada reserva.
                    La comisión, los gastos y el desglose aparecen cuando la registre.
                  </Aviso>
                )}
                {calc.enRentas && r.reservasSinDesglose > 0 && (
                  <Aviso>{r.reservasSinDesglose} reserva{r.reservasSinDesglose === 1 ? '' : 's'} del mes aún sin desglose: suma{r.reservasSinDesglose === 1 ? '' : 'n'} su monto total.</Aviso>
                )}
                {r.otrasMonedas.length > 0 && (
                  <Aviso>También hay montos en {r.otrasMonedas.join(', ')}: elija la moneda arriba para verlos.</Aviso>
                )}
                {r.cancelacionesSinRegistrar > 0 && (
                  <Aviso>{r.cancelacionesSinRegistrar} cancelación{r.cancelacionesSinRegistrar === 1 ? '' : 'es'} sin registrar qué pasó con el dinero: no suma{r.cancelacionesSinRegistrar === 1 ? '' : 'n'} nada.</Aviso>
                )}

                {/* Los cuatro mosaicos del PDF */}
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))', gap: '12px', marginBottom: '16px' }}>
                  {contenido.kpis.map((k, i) => (
                    <div key={k.etiqueta} style={{ background: KPI_FONDOS[i % KPI_FONDOS.length], borderRadius: '14px', padding: '12px 14px', color: 'white', minWidth: 0 }}>
                      <div style={{ fontSize: '11.5px', opacity: 0.9 }}>{k.etiqueta}</div>
                      <div style={{ fontSize: '20px', fontWeight: 700, lineHeight: 1.2, marginTop: '2px', overflowWrap: 'anywhere' }}>{k.valor}</div>
                      <div style={{ fontSize: '11px', opacity: 0.85, marginTop: '3px' }}>{k.nota}</div>
                    </div>
                  ))}
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '12px', marginBottom: '16px' }}>
                  <section style={tarjeta}>
                    <h2 style={tituloTarjeta}>Ocupación</h2>
                    <div aria-hidden="true" style={{ height: '8px', borderRadius: '8px', background: 'var(--at-chip)', overflow: 'hidden', marginBottom: '6px' }}>
                      <div style={{ width: `${Math.min(100, contenido.ocupacion.pct)}%`, height: '100%', background: 'var(--at-primary)' }} />
                    </div>
                    <div style={{ fontSize: '12px', color: 'var(--at-ink-3)', marginBottom: '6px' }}>{contenido.ocupacion.resumen}</div>
                    {contenido.ocupacion.filas.map(([a, b]) => <div key={a} style={filaDato}><span>{a}</span><strong style={{ color: 'var(--at-ink)' }}>{b}</strong></div>)}
                  </section>

                  <section style={tarjeta}>
                    <h2 style={tituloTarjeta}>Ingresos del mes</h2>
                    {contenido.ingresos.filas.length === 0 && (
                      <div style={{ fontSize: '12.5px', color: 'var(--at-ink-3)', padding: '5px 0' }}>Sin ingresos registrados en el mes.</div>
                    )}
                    {contenido.ingresos.filas.map(f => (
                      <div key={f.nombre} style={filaDato}>
                        <span>{f.resta ? '− ' : ''}{f.nombre}</span>
                        <span>{contenido.ingresos.formato(f.monto)}</span>
                      </div>
                    ))}
                    <div style={{ ...filaDato, borderBottom: 'none', fontWeight: 700, color: 'var(--at-ink)' }}>
                      <span>{contenido.ingresos.total[0]}</span><span>{contenido.ingresos.total[1]}</span>
                    </div>
                  </section>

                  <section style={tarjeta}>
                    <h2 style={tituloTarjeta}>Estado del propietario</h2>
                    {contenido.estado.filas.map(([a, b]) => <div key={a} style={filaDato}><span>{a}</span><span>{b}</span></div>)}
                    <div style={{ ...filaDato, borderBottom: 'none', fontWeight: 700, color: 'var(--at-success)' }}>
                      <span>{contenido.estado.total[0]}</span><span>{contenido.estado.total[1]}</span>
                    </div>
                    <div style={{ fontSize: '11.5px', color: 'var(--at-ink-3)', marginTop: '4px' }}>{contenido.estado.nota}</div>
                  </section>
                </div>

                <section style={{ ...tarjeta, marginBottom: '16px' }}>
                  <h2 style={tituloTarjeta}>Reservas del mes</h2>
                  {contenido.reservas.filas.length === 0 ? (
                    <div style={{ fontSize: '12.5px', color: 'var(--at-ink-3)' }}>No hay estadías que entren en {nombreMes(mes)}.</div>
                  ) : (
                    <Tabla encabezado={contenido.reservas.encabezado} filas={contenido.reservas.filas} pie={contenido.reservas.pie} />
                  )}
                </section>

                {contenido.gastos.length > 0 && (
                  <section style={{ ...tarjeta, marginBottom: '16px' }}>
                    <h2 style={tituloTarjeta}>Gastos a su cargo</h2>
                    <Tabla encabezado={['Fecha', 'Descripción', 'Categoría', 'A cargo de', 'Monto']} filas={contenido.gastos} />
                  </section>
                )}

                {contenido.cargos.length > 0 && (
                  <section style={{ ...tarjeta, marginBottom: '16px' }}>
                    <h2 style={tituloTarjeta}>Adicionales y reclamos cobrados</h2>
                    <Tabla encabezado={['Cobrado el', 'Tipo', 'Concepto', 'Reserva', 'Monto']} filas={contenido.cargos} ajustar={[2]} />
                  </section>
                )}
              </div>
            ) : null}
          </>
        )}

        <div style={{ textAlign: 'center', marginTop: '28px', fontSize: '12px' }}>
          <EliminarCuenta currentUser={currentUser} variant="enlace" />
        </div>
      </div>
    </div>
  )
}

const selectClaro: React.CSSProperties = {
  padding: '7px 10px', borderRadius: '9px', fontSize: '13px', fontWeight: 600,
  border: '1.5px solid var(--at-line)', background: 'var(--at-surface)', color: 'var(--at-ink)',
}

function navBtn(disabled: boolean): React.CSSProperties {
  return {
    width: '34px', height: '34px', borderRadius: '9px', border: '1.5px solid var(--at-line)',
    background: 'var(--at-surface)', color: 'var(--at-ink)', fontSize: '18px', lineHeight: 1,
    cursor: disabled ? 'not-allowed' : 'pointer', opacity: disabled ? 0.4 : 1,
  }
}

function Aviso({ children }: { children: React.ReactNode }) {
  return (
    <div style={{
      background: 'var(--at-warning-tint)', color: 'var(--at-warning-strong)', border: '1px solid var(--at-warning-border)',
      borderRadius: '10px', padding: '9px 12px', fontSize: '12.5px', marginBottom: '10px', lineHeight: 1.5,
    }}>{children}</div>
  )
}

/** `ajustar`: columnas de texto largo que pueden partirse en líneas (respetan los saltos). */
function Tabla({ encabezado, filas, pie, ajustar = [] }: { encabezado: string[]; filas: string[][]; pie?: string[]; ajustar?: number[] }) {
  const celda: React.CSSProperties = { padding: '7px 8px', borderBottom: '1px solid var(--at-line)', textAlign: 'left', whiteSpace: 'nowrap' }
  const largo: React.CSSProperties = { ...celda, whiteSpace: 'pre-line', minWidth: '180px', overflowWrap: 'anywhere' }
  return (
    <div style={{ overflowX: 'auto', margin: '0 -4px' }}>
      <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '12.5px', color: 'var(--at-ink-2)' }}>
        <thead>
          <tr>{encabezado.map(h => <th key={h} scope="col" style={{ ...celda, fontWeight: 700, color: 'var(--at-ink-3)', fontSize: '11.5px' }}>{h}</th>)}</tr>
        </thead>
        <tbody>
          {filas.map((f, i) => <tr key={i}>{f.map((c, j) => <td key={j} style={ajustar.includes(j) ? largo : celda}>{c}</td>)}</tr>)}
        </tbody>
        {pie && (
          <tfoot>
            <tr>{pie.map((c, j) => <td key={j} style={{ ...celda, fontWeight: 700, color: 'var(--at-ink)', borderBottom: 'none' }}>{c}</td>)}</tr>
          </tfoot>
        )}
      </table>
    </div>
  )
}
