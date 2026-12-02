import { useEffect, useMemo, useState, type CSSProperties } from 'react'
import type { ArticuloInventarioRenta, EstadoArticuloRenta, PropiedadRenta } from '../../../types'
import { ESTADO_ARTICULO_LABEL, ESTADOS_ARTICULO, mensajeErrorRentas } from '../../../domain/rentas/logica'
import {
  MAX_NOTA_REVISION, agruparPorAmbiente, avanceRevision, cambia, claveBorrador, confirmarPendientes,
  itemsDeBorrador, leerBorrador, marcaActual, type BorradorRevision, type MarcaRevision,
} from '../../../domain/rentas/inventarioRevision'
import { useRegistrarRevisionInventario } from '../../../domain/rentas/mutations'
import { BUCKET_RENTAS_INVENTARIO } from '../../../domain/shared/buckets'
import { formatFechaCalendario } from '../../../lib/format'
import { confirm, notify } from '../../shared/Dialog'
import { EditModal } from '../../shared/EditModal'
import { Button } from '../../shared/Button'
import { ImageGallery } from '../../shared/ImageGallery'
import { campo, etiqueta, tenue } from '../ui'

// ============================================================================
// Revisión del inventario de UNA propiedad.
// ============================================================================
// La persona recorre la propiedad ambiente por ambiente (con el teléfono) y por
// cada artículo dice cómo está, si hay que reponerlo y, si quiere, por qué. Al
// terminar se registra TODO junto: la base actualiza el inventario y guarda el
// acta (rentas_inventario_registrar_revision). Mientras tanto el avance vive en
// este dispositivo, así que cerrar la ventana o perder la señal no lo borra.
//
// Lo que no se revisa no se toca: ni cambia de estado ni se le pone fecha.

interface Props {
  propiedad: PropiedadRenta
  /** Los artículos de ESTA propiedad. */
  articulos: ArticuloInventarioRenta[]
  companyId: string
  onClose: () => void
  /** Se llama con el id de la revisión recién registrada. */
  onRegistrada?: (revisionId: string) => void
}

const COLOR_ESTADO: Record<EstadoArticuloRenta, string> = {
  bueno: 'var(--at-success, #15803d)', regular: 'var(--at-warning, #b45309)',
  danado: 'var(--at-danger, #b91c1c)', faltante: 'var(--at-danger, #b91c1c)',
}

const almacen = (): Storage | null => {
  try { return typeof window === 'undefined' ? null : window.localStorage } catch { return null }
}

