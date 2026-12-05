import { useMemo, useRef, useState } from 'react'
import type { ContratoRenta, EstadoContratoRenta, PropiedadRenta, Proyecto, TipoContratoRenta, Unidad } from '../../../types'
import {
  DIAS_AVISO_VENCIMIENTO, ESTADO_CONTRATO_LABEL, ESTADOS_CONTRATO, TIPO_CONTRATO_LABEL, TIPO_RENTA_LABEL, TIPOS_CONTRATO,
  cierreDeAdministracion, diasParaVencer, propietarioSugerido, type DatosPropietario, fotosPorBorrar, mensajeErrorRentas, numeroONulo, tarifasDeFormulario,
  type TramoForm,
} from '../../../domain/rentas/logica'
import { retirarDocumentosContrato, useContratosRentaMutations } from '../../../domain/rentas/mutations'
import { clientePropietarioDeUnidad } from '../../../domain/rentas/queries'
import { BUCKET_RENTAS_CONTRATOS } from '../../../domain/shared/buckets'
import { formatCurrency, formatFechaCalendario } from '../../../lib/format'
import { confirm, notify } from '../../shared/Dialog'
import { EditModal } from '../../shared/EditModal'
import { Button } from '../../shared/Button'
import { EmptyState } from '../../shared/EmptyState'
import { FilterChips } from '../../shared/FilterChips'
import { SecureFileLink } from '../../shared/SecureFileLink'
import { StatusBadge } from '../../shared/StatusBadge'
import type { PermisosModulo } from '../RentasSection'
import { MONEDA_DEFECTO, esAdministracion } from '../../../domain/rentas/finanzas'
import { SelectMoneda } from '../finanzas/SelectMoneda'
import { DocumentoContrato } from '../DocumentoContrato'
import { TONO_CONTRATO, accionesFila, barraFiltros, campo, encabezadoTab, etiqueta, fila, rejilla, td, tenue, th, thead } from '../ui'
import { OpcionesPropiedad } from '../OpcionesPropiedad'

interface Props {
  propiedades: PropiedadRenta[]
  /** Para agrupar el selector de propiedad por condominio. */
  proyectos?: Pick<Proyecto, 'id' | 'nombre'>[]
  contratos: ContratoRenta[]
  /** Unidades de los condominios: de la enlazada (y su cliente) se propone el propietario. */
  unidades?: Pick<Unidad, 'id' | 'propietario_nombre' | 'propietario_telefono' | 'propietario_email' | 'cliente_id'>[]
  companyId: string
  hoy: string
  permisos: PermisosModulo
  /** Llega filtrado a esta propiedad, con todos los estados (lo usa el Calendario). */
  propiedadInicial?: string
}

interface Form {
  tipo: TipoContratoRenta
  propiedad_id: string
  inquilino_nombre: string; inquilino_identificacion: string; inquilino_telefono: string; inquilino_email: string
  fecha_inicio: string; fecha_fin: string
  renta_mensual: string; deposito: string; dia_pago: string; moneda: string
  /** Administración: tramos de la comisión; el primero empieza con el contrato. */
  tramos: TramoForm[]
  documento_url: string | null
  estado: EstadoContratoRenta; notas: string
}

const txt = (v: string | number | null | undefined) => (v === null || v === undefined ? '' : String(v))
const nulo = (v: string) => (v.trim() === '' ? null : v.trim())
const tipoDe = (c: ContratoRenta): TipoContratoRenta => c.tipo ?? 'arrendamiento'
/** Quién firma con la administradora según el tipo de contrato. */
const CONTRAPARTE: Record<TipoContratoRenta, string> = { arrendamiento: 'Inquilino', administracion: 'Propietario' }

