import { useMemo, useState, type CSSProperties } from 'react'
import type { ArticuloInventarioRenta, PropiedadRenta, Proyecto, RevisionInventarioRenta } from '../../../types'
import { mensajeErrorRentas } from '../../../domain/rentas/logica'
import { OPCIONES_PERIODICIDAD, situacionRevision, ultimasRevisiones, type SituacionRevision } from '../../../domain/rentas/inventarioRevision'
import { useAvisoRevisionCorreoMutation, usePropiedadesRentaMutations } from '../../../domain/rentas/mutations'
import { fetchItemsRevisionInventario, useAvisoRevisionCorreoQuery } from '../../../domain/rentas/queries'
import { formatFechaCalendario } from '../../../lib/format'
import { notify } from '../../shared/Dialog'
import { Button } from '../../shared/Button'
import { StatusBadge } from '../../shared/StatusBadge'
import type { Tone } from '../../shared/statusTone'
import { campo, tenue } from '../ui'
import { RevisionInventarioModal } from './RevisionInventarioModal'

// ============================================================================
// Revisiones del inventario: imprimir, revisar, cada cuánto toca y el historial.
// ============================================================================
// Con una propiedad elegida: su hoja de inventario en PDF, el botón para
// revisarla, cuándo fue la última revisión y cuándo toca la siguiente, y sus
// actas. Con «todas las propiedades»: a cuáles les toca revisión y las últimas
// actas de la empresa.

interface Props {
  /** '' = todas las propiedades. */
  propiedadId: string
  propiedades: PropiedadRenta[]
  proyectos: Pick<Proyecto, 'id' | 'nombre'>[]
  inventario: ArticuloInventarioRenta[]
  revisiones: RevisionInventarioRenta[]
  companyId: string
  moneda: string
  hoy: string
  /** Puede cambiar el estado de los artículos → puede registrar revisiones. */
  puedeRevisar: boolean
  /** Puede editar propiedades → puede fijar cada cuánto se revisa. */
  puedeProgramar: boolean
  /** La persona en sesión: puede pedir que el aviso de «toca revisar» le llegue por correo. */
  usuarioId?: string
  onElegirPropiedad: (id: string) => void
}

const HISTORIAL_VISIBLE = 5

function etiquetaSituacion(s: SituacionRevision): { tono: Tone; texto: string } | null {
  switch (s.tipo) {
    case 'sin_programar': return null
    case 'nunca': return { tono: 'warning', texto: 'Nunca revisada' }
    case 'vencida': return { tono: 'danger', texto: `Revisión vencida hace ${s.dias} día${s.dias === 1 ? '' : 's'}` }
    case 'proxima': return { tono: 'warning', texto: s.dias === 0 ? 'Toca revisar hoy' : `Toca revisar en ${s.dias} día${s.dias === 1 ? '' : 's'}` }
    case 'al_dia': return { tono: 'success', texto: `Próxima revisión: ${formatFechaCalendario(s.proxima)}` }
  }
}

function Periodicidad({ propiedad, companyId }: { propiedad: PropiedadRenta; companyId: string }) {
  const { actualizar } = usePropiedadesRentaMutations(companyId)
  const cambiar = async (valor: string) => {
    const dias = valor === '' ? null : Number(valor)
    try {
      await actualizar.mutateAsync({ id: propiedad.id, patch: { inventario_revision_dias: dias } })
      notify({ variant: 'success', title: dias === null ? 'Revisión sin programar' : 'Periodicidad guardada', duration: 1500 })
    } catch (e) {
      notify({ variant: 'error', title: 'No se pudo guardar', text: mensajeErrorRentas(e, 'Intenta de nuevo.') })
    }
  }
  const actual = propiedad.inventario_revision_dias ?? null
  // Un valor guardado que no está en la lista (puesto por otra vía) se muestra tal cual.
  const fuera = actual !== null && !OPCIONES_PERIODICIDAD.some(o => o.dias === actual)
  return (
    <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13 }}>
      Revisar
      <select value={actual === null ? '' : String(actual)} disabled={actualizar.isPending}
        onChange={e => void cambiar(e.target.value)} aria-label="Cada cuánto se revisa el inventario"
        style={{ ...campo, width: 'auto', padding: '0.35rem 0.5rem' }}>
        {OPCIONES_PERIODICIDAD.map(o => <option key={o.label} value={o.dias === null ? '' : String(o.dias)}>{o.label}</option>)}
        {fuera && <option value={String(actual)}>Cada {actual} días</option>}
      </select>
    </label>
  )
}

/**
 * «Avisarme por correo»: es de la PERSONA, no de la propiedad. Vale para todas
 * las propiedades que ella puede revisar; el correo sale una vez por cada
 * revisión que toca (cron enqueue_avisos_revision_inventario).
 */
