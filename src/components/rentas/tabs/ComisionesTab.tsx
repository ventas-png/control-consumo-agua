import { useEffect, useMemo, useState } from 'react'
import type {
  CargoReservaRenta, ConceptoRenta, ContratoRenta, LiquidacionRenta, NotaCobroRenta, PropiedadRenta, Proyecto, ReservaUnificada, TipoLineaNota,
} from '../../../types'
import {
  ESTADO_NOTA_LABEL, TIPO_LINEA_LABEL, folioNota, lineaAForm, lineasDeFormulario, propuestaNota, totalNota, type LineaForm,
} from '../../../domain/rentas/cobros'
import { MONEDA_DEFECTO, esAdministracion, esMes, mesDesplazado, nombreMes } from '../../../domain/rentas/finanzas'
import { mensajeErrorRentas } from '../../../domain/rentas/logica'
import { useNotasCobroMutations } from '../../../domain/rentas/mutations'
import { formatCurrency, formatFechaCalendario } from '../../../lib/format'
import { confirm, notify } from '../../shared/Dialog'
import { Button } from '../../shared/Button'
import { EmptyState } from '../../shared/EmptyState'
import { StatusBadge } from '../../shared/StatusBadge'
import type { PermisosModulo } from '../RentasSection'
import { SelectMoneda } from '../finanzas/SelectMoneda'
import { OpcionesPropiedad } from '../OpcionesPropiedad'
import { barraFiltros, campo, encabezadoTab, fila, tenue, td, th, thead } from '../ui'

interface Props {
  propiedades: PropiedadRenta[]
  proyectos: Pick<Proyecto, 'id' | 'nombre'>[]
  reservas: ReservaUnificada[]
  contratos: ContratoRenta[]
  conceptos: ConceptoRenta[]
  liquidaciones: Map<string, LiquidacionRenta>
  notas: NotaCobroRenta[]
  /** Adicionales y reclamos: los cobrados con comisión suman a la base de la comisión. */
  cargos?: CargoReservaRenta[]
  companyId: string
  hoy: string
  /** Las notas usan los permisos de Finanzas. */
  permisos: PermisosModulo
}

const TONO_NOTA = { borrador: 'neutral', emitida: 'warning', pagada: 'success', anulada: 'danger' } as const

/**
 * Comisiones y servicios: la nota de cobro de la administradora al propietario
 * por propiedad y mes. Propone la comisión (con el contrato de administración)
 * y una limpieza por cada salida; el operario agrega limpiezas extra y otros
 * servicios, la guarda como borrador, la emite (recibe número), la marca
 * pagada o la anula, y la descarga en PDF.
 */