function formDe(c: ContratoRenta | undefined, hoy: string, tipo: TipoContratoRenta = 'arrendamiento'): Form {
  const inicio = c?.fecha_inicio ?? hoy
  return {
    tipo: c ? tipoDe(c) : tipo,
    propiedad_id: c?.propiedad_id ?? '',
    inquilino_nombre: c?.inquilino_nombre ?? '', inquilino_identificacion: txt(c?.inquilino_identificacion),
    inquilino_telefono: txt(c?.inquilino_telefono), inquilino_email: txt(c?.inquilino_email),
    fecha_inicio: inicio, fecha_fin: txt(c?.fecha_fin),
    renta_mensual: c && esAdministracion(c) ? '' : txt(c?.renta_mensual), deposito: txt(c?.deposito), dia_pago: txt(c?.dia_pago),
    moneda: c?.moneda ?? MONEDA_DEFECTO,
    tramos: c?.comision_tarifas?.length
      ? c.comision_tarifas.map(t => ({ desde: t.desde, pct: String(t.pct) }))
      : [{ desde: inicio, pct: '' }],
    documento_url: c?.documento_url ?? null,
    estado: c?.estado ?? 'vigente', notas: txt(c?.notas),
  }
}

/** «20 %» o «20 % → 18 % desde 01/04/2026». */
function resumenTramos(c: ContratoRenta): string {
  const t = c.comision_tarifas ?? []
  if (t.length === 0) return 'Sin comisión'
  return t.map((x, i) => (i === 0 ? `${x.pct}%` : `${x.pct}% desde ${formatFechaCalendario(x.desde)}`)).join(' → ')
}

type Filtro = 'todos' | EstadoContratoRenta
type FiltroTipo = 'todos' | TipoContratoRenta