function AvisoPorCorreo({ companyId, usuarioId }: { companyId: string; usuarioId: string }) {
  const { data: activo = false, isLoading } = useAvisoRevisionCorreoQuery(usuarioId)
  const cambiar = useAvisoRevisionCorreoMutation(companyId, usuarioId)
  const alternar = async (valor: boolean) => {
    try {
      await cambiar.mutateAsync(valor)
      notify({
        variant: 'success', duration: 2500,
        title: valor ? 'Aviso por correo activado' : 'Aviso por correo desactivado',
        text: valor ? 'Te escribiremos a tu correo de acceso cuando toque revisar una propiedad.' : undefined,
      })
    } catch (e) {
      notify({ variant: 'error', title: 'No se pudo guardar', text: mensajeErrorRentas(e, 'Intenta de nuevo.') })
    }
  }
  return (
    <label style={{ display: 'flex', alignItems: 'flex-start', gap: 8, fontSize: 13, cursor: 'pointer', marginTop: '0.75rem' }}>
      <input type="checkbox" checked={activo} disabled={isLoading || cambiar.isPending}
        onChange={e => void alternar(e.target.checked)} style={{ width: 16, height: 16, marginTop: 2, flexShrink: 0 }} />
      <span>
        <span style={{ display: 'block', fontWeight: 600 }}>Avisarme por correo cuando toque revisar</span>
        <span style={{ ...tenue, display: 'block' }}>
          Te llega a tu correo de acceso, una vez por cada revisión que toque, por las propiedades que puedes revisar.
        </span>
      </span>
    </label>
  )
}

