import { useMemo, useState } from 'react'
import type {
  CargoReservaRenta, CategoriaCargoReserva, EstadoCargoReserva, LiquidacionRenta, PropiedadRenta, Proyecto, ReservaUnificada,
  TipoCargoReserva,
} from '../../../types'
import {
  CATEGORIAS_CARGO, CATEGORIA_CARGO_LABEL, TIPOS_CARGO, TIPO_CARGO_LABEL, cargoAbierto, cargoDeFormulario, claveReservaDeCargo,
  cobradoEnMes, cobroDeFormulario, comisionablePorDefecto, etiquetaEstadoCargo, etiquetaReserva, montoPorCobrar, pendientePorMoneda, reconocidoParcial,
  type CargoForm,
} from '../../../domain/rentas/cargos'
import { MONEDA_DEFECTO, monedaDeReserva } from '../../../domain/rentas/finanzas'
import { mensajeErrorRentas } from '../../../domain/rentas/logica'
import { useCargosReservaMutations } from '../../../domain/rentas/mutations'
import { formatCurrency, formatFechaCalendario } from '../../../lib/format'
import { confirm, notify } from '../../shared/Dialog'
import { Button } from '../../shared/Button'
import { EditModal } from '../../shared/EditModal'
import { EmptyState } from '../../shared/EmptyState'
import { FilterChips } from '../../shared/FilterChips'
import { StatTile } from '../../shared/StatTile'
import { StatusBadge } from '../../shared/StatusBadge'
import type { PermisosModulo } from '../RentasSection'
import { SelectMoneda } from '../finanzas/SelectMoneda'
import { OpcionesPropiedad } from '../OpcionesPropiedad'
import {
  accionesFila, barraFiltros, campo, encabezadoTab, etiqueta, fila, rejilla, rejillaTiles, td, tenue, th, thead,
} from '../ui'

interface Props {
  propiedades: PropiedadRenta[]
  proyectos: Pick<Proyecto, 'id' | 'nombre'>[]
  reservas: ReservaUnificada[]
  liquidaciones: Map<string, LiquidacionRenta>
  cargos: CargoReservaRenta[]
  companyId: string
  hoy: string
  /** Los cargos usan los permisos de Reservas. */
  permisos: PermisosModulo
}