export default function ContratosTab({ propiedades, proyectos = [], contratos, unidades = [], companyId, hoy, permisos, propiedadInicial }: Props) {
  const [filtro, setFiltro] = useState<Filtro>(propiedadInicial ? 'todos' : 'vigente')
  const [filtroTipo, setFiltroTipo] = useState<FiltroTipo>('todos')
  const [propiedadFiltro, setPropiedadFiltro] = useState(propiedadInicial ?? '')
  const [editando, setEditando] = useState<ContratoRenta | 'nuevo' | null>(null)
  const [form, setForm] = useState<Form>(formDe(undefined, hoy))
  const { crear, actualizar, eliminar } = useContratosRentaMutations(companyId)
  const guardando = crear.isPending || actualizar.isPending
  // PDF que pasaron por el formulario: al cerrar se retiran los que no quedaron en la fila.
  const docOriginal = useRef<string[]>([])
  const docsVistos = useRef(new Set<string>())

  const propiedadPorId = useMemo(() => new Map(propiedades.map(p => [p.id, p])), [propiedades])
  const unidadPorId = useMemo(() => new Map(unidades.map(u => [u.id, u])), [unidades])

  // Lo último que se propuso: si el campo sigue igual (nadie lo tocó), otra propiedad lo puede reemplazar.
  const propuesto = useRef<DatosPropietario>({ nombre: '', identificacion: '', telefono: '', email: '' })
  /** Llena los datos del propietario vacíos o que siguen como se propusieron; lo que el operario escribió no se toca. */
  const completarPropietario = (propiedadId: string, d: DatosPropietario) => setForm(prev => {
    if (prev.tipo !== 'administracion' || prev.propiedad_id !== propiedadId) return prev
    const antes = propuesto.current
    propuesto.current = d
    const o = (actual: string, viejo: string, nuevo: string) => (actual.trim() && actual !== viejo ? actual : nuevo)
    return {
      ...prev,
      inquilino_nombre: o(prev.inquilino_nombre, antes.nombre, d.nombre),
      inquilino_identificacion: o(prev.inquilino_identificacion, antes.identificacion, d.identificacion),
      inquilino_telefono: o(prev.inquilino_telefono, antes.telefono, d.telefono),
      inquilino_email: o(prev.inquilino_email, antes.email, d.email),
    }
  })
  /**
   * Contrato de administración: propone el propietario de la propiedad, de su
   * unidad enlazada y, si la unidad tiene cliente en el padrón, de ese cliente
   * (que trae la identificación).
   */
  const proponerPropietario = (propiedadId: string) => {
    const p = propiedadPorId.get(propiedadId)
    const u = p?.unidad_id ? unidadPorId.get(p.unidad_id) : undefined
    completarPropietario(propiedadId, propietarioSugerido(p, u))
    if (u?.cliente_id) {
      void clientePropietarioDeUnidad(u.cliente_id)
        .then(c => { if (c) completarPropietario(propiedadId, propietarioSugerido(p, u, c)) })
        .catch(() => undefined)
    }
  }
  // Arrendamiento: todo lo que no es corto plazo. Administración: cualquier propiedad.
  const rentables = useMemo(() => propiedades.filter(p => p.tipo_renta !== 'corto_plazo'), [propiedades])
  const elegibles = form.tipo === 'administracion' ? propiedades : rentables
  const conVigente = useMemo(() => new Set(contratos.filter(c => c.estado === 'vigente').map(c => `${tipoDe(c)}:${c.propiedad_id}`)), [contratos])
  // Tipo y propiedad acotan primero; los conteos de los chips de estado salen de ahí.
  const delTipo = useMemo(() => contratos.filter(c =>
    (filtroTipo === 'todos' || tipoDe(c) === filtroTipo) && (propiedadFiltro === '' || c.propiedad_id === propiedadFiltro)),
  [contratos, filtroTipo, propiedadFiltro])
  const conContratos = useMemo(() => {
    const ids = new Set(contratos.map(c => c.propiedad_id))
    return propiedades.filter(p => ids.has(p.id) || p.id === propiedadFiltro)
  }, [contratos, propiedades, propiedadFiltro])
  const visibles = useMemo(() => delTipo.filter(c => filtro === 'todos' || c.estado === filtro), [delTipo, filtro])

  const set = <K extends keyof Form>(k: K, v: Form[K]) => setForm(prev => ({ ...prev, [k]: v }))
  const abrir = (c: ContratoRenta | 'nuevo') => {
    setForm(formDe(c === 'nuevo' ? undefined : c, hoy, filtroTipo === 'administracion' ? 'administracion' : 'arrendamiento'))
    docOriginal.current = c !== 'nuevo' && c.documento_url ? [c.documento_url] : []
    propuesto.current = { nombre: '', identificacion: '', telefono: '', email: '' }
    docsVistos.current = new Set(docOriginal.current)
    setEditando(c)
  }
  /** Al cancelar se retira lo subido en esta sesión; el PDF que ya tenía el contrato se queda. */
  const cerrar = () => {
    if (guardando) return
    retirarDocumentosContrato(fotosPorBorrar(docOriginal.current, docsVistos.current, null))
    setEditando(null)
  }
  const cambiarDocumento = (ruta: string | null) => {
    if (ruta) docsVistos.current.add(ruta)
    set('documento_url', ruta)
  }

  const cambiarTipo = (tipo: TipoContratoRenta) => setForm(prev => {
    // Una propiedad de corto plazo no admite arrendamiento: se suelta al cambiar.
    const p = propiedadPorId.get(prev.propiedad_id)
    const propiedad_id = tipo === 'arrendamiento' && p?.tipo_renta === 'corto_plazo' ? '' : prev.propiedad_id
    return { ...prev, tipo, propiedad_id, documento_url: propiedad_id === prev.propiedad_id ? prev.documento_url : null }
  })
  const elegirTipo = (tipo: TipoContratoRenta) => {
    cambiarTipo(tipo)
    if (tipo === 'administracion' && form.propiedad_id) proponerPropietario(form.propiedad_id)
  }

  // Al elegir la propiedad se propone su tarifa base como renta, o su % de comisión como primer tramo.
  const elegirPropiedad = (id: string) => {
    const p = propiedadPorId.get(id)
    setForm(prev => ({
      ...prev, propiedad_id: id,
      // El PDF vive en la carpeta de la propiedad: si cambia, el ya subido no sirve.
      documento_url: id === prev.propiedad_id ? prev.documento_url : null,
      renta_mensual: prev.renta_mensual.trim() || txt(p?.tarifa_base),
      tramos: prev.tramos.map((t, i) => (i === 0 && !t.pct.trim() ? { ...t, pct: txt(p?.comision_pct) } : t)),
    }))
    if (form.tipo === 'administracion' && id) proponerPropietario(id)
  }
  // El primer tramo empieza siempre con el contrato.
  const cambiarInicio = (fecha: string) => setForm(prev => ({
    ...prev, fecha_inicio: fecha, tramos: prev.tramos.map((t, i) => (i === 0 ? { ...t, desde: fecha } : t)),
  }))
  const cambiarTramo = (i: number, campoTramo: keyof TramoForm, valor: string) =>
    setForm(prev => ({ ...prev, tramos: prev.tramos.map((t, j) => (j === i ? { ...t, [campoTramo]: valor } : t)) }))
  const agregarTramo = () => setForm(prev => ({ ...prev, tramos: [...prev.tramos, { desde: '', pct: '' }] }))
  const quitarTramo = (i: number) => setForm(prev => ({ ...prev, tramos: prev.tramos.filter((_, j) => j !== i) }))

  const guardar = async () => {
    if (guardando || !editando) return
    const admin = form.tipo === 'administracion'
    if (!form.propiedad_id) { notify({ variant: 'error', title: 'Elige la propiedad' }); return }
    if (!form.inquilino_nombre.trim()) { notify({ variant: 'error', title: `Falta el nombre del ${CONTRAPARTE[form.tipo].toLowerCase()}` }); return }
    if (!form.fecha_inicio) { notify({ variant: 'error', title: 'Falta la fecha de inicio' }); return }
    if (form.fecha_fin && form.fecha_fin <= form.fecha_inicio) { notify({ variant: 'error', title: 'La fecha de fin debe ser posterior al inicio' }); return }
    let economia: Pick<ContratoRenta, 'renta_mensual' | 'deposito' | 'dia_pago' | 'comision_tarifas'>
    if (admin) {
      const r = tarifasDeFormulario(form.tramos, form.fecha_inicio, nulo(form.fecha_fin))
      if ('error' in r) { notify({ variant: 'error', title: r.error }); return }
      economia = { renta_mensual: 0, deposito: null, dia_pago: null, comision_tarifas: r.tarifas }
    } else {
      const renta = numeroONulo(form.renta_mensual)
      const deposito = numeroONulo(form.deposito)
      if (renta === undefined || renta === null) { notify({ variant: 'error', title: 'Indica la renta mensual' }); return }
      if (deposito === undefined) { notify({ variant: 'error', title: 'El depósito debe ser un número positivo' }); return }
      let dia: number | null = null
      if (form.dia_pago.trim() !== '') {
        dia = Number(form.dia_pago)
        if (!Number.isInteger(dia) || dia < 1 || dia > 31) { notify({ variant: 'error', title: 'El día de pago va del 1 al 31' }); return }
      }
      economia = { renta_mensual: renta, deposito, dia_pago: dia, comision_tarifas: null }
    }
    const payload = {
      company_id: companyId, propiedad_id: form.propiedad_id, tipo: form.tipo,
      inquilino_nombre: form.inquilino_nombre.trim(), inquilino_identificacion: nulo(form.inquilino_identificacion),
      inquilino_telefono: nulo(form.inquilino_telefono), inquilino_email: nulo(form.inquilino_email),
      fecha_inicio: form.fecha_inicio, fecha_fin: nulo(form.fecha_fin),
      ...economia, moneda: form.moneda, documento_url: form.documento_url,
      estado: form.estado, notas: nulo(form.notas),
    }
    try {
      if (editando === 'nuevo') await crear.mutateAsync(payload)
      else {
        const { company_id: _fija, ...patch } = payload
        await actualizar.mutateAsync({ id: editando.id, patch })
      }
      retirarDocumentosContrato(fotosPorBorrar(docOriginal.current, docsVistos.current, form.documento_url ? [form.documento_url] : []))
      setEditando(null)
      notify({ variant: 'success', title: editando === 'nuevo' ? 'Contrato registrado' : 'Contrato actualizado', duration: 1500 })
    } catch (e) {
      notify({ variant: 'error', title: 'No se pudo guardar', text: mensajeErrorRentas(e, 'Intenta de nuevo.') })
    }
  }

  const finalizar = async (c: ContratoRenta) => {
    const admin = esAdministracion(c)
    const cierre = admin ? cierreDeAdministracion(c, hoy) : null
    const { isConfirmed } = await confirm({
      title: '¿Finalizar el contrato?',
      text: admin
        ? `El contrato de administración con ${c.inquilino_nombre} queda como finalizado${cierre ? ` con fin el ${formatFechaCalendario(hoy)}` : ''}. Su comisión sigue aplicando a las fechas que cubrió.`
        : `El contrato de ${c.inquilino_nombre} queda como finalizado y la propiedad vuelve a estar disponible.`,
      icon: 'question', confirmText: 'Finalizar',
    })
    if (!isConfirmed) return
    try {
      await actualizar.mutateAsync({ id: c.id, patch: { estado: 'finalizado', ...(cierre ?? {}) } })
      notify({ variant: 'success', title: 'Contrato finalizado', duration: 1500 })
    } catch (e) {
      notify({ variant: 'error', title: 'No se pudo finalizar', text: mensajeErrorRentas(e, 'Intenta de nuevo.') })
    }
  }

  const borrar = async (c: ContratoRenta) => {
    const { isConfirmed } = await confirm({
      title: '¿Eliminar el contrato?', text: `El contrato de ${c.inquilino_nombre} se elimina permanentemente. Si ya terminó, mejor finalízalo para conservar el historial.`,
      icon: 'warning', variant: 'danger', confirmText: 'Eliminar',
    })
    if (!isConfirmed) return
    try {
      await eliminar.mutateAsync(c.id)
      if (c.documento_url) retirarDocumentosContrato([c.documento_url])
      notify({ variant: 'success', title: 'Contrato eliminado', duration: 1500 })
    } catch (e) {
      notify({ variant: 'error', title: 'No se pudo eliminar', text: mensajeErrorRentas(e, 'Intenta de nuevo.') })
    }
  }

  const avisoVencimiento = (c: ContratoRenta) => {
    const d = diasParaVencer(c, hoy)
    if (d === null) return null
    if (d < 0) return <StatusBadge tone="danger">Venció hace {-d} día{d === -1 ? '' : 's'}</StatusBadge>
    if (d <= DIAS_AVISO_VENCIMIENTO) return <StatusBadge tone="warning">{d === 0 ? 'Vence hoy' : `Vence en ${d} día${d === 1 ? '' : 's'}`}</StatusBadge>
    return null
  }

  const admin = form.tipo === 'administracion'

  return (
    <div>
      <div style={encabezadoTab}>
        <h2 style={{ margin: 0 }}>Contratos</h2>
        {permisos.crear && propiedades.length > 0 && <Button onClick={() => abrir('nuevo')}>+ Nuevo contrato</Button>}
      </div>

      <div style={barraFiltros}>
        <FilterChips<Filtro>
          ariaLabel="Filtrar por estado"
          value={filtro} onChange={setFiltro}
          options={[
            ...ESTADOS_CONTRATO.map(e => ({ value: e as Filtro, label: ESTADO_CONTRATO_LABEL[e], count: delTipo.filter(c => c.estado === e).length })),
            { value: 'todos', label: 'Todos', count: delTipo.length },
          ]}
        />
        <select value={filtroTipo} onChange={e => setFiltroTipo(e.target.value as FiltroTipo)} aria-label="Filtrar por tipo de contrato"
          style={{ ...campo, maxWidth: '240px' }}>
          <option value="todos">Todos los tipos</option>
          <option value="arrendamiento">Arrendamiento</option>
          <option value="administracion">Administración (comisión)</option>
        </select>
        {(conContratos.length > 1 || propiedadFiltro !== '') && (
          <select value={propiedadFiltro} onChange={e => setPropiedadFiltro(e.target.value)} aria-label="Filtrar por propiedad"
            style={{ ...campo, maxWidth: '260px' }}>
            <option value="">Todas las propiedades</option>
            <OpcionesPropiedad propiedades={conContratos} proyectos={proyectos} />
          </select>
        )}
      </div>

      {propiedades.length === 0 ? (
        <EmptyState icon="📝" title="No hay propiedades"
          description="Registra primero una propiedad en la pestaña Propiedades." />
      ) : contratos.length === 0 ? (
        <EmptyState icon="📝" title="Aún no hay contratos"
          description="Registra el arrendamiento de cada propiedad rentada (inquilino, vigencia y renta) y el contrato de administración con cada propietario (la comisión que cobras, por rango de fechas)."
          action={permisos.crear ? <Button onClick={() => abrir('nuevo')}>+ Nuevo contrato</Button> : undefined} />
      ) : visibles.length === 0 ? (
        <p style={{ ...tenue, fontStyle: 'italic' }}>Ningún contrato coincide con el filtro.</p>
      ) : (
        <div className="table-scroll-wrapper">
          <table className="table-cards-on-mobile" style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr style={thead}>
                <th scope="col" style={th}>Propiedad</th>
                <th scope="col" style={th}>Contraparte</th>
                <th scope="col" style={th}>Vigencia</th>
                <th scope="col" style={{ ...th, textAlign: 'right' }}>Renta / comisión</th>
                <th scope="col" style={th}>Estado</th>
                {(permisos.editar || permisos.eliminar) && <th scope="col" style={{ ...th, textAlign: 'center' }}>Acciones</th>}
              </tr>
            </thead>
            <tbody>
              {visibles.map(c => {
                const p = propiedadPorId.get(c.propiedad_id)
                const esAdmin = esAdministracion(c)
                return (
                  <tr key={c.id} style={fila}>
                    <td data-label="Propiedad" style={td}>
                      <div style={{ fontWeight: 600 }}>{p?.nombre ?? 'Propiedad'}</div>
                      {p && <div style={tenue}>{p.tipo_renta === 'otro' && p.tipo_detalle ? p.tipo_detalle : TIPO_RENTA_LABEL[p.tipo_renta]}</div>}
                    </td>
                    <td data-label="Contraparte" style={td}>
                      <div>{c.inquilino_nombre}</div>
                      <div style={tenue}>{[`${TIPO_CONTRATO_LABEL[tipoDe(c)]} · ${CONTRAPARTE[tipoDe(c)].toLowerCase()}`, c.inquilino_telefono, c.inquilino_email].filter(Boolean).join(' · ')}</div>
                    </td>
                    <td data-label="Vigencia" style={td}>
                      <div>{formatFechaCalendario(c.fecha_inicio)} → {c.fecha_fin ? formatFechaCalendario(c.fecha_fin) : 'indefinido'}</div>
                      {c.dia_pago !== null && <div style={tenue}>Paga el día {c.dia_pago}</div>}
                      {c.documento_url && (
                        <SecureFileLink src={c.documento_url} bucket={BUCKET_RENTAS_CONTRATOS} style={{ fontSize: '0.85rem' }}
                          aria-label={`PDF del contrato de ${c.inquilino_nombre}`}>📄 Ver PDF</SecureFileLink>
                      )}
                    </td>
                    <td data-label="Renta / comisión" style={{ ...td, textAlign: 'right', fontVariantNumeric: 'tabular-nums' }}>
                      {esAdmin ? (
                        <>
                          <div>Comisión {resumenTramos(c)}</div>
                          <div style={tenue}>de administración</div>
                        </>
                      ) : (
                        <>
                          {formatCurrency(c.renta_mensual, c.moneda ?? MONEDA_DEFECTO)}
                          {c.deposito !== null && <div style={tenue}>Depósito {formatCurrency(c.deposito, c.moneda ?? MONEDA_DEFECTO)}</div>}
                        </>
                      )}
                    </td>
                    <td data-label="Estado" style={td}>
                      <div style={{ display: 'flex', gap: '0.35rem', flexWrap: 'wrap' }}>
                        <StatusBadge tone={TONO_CONTRATO[c.estado]}>{ESTADO_CONTRATO_LABEL[c.estado]}</StatusBadge>
                        {avisoVencimiento(c)}
                      </div>
                    </td>
                    {(permisos.editar || permisos.eliminar) && (
                      <td style={{ ...td, textAlign: 'center' }}>
                        <div style={accionesFila}>
                          {permisos.editar && <Button size="sm" onClick={() => abrir(c)} aria-label={`Editar el contrato de ${c.inquilino_nombre}`}>Editar</Button>}
                          {permisos.editar && c.estado === 'vigente' && (
                            <Button size="sm" variant="secondary" onClick={() => void finalizar(c)} aria-label={`Finalizar el contrato de ${c.inquilino_nombre}`}>Finalizar</Button>
                          )}
                          {permisos.eliminar && <Button size="sm" variant="danger" onClick={() => void borrar(c)} aria-label={`Eliminar el contrato de ${c.inquilino_nombre}`}>Eliminar</Button>}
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

      {editando && (
        <EditModal
          title={editando === 'nuevo' ? 'Nuevo contrato' : `Contrato de ${editando.inquilino_nombre}`}
          onClose={cerrar} size="md" fullScreenOnMobile
          closeOnBackdropClick={!guardando} closeOnEscape={!guardando}
          footer={<>
            <Button variant="secondary" onClick={cerrar} disabled={guardando}>Cancelar</Button>
            <Button type="submit" form="rentas-contrato-form" loading={guardando} loadingText="Guardando...">Guardar</Button>
          </>}
        >
          <form id="rentas-contrato-form" onSubmit={e => { e.preventDefault(); void guardar() }}
            style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem' }}>
            <fieldset style={{ border: 0, padding: 0, margin: 0 }}>
              <legend style={etiqueta}>Tipo de contrato</legend>
              <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap' }}>
                {TIPOS_CONTRATO.map(t => (
                  <label key={t} style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                    <input type="radio" name="rc-tipo" value={t} checked={form.tipo === t} disabled={editando !== 'nuevo'}
                      onChange={() => elegirTipo(t)} />
                    {t === 'arrendamiento' ? 'Arrendamiento (renta mensual)' : 'Administración (comisión)'}
                  </label>
                ))}
              </div>
              <div style={tenue}>
                {admin
                  ? 'Servicios de administración con el propietario: fija la comisión que cobras, por rango de fechas. Sirve para cualquier propiedad, también las de corto plazo.'
                  : 'Un inquilino renta la propiedad por mes.'}
              </div>
            </fieldset>
            <div>
              <label htmlFor="rc-propiedad" style={etiqueta}>Propiedad *</label>
              <select id="rc-propiedad" value={form.propiedad_id} onChange={e => elegirPropiedad(e.target.value)} style={campo}
                disabled={editando !== 'nuevo'}>
                <option value="">Elige una propiedad…</option>
                <OpcionesPropiedad propiedades={elegibles} proyectos={proyectos} opcion={(p, sufijo) => {
                  const ocupada = editando === 'nuevo' && conVigente.has(`${form.tipo}:${p.id}`)
                  return (
                    <option key={p.id} value={p.id} disabled={ocupada}>
                      {p.nombre}{sufijo}{ocupada ? ` — ya tiene ${admin ? 'contrato de administración' : 'contrato'} vigente` : ''}
                    </option>
                  )
                }} />
              </select>
            </div>
            <div style={rejilla(200)}>
              <div>
                <label htmlFor="rc-inquilino" style={etiqueta}>{CONTRAPARTE[form.tipo]} *</label>
                <input id="rc-inquilino" type="text" value={form.inquilino_nombre} onChange={e => set('inquilino_nombre', e.target.value)} style={campo} maxLength={150} />
              </div>
              <div>
                <label htmlFor="rc-ident" style={etiqueta}>Identificación</label>
                <input id="rc-ident" type="text" value={form.inquilino_identificacion} onChange={e => set('inquilino_identificacion', e.target.value)} style={campo} maxLength={40} />
              </div>
              <div>
                <label htmlFor="rc-tel" style={etiqueta}>Teléfono</label>
                <input id="rc-tel" type="tel" value={form.inquilino_telefono} onChange={e => set('inquilino_telefono', e.target.value)} style={campo} maxLength={30} />
              </div>
              <div>
                <label htmlFor="rc-email" style={etiqueta}>Correo</label>
                <input id="rc-email" type="email" value={form.inquilino_email} onChange={e => set('inquilino_email', e.target.value)} style={campo} maxLength={150} />
              </div>
            </div>
            <div style={rejilla(150)}>
              <div>
                <label htmlFor="rc-inicio" style={etiqueta}>Inicio *</label>
                <input id="rc-inicio" type="date" value={form.fecha_inicio} onChange={e => cambiarInicio(e.target.value)} style={campo} />
              </div>
              <div>
                <label htmlFor="rc-fin" style={etiqueta}>Fin (vacío = indefinido)</label>
                <input id="rc-fin" type="date" value={form.fecha_fin} min={form.fecha_inicio || undefined} onChange={e => set('fecha_fin', e.target.value)} style={campo} />
              </div>
              <div>
                <label htmlFor="rc-estado" style={etiqueta}>Estado</label>
                <select id="rc-estado" value={form.estado} onChange={e => set('estado', e.target.value as EstadoContratoRenta)} style={campo}>
                  {ESTADOS_CONTRATO.map(e => <option key={e} value={e}>{ESTADO_CONTRATO_LABEL[e]}</option>)}
                </select>
              </div>
            </div>
            {admin ? (
              <fieldset style={{ border: '1px solid var(--at-line)', borderRadius: 8, padding: '0.75rem', margin: 0 }}>
                <legend style={{ ...etiqueta, padding: '0 0.35rem' }}>Comisión de administración</legend>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                  {form.tramos.map((t, i) => (
                    <div key={i} style={{ display: 'flex', gap: '0.5rem', alignItems: 'flex-end', flexWrap: 'wrap' }}>
                      <div style={{ flex: '1 1 150px' }}>
                        <label htmlFor={`rc-tramo-desde-${i}`} style={etiqueta}>Desde</label>
                        <input id={`rc-tramo-desde-${i}`} type="date" value={i === 0 ? form.fecha_inicio : t.desde}
                          disabled={i === 0} min={form.fecha_inicio || undefined} max={form.fecha_fin || undefined}
                          onChange={e => cambiarTramo(i, 'desde', e.target.value)} style={campo} />
                      </div>
                      <div style={{ flex: '1 1 110px' }}>
                        <label htmlFor={`rc-tramo-pct-${i}`} style={etiqueta}>% comisión</label>
                        <input id={`rc-tramo-pct-${i}`} type="text" inputMode="decimal" value={t.pct} placeholder="0–100"
                          onChange={e => cambiarTramo(i, 'pct', e.target.value)} style={campo} />
                      </div>
                      {i > 0 && <Button size="sm" variant="secondary" onClick={() => quitarTramo(i)} aria-label={`Quitar el tramo ${i + 1}`}>Quitar</Button>}
                    </div>
                  ))}
                  <div>
                    <Button size="sm" variant="secondary" onClick={agregarTramo}>+ Cambio de tarifa</Button>
                  </div>
                  <div style={tenue}>
                    Cada tarifa rige desde su fecha hasta la del siguiente cambio (la última, hasta el fin del contrato).
                    En Finanzas, cada reserva paga la comisión de la tarifa vigente en su fecha de entrada.
                  </div>
                </div>
              </fieldset>
            ) : (
              <div style={rejilla(150)}>
                <div>
                  <label htmlFor="rc-moneda" style={etiqueta}>Moneda</label>
                  <SelectMoneda id="rc-moneda" value={form.moneda} onChange={m => set('moneda', m)} />
                </div>
                <div>
                  <label htmlFor="rc-renta" style={etiqueta}>Renta mensual ({form.moneda}) *</label>
                  <input id="rc-renta" type="text" inputMode="decimal" value={form.renta_mensual} onChange={e => set('renta_mensual', e.target.value)} style={campo} />
                </div>
                <div>
                  <label htmlFor="rc-deposito" style={etiqueta}>Depósito ({form.moneda})</label>
                  <input id="rc-deposito" type="text" inputMode="decimal" value={form.deposito} onChange={e => set('deposito', e.target.value)} style={campo} />
                </div>
                <div>
                  <label htmlFor="rc-dia" style={etiqueta}>Día de pago</label>
                  <input id="rc-dia" type="text" inputMode="numeric" value={form.dia_pago} onChange={e => set('dia_pago', e.target.value)} placeholder="1–31" style={campo} />
                </div>
              </div>
            )}
            <div>
              <div style={etiqueta}>Contrato firmado (PDF)</div>
              <DocumentoContrato value={form.documento_url} onChange={cambiarDocumento}
                companyId={companyId} propiedadId={form.propiedad_id} disabled={guardando} />
            </div>
            <div>
              <label htmlFor="rc-notas" style={etiqueta}>Notas</label>
              <textarea id="rc-notas" value={form.notas} onChange={e => set('notas', e.target.value)} rows={3} style={campo} maxLength={1000} />
            </div>
          </form>
        </EditModal>
      )}
    </div>
  )
}
