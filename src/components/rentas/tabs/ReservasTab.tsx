import { Fragment, useEffect, useMemo, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import type {
  ConceptoRenta, EstadoReservaRenta, ImportesRenta, LiquidacionRenta, PlataformaRenta, PoliticaCancelacionRenta, PropiedadRenta, Proyecto, ReservaUnificada,
} from '../../../types'
import {
  ESTADO_RESERVA_LABEL, ESTADOS_RESERVA, PLATAFORMA_LABEL, PLATAFORMAS,
  mensajeErrorRentas, mesesDeReservas, noches, reservaEnMes, reservasSolapadas,
} from '../../../domain/rentas/logica'
import {
  BLOQUE_LABEL, BLOQUE_TOTAL_LABEL, BLOQUES, MONEDA_DEFECTO, POLITICA_CANCELACION_LABEL, conceptosDeBloque, POLITICAS_CANCELACION, TIPO_CANCELACION_LABEL, cancelacionDe, claveReserva,
  datosDeCancelacion, importesDeFormulario, monedaDeReserva, tieneDesglose, totalCobradoReserva, totalesDesglose,
} from '../../../domain/rentas/finanzas'
import { useReservasRentaMutations, type DatosReserva } from '../../../domain/rentas/mutations'
import { cargarGrupo, fotosDe, guardarGrupo, retirarFotosHuespedes, type PersonaGrupo } from '../../../domain/rentas/grupo'
import { formatCurrency, formatFechaCalendario } from '../../../lib/format'
import { MESES } from '../../../lib/calendario'
import { confirm, notify } from '../../shared/Dialog'
import { EditModal } from '../../shared/EditModal'
import { Button } from '../../shared/Button'
import { EmptyState } from '../../shared/EmptyState'
import { FilterChips } from '../../shared/FilterChips'
import { StatusBadge } from '../../shared/StatusBadge'
import { HoraSelect } from '../../shared/HoraSelect'
import { PaisSelect } from '../../shared/PaisSelect'
import { etiquetaPais } from '../../../domain/shared/paises'
import { MediaScopeProvider } from '../../shared/MediaScopeContext'
import { GrupoHuespedes } from '../GrupoHuespedes'
import { FotoHuesped, type DestinoFotos } from '../FotoHuesped'
import type { PermisosModulo } from '../RentasSection'
import { DesgloseCampos } from '../finanzas/DesgloseCampos'
import { ImportarReservasModal } from '../finanzas/ImportarReservasModal'
import { SelectMoneda } from '../finanzas/SelectMoneda'
import { TONO_RESERVA, accionesFila, barraFiltros, campo, encabezadoTab, etiqueta, fila, rejilla, td, tenue, th, thead } from '../ui'
import { OpcionesPropiedad } from '../OpcionesPropiedad'
import { CancelacionCampos, formCancelacionVacio, type FormCancelacion } from '../CancelacionCampos'

interface Props {
  propiedades: PropiedadRenta[]
  reservas: ReservaUnificada[]
  proyectos: Proyecto[]
  /** Columnas del desglose de cobro (vacío si aún no llegaron o no se pueden leer). */
  conceptos: ConceptoRenta[]
  /** Desglose guardado de cada reserva, por `claveReserva`. */
  liquidaciones: Map<string, LiquidacionRenta>
  companyId: string
  hoy: string
  permisos: PermisosModulo
}

interface Form {
  propiedad_id: string
  huesped_nombre: string; huesped_telefono: string; huesped_email: string
  fecha_entrada: string; fecha_salida: string
  num_adultos: string; num_ninos: string; num_bebes: string
  fecha_reservacion: string; hora_llegada: string; hora_salida: string
  foto_url: string | null; foto_documento_url: string | null
  plataforma: PlataformaRenta; codigo_confirmacion: string
  huesped_pais: string
  estado: EstadoReservaRenta; notas: string
  politica_cancelacion: PoliticaCancelacionRenta | ''; num_mascotas: string
  /** Concepto → texto. */
  desglose: Record<string, string>
  /** Moneda de la reserva (ISO): aplica al total y al desglose. */
  moneda: string
  /** Qué pasó con el dinero, si la reserva está cancelada. */
  cancelacion: FormCancelacion
}

const txt = (v: string | number | null | undefined) => (v === null || v === undefined ? '' : String(v))
const nulo = (v: string) => (v.trim() === '' ? null : v.trim())

function formCancelacionDe(l?: LiquidacionRenta): FormCancelacion {
  const c = cancelacionDe(l)
  if (!c) return formCancelacionVacio()
  return { tipo: c.tipo, ingreso: c.tipo === 'reembolso_total' ? '' : String(c.ingreso), devuelto: c.devuelto === null ? '' : String(c.devuelto) }
}

/** `HH:MM` del horario de la propiedad; '' si no tiene. */
const horaDe = (v: string | null | undefined) => (v ?? '').slice(0, 5)

/**
 * Preselecciona el horario de la propiedad como horas estimadas. Al cambiar de
 * propiedad sólo se reemplaza una hora que esté vacía o que siga siendo la
 * predeterminada de la anterior: lo que el operario escribió se respeta.
 */
export function conHorario<F extends { hora_llegada: string; hora_salida: string }>(
  form: F, anterior: Pick<PropiedadRenta, 'hora_check_in' | 'hora_check_out'> | undefined,
  nueva: Pick<PropiedadRenta, 'hora_check_in' | 'hora_check_out'> | undefined,
): F {
  const elegir = (actual: string, previa: string, propuesta: string) =>
    actual === '' || actual === previa ? propuesta : actual
  return {
    ...form,
    hora_llegada: elegir(form.hora_llegada, horaDe(anterior?.hora_check_in), horaDe(nueva?.hora_check_in)),
    hora_salida: elegir(form.hora_salida, horaDe(anterior?.hora_check_out), horaDe(nueva?.hora_check_out)),
  }
}

function formDe(r?: ReservaUnificada, propiedadId = '', liquidacion?: LiquidacionRenta): Form {
  return {
    politica_cancelacion: r?.politica_cancelacion ?? '', num_mascotas: txt(r?.num_mascotas ?? 0),
    moneda: liquidacion?.moneda ?? MONEDA_DEFECTO,
    cancelacion: formCancelacionDe(liquidacion),
    desglose: Object.fromEntries(Object.entries(liquidacion?.importes ?? {}).map(([k, v]) => [k, String(v)])),
    propiedad_id: r?.propiedad_id ?? propiedadId,
    huesped_nombre: r?.huesped_nombre ?? '', huesped_telefono: txt(r?.huesped_telefono), huesped_email: txt(r?.huesped_email),
    fecha_entrada: r?.fecha_entrada ?? '', fecha_salida: r?.fecha_salida ?? '',
    num_adultos: txt(r?.num_adultos ?? 1), num_ninos: txt(r?.num_ninos ?? 0), num_bebes: txt(r?.num_bebes ?? 0),
    fecha_reservacion: txt(r?.fecha_reservacion), hora_llegada: txt(r?.hora_llegada_estimada).slice(0, 5), hora_salida: txt(r?.hora_salida_estimada).slice(0, 5),
    foto_url: r?.foto_url ?? null, foto_documento_url: r?.foto_documento_url ?? null,
    plataforma: r?.plataforma ?? 'directo', codigo_confirmacion: txt(r?.codigo_confirmacion),
    huesped_pais: r?.huesped_pais ?? '',
    estado: r?.estado ?? 'confirmada', notas: txt(r?.notas),
  }
}

type Filtro = 'todas' | EstadoReservaRenta

/** «Diciembre 2026» para un AAAA-MM. */
function etiquetaMesLargo(mes: string): string {
  const [y, m] = mes.split('-').map(Number)
  return MESES[m - 1] ? `${MESES[m - 1]} ${y}` : mes
}

export default function ReservasTab({ propiedades, reservas, proyectos, conceptos, liquidaciones, companyId, hoy, permisos }: Props) {
  const [filtro, setFiltro] = useState<Filtro>('todas')
  // `?propiedad=<id>&mes=AAAA-MM` (lo usa «Ver en Reservas» del Calendario) llega ya filtrado.
  const [params] = useSearchParams()
  const [propiedadFiltro, setPropiedadFiltro] = useState(() => params.get('propiedad') ?? '')
  const [mesFiltro, setMesFiltro] = useState(() => {
    const mes = params.get('mes') ?? ''
    return /^\d{4}-(0[1-9]|1[0-2])$/.test(mes) ? mes : ''
  })
  // Reservas con el desglose desplegado debajo de su fila (sólo lectura).
  const [abiertas, setAbiertas] = useState<ReadonlySet<string>>(new Set())
  const alternar = (clave: string) => setAbiertas(prev => {
    const sig = new Set(prev)
    if (sig.has(clave)) sig.delete(clave); else sig.add(clave)
    return sig
  })
  const [editando, setEditando] = useState<ReservaUnificada | 'nueva' | null>(null)
  const [importando, setImportando] = useState(false)
  // Personas del grupo: como estaban y como quedan.
  const [grupoInicial, setGrupoInicial] = useState<PersonaGrupo[]>([])
  const [grupo, setGrupo] = useState<PersonaGrupo[]>([])
  const [subiendo, setSubiendo] = useState(false)
  const idEnEdicion = editando && editando !== 'nueva' ? editando.id : null
  const origenEnEdicion = editando && editando !== 'nueva' ? editando.origen : null
  useEffect(() => {
    setGrupo([]); setGrupoInicial([])
    if (!idEnEdicion || !origenEnEdicion) return
    let vigente = true
    void cargarGrupo({ id: idEnEdicion, origen: origenEnEdicion })
      .then(g => {
        if (!vigente) return
        setGrupo(g); setGrupoInicial(g)
        fotosIniciales.current = [...fotosIniciales.current, ...fotosDe({ foto_url: null, foto_documento_url: null }, g)]
      }).catch(() => undefined)
    return () => { vigente = false }
  }, [idEnEdicion, origenEnEdicion])
  // Fotos de propiedades INDEPENDIENTES: toda ruta que pasó por el formulario, para
  // retirar del bucket las que al final no quedaron en ninguna fila.
  const fotosVistas = useRef(new Set<string>())
  const fotosIniciales = useRef<string[]>([])
  const [form, setForm] = useState<Form>(formDe())
  const [cancelando, setCancelando] = useState<ReservaUnificada | null>(null)
  const [formCancelacion, setFormCancelacion] = useState<FormCancelacion>(formCancelacionVacio())
  const { crear, actualizar, eliminar } = useReservasRentaMutations(companyId)
  const guardando = crear.isPending || actualizar.isPending

  const propiedadPorId = useMemo(() => new Map(propiedades.map(p => [p.id, p])), [propiedades])
  const nombreProyecto = useMemo(() => new Map(proyectos.map(p => [p.id, p.nombre])), [proyectos])
  // Sólo las de corto plazo llevan reservas por noche; las inactivas no reciben nuevas.
  const deCortoPlazo = useMemo(() => propiedades.filter(p => p.tipo_renta === 'corto_plazo'), [propiedades])

  // Propiedad y mes acotan primero; los conteos de los chips de estado salen de ahí.
  const acotadas = useMemo(() => reservas.filter(r =>
    (propiedadFiltro === '' || r.propiedad_id === propiedadFiltro) && (mesFiltro === '' || reservaEnMes(r, mesFiltro))),
  [reservas, propiedadFiltro, mesFiltro])
  const visibles = useMemo(() => acotadas.filter(r => filtro === 'todas' || r.estado === filtro), [acotadas, filtro])
  const meses = useMemo(() => {
    const lista = mesesDeReservas(reservas)
    // El mes actual siempre se puede elegir, aunque todavía no tenga reservas.
    const actual = hoy.slice(0, 7)
    return lista.includes(actual) ? lista : [...lista, actual].sort((a, b) => b.localeCompare(a))
  }, [reservas, hoy])

  const set = <K extends keyof Form>(k: K, v: Form[K]) => setForm(prev => ({ ...prev, [k]: v }))
  const abrir = (r: ReservaUnificada | 'nueva') => {
    setForm(r === 'nueva' ? conHorario(formDe(undefined, propiedadFiltro), undefined, propiedadPorId.get(propiedadFiltro)) : formDe(r, '', liquidaciones.get(claveReserva(r))))
    fotosIniciales.current = r === 'nueva' ? [] : fotosDe(r, [])
    fotosVistas.current = new Set(fotosIniciales.current)
    setEditando(r)
  }
  /** Al cancelar se retiran las fotos subidas en esta sesión; las que ya tenía la reserva se quedan. */
  const cerrar = () => {
    if (guardando) return
    const conservar = new Set(fotosIniciales.current)
    retirarFotosHuespedes([...fotosVistas.current].filter(r => !conservar.has(r)))
    setEditando(null)
  }

  const nNoches = noches(form.fecha_entrada, form.fecha_salida)
  const solapes = editando
    ? reservasSolapadas(reservas, form.propiedad_id, form.fecha_entrada, form.fecha_salida, editando === 'nueva' ? undefined : editando.id)
    : []
  const propiedadForm = propiedadPorId.get(form.propiedad_id)
  const destinoFotos: DestinoFotos | null = !propiedadForm ? null
    : propiedadForm.unidad_id && propiedadForm.project_id ? { tipo: 'condominio' }
      : { tipo: 'rentas', companyId: propiedadForm.company_id, propiedadId: propiedadForm.id }
  // Toda ruta que aparece en el formulario queda anotada (ver fotosVistas).
  useEffect(() => { for (const r of fotosDe(form, grupo)) fotosVistas.current.add(r) }, [form, grupo])
  /** Cambiar de propiedad cambia la carpeta de las fotos: las ya subidas no sirven para la nueva. */
  const cambiarPropiedad = (id: string) => {
    setForm(prev => {
      const siguiente = { ...prev, propiedad_id: id, foto_url: null, foto_documento_url: null }
      // Sólo en una reserva nueva: una que ya existe conserva sus horas.
      return editando === 'nueva' ? conHorario(siguiente, propiedadPorId.get(prev.propiedad_id), propiedadPorId.get(id)) : siguiente
    })
    setGrupo([])
  }

  const guardar = async () => {
    if (guardando || !editando) return
    const propiedad = propiedadPorId.get(form.propiedad_id)
    if (!propiedad) { notify({ variant: 'error', title: 'Elige la propiedad' }); return }
    if (!form.huesped_nombre.trim()) { notify({ variant: 'error', title: 'Falta el nombre del huésped' }); return }
    if (!form.fecha_entrada || !form.fecha_salida) { notify({ variant: 'error', title: 'Faltan las fechas de entrada y salida' }); return }
    if (form.fecha_salida <= form.fecha_entrada) { notify({ variant: 'error', title: 'La salida debe ser posterior a la entrada' }); return }
    const adultos = Number(form.num_adultos), ninos = Number(form.num_ninos || '0'), bebes = Number(form.num_bebes || '0')
    if (!Number.isInteger(adultos) || adultos < 1) { notify({ variant: 'error', title: 'Indica cuántos adultos son (al menos 1)' }); return }
    if (!Number.isInteger(ninos) || ninos < 0 || !Number.isInteger(bebes) || bebes < 0) { notify({ variant: 'error', title: 'Revisa cuántos niños y bebés son' }); return }
    const enlazada = !!(propiedad.unidad_id && propiedad.project_id)
    const mascotas = Number(form.num_mascotas || '0')
    if (!Number.isInteger(mascotas) || mascotas < 0) { notify({ variant: 'error', title: 'Revisa cuántas mascotas son' }); return }
    const importes = importesDeFormulario(form.desglose)
    if (importes === null) { notify({ variant: 'error', title: 'Revisa el desglose de cobro', text: 'Cada monto debe ser un número mayor o igual a cero.' }); return }
    const conDesglose = tieneDesglose(importes)
    // Cancelada: qué pasó con el dinero. Al dejar de estar cancelada se borra lo registrado.
    const habiaCancelacion = editando !== 'nueva' && cancelacionDe(liquidaciones.get(claveReserva(editando))) !== null
    let cancelacion: ReturnType<typeof cancelacionDe> | undefined = habiaCancelacion ? null : undefined
    if (form.estado === 'cancelada') {
      if (!form.cancelacion.tipo) { notify({ variant: 'error', title: 'Indica qué pasó con el dinero de la reserva cancelada' }); return }
      const totalCobrado = conDesglose ? totalesDesglose(conceptos, importes).anfitrion : (editando === 'nueva' ? null : editando.monto_total)
      const leida = datosDeCancelacion(form.cancelacion.tipo, form.cancelacion, totalCobrado)
      if (!leida.ok) { notify({ variant: 'error', title: 'Revisa la cancelación', text: leida.error }); return }
      cancelacion = leida.datos
    }
    // Con desglose, el total de la reserva ES lo recibido por el anfitrión.
    const recibido = conDesglose ? totalesDesglose(conceptos, importes).anfitrion : null
    // La ficha (moneda + desglose) sólo se toca si hay algo que guardar o algo que cambiar.
    const habiaFicha = editando !== 'nueva' && liquidaciones.has(claveReserva(editando))
    const importesAGuardar = conDesglose || habiaFicha || form.moneda !== MONEDA_DEFECTO ? importes : undefined
    const datos: DatosReserva = {
      huesped_nombre: form.huesped_nombre.trim(), huesped_email: nulo(form.huesped_email), huesped_telefono: nulo(form.huesped_telefono),
      fecha_entrada: form.fecha_entrada, fecha_salida: form.fecha_salida,
      num_huespedes: adultos + ninos + bebes, num_adultos: adultos, num_ninos: ninos, num_bebes: bebes,
      fecha_reservacion: nulo(form.fecha_reservacion), hora_llegada_estimada: nulo(form.hora_llegada), hora_salida_estimada: nulo(form.hora_salida),
      foto_url: form.foto_url, foto_documento_url: form.foto_documento_url,
      plataforma: form.plataforma, codigo_confirmacion: nulo(form.codigo_confirmacion),
      huesped_pais: nulo(form.huesped_pais),
      // El formulario ya no pide montos: el total sale del desglose. Sin desglose se conserva lo que la reserva tuviera.
      monto_noche: editando === 'nueva' ? null : editando.monto_noche,
      monto_total: recibido ?? (editando === 'nueva' ? null : editando.monto_total),
      estado: form.estado, notas: nulo(form.notas),
      politica_cancelacion: form.politica_cancelacion === '' ? null : form.politica_cancelacion, num_mascotas: mascotas,
    }
    try {
      const ref = editando === 'nueva'
        ? await crear.mutateAsync({ propiedad, datos, importes: importesAGuardar, moneda: form.moneda, cancelacion: cancelacion ?? undefined })
        : (await actualizar.mutateAsync({ reserva: editando, datos, propiedad, importes: importesAGuardar, moneda: form.moneda, cancelacion }), editando)
      // La reserva ya quedó guardada: si el grupo falla se avisa aparte, sin perderla.
      let grupoGuardado = true
      if (ref && (grupo.length > 0 || grupoInicial.length > 0)) {
        try {
          await guardarGrupo(ref, propiedad, grupoInicial, grupo)
        } catch (e) {
          grupoGuardado = false
          notify({ variant: 'warning', title: 'La reserva se guardó, pero no las personas del grupo', text: mensajeErrorRentas(e, 'Edita la reserva e intenta de nuevo.') })
        }
      }
      // Fotos que pasaron por el formulario y ya no nombra ninguna fila (sólo independientes;
      // si el grupo no se guardó no se retira nada: sus fotos siguen haciendo falta).
      if (!enlazada && grupoGuardado) {
        const quedan = new Set(fotosDe(form, grupo))
        retirarFotosHuespedes([...fotosVistas.current].filter(r => !quedan.has(r)))
      }
      setEditando(null)
      notify({ variant: 'success', title: editando === 'nueva' ? 'Reserva registrada' : 'Reserva actualizada', duration: 1500 })
    } catch (e) {
      notify({ variant: 'error', title: 'No se pudo guardar', text: mensajeErrorRentas(e, 'Intenta de nuevo.') })
    }
  }

  const cambiarEstado = async (r: ReservaUnificada, estado: EstadoReservaRenta) => {
    if (estado === r.estado) return
    // Cancelar pide qué pasó con el dinero: se resuelve en su propio diálogo.
    if (estado === 'cancelada') { setCancelando(r); setFormCancelacion(formCancelacionDe(liquidaciones.get(claveReserva(r)))); return }
    // Deja de estar cancelada: lo registrado de la cancelación ya no aplica.
    const propiedad = propiedadPorId.get(r.propiedad_id)
    const borrar = r.estado === 'cancelada' && propiedad && cancelacionDe(liquidaciones.get(claveReserva(r))) !== null
    try {
      await actualizar.mutateAsync(borrar ? { reserva: r, datos: { estado }, propiedad, cancelacion: null } : { reserva: r, datos: { estado } })
    } catch (e) {
      notify({ variant: 'error', title: 'No se pudo cambiar el estado', text: mensajeErrorRentas(e, 'Intenta de nuevo.') })
    }
  }

  const totalCobradoDe = (r: ReservaUnificada) => totalCobradoReserva(r, liquidaciones.get(claveReserva(r))?.importes, conceptos)
  const confirmarCancelacion = async () => {
    if (!cancelando || actualizar.isPending) return
    const propiedad = propiedadPorId.get(cancelando.propiedad_id)
    if (!propiedad) return
    if (!formCancelacion.tipo) { notify({ variant: 'error', title: 'Elige qué pasó con el dinero de la reserva' }); return }
    const leida = datosDeCancelacion(formCancelacion.tipo, formCancelacion, totalCobradoDe(cancelando))
    if (!leida.ok) { notify({ variant: 'error', title: 'Revisa la cancelación', text: leida.error }); return }
    try {
      await actualizar.mutateAsync({
        reserva: cancelando, datos: { estado: 'cancelada' }, propiedad, cancelacion: leida.datos,
        moneda: monedaDeReserva(cancelando, liquidaciones),
      })
      setCancelando(null)
      notify({ variant: 'success', title: 'Reserva cancelada', duration: 1500 })
    } catch (e) {
      notify({ variant: 'error', title: 'No se pudo cancelar', text: mensajeErrorRentas(e, 'Intenta de nuevo.') })
    }
  }

  const borrar = async (r: ReservaUnificada) => {
    const { isConfirmed } = await confirm({
      title: '¿Eliminar la reserva?', text: `${r.huesped_nombre} será eliminada permanentemente. Si sólo se canceló, mejor márcala como cancelada.`,
      icon: 'warning', variant: 'danger', confirmText: 'Eliminar',
    })
    if (!isConfirmed) return
    try {
      await eliminar.mutateAsync(r.id)
      notify({ variant: 'success', title: 'Reserva eliminada', duration: 1500 })
    } catch (e) {
      notify({ variant: 'error', title: 'No se pudo eliminar', text: mensajeErrorRentas(e, 'Intenta de nuevo.') })
    }
  }

  return (
    <div>
      <div style={encabezadoTab}>
        <h2 style={{ margin: 0 }}>Reservas de corto plazo</h2>
        {permisos.crear && deCortoPlazo.length > 0 && (
          <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
            <Button variant="secondary" onClick={() => setImportando(true)}>Carga masiva</Button>
            <Button onClick={() => abrir('nueva')}>+ Nueva reserva</Button>
          </div>
        )}
      </div>

      <div style={barraFiltros}>
        <FilterChips<Filtro>
          ariaLabel="Filtrar por estado"
          value={filtro} onChange={setFiltro}
          options={[
            { value: 'todas', label: 'Todas', count: acotadas.length },
            ...ESTADOS_RESERVA.map(e => ({ value: e as Filtro, label: ESTADO_RESERVA_LABEL[e], count: acotadas.filter(r => r.estado === e).length })),
          ]}
        />
        <select value={propiedadFiltro} onChange={e => setPropiedadFiltro(e.target.value)} aria-label="Filtrar por propiedad"
          style={{ ...campo, maxWidth: '280px' }}>
          <option value="">Todas las propiedades</option>
          <OpcionesPropiedad propiedades={deCortoPlazo} proyectos={proyectos} />
        </select>
        <select value={mesFiltro} onChange={e => setMesFiltro(e.target.value)} aria-label="Filtrar por mes"
          title="Reservas con al menos una noche en el mes" style={{ ...campo, maxWidth: '200px' }}>
          <option value="">Todos los meses</option>
          {meses.map(m => <option key={m} value={m}>{etiquetaMesLargo(m)}</option>)}
        </select>
      </div>

      {deCortoPlazo.length === 0 ? (
        <EmptyState icon="📅" title="No hay propiedades de corto plazo"
          description="Registra primero una propiedad de tipo «Corto plazo (STR)» en la pestaña Propiedades para llevar sus reservas." />
      ) : reservas.length === 0 ? (
        <EmptyState icon="📅" title="Aún no hay reservas"
          description="Aquí verás las reservas de todas tus propiedades de corto plazo: las de tus condominios y las independientes."
          action={permisos.crear ? <Button onClick={() => abrir('nueva')}>+ Nueva reserva</Button> : undefined} />
      ) : visibles.length === 0 ? (
        <p style={{ ...tenue, fontStyle: 'italic' }}>Ninguna reserva coincide con el filtro.</p>
      ) : (
        <div className="table-scroll-wrapper">
          <table className="table-cards-on-mobile" style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr style={thead}>
                <th scope="col" style={th}>Propiedad</th>
                <th scope="col" style={th}>Huésped</th>
                <th scope="col" style={th}>Estancia</th>
                <th scope="col" style={th}>Plataforma</th>
                <th scope="col" style={{ ...th, textAlign: 'right' }}>Total</th>
                <th scope="col" style={th}>Estado</th>
                {(permisos.editar || permisos.eliminar) && <th scope="col" style={{ ...th, textAlign: 'center' }}>Acciones</th>}
              </tr>
            </thead>
            <tbody>
              {visibles.map(r => {
                const p = propiedadPorId.get(r.propiedad_id)
                const n = noches(r.fecha_entrada, r.fecha_salida)
                const clave = `${r.origen}-${r.id}`
                const importes = liquidaciones.get(claveReserva(r))?.importes
                const conDesglose = tieneDesglose(importes)
                const abierta = abiertas.has(clave)
                const columnas = permisos.editar || permisos.eliminar ? 7 : 6
                return (
                  <Fragment key={clave}>
                  <tr style={fila}>
                    <td data-label="Propiedad" style={td}>
                      <div style={{ fontWeight: 600 }}>{p?.nombre ?? 'Propiedad'}</div>
                      <div style={tenue}>
                        {r.origen === 'condominio' ? `🏢 ${p?.project_id ? nombreProyecto.get(p.project_id) ?? 'Condominio' : 'Condominio'}` : 'Independiente'}
                      </div>
                    </td>
                    <td data-label="Huésped" style={td}>
                      <div>{r.huesped_nombre}</div>
                      <div style={tenue}>{[etiquetaPais(r.huesped_pais), r.huesped_telefono, `${r.num_huespedes} huésped${r.num_huespedes === 1 ? '' : 'es'}`].filter(Boolean).join(' · ')}</div>
                    </td>
                    <td data-label="Estancia" style={td}>
                      <div>{formatFechaCalendario(r.fecha_entrada)} → {formatFechaCalendario(r.fecha_salida)}</div>
                      <div style={tenue}>{n} noche{n === 1 ? '' : 's'}{r.fecha_entrada <= hoy && hoy < r.fecha_salida && r.estado !== 'cancelada' ? ' · hoy' : ''}</div>
                    </td>
                    <td data-label="Plataforma" style={td}>
                      {PLATAFORMA_LABEL[r.plataforma]}
                      {r.codigo_confirmacion && <div style={tenue}>{r.codigo_confirmacion}</div>}
                    </td>
                    <td data-label="Total" style={{ ...td, textAlign: 'right', fontVariantNumeric: 'tabular-nums' }}>
                      {r.monto_total === null ? '—' : formatCurrency(r.monto_total, monedaDeReserva(r, liquidaciones))}
                      {conDesglose && (
                        <button type="button" onClick={() => alternar(clave)} aria-expanded={abierta}
                          aria-label={`${abierta ? 'Ocultar' : 'Ver'} el desglose de la reserva de ${r.huesped_nombre}`}
                          style={{ background: 'none', border: 0, padding: 0, cursor: 'pointer', font: 'inherit', fontSize: '0.8rem', color: 'var(--at-primary)', textDecoration: 'underline' }}>
                          {abierta ? 'Ocultar desglose ▴' : 'Ver desglose ▾'}
                        </button>
                      )}
                      {r.estado === 'cancelada' && <ResumenCancelacion c={cancelacionDe(liquidaciones.get(claveReserva(r)))} moneda={monedaDeReserva(r, liquidaciones)} />}
                    </td>
                    <td data-label="Estado" style={td}>
                      {permisos.editar ? (
                        <select value={r.estado} aria-label={`Estado de la reserva de ${r.huesped_nombre}`}
                          onChange={e => void cambiarEstado(r, e.target.value as EstadoReservaRenta)}
                          style={{ ...campo, width: 'auto', padding: '0.3rem 0.4rem' }}>
                          {ESTADOS_RESERVA.map(e => <option key={e} value={e}>{ESTADO_RESERVA_LABEL[e]}</option>)}
                        </select>
                      ) : <StatusBadge tone={TONO_RESERVA[r.estado]}>{ESTADO_RESERVA_LABEL[r.estado]}</StatusBadge>}
                    </td>
                    {(permisos.editar || permisos.eliminar) && (
                      <td style={{ ...td, textAlign: 'center' }}>
                        <div style={accionesFila}>
                          {permisos.editar && <Button size="sm" onClick={() => abrir(r)} aria-label={`Editar la reserva de ${r.huesped_nombre}`}>Editar</Button>}
                          {permisos.eliminar && r.origen === 'rentas' && (
                            <Button size="sm" variant="danger" onClick={() => void borrar(r)} aria-label={`Eliminar la reserva de ${r.huesped_nombre}`}>Eliminar</Button>
                          )}
                        </div>
                      </td>
                    )}
                  </tr>
                  {abierta && conDesglose && (
                    <tr>
                      <td colSpan={columnas} style={{ ...td, background: 'var(--at-surface-2)', paddingTop: '0.75rem', paddingBottom: '0.75rem' }}>
                        <DesgloseLectura conceptos={conceptos} importes={importes} moneda={monedaDeReserva(r, liquidaciones)} />
                      </td>
                    </tr>
                  )}
                  </Fragment>
                )
              })}
            </tbody>
          </table>
        </div>
      )}

      {reservas.some(r => r.origen === 'condominio') && (
        <p style={{ ...tenue, marginTop: '0.75rem' }}>
          🏢 Las reservas de propiedades enlazadas a un condominio son las mismas de su pestaña STR: el check-in, los huéspedes y el
          housekeeping se llevan allá, en <Link to="/condominios/str">Condominios › STR</Link>.
        </p>
      )}

      {cancelando && (
        <EditModal title="Cancelar la reserva" onClose={() => setCancelando(null)} size="sm"
          closeOnBackdropClick={!actualizar.isPending} closeOnEscape={!actualizar.isPending}
          subtitle={`${cancelando.huesped_nombre}, del ${formatFechaCalendario(cancelando.fecha_entrada)} al ${formatFechaCalendario(cancelando.fecha_salida)}`}
          footer={<>
            <Button variant="secondary" onClick={() => setCancelando(null)} disabled={actualizar.isPending}>Volver</Button>
            <Button variant="danger" onClick={() => void confirmarCancelacion()} loading={actualizar.isPending} loadingText="Cancelando...">Cancelar reserva</Button>
          </>}>
          <CancelacionCampos idPrefijo="rc-canc" valor={formCancelacion} onChange={setFormCancelacion}
            totalCobrado={totalCobradoDe(cancelando)} moneda={monedaDeReserva(cancelando, liquidaciones)} />
        </EditModal>
      )}

      {importando && (
        <ImportarReservasModal
          propiedades={deCortoPlazo.filter(p => p.estado !== 'inactiva')}
          propiedadFija={propiedadPorId.get(propiedadFiltro)}
          reservas={reservas} nombreProyecto={nombreProyecto} conceptos={conceptos} hoy={hoy} onClose={() => setImportando(false)}
        />
      )}

      {editando && (
        <EditModal
          title={editando === 'nueva' ? 'Nueva reserva' : `Reserva de ${editando.huesped_nombre}`}
          onClose={cerrar} size="md" fullScreenOnMobile
          closeOnBackdropClick={!guardando} closeOnEscape={!guardando}
          footer={<>
            <Button variant="secondary" onClick={cerrar} disabled={guardando}>Cancelar</Button>
            <Button type="submit" form="rentas-reserva-form" loading={guardando} loadingText="Guardando..." disabled={subiendo}>Guardar</Button>
          </>}
        >
          <form id="rentas-reserva-form" onSubmit={e => { e.preventDefault(); void guardar() }}
            style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem' }}>
            <div>
              <label htmlFor="rr-propiedad" style={etiqueta}>Propiedad *</label>
              <select id="rr-propiedad" value={form.propiedad_id} onChange={e => cambiarPropiedad(e.target.value)} style={campo}
                disabled={editando !== 'nueva'}>
                <option value="">Elige una propiedad…</option>
                <OpcionesPropiedad propiedades={deCortoPlazo.filter(p => p.estado !== 'inactiva' || p.id === form.propiedad_id)} proyectos={proyectos} />
              </select>
              {propiedadForm?.unidad_id && (
                <p style={{ ...tenue, margin: '0.35rem 0 0' }}>Se guarda en la pestaña STR de su condominio.</p>
              )}
            </div>
            <div style={rejilla(160)}>
              <div>
                <label htmlFor="rr-huesped" style={etiqueta}>Huésped *</label>
                <input id="rr-huesped" type="text" value={form.huesped_nombre} onChange={e => set('huesped_nombre', e.target.value)} style={campo} maxLength={150} />
              </div>
              <div>
                <label htmlFor="rr-pais" style={etiqueta}>País de procedencia</label>
                <PaisSelect id="rr-pais" value={form.huesped_pais} onChange={codigo => set('huesped_pais', codigo)} style={campo} />
              </div>
              <div>
                <label htmlFor="rr-tel" style={etiqueta}>Teléfono</label>
                <input id="rr-tel" type="tel" value={form.huesped_telefono} onChange={e => set('huesped_telefono', e.target.value)} style={campo} maxLength={30} />
              </div>
              <div>
                <label htmlFor="rr-email" style={etiqueta}>Correo</label>
                <input id="rr-email" type="email" value={form.huesped_email} onChange={e => set('huesped_email', e.target.value)} style={campo} maxLength={150} />
              </div>
            </div>
            <div style={rejilla(150)}>
              <div>
                <label htmlFor="rr-entrada" style={etiqueta}>Entrada *</label>
                <input id="rr-entrada" type="date" value={form.fecha_entrada} onChange={e => set('fecha_entrada', e.target.value)} style={campo} />
              </div>
              <div>
                <label htmlFor="rr-salida" style={etiqueta}>Salida *</label>
                <input id="rr-salida" type="date" value={form.fecha_salida} min={form.fecha_entrada || undefined} onChange={e => set('fecha_salida', e.target.value)} style={campo} />
              </div>
              <div>
                <label htmlFor="rr-reservacion" style={etiqueta}>Fecha de reservación</label>
                <input id="rr-reservacion" type="date" value={form.fecha_reservacion} onChange={e => set('fecha_reservacion', e.target.value)} style={campo} />
              </div>
            </div>
            <div style={rejilla(200)}>
              <div>
                <label htmlFor="rr-llegada" style={etiqueta}>Hora estimada de llegada</label>
                <HoraSelect id="rr-llegada" label="Hora estimada de llegada" value={form.hora_llegada} onChange={v => set('hora_llegada', v)} style={campo} />
              </div>
              <div>
                <label htmlFor="rr-hsalida" style={etiqueta}>Hora estimada de salida</label>
                <HoraSelect id="rr-hsalida" label="Hora estimada de salida" value={form.hora_salida} onChange={v => set('hora_salida', v)} style={campo} />
              </div>
            </div>
            <div style={rejilla(110)}>
              <div>
                <label htmlFor="rr-adultos" style={etiqueta}>Adultos</label>
                <input id="rr-adultos" type="text" inputMode="numeric" value={form.num_adultos} onChange={e => set('num_adultos', e.target.value)} style={campo} />
              </div>
              <div>
                <label htmlFor="rr-ninos" style={etiqueta}>Niños</label>
                <input id="rr-ninos" type="text" inputMode="numeric" value={form.num_ninos} onChange={e => set('num_ninos', e.target.value)} style={campo} />
              </div>
              <div>
                <label htmlFor="rr-bebes" style={etiqueta}>Bebés</label>
                <input id="rr-bebes" type="text" inputMode="numeric" value={form.num_bebes} onChange={e => set('num_bebes', e.target.value)} style={campo} />
              </div>
              <div>
                <label htmlFor="rr-mascotas" style={etiqueta}>Mascotas</label>
                {propiedadForm?.unidad_id ? (
                  <select id="rr-mascotas" value={Number(form.num_mascotas) > 0 ? '1' : '0'} onChange={e => set('num_mascotas', e.target.value)} style={campo}>
                    <option value="0">No</option>
                    <option value="1">Sí</option>
                  </select>
                ) : (
                  <input id="rr-mascotas" type="text" inputMode="numeric" value={form.num_mascotas} onChange={e => set('num_mascotas', e.target.value)} style={campo} />
                )}
              </div>
            </div>
            {solapes.length > 0 && (
              <p role="status" style={{ margin: 0, padding: '0.5rem 0.75rem', borderRadius: '6px', background: 'var(--at-warning-tint)', color: 'var(--at-warning-strong)', fontSize: '13px' }}>
                ⚠️ Esas fechas se cruzan con {solapes.length === 1 ? 'la reserva de' : `${solapes.length} reservas:`}{' '}
                {solapes.slice(0, 3).map(s => `${s.huesped_nombre} (${formatFechaCalendario(s.fecha_entrada)} → ${formatFechaCalendario(s.fecha_salida)})`).join(', ')}. Puedes guardarla igual.
              </p>
            )}
            <div style={rejilla(150)}>
              <div>
                <label htmlFor="rr-plataforma" style={etiqueta}>Plataforma</label>
                <select id="rr-plataforma" value={form.plataforma} onChange={e => set('plataforma', e.target.value as PlataformaRenta)} style={campo}>
                  {PLATAFORMAS.map(p => <option key={p} value={p}>{PLATAFORMA_LABEL[p]}</option>)}
                </select>
              </div>
              <div>
                <label htmlFor="rr-codigo" style={etiqueta}>Código de confirmación</label>
                <input id="rr-codigo" type="text" value={form.codigo_confirmacion} onChange={e => set('codigo_confirmacion', e.target.value)} style={campo} maxLength={60} />
              </div>
              <div>
                <label htmlFor="rr-estado" style={etiqueta}>Estado</label>
                <select id="rr-estado" value={form.estado} onChange={e => set('estado', e.target.value as EstadoReservaRenta)} style={campo}>
                  {ESTADOS_RESERVA.map(e => <option key={e} value={e}>{ESTADO_RESERVA_LABEL[e]}</option>)}
                </select>
              </div>
            </div>
            {form.estado === 'cancelada' && (
              <CancelacionCampos idPrefijo="rr-canc" valor={form.cancelacion} onChange={v => set('cancelacion', v)} moneda={form.moneda}
                totalCobrado={(() => {
                  const imp = importesDeFormulario(form.desglose)
                  if (imp && tieneDesglose(imp)) return totalesDesglose(conceptos, imp).anfitrion
                  return editando && editando !== 'nueva' ? editando.monto_total : null
                })()} />
            )}
            <div style={rejilla(150)}>
              <div>
                <label htmlFor="rr-politica" style={etiqueta}>Política de cancelación</label>
                <select id="rr-politica" value={form.politica_cancelacion}
                  onChange={e => set('politica_cancelacion', e.target.value as PoliticaCancelacionRenta | '')} style={campo}>
                  <option value="">Sin especificar</option>
                  {POLITICAS_CANCELACION.map(p => <option key={p} value={p}>{POLITICA_CANCELACION_LABEL[p]}</option>)}
                </select>
              </div>
              <div>
                <label htmlFor="rr-moneda" style={etiqueta}>Moneda</label>
                <SelectMoneda id="rr-moneda" value={form.moneda} onChange={m => set('moneda', m)} />
              </div>
            </div>
            {conceptos.length > 0 && (
              <details open={editando === 'nueva' || tieneDesglose(importesDeFormulario(form.desglose)) || undefined}>
                <summary style={{ cursor: 'pointer', fontWeight: 600, fontSize: '14px', marginBottom: '0.6rem' }}>Desglose de cobro</summary>
                <p style={{ ...tenue, margin: '0 0 0.6rem' }}>
                  Lo que la plataforma le cobró al huésped y lo que recibió el anfitrión. Al guardar, el total de la reserva pasa a ser el «Total recibido».
                </p>
                <DesgloseCampos conceptos={conceptos} valores={form.desglose} moneda={form.moneda} idPrefijo="rr-dg"
                  onChange={(id, texto) => setForm(prev => ({ ...prev, desglose: { ...prev.desglose, [id]: texto } }))} />
              </details>
            )}
            {nNoches > 0 && <p style={{ ...tenue, margin: 0 }}>{nNoches} noche{nNoches === 1 ? '' : 's'}</p>}
            <div>
              <label htmlFor="rr-notas" style={etiqueta}>Notas</label>
              <textarea id="rr-notas" value={form.notas} onChange={e => set('notas', e.target.value)} rows={3} style={campo} maxLength={1000} />
            </div>
            {propiedadForm && destinoFotos && (
              <MediaScopeProvider projectId={propiedadForm.project_id ?? ''}>
                <section aria-label="Fotografías del huésped principal" style={{ borderTop: '1px solid var(--at-line)', paddingTop: '0.75rem' }}>
                  <div style={{ fontWeight: 600, fontSize: '14px', marginBottom: '0.5rem' }}>
                    Fotografías del huésped principal <span style={{ ...tenue, fontWeight: 400 }}>(opcional — se pueden completar al ingreso)</span>
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 200px))', gap: '0.75rem' }}>
                    <FotoHuesped value={form.foto_url} onChange={v => set('foto_url', v)} label="Foto del huésped" destino={destinoFotos} onSubiendo={setSubiendo} />
                    <FotoHuesped value={form.foto_documento_url} onChange={v => set('foto_documento_url', v)} label="DPI / Documento" destino={destinoFotos} onSubiendo={setSubiendo} />
                  </div>
                </section>
                <GrupoHuespedes personas={grupo} onChange={setGrupo} principal={form.huesped_nombre} onSubiendo={setSubiendo}
                  destino={destinoFotos} maximo={(Number(form.num_adultos) || 0) + (Number(form.num_ninos) || 0) - 1} />
              </MediaScopeProvider>
            )}
          </form>
        </EditModal>
      )}
    </div>
  )
}