type Vista = 'abiertos' | 'cobrados' | 'todos'
const TONO_CARGO: Record<EstadoCargoReserva, 'warning' | 'info' | 'success' | 'neutral'> = {
  pendiente: 'warning', en_proceso: 'info', cobrado: 'success', descartado: 'neutral',
}
const num = { textAlign: 'right', fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap' } as const

/**
 * Adicionales y reclamos: lo que los huéspedes pidieron y no pagaron en el
 * momento (limpiezas, early check-in, compras…) y los reclamos por daños o
 * faltantes, cada uno ligado a su reserva. Quedan a la vista hasta que se
 * cobran (o se anulan / rechazan); lo cobrado entra al estado mensual del
 * propietario en el mes en que se cobró.
 */
export default function CargosTab({ propiedades, proyectos, reservas, liquidaciones, cargos, companyId, hoy, permisos }: Props) {
  const [vista, setVista] = useState<Vista>('abiertos')
  const [tipo, setTipo] = useState<TipoCargoReserva | ''>('')
  const [propiedadId, setPropiedadId] = useState('')
  const [editando, setEditando] = useState<CargoReservaRenta | 'nuevo' | null>(null)
  const [form, setForm] = useState<CargoForm & { estado: EstadoCargoReserva } | null>(null)
  const [cobrando, setCobrando] = useState<CargoReservaRenta | null>(null)
  const [cobro, setCobro] = useState({ fecha: hoy, monto: '' })
  const { crear, actualizar, eliminar } = useCargosReservaMutations(companyId)
  const guardando = crear.isPending || actualizar.isPending
  // El monto reconocido es menor que lo reclamado: la justificación pasa a ser obligatoria.
  const parcialEnForm = (() => {
    if (!form || form.reconocido.trim() === '') return false
    const n = (t: string) => Number(t.replace(/,/g, ''))
    return n(form.reconocido) < n(form.monto)
  })()

  const propiedadPorId = useMemo(() => new Map(propiedades.map(p => [p.id, p])), [propiedades])
  const reservaPorClave = useMemo(() => new Map(reservas.map(r => [`${r.origen}:${r.id}`, r])), [reservas])

  const visibles = useMemo(() => cargos
    .filter(c => (vista === 'abiertos' ? cargoAbierto(c) : vista === 'cobrados' ? c.estado === 'cobrado' : true))
    .filter(c => !tipo || c.tipo === tipo)
    .filter(c => !propiedadId || c.propiedad_id === propiedadId)
    .sort((a, b) => vista === 'cobrados'
      ? (b.cobrado_en ?? '').localeCompare(a.cobrado_en ?? '')
      : a.fecha.localeCompare(b.fecha) || a.created_at.localeCompare(b.created_at)),
  [cargos, vista, tipo, propiedadId])

  const alcance = useMemo(() => cargos.filter(c => !propiedadId || c.propiedad_id === propiedadId), [cargos, propiedadId])
  const porCobrar = useMemo(() => pendientePorMoneda(alcance), [alcance])
  const reclamosAbiertos = alcance.filter(c => c.tipo === 'reclamo' && cargoAbierto(c)).length
  const cobradoMes = useMemo(() => cobradoEnMes(alcance, hoy.slice(0, 7)), [alcance, hoy])

  const set = <K extends keyof CargoForm | 'estado'>(k: K, v: (CargoForm & { estado: EstadoCargoReserva })[K]) =>
    setForm(prev => (prev ? { ...prev, [k]: v } : prev))

  /** Reservas de la propiedad del formulario, de la más reciente a la más vieja. */
  const reservasDePropiedad = useMemo(() => (form?.propiedad_id
    ? reservas.filter(r => r.propiedad_id === form.propiedad_id).sort((a, b) => b.fecha_entrada.localeCompare(a.fecha_entrada))
    : []), [reservas, form?.propiedad_id])

  const abrir = (c: CargoReservaRenta | 'nuevo') => {
    if (c === 'nuevo') {
      const prop = propiedadId || (propiedades.length === 1 ? propiedades[0].id : '')
      setForm({
        propiedad_id: prop, reserva: '', tipo: 'adicional', categoria: 'limpieza', descripcion: '', fecha: hoy, monto: '',
        moneda: MONEDA_DEFECTO, comisionable: comisionablePorDefecto('adicional'), reconocido: '', justificacion: '',
        referencia: '', notas: '', estado: 'pendiente',
      })
    } else {
      setForm({
        propiedad_id: c.propiedad_id, reserva: claveReservaDeCargo(c), tipo: c.tipo, categoria: c.categoria, descripcion: c.descripcion,
        fecha: c.fecha, monto: String(c.monto), moneda: c.moneda, comisionable: c.comisionable,
        reconocido: c.monto_reconocido === null ? '' : String(c.monto_reconocido), justificacion: c.justificacion ?? '',
        referencia: c.referencia ?? '', notas: c.notas ?? '', estado: c.estado,
      })
    }
    setEditando(c)
  }
  const cerrar = () => { if (!guardando) setEditando(null) }

  const elegirReserva = (clave: string) => {
    const r = reservaPorClave.get(clave)
    setForm(prev => (prev ? {
      ...prev, reserva: clave,
      // El cargo nace en la moneda del desglose de la reserva.
      moneda: r ? monedaDeReserva(r, liquidaciones) : prev.moneda,
    } : prev))
  }
  const elegirTipo = (t: TipoCargoReserva) => setForm(prev => (prev ? {
    ...prev, tipo: t, comisionable: comisionablePorDefecto(t),
    categoria: CATEGORIAS_CARGO[t].includes(prev.categoria) ? prev.categoria : CATEGORIAS_CARGO[t][0],
  } : prev))

  const guardar = async () => {
    if (!form || !editando || guardando) return
    const v = cargoDeFormulario(form, reservas)
    if (!v.ok) { notify({ variant: 'error', title: v.error }); return }
    try {
      if (editando === 'nuevo') {
        await crear.mutateAsync({ company_id: companyId, ...v.datos, estado: 'pendiente', cobrado_en: null, monto_cobrado: null })
      } else {
        // Desde el formulario no se marca cobrado (eso pide fecha y monto): sólo pendiente, en proceso o descartado.
        const estado = editando.estado === 'cobrado' ? 'cobrado' : form.estado
        await actualizar.mutateAsync({ id: editando.id, patch: { ...v.datos, estado } })
      }
      setEditando(null)
      notify({ variant: 'success', title: editando === 'nuevo' ? 'Cargo registrado' : 'Cargo actualizado', duration: 1500 })
    } catch (e) {
      notify({ variant: 'error', title: 'No se pudo guardar', text: mensajeErrorRentas(e, 'Intenta de nuevo.') })
    }
  }

  const abrirCobro = (c: CargoReservaRenta) => { setCobro({ fecha: hoy, monto: String(montoPorCobrar(c)) }); setCobrando(c) }
  const registrarCobro = async () => {
    if (!cobrando || actualizar.isPending) return
    const v = cobroDeFormulario(cobro)
    if (!v.ok) { notify({ variant: 'error', title: v.error }); return }
    try {
      await actualizar.mutateAsync({ id: cobrando.id, patch: { estado: 'cobrado', cobrado_en: v.cobrado_en, monto_cobrado: v.monto_cobrado } })
      setCobrando(null)
      notify({ variant: 'success', title: 'Cobro registrado', text: 'Entra al estado mensual del propietario en el mes del cobro.', duration: 2500 })
    } catch (e) {
      notify({ variant: 'error', title: 'No se pudo registrar el cobro', text: mensajeErrorRentas(e, 'Intenta de nuevo.') })
    }
  }
  const cambiarEstado = async (c: CargoReservaRenta, estado: Exclude<EstadoCargoReserva, 'cobrado'>, titulo: string) => {
    if (c.estado === 'cobrado') {
      const { isConfirmed } = await confirm({
        title: '¿Deshacer el cobro?', text: 'Saldrá del estado mensual del propietario del mes en que se cobró.',
        icon: 'warning', confirmText: 'Deshacer',
      })
      if (!isConfirmed) return
    }
    try {
      await actualizar.mutateAsync({ id: c.id, patch: { estado, cobrado_en: null, monto_cobrado: null } })
      notify({ variant: 'success', title: titulo, duration: 1500 })
    } catch (e) {
      notify({ variant: 'error', title: 'No se pudo cambiar el estado', text: mensajeErrorRentas(e, 'Intenta de nuevo.') })
    }
  }
  const borrar = async (c: CargoReservaRenta) => {
    const { isConfirmed } = await confirm({
      title: '¿Eliminar el cargo?', text: `${c.descripcion} — ${formatCurrency(c.monto, c.moneda)}.`,
      icon: 'warning', variant: 'danger', confirmText: 'Eliminar',
    })
    if (!isConfirmed) return
    try {
      await eliminar.mutateAsync(c.id)
    } catch (e) {
      notify({ variant: 'error', title: 'No se pudo eliminar', text: mensajeErrorRentas(e, 'Intenta de nuevo.') })
    }
  }

  if (propiedades.length === 0) {
    return <EmptyState icon="📌" title="Aún no hay propiedades en renta"
      description="Registra las propiedades y sus reservas. Aquí llevarás los adicionales por cobrar y los reclamos de cada reserva." />
  }

  const sumaMonedas = (xs: { moneda: string; total: number }[]) =>
    xs.length === 0 ? formatCurrency(0, MONEDA_DEFECTO) : xs.map(x => formatCurrency(x.total, x.moneda)).join(' · ')

  return (
    <div>
      <div style={encabezadoTab}>
        <div>
          <h2 style={{ margin: 0 }}>Adicionales y reclamos</h2>
          <div style={{ ...tenue, fontSize: '13px', marginTop: '0.2rem' }}>
            Lo que está en proceso de cobro, por reserva. Lo cobrado entra al estado mensual del propietario en el mes del cobro.
          </div>
        </div>
        {permisos.crear && <Button onClick={() => abrir('nuevo')}>+ Registrar cargo</Button>}
      </div>

      <div style={{ ...rejillaTiles, marginBottom: '1rem' }}>
        <StatTile label="Por cobrar" value={sumaMonedas(porCobrar)} icon="⏳" tone={porCobrar.length > 0 ? 'warning' : undefined}
          hint={`${porCobrar.reduce((a, x) => a + x.cantidad, 0)} cargo(s) pendientes o en proceso`} />
        <StatTile label="Reclamos abiertos" value={String(reclamosAbiertos)} icon="⚠️" hint="Daños y faltantes sin resolver" />
        <StatTile label="Cobrado este mes" value={sumaMonedas(cobradoMes)} icon="✅" hint="Entra al reporte de este mes" />
      </div>

      <div style={barraFiltros}>
        <FilterChips<Vista> ariaLabel="Estado" value={vista} onChange={setVista}
          options={[{ value: 'abiertos', label: 'Por cobrar' }, { value: 'cobrados', label: 'Cobrados' }, { value: 'todos', label: 'Todos' }]} />
        <select aria-label="Tipo" value={tipo} onChange={e => setTipo(e.target.value as TipoCargoReserva | '')} style={{ ...campo, width: 'auto' }}>
          <option value="">Adicionales y reclamos</option>
          {TIPOS_CARGO.map(t => <option key={t} value={t}>{t === 'adicional' ? 'Sólo adicionales' : 'Sólo reclamos'}</option>)}
        </select>
        <select aria-label="Propiedad" value={propiedadId} onChange={e => setPropiedadId(e.target.value)} style={{ ...campo, maxWidth: '320px' }}>
          <option value="">Todas las propiedades</option>
          <OpcionesPropiedad propiedades={propiedades} proyectos={proyectos} />
        </select>
      </div>

      {visibles.length === 0 ? (
        <p style={{ ...tenue, fontStyle: 'italic' }}>
          {vista === 'abiertos' ? 'No hay nada pendiente de cobro.' : vista === 'cobrados' ? 'Aún no hay cargos cobrados.' : 'Sin cargos registrados.'}
        </p>
      ) : (
        <div className="table-scroll-wrapper">
          <table className="table-cards-on-mobile" style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr style={thead}>
                <th scope="col" style={th}>Fecha</th>
                <th scope="col" style={th}>Cargo</th>
                <th scope="col" style={th}>Reserva</th>
                <th scope="col" style={{ ...th, textAlign: 'right' }}>Monto</th>
                <th scope="col" style={th}>Estado</th>
                {(permisos.editar || permisos.eliminar) && <th scope="col" style={{ ...th, textAlign: 'center' }}>Acciones</th>}
              </tr>
            </thead>
            <tbody>
              {visibles.map(c => {
                const r = reservaPorClave.get(claveReservaDeCargo(c))
                const prop = propiedadPorId.get(c.propiedad_id)
                return (
                  <tr key={c.id} style={fila}>
                    <td data-label="Fecha" style={td}>{formatFechaCalendario(c.fecha)}</td>
                    <td data-label="Cargo" style={td}><div>
                      <div style={{ fontWeight: 600 }}>{c.descripcion}</div>
                      <div style={tenue}>
                        {[`${TIPO_CARGO_LABEL[c.tipo]} · ${CATEGORIA_CARGO_LABEL[c.categoria]}`, c.referencia ? `Ref. ${c.referencia}` : null,
                          c.comisionable ? 'lleva comisión' : 'sin comisión'].filter(Boolean).join(' · ')}
                      </div>
                      {c.justificacion && (
                        <div style={{ ...tenue, marginTop: '0.2rem' }}>Justificación: {c.justificacion}</div>
                      )}
                      {c.notas && <div style={{ ...tenue, marginTop: '0.2rem' }}>{c.notas}</div>}
                    </div></td>
                    <td data-label="Reserva" style={td}><div>
                      <div>{prop?.nombre ?? 'Propiedad'}</div>
                      <div style={tenue}>{r ? etiquetaReserva(r) : 'Reserva no visible'}</div>
                    </div></td>
                    <td data-label="Monto" style={{ ...td, ...num }}><div>
                      <div>{formatCurrency(c.monto, c.moneda)}</div>
                      {c.monto_reconocido !== null && reconocidoParcial(c) && (
                        <div style={tenue}>Reconocido {formatCurrency(c.monto_reconocido, c.moneda)}</div>
                      )}
                      {c.estado === 'cobrado' && c.monto_cobrado !== null && (
                        <div style={tenue}>
                          Cobrado {formatCurrency(c.monto_cobrado, c.moneda)}{c.cobrado_en ? ` el ${formatFechaCalendario(c.cobrado_en)}` : ''}
                        </div>
                      )}
                    </div></td>
                    <td data-label="Estado" style={td}><StatusBadge tone={TONO_CARGO[c.estado]}>{etiquetaEstadoCargo(c)}</StatusBadge></td>
                    {(permisos.editar || permisos.eliminar) && (
                      <td style={{ ...td, textAlign: 'center' }}>
                        <div style={accionesFila}>
                          {permisos.editar && cargoAbierto(c) && (
                            <Button size="sm" onClick={() => abrirCobro(c)} aria-label={`Marcar cobrado: ${c.descripcion}`}>Cobrado</Button>
                          )}
                          {permisos.editar && c.estado === 'pendiente' && c.tipo === 'reclamo' && (
                            <Button size="sm" variant="secondary" onClick={() => void cambiarEstado(c, 'en_proceso', 'Reclamo en proceso')}
                              aria-label={`Pasar a en proceso: ${c.descripcion}`}>En proceso</Button>
                          )}
                          {permisos.editar && (c.estado === 'cobrado' || c.estado === 'descartado') && (
                            <Button size="sm" variant="secondary" onClick={() => void cambiarEstado(c, 'pendiente', 'De vuelta a pendiente')}
                              aria-label={`Volver a pendiente: ${c.descripcion}`}>{c.estado === 'cobrado' ? 'Deshacer cobro' : 'Reabrir'}</Button>
                          )}
                          {permisos.editar && <Button size="sm" variant="secondary" onClick={() => abrir(c)} aria-label={`Editar: ${c.descripcion}`}>Editar</Button>}
                          {permisos.eliminar && c.estado !== 'cobrado' && (
                            <Button size="sm" variant="danger" onClick={() => void borrar(c)} aria-label={`Eliminar: ${c.descripcion}`}>Eliminar</Button>
                          )}
                        </div>
                      </td>
                    )}
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}

      {editando && form && (
        <EditModal title={editando === 'nuevo' ? 'Nuevo adicional o reclamo' : 'Editar cargo'} onClose={cerrar} size="md" fullScreenOnMobile
          closeOnBackdropClick={!guardando} closeOnEscape={!guardando}
          footer={<>
            <Button variant="secondary" onClick={cerrar} disabled={guardando}>Cancelar</Button>
            <Button type="submit" form="rentas-cargo-form" loading={guardando} loadingText="Guardando...">Guardar</Button>
          </>}>
          <form id="rentas-cargo-form" onSubmit={e => { e.preventDefault(); void guardar() }} style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem' }}>
            <div style={rejilla(200)}>
              <div>
                <label htmlFor="rcg-propiedad" style={etiqueta}>Propiedad *</label>
                <select id="rcg-propiedad" value={form.propiedad_id} style={campo}
                  onChange={e => setForm(prev => (prev ? { ...prev, propiedad_id: e.target.value, reserva: '' } : prev))}>
                  <option value="">Elige la propiedad</option>
                  <OpcionesPropiedad propiedades={propiedades} proyectos={proyectos} />
                </select>
              </div>
              <div>
                <label htmlFor="rcg-reserva" style={etiqueta}>Reserva *</label>
                <select id="rcg-reserva" value={form.reserva} onChange={e => elegirReserva(e.target.value)} style={campo} disabled={!form.propiedad_id}>
                  <option value="">{form.propiedad_id && reservasDePropiedad.length === 0 ? 'Sin reservas en esta propiedad' : 'Elige la reserva'}</option>
                  {reservasDePropiedad.map(r => (
                    <option key={`${r.origen}:${r.id}`} value={`${r.origen}:${r.id}`}>
                      {etiquetaReserva(r)}{r.estado === 'cancelada' ? ' (cancelada)' : ''}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <div style={rejilla(150)}>
              <div>
                <label htmlFor="rcg-tipo" style={etiqueta}>Tipo</label>
                <select id="rcg-tipo" value={form.tipo} onChange={e => elegirTipo(e.target.value as TipoCargoReserva)} style={campo}>
                  <option value="adicional">Adicional (lo pidió el huésped)</option>
                  <option value="reclamo">Reclamo (daño o faltante)</option>
                </select>
              </div>
              <div>
                <label htmlFor="rcg-categoria" style={etiqueta}>Categoría</label>
                <select id="rcg-categoria" value={form.categoria} onChange={e => set('categoria', e.target.value as CategoriaCargoReserva)} style={campo}>
                  {CATEGORIAS_CARGO[form.tipo].map(c => <option key={c} value={c}>{CATEGORIA_CARGO_LABEL[c]}</option>)}
                </select>
              </div>
              <div>
                <label htmlFor="rcg-fecha" style={etiqueta}>{form.tipo === 'reclamo' ? 'Fecha del incidente *' : 'Fecha *'}</label>
                <input id="rcg-fecha" type="date" value={form.fecha} onChange={e => set('fecha', e.target.value)} style={campo} />
              </div>
            </div>
            <div>
              <label htmlFor="rcg-descripcion" style={etiqueta}>Descripción *</label>
              <input id="rcg-descripcion" type="text" value={form.descripcion} onChange={e => set('descripcion', e.target.value)} style={campo} maxLength={300}
                placeholder={form.tipo === 'reclamo' ? 'Ej.: se quebró la lámpara de la sala' : 'Ej.: early check-in a las 10 am'} />
            </div>
            <div style={rejilla(150)}>
              <div>
                <label htmlFor="rcg-monto" style={etiqueta}>{form.tipo === 'reclamo' ? 'Monto reclamado' : 'Monto'} ({form.moneda}) *</label>
                <input id="rcg-monto" type="text" inputMode="decimal" value={form.monto} onChange={e => set('monto', e.target.value)} style={campo} />
              </div>
              <div>
                <label htmlFor="rcg-moneda" style={etiqueta}>Moneda</label>
                <SelectMoneda id="rcg-moneda" value={form.moneda} onChange={m => set('moneda', m)} />
              </div>
              <div>
                <label htmlFor="rcg-referencia" style={etiqueta}>Referencia</label>
                <input id="rcg-referencia" type="text" value={form.referencia} onChange={e => set('referencia', e.target.value)} style={campo} maxLength={100}
                  placeholder="N.º de caso, recibo…" />
              </div>
            </div>
            {form.tipo === 'reclamo' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
                <div style={{ maxWidth: '220px' }}>
                  <label htmlFor="rcg-reconocido" style={etiqueta}>Monto reconocido ({form.moneda})</label>
                  <input id="rcg-reconocido" type="text" inputMode="decimal" value={form.reconocido}
                    onChange={e => set('reconocido', e.target.value)} style={campo} placeholder="Sin respuesta todavía" />
                </div>
                <div>
                  <label htmlFor="rcg-justificacion" style={etiqueta}>
                    Justificación del monto reconocido{parcialEnForm ? ' *' : ''}
                  </label>
                  <textarea id="rcg-justificacion" value={form.justificacion} onChange={e => set('justificacion', e.target.value)} rows={2}
                    style={campo} maxLength={1000} placeholder="Ej.: la plataforma reconoce el 75 % por la depreciación del artículo" />
                </div>
              </div>
            )}
            {editando !== 'nuevo' && editando.estado !== 'cobrado' && (
              <div>
                <label htmlFor="rcg-estado" style={etiqueta}>Estado</label>
                <select id="rcg-estado" value={form.estado} onChange={e => set('estado', e.target.value as EstadoCargoReserva)} style={{ ...campo, width: 'auto' }}>
                  {(['pendiente', 'en_proceso', 'descartado'] as const).map(e => (
                    <option key={e} value={e}>{etiquetaEstadoCargo({ tipo: form.tipo, estado: e })}</option>
                  ))}
                </select>
              </div>
            )}
            <label style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', fontSize: '14px' }}>
              <input type="checkbox" checked={form.comisionable} onChange={e => set('comisionable', e.target.checked)} />
              Lo cobrado lleva comisión de administración
            </label>
            <div>
              <label htmlFor="rcg-notas" style={etiqueta}>Notas</label>
              <textarea id="rcg-notas" value={form.notas} onChange={e => set('notas', e.target.value)} rows={2} style={campo} maxLength={2000} />
            </div>
          </form>
        </EditModal>
      )}

      {cobrando && (
        <EditModal title="Registrar cobro" onClose={() => { if (!actualizar.isPending) setCobrando(null) }} size="sm"
          closeOnBackdropClick={!actualizar.isPending} closeOnEscape={!actualizar.isPending}
          footer={<>
            <Button variant="secondary" onClick={() => setCobrando(null)} disabled={actualizar.isPending}>Cancelar</Button>
            <Button type="submit" form="rentas-cobro-form" loading={actualizar.isPending} loadingText="Guardando...">Registrar cobro</Button>
          </>}>
          <form id="rentas-cobro-form" onSubmit={e => { e.preventDefault(); void registrarCobro() }} style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem' }}>
            <p style={{ margin: 0, fontSize: '14px' }}>
              {cobrando.descripcion} — {cobrando.tipo === 'reclamo' ? 'reclamado' : 'por cobrar'} {formatCurrency(cobrando.monto, cobrando.moneda)}
              {cobrando.monto_reconocido !== null && reconocidoParcial(cobrando)
                ? `; reconocido ${formatCurrency(cobrando.monto_reconocido, cobrando.moneda)}.` : '.'}
            </p>
            {cobrando.justificacion && <p style={{ ...tenue, margin: 0 }}>Justificación: {cobrando.justificacion}</p>}
            <div style={rejilla(150)}>
              <div>
                <label htmlFor="rcg-cobro-fecha" style={etiqueta}>Fecha de cobro *</label>
                <input id="rcg-cobro-fecha" type="date" value={cobro.fecha} onChange={e => setCobro(p => ({ ...p, fecha: e.target.value }))} style={campo} />
              </div>
              <div>
                <label htmlFor="rcg-cobro-monto" style={etiqueta}>Monto cobrado ({cobrando.moneda}) *</label>
                <input id="rcg-cobro-monto" type="text" inputMode="decimal" value={cobro.monto} onChange={e => setCobro(p => ({ ...p, monto: e.target.value }))} style={campo} />
              </div>
            </div>
            <p style={{ ...tenue, margin: 0 }}>
              Entra al estado mensual del propietario de {propiedadPorId.get(cobrando.propiedad_id)?.nombre ?? 'la propiedad'} en el mes de la fecha de cobro
              {cobrando.comisionable ? ', con comisión de administración.' : ', sin comisión.'}
            </p>
          </form>
        </EditModal>
      )}
    </div>
  )
}