export default function ComisionesTab({ propiedades, proyectos, reservas, contratos, conceptos, liquidaciones, notas, cargos = [], companyId, hoy, permisos }: Props) {
  const [mes, setMes] = useState(hoy.slice(0, 7))
  const [propiedadId, setPropiedadId] = useState(propiedades[0]?.id ?? '')
  const [moneda, setMoneda] = useState(MONEDA_DEFECTO)
  const [filas, setFilas] = useState<LineaForm[]>([])
  const [notasTexto, setNotasTexto] = useState('')
  const [fechaPago, setFechaPago] = useState(hoy)
  const [generando, setGenerando] = useState(false)
  const { crear, actualizar, eliminar } = useNotasCobroMutations(companyId)
  const ocupado = crear.isPending || actualizar.isPending || eliminar.isPending

  useEffect(() => { if (!propiedadId && propiedades[0]) setPropiedadId(propiedades[0].id) }, [propiedades, propiedadId])

  const propiedad = propiedades.find(p => p.id === propiedadId)
  const nombreProyecto = useMemo(() => new Map(proyectos.map(p => [p.id, p.nombre])), [proyectos])
  // La nota viva del mes (una por propiedad y periodo); las anuladas quedan en el historial.
  const nota = notas.find(n => n.propiedad_id === propiedadId && n.periodo === mes && n.estado !== 'anulada')
  const editable = !nota ? permisos.crear : nota.estado === 'borrador' && permisos.editar

  const propuesta = useMemo(() => propiedad ? propuestaNota({
    propiedad, mes, moneda, conceptos, liquidaciones,
    reservas: reservas.filter(r => r.propiedad_id === propiedad.id),
    contratos: contratos.filter(c => c.propiedad_id === propiedad.id),
    cargos: cargos.filter(c => c.propiedad_id === propiedad.id),
  }) : [], [propiedad, mes, moneda, conceptos, liquidaciones, reservas, contratos, cargos])

  const propuestaClave = JSON.stringify(propuesta)
  // Limpiezas de salida sin tarifa cobrada en su desglose ni precio de la propiedad.
  const limpiezasSinPrecio = propuesta.some(l => l.tipo === 'limpieza' && l.precio === 0)

  // Al cambiar de propiedad, mes o moneda (o al guardarse la nota) se recarga el formulario.
  useEffect(() => {
    if (nota) {
      setFilas(nota.lineas.map(lineaAForm))
      setNotasTexto(nota.notas ?? '')
      setMoneda(nota.moneda)
    } else {
      setFilas(propuesta.map(lineaAForm))
      setNotasTexto('')
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- se recarga por identidad de nota y llave; sin nota, también si la propuesta cambia de verdad (p. ej. al llegar los desgloses).
  }, [nota?.id, nota?.updated_at, propiedadId, mes, moneda, nota ? '' : propuestaClave])

  const validas = lineasDeFormulario(filas)
  const total = 'lineas' in validas ? totalNota(validas.lineas) : null
  const $ = (n: number) => formatCurrency(n, moneda)

  // El propietario al que se le cobra: el del contrato de administración vigente o el de la propiedad.
  const propietario = useMemo(() => {
    const admin = contratos.find(c => c.propiedad_id === propiedadId && esAdministracion(c) && c.estado === 'vigente')
    return admin?.inquilino_nombre ?? propiedad?.propietario_nombre ?? null
  }, [contratos, propiedadId, propiedad])

  const cambiar = (i: number, k: keyof LineaForm, v: string) =>
    setFilas(prev => prev.map((f, j) => (j === i ? { ...f, [k]: v } : f)))
  const agregar = (tipo: TipoLineaNota) => setFilas(prev => [...prev, {
    tipo, descripcion: TIPO_LINEA_LABEL[tipo], fecha: '', cantidad: '1',
    precio: tipo === 'limpieza_extra' && propiedad?.tarifa_limpieza != null ? String(propiedad.tarifa_limpieza) : '',
  }])
  const quitar = (i: number) => setFilas(prev => prev.filter((_, j) => j !== i))

  const datos = () => {
    if ('error' in validas) { notify({ variant: 'error', title: validas.error }); return null }
    return { lineas: validas.lineas, total: totalNota(validas.lineas), moneda, notas: notasTexto.trim() || null }
  }

  const guardar = async (): Promise<string | null> => {
    const d = datos()
    if (!d || !propiedad) return null
    try {
      if (nota) { await actualizar.mutateAsync({ id: nota.id, patch: d }); return nota.id }
      return await crear.mutateAsync({
        company_id: companyId, propiedad_id: propiedad.id, periodo: mes, estado: 'borrador', numero: null,
        emitida_en: null, pagada_en: null, ...d,
      })
    } catch (e) {
      notify({ variant: 'error', title: 'No se pudo guardar la nota', text: mensajeErrorRentas(e, 'Intenta de nuevo.') })
      return null
    }
  }

  const guardarBorrador = async () => {
    if (await guardar()) notify({ variant: 'success', title: 'Borrador guardado', duration: 1500 })
  }

  const emitir = async () => {
    if (!listaParaEmitir()) return
    const { isConfirmed } = await confirm({
      title: '¿Emitir la nota de cobro?',
      text: 'Recibe su número y ya no se puede cambiar; para corregirla habrá que anularla y hacer otra.',
      icon: 'question', confirmText: 'Emitir',
    })
    if (!isConfirmed) return
    const id = await guardar()
    if (!id) return
    try {
      await actualizar.mutateAsync({ id, patch: { estado: 'emitida' } })
      notify({ variant: 'success', title: 'Nota emitida', duration: 1500 })
    } catch (e) {
      notify({ variant: 'error', title: 'No se pudo emitir', text: mensajeErrorRentas(e, 'Intenta de nuevo.') })
    }
  }
  /** Antes de emitir: líneas válidas y al menos una. */
  const listaParaEmitir = () => {
    const d = datos()
    if (!d) return false
    if (d.lineas.length === 0) { notify({ variant: 'error', title: 'Agrega al menos una línea' }); return false }
    return true
  }

  const cambiarEstado = async (patch: Partial<NotaCobroRenta>, ok: string) => {
    if (!nota) return
    try {
      await actualizar.mutateAsync({ id: nota.id, patch })
      notify({ variant: 'success', title: ok, duration: 1500 })
    } catch (e) {
      notify({ variant: 'error', title: 'No se pudo cambiar el estado', text: mensajeErrorRentas(e, 'Intenta de nuevo.') })
    }
  }
  const anular = async () => {
    const { isConfirmed } = await confirm({
      title: '¿Anular la nota?', text: 'Queda en el historial como anulada y el mes admite una nota nueva.',
      icon: 'warning', variant: 'danger', confirmText: 'Anular',
    })
    if (isConfirmed) await cambiarEstado({ estado: 'anulada' }, 'Nota anulada')
  }
  const borrarBorrador = async () => {
    if (!nota) return
    const { isConfirmed } = await confirm({ title: '¿Eliminar el borrador?', icon: 'warning', variant: 'danger', confirmText: 'Eliminar' })
    if (!isConfirmed) return
    try {
      await eliminar.mutateAsync(nota.id)
      notify({ variant: 'success', title: 'Borrador eliminado', duration: 1500 })
    } catch (e) {
      notify({ variant: 'error', title: 'No se pudo eliminar', text: mensajeErrorRentas(e, 'Intenta de nuevo.') })
    }
  }

  const descargar = async () => {
    if (!propiedad || generando) return
    const d = nota ? null : datos()
    if (!nota && !d) return
    setGenerando(true)
    try {
      const { descargarNotaCobro } = await import('../cobros/notaCobroPdf')
      await descargarNotaCobro({
        propiedad, propietario,
        proyecto: propiedad.project_id ? nombreProyecto.get(propiedad.project_id) ?? 'Condominio' : null,
        nota: nota ?? { numero: null, estado: 'borrador', periodo: mes, emitida_en: null, pagada_en: null, ...d! },
      })
    } catch {
      notify({ variant: 'error', title: 'No se pudo generar el PDF', text: 'Intenta de nuevo.' })
    } finally {
      setGenerando(false)
    }
  }

  const notasDelMes = notas.filter(n => n.periodo === mes)
    .sort((a, b) => (a.numero ?? Infinity) - (b.numero ?? Infinity))

  if (propiedades.length === 0) {
    return <EmptyState icon="🧾" title="Aún no hay propiedades en renta"
      description="Registra las propiedades en la pestaña Propiedades. Aquí armarás la nota de cobro de cada mes: comisión, limpiezas y servicios." />
  }

  return (
    <div>
      <div style={encabezadoTab}>
        <div>
          <h2 style={{ margin: 0 }}>Comisiones y servicios</h2>
          <div style={{ ...tenue, fontSize: '13px', marginTop: '0.2rem' }}>
            La nota de cobro al propietario: aparte de lo que recibe en su cuenta.
          </div>
        </div>
      </div>

      <div style={barraFiltros}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
          <Button size="sm" variant="secondary" onClick={() => setMes(m => mesDesplazado(m, -1))} aria-label="Mes anterior">‹</Button>
          <input type="month" aria-label="Mes" value={mes} onChange={e => { if (esMes(e.target.value)) setMes(e.target.value) }}
            style={{ ...campo, width: 'auto' }} />
          <Button size="sm" variant="secondary" onClick={() => setMes(m => mesDesplazado(m, 1))} aria-label="Mes siguiente">›</Button>
        </div>
        <select value={propiedadId} onChange={e => setPropiedadId(e.target.value)} aria-label="Propiedad" style={{ ...campo, maxWidth: '320px' }}>
          <OpcionesPropiedad propiedades={propiedades} proyectos={proyectos} />
        </select>
        <SelectMoneda id="rc-nota-moneda" ariaLabel="Moneda de la nota" value={moneda} onChange={setMoneda} disabled={!!nota && nota.estado !== 'borrador'} />
        <span style={{ ...tenue, fontSize: '13px' }}>{nombreMes(mes)}</span>
      </div>

      {propiedad && (
        <section aria-label="Nota de cobro" style={{ border: '1px solid var(--at-line)', borderRadius: '10px', padding: '1rem', background: 'var(--at-surface)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '1rem', flexWrap: 'wrap', marginBottom: '0.75rem' }}>
            <div>
              <div style={{ fontWeight: 700, fontSize: '16px' }}>
                {nota ? folioNota(nota.numero) : 'Nota nueva'} · {propiedad.nombre}
              </div>
              <div style={tenue}>Cobrar a: {propietario ?? 'sin propietario registrado'}</div>
              {nota?.emitida_en && <div style={tenue}>Emitida el {formatFechaCalendario(nota.emitida_en.slice(0, 10))}</div>}
              {nota?.pagada_en && <div style={tenue}>Pagada el {formatFechaCalendario(nota.pagada_en)}</div>}
            </div>
            <StatusBadge tone={TONO_NOTA[nota?.estado ?? 'borrador']}>{nota ? ESTADO_NOTA_LABEL[nota.estado] : 'Sin guardar'}</StatusBadge>
          </div>

          {!nota && limpiezasSinPrecio && (
            <p role="status" style={{ ...tenue, margin: '0 0 0.75rem' }}>
              Las limpiezas se sugieren con la tarifa de limpieza cobrada en cada reserva (su desglose en Reservas). Las que no la tienen van en 0:
              regístrala en el desglose o define un precio de limpieza en Propiedades.
            </p>
          )}

          <div className="table-scroll-wrapper">
            <table className="table-cards-on-mobile" style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr style={thead}>
                  <th scope="col" style={th}>Concepto</th>
                  <th scope="col" style={th}>Detalle</th>
                  <th scope="col" style={th}>Fecha</th>
                  <th scope="col" style={{ ...th, textAlign: 'right' }}>Cant.</th>
                  <th scope="col" style={{ ...th, textAlign: 'right' }}>Precio</th>
                  <th scope="col" style={{ ...th, textAlign: 'right' }}>Monto</th>
                  {editable && <th scope="col" style={th} aria-label="Quitar" />}
                </tr>
              </thead>
              <tbody>
                {filas.length === 0 && (
                  <tr><td colSpan={editable ? 7 : 6} style={{ ...td, ...tenue, fontStyle: 'italic' }}>Sin líneas: este mes no hay comisión ni salidas. Agrega limpiezas extra o servicios.</td></tr>
                )}
                {filas.map((f, i) => {
                  const cant = Number(f.cantidad), precio = Number(f.precio.replace(',', '.'))
                  const monto = Number.isFinite(cant * precio) ? Math.round(cant * precio * 100) / 100 : null
                  return (
                    <tr key={i} style={fila}>
                      <td data-label="Concepto" style={td}>{TIPO_LINEA_LABEL[f.tipo]}</td>
                      <td data-label="Detalle" style={td}>
                        {editable
                          ? <input aria-label={`Detalle de la línea ${i + 1}`} value={f.descripcion} maxLength={300} onChange={e => cambiar(i, 'descripcion', e.target.value)} style={campo} />
                          : f.descripcion}
                      </td>
                      <td data-label="Fecha" style={td}>
                        {editable
                          ? <input type="date" aria-label={`Fecha de la línea ${i + 1}`} value={f.fecha} onChange={e => cambiar(i, 'fecha', e.target.value)} style={{ ...campo, width: 'auto' }} />
                          : f.fecha ? formatFechaCalendario(f.fecha) : '—'}
                      </td>
                      <td data-label="Cant." style={{ ...td, textAlign: 'right' }}>
                        {editable
                          ? <input inputMode="numeric" aria-label={`Cantidad de la línea ${i + 1}`} value={f.cantidad} onChange={e => cambiar(i, 'cantidad', e.target.value)} style={{ ...campo, width: '4.5rem', textAlign: 'right' }} />
                          : f.cantidad}
                      </td>
                      <td data-label="Precio" style={{ ...td, textAlign: 'right' }}>
                        {editable
                          ? <input inputMode="decimal" aria-label={`Precio de la línea ${i + 1}`} value={f.precio} onChange={e => cambiar(i, 'precio', e.target.value)} style={{ ...campo, width: '7rem', textAlign: 'right' }} />
                          : $(Number(f.precio))}
                      </td>
                      <td data-label="Monto" style={{ ...td, textAlign: 'right', fontVariantNumeric: 'tabular-nums' }}>{monto === null ? '—' : $(monto)}</td>
                      {editable && (
                        <td style={td}><Button size="sm" variant="secondary" onClick={() => quitar(i)} aria-label={`Quitar la línea ${i + 1}`}>Quitar</Button></td>
                      )}
                    </tr>
                  )
                })}
              </tbody>
              <tfoot>
                <tr>
                  <td colSpan={5} style={{ ...td, fontWeight: 700, textAlign: 'right' }}>Total a pagar</td>
                  <td style={{ ...td, fontWeight: 700, textAlign: 'right', fontVariantNumeric: 'tabular-nums' }} aria-label="Total de la nota">{total === null ? '—' : $(total)}</td>
                  {editable && <td style={td} />}
                </tr>
              </tfoot>
            </table>
          </div>

          {editable && (
            <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', margin: '0.75rem 0' }}>
              <Button size="sm" variant="secondary" onClick={() => agregar('limpieza_extra')}>+ Limpieza extra</Button>
              <Button size="sm" variant="secondary" onClick={() => agregar('servicio')}>+ Servicio adicional</Button>
              <Button size="sm" variant="secondary" onClick={() => setFilas(propuesta.map(lineaAForm))}>Recalcular comisión y limpiezas</Button>
            </div>
          )}

          <div style={{ marginTop: '0.5rem' }}>
            <label htmlFor="rc-nota-notas" style={{ ...tenue, display: 'block', marginBottom: '0.25rem' }}>Notas para el propietario</label>
            <textarea id="rc-nota-notas" value={notasTexto} onChange={e => setNotasTexto(e.target.value)} rows={2} maxLength={2000}
              disabled={!editable} style={campo} />
          </div>

          <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', marginTop: '0.9rem', alignItems: 'center' }}>
            {editable && <Button variant="secondary" onClick={() => void guardarBorrador()} disabled={ocupado}>Guardar borrador</Button>}
            {editable && permisos.editar && <Button onClick={() => void emitir()} disabled={ocupado}>Emitir nota</Button>}
            {nota?.estado === 'borrador' && permisos.eliminar && <Button variant="danger" onClick={() => void borrarBorrador()} disabled={ocupado}>Eliminar borrador</Button>}
            {nota?.estado === 'emitida' && permisos.editar && (
              <>
                <input type="date" aria-label="Fecha de pago" value={fechaPago} onChange={e => setFechaPago(e.target.value)} style={{ ...campo, width: 'auto' }} />
                <Button onClick={() => void cambiarEstado({ estado: 'pagada', pagada_en: fechaPago }, 'Nota marcada como pagada')} disabled={ocupado || !fechaPago}>Marcar pagada</Button>
              </>
            )}
            {nota?.estado === 'pagada' && permisos.editar && (
              <Button variant="secondary" onClick={() => void cambiarEstado({ estado: 'emitida', pagada_en: null }, 'Pago deshecho')} disabled={ocupado}>Deshacer pago</Button>
            )}
            {nota && (nota.estado === 'emitida' || nota.estado === 'pagada') && permisos.editar && (
              <Button variant="danger" onClick={() => void anular()} disabled={ocupado}>Anular</Button>
            )}
            <Button variant="secondary" onClick={() => void descargar()} loading={generando} loadingText="Generando...">Descargar PDF</Button>
          </div>
        </section>
      )}

      <h3 style={{ margin: '1.5rem 0 0.5rem', fontSize: '15px' }}>Notas de {nombreMes(mes)}</h3>
      {notasDelMes.length === 0 ? (
        <p style={{ ...tenue, fontStyle: 'italic' }}>Aún no hay notas este mes.</p>
      ) : (
        <div className="table-scroll-wrapper">
          <table className="table-cards-on-mobile" style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr style={thead}>
                <th scope="col" style={th}>Folio</th>
                <th scope="col" style={th}>Propiedad</th>
                <th scope="col" style={{ ...th, textAlign: 'right' }}>Total</th>
                <th scope="col" style={th}>Estado</th>
              </tr>
            </thead>
            <tbody>
              {notasDelMes.map(n => (
                <tr key={n.id} style={fila}>
                  <td data-label="Folio" style={td}>
                    <button type="button" onClick={() => { setPropiedadId(n.propiedad_id); setMoneda(n.moneda) }}
                      style={{ background: 'none', border: 0, padding: 0, cursor: 'pointer', font: 'inherit', color: 'var(--at-primary)', textDecoration: 'underline' }}>
                      {folioNota(n.numero)}
                    </button>
                  </td>
                  <td data-label="Propiedad" style={td}>{propiedades.find(p => p.id === n.propiedad_id)?.nombre ?? 'Propiedad'}</td>
                  <td data-label="Total" style={{ ...td, textAlign: 'right', fontVariantNumeric: 'tabular-nums' }}>{formatCurrency(n.total, n.moneda)}</td>
                  <td data-label="Estado" style={td}><StatusBadge tone={TONO_NOTA[n.estado]}>{ESTADO_NOTA_LABEL[n.estado]}</StatusBadge></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