export function RevisionesPanel({
  propiedadId, propiedades, proyectos, inventario, revisiones, companyId, moneda, hoy, puedeRevisar, puedeProgramar, usuarioId, onElegirPropiedad,
}: Props) {
  const [revisando, setRevisando] = useState(false)
  const [verTodas, setVerTodas] = useState(false)
  const [generando, setGenerando] = useState<string | null>(null)

  const propiedad = propiedades.find(p => p.id === propiedadId) ?? null
  const nombreProyecto = (p: PropiedadRenta) => proyectos.find(x => x.id === p.project_id)?.nombre ?? null
  const ultimas = useMemo(() => ultimasRevisiones(revisiones), [revisiones])
  const articulos = useMemo(() => inventario.filter(a => a.propiedad_id === propiedadId), [inventario, propiedadId])
  const historial = useMemo(
    () => (propiedadId === '' ? revisiones : revisiones.filter(r => r.propiedad_id === propiedadId)), [revisiones, propiedadId])

  // A cuáles les toca: programadas y vencidas, por vencer o nunca revisadas.
  const pendientes = useMemo(() => propiedades
    .map(p => ({ p, s: situacionRevision(ultimas.get(p.id)?.fecha, p.inventario_revision_dias, hoy) }))
    .filter(x => x.s.tipo === 'vencida' || x.s.tipo === 'proxima' || x.s.tipo === 'nunca')
    .sort((a, b) => orden(a.s) - orden(b.s) || a.p.nombre.localeCompare(b.p.nombre, 'es')),
  [propiedades, ultimas, hoy])

  const imprimirHoja = async () => {
    if (!propiedad) return
    setGenerando('hoja')
    try {
      // jsPDF pesa: se carga al pedir el documento, no al abrir la pestaña.
      const { descargarHojaInventario } = await import('./inventarioPdf')
      await descargarHojaInventario({
        propiedad, proyecto: nombreProyecto(propiedad), articulos, moneda, emitido: hoy,
        ultimaRevision: ultimas.get(propiedad.id) ?? null,
      })
    } catch {
      notify({ variant: 'error', title: 'No se pudo generar el PDF', text: 'Intenta de nuevo.' })
    } finally { setGenerando(null) }
  }

  const imprimirActa = async (r: RevisionInventarioRenta) => {
    const p = propiedades.find(x => x.id === r.propiedad_id)
    if (!p) return
    setGenerando(r.id)
    try {
      const [items, { descargarActaRevision }] = await Promise.all([fetchItemsRevisionInventario(r.id), import('./inventarioPdf')])
      await descargarActaRevision({ propiedad: p, proyecto: nombreProyecto(p), revision: r, items })
    } catch (e) {
      notify({ variant: 'error', title: 'No se pudo generar el acta', text: mensajeErrorRentas(e, 'Intenta de nuevo.') })
    } finally { setGenerando(null) }
  }

  const ultima = propiedad ? ultimas.get(propiedad.id) : undefined
  const situacion = propiedad ? etiquetaSituacion(situacionRevision(ultima?.fecha, propiedad.inventario_revision_dias, hoy)) : null
  const visibles = verTodas ? historial : historial.slice(0, HISTORIAL_VISIBLE)

  return (
    <section aria-label="Revisiones del inventario" style={caja}>
      {propiedad ? (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.75rem', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 4, minWidth: 0 }}>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
              <strong>Revisión del inventario</strong>
              {situacion && <StatusBadge tone={situacion.tono}>{situacion.texto}</StatusBadge>}
            </div>
            <span style={tenue}>
              {ultima
                ? `Última revisión: ${formatFechaCalendario(ultima.fecha)} por ${ultima.realizada_por_nombre}`
                : 'Todavía no se ha registrado ninguna revisión de esta propiedad.'}
            </span>
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
            {puedeProgramar && <Periodicidad propiedad={propiedad} companyId={companyId} />}
            <Button variant="secondary" onClick={() => void imprimirHoja()} loading={generando === 'hoja'} loadingText="Generando..."
              disabled={articulos.length === 0} title="PDF con todo el inventario de la propiedad, por ambiente, con espacio para firmas">
              🖨️ Imprimir inventario
            </Button>
            {puedeRevisar && (
              <Button onClick={() => setRevisando(true)} disabled={articulos.length === 0}>
                ✅ Revisar inventario
              </Button>
            )}
          </div>
        </div>
      ) : (
        <div>
          <strong>Revisión del inventario</strong>
          <p style={{ ...tenue, margin: '4px 0 0' }}>
            Elige una propiedad para imprimir su inventario{puedeRevisar ? ' o hacerle una revisión' : ''}.
          </p>
          {pendientes.length > 0 && (
            <ul aria-label="Propiedades a las que les toca revisión" style={{ listStyle: 'none', padding: 0, margin: '0.6rem 0 0', display: 'flex', flexDirection: 'column', gap: 6 }}>
              {pendientes.map(({ p, s }) => {
                const e = etiquetaSituacion(s)
                return (
                  <li key={p.id} style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
                    <button type="button" onClick={() => onElegirPropiedad(p.id)}
                      style={{ background: 'none', border: 'none', padding: 0, font: 'inherit', fontWeight: 600, color: 'var(--at-ink)', textDecoration: 'underline', cursor: 'pointer' }}>
                      {p.nombre}
                    </button>
                    {e && <StatusBadge tone={e.tono}>{e.texto}</StatusBadge>}
                  </li>
                )
              })}
            </ul>
          )}
        </div>
      )}

      {puedeRevisar && usuarioId && <AvisoPorCorreo companyId={companyId} usuarioId={usuarioId} />}

      {historial.length > 0 && (
        <div style={{ marginTop: '0.9rem' }}>
          <div style={{ ...tenue, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.04em', marginBottom: 6 }}>
            Historial de revisiones
          </div>
          <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: 6 }}>
            {visibles.map(r => (
              <li key={r.id} style={filaHistorial}>
                <span style={{ flex: '1 1 240px', minWidth: 0 }}>
                  <span style={{ display: 'block', fontWeight: 600 }}>
                    {formatFechaCalendario(r.fecha)}
                    {propiedadId === '' && ` · ${propiedades.find(p => p.id === r.propiedad_id)?.nombre ?? 'Propiedad'}`}
                  </span>
                  <span style={{ ...tenue, display: 'block', overflowWrap: 'anywhere' }}>
                    {r.realizada_por_nombre} · {r.articulos} revisados
                    {r.cambios > 0 ? ` · ${r.cambios} con cambios` : ' · sin cambios'}
                    {r.notas ? ` · ${r.notas}` : ''}
                  </span>
                </span>
                <span style={{ display: 'flex', flexWrap: 'wrap', gap: 6, alignItems: 'center' }}>
                  {r.danados > 0 && <StatusBadge tone="danger">{r.danados} dañado{r.danados === 1 ? '' : 's'}</StatusBadge>}
                  {r.faltantes > 0 && <StatusBadge tone="danger">{r.faltantes} faltante{r.faltantes === 1 ? '' : 's'}</StatusBadge>}
                  {r.por_reemplazar > 0 && <StatusBadge tone="warning">{r.por_reemplazar} por reemplazar</StatusBadge>}
                  <Button size="sm" variant="secondary" onClick={() => void imprimirActa(r)} loading={generando === r.id} loadingText="..."
                    aria-label={`Descargar el acta de la revisión del ${formatFechaCalendario(r.fecha)}`}>
                    Acta PDF
                  </Button>
                </span>
              </li>
            ))}
          </ul>
          {historial.length > HISTORIAL_VISIBLE && (
            <button type="button" onClick={() => setVerTodas(v => !v)}
              style={{ background: 'none', border: 'none', padding: '6px 0 0', fontSize: 13, color: 'var(--at-ink-2)', textDecoration: 'underline', cursor: 'pointer' }}>
              {verTodas ? 'Ver menos' : `Ver las ${historial.length} revisiones`}
            </button>
          )}
        </div>
      )}

      {revisando && propiedad && (
        <RevisionInventarioModal propiedad={propiedad} articulos={articulos} companyId={companyId} onClose={() => setRevisando(false)} />
      )}
    </section>
  )
}

const orden = (s: SituacionRevision): number => (s.tipo === 'vencida' ? 0 : s.tipo === 'nunca' ? 1 : 2)
const caja: CSSProperties = {
  border: '1px solid var(--at-line)', borderRadius: 12, padding: '0.9rem 1rem', marginBottom: '1.25rem', background: 'var(--at-surface)',
}
const filaHistorial: CSSProperties = {
  display: 'flex', flexWrap: 'wrap', gap: '0.6rem', alignItems: 'center', padding: '0.5rem 0.7rem',
  borderRadius: 8, background: 'var(--at-surface-2)', border: '1px solid var(--at-line)',
}