export function RevisionInventarioModal({ propiedad, articulos, companyId, onClose, onRegistrada }: Props) {
  const clave = claveBorrador(companyId, propiedad.id)
  const inicial = useMemo(() => leerBorrador(almacen()?.getItem(clave) ?? null), [clave])
  const [marcas, setMarcas] = useState<BorradorRevision>(inicial?.marcas ?? {})
  const [notas, setNotas] = useState(inicial?.notas ?? '')
  const [soloPendientes, setSoloPendientes] = useState(false)
  const [recuperado, setRecuperado] = useState(() => Object.keys(inicial?.marcas ?? {}).length > 0)
  const registrar = useRegistrarRevisionInventario(companyId)

  const grupos = useMemo(() => agruparPorAmbiente(articulos), [articulos])
  const avance = useMemo(() => avanceRevision(articulos, marcas), [articulos, marcas])

  // El avance se guarda en el dispositivo en cada cambio (ver cabecera).
  useEffect(() => {
    const a = almacen()
    if (!a) return
    try {
      if (Object.keys(marcas).length === 0 && notas === '') a.removeItem(clave)
      else a.setItem(clave, JSON.stringify({ marcas, notas }))
    } catch { /* almacenamiento lleno o bloqueado: la revisión sigue en memoria */ }
  }, [clave, marcas, notas])

  const marcar = (a: ArticuloInventarioRenta, patch: Partial<MarcaRevision>) =>
    setMarcas(prev => ({ ...prev, [a.id]: { ...(prev[a.id] ?? marcaActual(a)), ...patch } }))
  const desmarcar = (id: string) => setMarcas(prev => { const { [id]: _fuera, ...resto } = prev; return resto })

  const empezarDeCero = () => { setMarcas({}); setNotas(''); setRecuperado(false) }

  const terminar = async () => {
    if (registrar.isPending) return
    const items = itemsDeBorrador(articulos, marcas)
    if (items.length === 0) {
      notify({ variant: 'warning', title: 'Aún no revisas ningún artículo', text: 'Marca cómo está cada artículo, o usa «Lo demás está igual».' })
      return
    }
    if (avance.pendientes > 0) {
      const { isConfirmed } = await confirm({
        icon: 'warning', title: `Quedan ${avance.pendientes} sin revisar`,
        text: `La revisión se registrará con los ${items.length} que sí revisaste. Los demás quedan como estaban y sin fecha de revisión nueva.`,
        confirmText: 'Registrar así', cancelText: 'Seguir revisando',
      })
      if (!isConfirmed) return
    }
    try {
      const id = await registrar.mutateAsync({ propiedadId: propiedad.id, notas: notas.trim() || null, items })
      try { almacen()?.removeItem(clave) } catch { /* nada que limpiar */ }
      notify({
        variant: 'success', title: 'Revisión registrada',
        text: avance.porReemplazar > 0
          ? `${items.length} artículos revisados · ${avance.porReemplazar} por reemplazar.`
          : `${items.length} artículos revisados.`,
      })
      onRegistrada?.(id)
      onClose()
    } catch (e) {
      notify({ variant: 'error', title: 'No se pudo registrar la revisión', text: mensajeErrorRentas(e, 'Tu avance sigue guardado en este dispositivo: intenta de nuevo.') })
    }
  }

  const pct = avance.total === 0 ? 0 : Math.round((avance.revisados / avance.total) * 100)
  const cerrar = () => { if (!registrar.isPending) onClose() }

  return (
    <EditModal
      title={`Revisar inventario · ${propiedad.nombre}`}
      subtitle={`${avance.revisados} de ${avance.total} revisados${avance.cambios > 0 ? ` · ${avance.cambios} con cambios` : ''}${avance.porReemplazar > 0 ? ` · ${avance.porReemplazar} por reemplazar` : ''}`}
      onClose={cerrar} size="lg" fullScreenOnMobile
      closeOnBackdropClick={false} closeOnEscape={!registrar.isPending}
      footer={
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'flex-end', gap: 'var(--at-space-2)' }}>
          <Button variant="secondary" onClick={cerrar} disabled={registrar.isPending} style={llenar}
            title="Cierra sin registrar. Tu avance queda guardado en este dispositivo.">
            Seguir después
          </Button>
          {avance.pendientes > 0 && avance.total > 0 && (
            <Button variant="outline-primary" disabled={registrar.isPending} style={llenar}
              onClick={() => setMarcas(prev => confirmarPendientes(articulos, prev))}
              title="Marca como revisados, sin cambios, los artículos que faltan">
              Lo demás está igual ({avance.pendientes})
            </Button>
          )}
          <Button onClick={() => void terminar()} loading={registrar.isPending} loadingText="Registrando..." style={llenar}>
            Terminar revisión
          </Button>
        </div>
      }
    >
      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem' }}>
        <div>
          <div role="progressbar" aria-label="Avance de la revisión" aria-valuemin={0} aria-valuemax={avance.total} aria-valuenow={avance.revisados}
            style={{ height: 8, borderRadius: 999, background: 'var(--at-chip)', overflow: 'hidden' }}>
            <div style={{ width: `${pct}%`, height: '100%', background: 'var(--at-cta)', transition: 'width .2s' }} />
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap', marginTop: 6 }}>
            <span style={tenue}>Toca cómo encontraste cada artículo. Lo que no marques no se modifica.</span>
            <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13, cursor: 'pointer' }}>
              <input type="checkbox" checked={soloPendientes} onChange={e => setSoloPendientes(e.target.checked)} />
              Ver solo lo pendiente
            </label>
          </div>
        </div>

        {recuperado && (
          <div role="status" style={{ ...aviso, display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
            <span>Recuperamos una revisión sin terminar de esta propiedad ({avance.revisados} artículos).</span>
            <Button size="sm" variant="secondary" onClick={empezarDeCero}>Empezar de cero</Button>
          </div>
        )}

        {articulos.length === 0 && <p style={{ ...tenue, fontStyle: 'italic' }}>Esta propiedad no tiene artículos registrados.</p>}

        {grupos.map(g => {
          const visibles = soloPendientes ? g.articulos.filter(a => !marcas[a.id]) : g.articulos
          if (visibles.length === 0) return null
          const hechos = g.articulos.filter(a => marcas[a.id]).length
          return (
            <section key={g.ambiente} aria-label={g.ambiente}>
              <h3 style={tituloAmbiente}>
                <span>{g.ambiente}</span>
                <span style={{ ...tenue, fontWeight: 500 }}>{hechos} de {g.articulos.length}</span>
              </h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                {visibles.map(a => {
                  const m = marcas[a.id]
                  const revisado = !!m
                  const cambio = revisado && cambia(a, m)
                  return (
                    <div key={a.id} style={{
                      ...tarjeta,
                      borderColor: cambio ? 'var(--at-warning, #b45309)' : revisado ? 'var(--at-success-border, #86efac)' : 'var(--at-line)',
                      background: revisado ? 'var(--at-surface)' : 'var(--at-surface-2)',
                    }}>
                      <div style={{ display: 'flex', gap: '0.6rem', alignItems: 'flex-start' }}>
                        {a.fotos.length > 0 && <ImageGallery urls={a.fotos} maxVisible={1} bucket={BUCKET_RENTAS_INVENTARIO} />}
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <div style={{ fontWeight: 700, overflowWrap: 'anywhere' }}>
                            {revisado && <span aria-hidden="true">✓ </span>}{a.nombre}
                            {a.cantidad !== 1 && <span style={{ fontWeight: 500 }}> × {a.cantidad}</span>}
                          </div>
                          <div style={tenue}>
                            Estaba: {ESTADO_ARTICULO_LABEL[a.estado]}{a.requiere_reemplazo ? ' · por reemplazar' : ''}
                            {a.fecha_revision ? ` · revisado ${formatFechaCalendario(a.fecha_revision)}` : ' · nunca revisado'}
                            {a.numero_serie ? ` · Serie ${a.numero_serie}` : ''}
                          </div>
                        </div>
                        {revisado && (
                          <button type="button" onClick={() => desmarcar(a.id)} aria-label={`Quitar la revisión de ${a.nombre}`}
                            style={{ background: 'none', border: 'none', color: 'var(--at-ink-3)', fontSize: 12, textDecoration: 'underline', cursor: 'pointer', padding: 4 }}>
                            Deshacer
                          </button>
                        )}
                      </div>

                      <div role="radiogroup" aria-label={`Estado de ${a.nombre}`} style={{ display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0, 1fr))', gap: 6, marginTop: 8 }}>
                        {ESTADOS_ARTICULO.map(e => {
                          const elegido = m?.estado === e
                          return (
                            <button key={e} type="button" role="radio" aria-checked={elegido}
                              onClick={() => marcar(a, { estado: e })}
                              style={{
                                padding: '0.55rem 0.2rem', borderRadius: 8, fontSize: 13, fontWeight: 700, cursor: 'pointer', minHeight: 44,
                                border: `1.5px solid ${elegido ? COLOR_ESTADO[e] : 'var(--at-line-strong)'}`,
                                background: elegido ? COLOR_ESTADO[e] : 'var(--at-surface)',
                                color: elegido ? '#fff' : 'var(--at-ink)',
                              }}>
                              {ESTADO_ARTICULO_LABEL[e]}
                            </button>
                          )
                        })}
                      </div>

                      {revisado && (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginTop: 8 }}>
                          <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 14, cursor: 'pointer', minHeight: 32 }}>
                            <input type="checkbox" checked={m.requiere_reemplazo} style={{ width: 18, height: 18 }}
                              onChange={ev => marcar(a, { requiere_reemplazo: ev.target.checked })} />
                            Necesita reemplazo
                          </label>
                          <input type="text" value={m.nota} maxLength={MAX_NOTA_REVISION}
                            onChange={ev => marcar(a, { nota: ev.target.value })}
                            aria-label={`Observación de ${a.nombre}`}
                            placeholder={m.requiere_reemplazo || m.estado !== 'bueno' ? '¿Qué le pasa? (opcional)' : 'Observación (opcional)'}
                            style={campo} />
                        </div>
                      )}
                    </div>
                  )
                })}
              </div>
            </section>
          )
        })}

        {soloPendientes && avance.pendientes === 0 && avance.total > 0 && (
          <p style={{ ...tenue, fontStyle: 'italic' }}>No queda nada pendiente. Ya puedes terminar la revisión.</p>
        )}

        <div>
          <label htmlFor="rev-notas" style={etiqueta}>Notas generales de la revisión</label>
          <textarea id="rev-notas" value={notas} onChange={e => setNotas(e.target.value)} rows={2} maxLength={1000} style={campo}
            placeholder="Por ejemplo: revisión tras la salida del huésped del 28." />
        </div>
      </div>
    </EditModal>
  )
}

const llenar: CSSProperties = { flex: '1 1 auto' }
// Borde en propiedades sueltas: cada tarjeta le cambia sólo el color según su avance.
const tarjeta: CSSProperties = { borderWidth: 1.5, borderStyle: 'solid', borderColor: 'var(--at-line)', borderRadius: 10, padding: '0.7rem' }
const tituloAmbiente: CSSProperties = {
  display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: '0.5rem',
  margin: '0.2rem 0 0.5rem', fontSize: 15, fontWeight: 700, position: 'sticky', top: 0, zIndex: 1,
  background: 'var(--at-surface)', padding: '0.35rem 0', borderBottom: '2px solid var(--at-line)',
}
const aviso: CSSProperties = {
  padding: '0.6rem 0.8rem', borderRadius: 8, fontSize: 13,
  background: 'var(--at-warning-tint, #fffbeb)', border: '1px solid var(--at-warning-border, #fcd34d)',
}