/** El desglose de cobro de una reserva, sólo para leer: lo del huésped y lo recibido, con sus totales. */
function DesgloseLectura({ conceptos, importes, moneda }: { conceptos: ConceptoRenta[]; importes: ImportesRenta | null | undefined; moneda: string }) {
  const totales = totalesDesglose(conceptos, importes)
  const fmt = (n: number) => formatCurrency(n, moneda)
  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '1rem' }}>
      {BLOQUES.map(bloque => {
        const filas = conceptosDeBloque(conceptos, bloque).filter(c => typeof importes?.[c.id] === 'number' && importes[c.id] !== 0)
        return (
          <section key={bloque} aria-label={BLOQUE_LABEL[bloque]}>
            <div style={{ fontWeight: 600, marginBottom: '0.35rem' }}>{BLOQUE_LABEL[bloque]}</div>
            {filas.length === 0 ? <div style={tenue}>Sin importes</div> : (
              <dl style={{ display: 'grid', gridTemplateColumns: '1fr auto', gap: '0.2rem 1rem', margin: 0, fontVariantNumeric: 'tabular-nums' }}>
                {filas.map(c => (
                  <Fragment key={c.id}>
                    <dt style={tenue}>{c.signo < 0 ? '− ' : ''}{c.nombre}</dt>
                    <dd style={{ margin: 0, textAlign: 'right' }}>{fmt(importes?.[c.id] ?? 0)}</dd>
                  </Fragment>
                ))}
                <dt style={{ fontWeight: 600, borderTop: '1px solid var(--at-line)', paddingTop: '0.25rem' }}>{BLOQUE_TOTAL_LABEL[bloque]}</dt>
                <dd style={{ margin: 0, textAlign: 'right', fontWeight: 600, borderTop: '1px solid var(--at-line)', paddingTop: '0.25rem' }}>
                  {fmt(bloque === 'huesped' ? totales.huesped : totales.anfitrion)}
                </dd>
              </dl>
            )}
          </section>
        )
      })}
    </div>
  )
}

/** Debajo del total de una reserva cancelada: lo que quedó a favor, o que falta registrarlo. */
function ResumenCancelacion({ c, moneda }: { c: ReturnType<typeof cancelacionDe>; moneda: string }) {
  if (!c) return <div style={{ ...tenue, color: 'var(--at-warning, #b45309)' }}>cancelada · falta registrar el dinero</div>
  if (c.tipo === 'reembolso_total') return <div style={tenue}>{TIPO_CANCELACION_LABEL[c.tipo]} · nada a favor</div>
  return <div style={tenue}>{TIPO_CANCELACION_LABEL[c.tipo]} · a favor {formatCurrency(c.ingreso, moneda)}</div>
}
