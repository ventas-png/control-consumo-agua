import { useState, useEffect, useCallback, useMemo, useRef } from 'react'
import { EmptyState } from '../../shared/EmptyState'
import { confirm, notify } from '../../shared/Dialog'
import {
  createCondominioRow,
  createCondominioRowReturning,
  updateCondominioRow,
  deleteCondominioRow,
  deleteCondominioRowsByIds,
} from '../../../domain/condominios/tabMutations'
import {
  fetchContratosByUnidad,
  fetchReservasStrByUnidad,
  fetchHuespedesByReservas,
} from '../../../domain/condominios/tabQueries'
import {
  fetchAccesosDeUnidad,
  registrarInquilino,
  quitarInquilino,
  darDeBajaRenta,
  actualizarAccesos,
  type AccesoDeUnidad,
} from '../../../domain/portal/inquilinos'
import {
  accesosEfectivos, accesosOfrecibles, accesosSugeridosInquilino, mensajeErrorAccesos,
  type PortalAcceso,
} from '../../../lib/portalAccesos'
import { tabsForRol, type PortalTab } from '../../../lib/portalTabs'
import { AccesosChecklist, AccesosChips, EditarAccesosModal } from './AccesosSelector'
import { familiaDelPropietario, personas } from '../../../lib/familiaEnPausa'
import { ImageUploader } from '../../shared/ImageUploader'
import { fileIcon } from '../../shared/FileUploader'
import { uploadRentaDoc, removeRentaDocs } from '../../../domain/shared/storage'
import { validateFileMagic, buildUploadPath, resolveUploadContentType } from '../../../lib/fileValidation'
import {
  DatosContratoSolicitud, DocumentosSolicitudRenta, documentosDe,
  ResponsablesServiciosDetalle, EstadoContratoSolicitud, SERVICIOS,
} from '../SolicitudRentaDetalle'
import { reservarSolicitudRenta, enviarSolicitudRenta } from '../../../domain/portal/solicitudRenta'
import type {
  ContratoArrendamiento, ReservaSTR,
  EstadoContrato, EstadoSTR, PlataformaSTR, PoliticaCancelacionSTR,
  SolicitudRentaUnidad, TipoRenta, HuespedSTR, DocumentoSolicitudRenta,
  ResponsableServicio, ResponsablesServicios,
} from '../../../types'
import { ModalPortal } from '../../shared/ModalPortal'

interface HuespedSTRForm {
  id?: string
  nombre: string
  identificacion: string
  es_menor: boolean
  fecha_nacimiento: string
  foto_url: string | null
  foto_documento_url: string | null
  visitante_id?: string | null
}

const defaultHuesped = (): Omit<HuespedSTRForm, 'id' | 'visitante_id'> => ({
  nombre: '', identificacion: '', es_menor: false, fecha_nacimiento: '',
  foto_url: null, foto_documento_url: null,
})

// Datos que el propietario captura para dar acceso al portal a su inquilino.
// DPI + fecha de nacimiento + email son los TRES datos con los que el inquilino
// luego activa su login (auto-registro create-cliente-account, match 3-de-3).
interface InquilinoForm {
  nombre: string
  email: string
  cuiDui: string
  fechaNacimiento: string
  telefono: string
}

const blankInquilino = (): InquilinoForm => ({
  nombre: '', email: '', cuiDui: '', fechaNacimiento: '', telefono: '',
})

/**
 * El alta del inquilino arranca con lo que el propietario ya escribió en la
 * solicitud aprobada (nombre, documento, email y teléfono del arrendatario).
 * La fecha de nacimiento no está en la solicitud: se pide aquí.
 */
function inquilinoDesdeSolicitud(s: SolicitudRentaUnidad | null): InquilinoForm {
  return {
    ...blankInquilino(),
    nombre: s?.arrendatario_nombre?.trim() ?? '',
    email: s?.arrendatario_email?.trim() ?? '',
    cuiDui: s?.arrendatario_identificacion?.trim() ?? '',
    telefono: s?.arrendatario_telefono?.trim() ?? '',
  }
}

interface Props {
  unidadId: string
  unidadNombre: string
  proyectoId: string
  companyId: string
  solicitudRenta: SolicitudRentaUnidad | null
  onSolicitudChange: () => void
  /** Pestañas que el propietario ve en la unidad: lo que puede darle al inquilino. */
  tabsDelPropietario?: readonly PortalTab[]
}

type SubTab = 'arrendamiento' | 'str'

// ── Configs ───────────────────────────────────────────────────────────────────

const ESTADO_CONTRATO: Record<EstadoContrato, { label: string; bg: string; color: string }> = {
  activo:    { label: 'Activo',    bg: 'var(--at-success-tint)', color: 'var(--at-success)' },
  vencido:   { label: 'Vencido',  bg: 'var(--at-warning-tint)', color: 'var(--at-warning-strong)' },
  terminado: { label: 'Terminado',bg: 'var(--at-surface-2)', color: 'var(--at-ink-3)' },
}

const ESTADO_STR: Record<EstadoSTR, { label: string; bg: string; color: string }> = {
  confirmada: { label: 'Confirmada',  bg: 'var(--at-primary-tint)', color: 'var(--at-primary)' },
  en_curso:   { label: 'En curso',    bg: 'var(--at-success-tint)', color: 'var(--at-success)' },
  completada: { label: 'Completada',  bg: 'var(--at-surface-2)', color: 'var(--at-ink-3)' },
  cancelada:  { label: 'Cancelada',   bg: 'var(--at-danger-tint)', color: 'var(--at-danger)' },
}

const PLATAFORMAS: Record<PlataformaSTR, string> = {
  airbnb:  'Airbnb',
  booking: 'Booking.com',
  vrbo:    'VRBO',
  directo: 'Directo',
  otro:    'Otro',
}

const POLITICA_CANCELACION: Record<PoliticaCancelacionSTR, string> = {
  flexible: 'Flexible', moderada: 'Moderada', estricta: 'Estricta',
  no_reembolsable: 'No reembolsable', na: 'N/A', otra: 'Otra',
}

const TIPO_RENTA_LABEL: Record<TipoRenta, string> = {
  arrendamiento: 'Arrendamiento (largo plazo)',
  str:           'STR / Corto Plazo',
  ambas:         'Arrendamiento + STR',
}

function blankContrato(): Partial<ContratoArrendamiento> {
  return {
    arrendatario_nombre: '', arrendatario_identificacion: '',
    arrendatario_telefono: '', arrendatario_email: '',
    monto_renta: 0, dia_pago: 1,
    fecha_inicio: '', fecha_fin: '',
    deposito: 0, estado: 'activo', notas: '',
  }
}

function blankReserva(): Partial<ReservaSTR> {
  return {
    huesped_nombre: '', huesped_email: '', huesped_telefono: '',
    codigo_confirmacion: '', fecha_reservacion: '',
    fecha_entrada: '', fecha_salida: '',
    hora_llegada_estimada: '', hora_salida_estimada: '',
    num_adultos: 1, num_ninos: 0, num_bebes: 0,
    plataforma: 'directo', monto_noche: 0, monto_total: 0,
    estado: 'confirmada', politica_cancelacion: 'na', mascotas: false, notas: '',
  }
}

// ── Authorization request form ────────────────────────────────────────────────

// Topes de los adjuntos: espejan el CHECK de `solicitud_renta_unidad`
// (20260828000000) y el file_size_limit del bucket `renta-docs` (20260828000100).
const MAX_DOCS = 8
const MAX_DOC_BYTES = 10 * 1024 * 1024
const ACCEPT_DOCS = [
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.ms-excel',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'image/jpeg', 'image/png', 'image/webp',
].join(',')

/**
 * Adjunto YA subido al bucket. Se sube al elegirlo (no al enviar) porque su path
 * cuelga del borrador, y la policy de `renta-docs` solo autoriza escrituras
 * mientras la solicitud sigue en 'borrador' (20260829000400).
 */
interface DocSubido extends DocumentoSolicitudRenta {
  subiendo?: boolean
}

/** Estado inicial: todos los servicios los paga el propietario. */
const blankResponsables = (): ResponsablesServicios => ({
  mantenimiento: 'propietario', agua: 'propietario', electricidad: 'propietario',
  basura: 'propietario', telefonia: 'propietario', internet: 'propietario',
})

/**
 * Datos del contrato que el propietario propone. Mismos campos que el formulario
 * "Nuevo contrato de arrendamiento" del admin (ArrendamientosTab) menos la
 * unidad, que aquí es implícita. Se guardan como strings y se castean al enviar.
 */
interface DatosContratoForm {
  arrendatario_nombre: string
  arrendatario_identificacion: string
  arrendatario_telefono: string
  arrendatario_email: string
  monto_renta: string
  deposito: string
  dia_pago: string
  fecha_inicio: string
  fecha_fin: string
  notas_contrato: string
}

const blankDatosContrato = (): DatosContratoForm => ({
  arrendatario_nombre: '', arrendatario_identificacion: '',
  arrendatario_telefono: '', arrendatario_email: '',
  monto_renta: '', deposito: '', dia_pago: '5',
  fecha_inicio: '', fecha_fin: '', notas_contrato: '',
})

function SolicitudForm({ unidadId, borrador, onSolicitudChange, prevRechazada, prevBaja }: {
  unidadId: string
  /** Borrador ya reservado (si el propietario volvió), con sus adjuntos. */
  borrador: SolicitudRentaUnidad | null
  onSolicitudChange: () => void
  prevRechazada: SolicitudRentaUnidad | null
  prevBaja: SolicitudRentaUnidad | null
}) {
  const [tipo, setTipo]       = useState<TipoRenta>(borrador?.tipo_renta ?? 'arrendamiento')
  const [motivo, setMotivo]   = useState(borrador?.motivo ?? '')
  const [datos, setDatos]     = useState<DatosContratoForm>(blankDatosContrato())
  const [resp, setResp]       = useState<ResponsablesServicios>(blankResponsables())
  const [docs, setDocs]       = useState<DocSubido[]>(documentosDe(borrador ?? { documentos: null }))
  const [saving, setSaving]   = useState(false)
  const [subiendo, setSubiendo] = useState(false)
  const fileRef               = useRef<HTMLInputElement>(null)

  // Id del borrador: es la carpeta de los adjuntos en `renta-docs`, así que hay
  // que tenerlo ANTES de subir nada. Se reserva al montar; si el propietario ya
  // tenía uno, el RPC devuelve ese mismo con lo que había subido.
  const [solicitudId, setSolicitudId] = useState<string | null>(borrador?.id ?? null)
  const [errorReserva, setErrorReserva] = useState<string | null>(null)

  useEffect(() => {
    let vigente = true
    if (solicitudId) return
    reservarSolicitudRenta(unidadId).then(({ solicitudId: id, error }) => {
      if (!vigente) return
      if (error) { setErrorReserva(error); return }
      setSolicitudId(id)
    })
    return () => { vigente = false }
  }, [unidadId, solicitudId])

  // Con STR el contrato de arrendamiento no aplica: cada reserva trae sus
  // propios datos de huésped y se captura después de la autorización.
  const pideDatosContrato = tipo === 'arrendamiento' || tipo === 'ambas'

  const fieldStyle: React.CSSProperties = {
    width: '100%', padding: '9px 12px', fontSize: '13.5px',
    border: '1.5px solid var(--at-line)', borderRadius: '8px', outline: 'none',
    boxSizing: 'border-box',
  }
  const labelStyle: React.CSSProperties = { fontSize: '12px', fontWeight: 600, color: 'var(--at-ink-2)', marginBottom: '4px', display: 'block' }
  const rowStyle: React.CSSProperties   = { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', marginBottom: '12px' }

  function setDato<K extends keyof DatosContratoForm>(k: K, v: string) {
    setDatos(p => ({ ...p, [k]: v }))
  }

  /**
   * Sube cada archivo elegido al borrador. El primer segmento del path debe ser
   * la unidad y el segundo la solicitud: así lo exige la policy del bucket.
   */
  async function agregarArchivos(files: FileList | null) {
    if (!files || files.length === 0) return
    if (!solicitudId) { notify({ variant: 'error', title: 'Error', text: 'Todavía se está preparando la solicitud. Intentá de nuevo en un momento.' }); return }
    if (fileRef.current) fileRef.current.value = ''

    // Los cupos se calculan ANTES del ciclo: `docs` es el estado capturado en
    // este render y no se actualiza mientras subimos (setDocs es asíncrono), así
    // que comprobar `docs.length` dentro del bucle lee siempre el mismo número y
    // deja pasar toda una selección múltiple por encima del tope.
    const disponibles = MAX_DOCS - docs.length
    if (disponibles <= 0) {
      notify({ variant: 'warning', title: 'Máximo alcanzado', text: `Puedes anexar hasta ${MAX_DOCS} documentos.` })
      return
    }
    const todos = Array.from(files)
    const elegidos = todos.slice(0, disponibles)
    if (todos.length > elegidos.length) {
      notify({
        variant: 'warning',
        title: 'Máximo alcanzado',
        text: `Puedes anexar hasta ${MAX_DOCS} documentos: se tomarán ${elegidos.length} de los ${todos.length} seleccionados.`,
      })
    }

    setSubiendo(true)
    for (const file of elegidos) {
      if (file.size > MAX_DOC_BYTES) {
        notify({ variant: 'error', title: 'Archivo muy grande', text: `${file.name} excede el límite de 10 MB.` })
        continue
      }
      // Magic-byte check: defiende contra payloads renombrados (.html → .pdf).
      const magic = await validateFileMagic(file, 'document')
      if (!magic.ok) { notify({ variant: 'error', title: 'Error', text: `${file.name}: ${magic.reason}` }); continue }

      const contentType = resolveUploadContentType(magic.detected, file.name)
      const path = buildUploadPath(`${unidadId}/${solicitudId}`, file.name)
      const { error } = await uploadRentaDoc(path, file, { contentType })
      if (error) { notify({ variant: 'error', title: 'Error', text: `No se pudo subir ${file.name}: ${error}` }); continue }

      // S6 fase 2: se persiste el path bare; la lectura firma con useSignedUrl.
      setDocs(prev => [...prev, {
        path, nombre: file.name, etiqueta: null, mime: contentType, size: file.size,
      }])
    }
    setSubiendo(false)
  }

  async function quitarArchivo(path: string) {
    // Mientras la solicitud es borrador el propietario puede borrar del bucket;
    // al enviarla, la policy lo impide (y por eso no hay este botón después).
    await removeRentaDocs([path])
    setDocs(prev => prev.filter(d => d.path !== path))
  }

  async function submit() {
    if (!solicitudId) { notify({ variant: 'error', title: 'Error', text: 'La solicitud no está lista todavía.' }); return }
    if (pideDatosContrato) {
      if (!datos.arrendatario_nombre.trim()) { notify({ variant: 'error', title: 'Error', text: 'El nombre del arrendatario es requerido.' }); return }
      if (!datos.monto_renta || isNaN(Number(datos.monto_renta))) { notify({ variant: 'error', title: 'Error', text: 'Ingresa el monto de renta.' }); return }
      if (!datos.fecha_inicio) { notify({ variant: 'error', title: 'Error', text: 'La fecha de inicio es requerida.' }); return }
      if (datos.fecha_fin && datos.fecha_fin < datos.fecha_inicio) { notify({ variant: 'error', title: 'Error', text: 'La fecha fin no puede ser anterior a la de inicio.' }); return }
    }

    setSaving(true)
    const { error } = await enviarSolicitudRenta({
      solicitudId,
      tipoRenta: tipo,
      motivo: motivo.trim() || null,
      documentos: docs.map(({ path, nombre, etiqueta, mime, size }) => ({ path, nombre, etiqueta, mime, size })),
      ...(pideDatosContrato ? {
        arrendatarioNombre: datos.arrendatario_nombre.trim(),
        arrendatarioIdentificacion: datos.arrendatario_identificacion.trim() || null,
        arrendatarioTelefono: datos.arrendatario_telefono.trim() || null,
        arrendatarioEmail: datos.arrendatario_email.trim() || null,
        montoRenta: Number(datos.monto_renta),
        deposito: datos.deposito ? Number(datos.deposito) : null,
        diaPago: Number(datos.dia_pago) || 1,
        fechaInicio: datos.fecha_inicio,
        fechaFin: datos.fecha_fin || null,
        notas: datos.notas_contrato.trim() || null,
        responsables: resp,
      } : {}),
    })
    setSaving(false)
    if (error) { notify({ variant: 'error', title: 'Error', text: error }); return }
    notify({ variant: 'success', title: '¡Solicitud enviada!', text: 'La administración revisará tu solicitud pronto.', duration: 2000 })
    onSolicitudChange()
  }

  return (
    <div style={{ maxWidth: '620px' }}>
      <div style={{ marginBottom: '20px' }}>
        <h3 style={{ margin: '0 0 6px', fontSize: '17px', fontWeight: 700, color: 'var(--at-ink)' }}>
          🔑 Solicitar autorización de renta
        </h3>
        <p style={{ margin: 0, fontSize: '13px', color: 'var(--at-ink-3)' }}>
          Para gestionar contratos o reservas en tu unidad, primero debes solicitar autorización a la administración.
        </p>
      </div>

      {errorReserva && (
        <div style={{
          background: 'var(--at-danger-tint)', border: '1px solid var(--at-danger-border)',
          borderRadius: '10px', padding: '12px 16px', marginBottom: '16px',
          fontSize: '13px', color: 'var(--at-danger)',
        }}>
          No se pudo preparar la solicitud: {errorReserva}
        </div>
      )}

      {prevBaja && (
        <div style={{
          background: 'var(--at-surface-2)', border: '1px solid var(--at-line)',
          borderRadius: '10px', padding: '12px 16px', marginBottom: '16px', fontSize: '13px',
        }}>
          <div style={{ fontWeight: 700, color: 'var(--at-ink-2)', marginBottom: '4px' }}>🚫 Autorización dada de baja</div>
          <div style={{ color: 'var(--at-ink-3)' }}>
            Diste de baja tu {prevBaja.fecha_resolucion ? `autorización el ${new Date(prevBaja.fecha_resolucion).toLocaleDateString('es', { day: '2-digit', month: 'long', year: 'numeric' })}` : 'autorización'}. Puedes solicitar una nueva cuando quieras.
          </div>
        </div>
      )}

      {prevRechazada && (
        <div style={{
          background: 'var(--at-danger-tint)', border: '1px solid var(--at-danger-border)',
          borderRadius: '10px', padding: '12px 16px', marginBottom: '16px', fontSize: '13px',
        }}>
          <div style={{ fontWeight: 700, color: 'var(--at-danger)', marginBottom: '4px' }}>❌ Solicitud anterior rechazada</div>
          {prevRechazada.comentario_admin && (
            <div style={{ color: 'var(--at-danger-strong)' }}>Motivo: {prevRechazada.comentario_admin}</div>
          )}
          <div style={{ color: 'var(--at-ink-3)', fontSize: '12px', marginTop: '4px' }}>Puedes enviar una nueva solicitud.</div>
        </div>
      )}

      <div style={{ marginBottom: '14px' }}>
        <label style={{ fontSize: '12px', fontWeight: 600, color: 'var(--at-ink-2)', display: 'block', marginBottom: '6px' }}>
          Tipo de renta que deseas operar *
        </label>
        {(['arrendamiento', 'str', 'ambas'] as TipoRenta[]).map(t => (
          <label key={t} style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '8px', cursor: 'pointer' }}>
            <input
              type="radio" name="tipo_renta" value={t} checked={tipo === t}
              onChange={() => setTipo(t)}
              style={{ accentColor: 'var(--at-accent-hover)', width: '16px', height: '16px' }}
            />
            <span style={{ fontSize: '13.5px', color: 'var(--at-ink-2)' }}>{TIPO_RENTA_LABEL[t]}</span>
          </label>
        ))}
      </div>

      <div style={{ marginBottom: '18px' }}>
        <label style={{ fontSize: '12px', fontWeight: 600, color: 'var(--at-ink-2)', display: 'block', marginBottom: '4px' }}>
          Motivo / descripción (opcional)
        </label>
        <textarea
          style={{ ...fieldStyle, minHeight: '80px', resize: 'vertical' }}
          value={motivo}
          onChange={e => setMotivo(e.target.value)}
          placeholder="Describe brevemente cómo planeas operar la renta…"
        />
      </div>

      {/* Datos del contrato: viajan con la solicitud para que la administración
        * evalúe con información real y, al aprobar, cree el contrato sin
        * re-teclear nada (RPC aprobar_solicitud_renta). */}
      {pideDatosContrato && (
        <div style={{
          border: '1.5px solid var(--at-line)', borderRadius: '12px',
          padding: '16px', marginBottom: '18px', background: 'var(--at-surface-2)',
        }}>
          <div style={{ fontWeight: 700, fontSize: '14px', color: 'var(--at-ink)', marginBottom: '2px' }}>
            📄 Datos del arrendamiento
          </div>
          <div style={{ fontSize: '12.5px', color: 'var(--at-ink-3)', marginBottom: '14px' }}>
            Con estos datos la administración evalúa la solicitud y, al aprobarla, genera el contrato de tu unidad.
          </div>

          <div className="portal-form-grid" style={rowStyle}>
            <div style={{ gridColumn: '1/-1' }}>
              <label style={labelStyle}>Nombre del arrendatario *</label>
              <input style={fieldStyle} aria-label="Nombre del arrendatario *" value={datos.arrendatario_nombre} onChange={e => setDato('arrendatario_nombre', e.target.value)} placeholder="Nombre completo" />
            </div>
            <div>
              <label style={labelStyle}>DPI / Identificación</label>
              <input style={fieldStyle} aria-label="DPI / Identificación" value={datos.arrendatario_identificacion} onChange={e => setDato('arrendatario_identificacion', e.target.value)} placeholder="Número de documento" />
            </div>
            <div>
              <label style={labelStyle}>Teléfono</label>
              <input style={fieldStyle} aria-label="Teléfono del arrendatario" value={datos.arrendatario_telefono} onChange={e => setDato('arrendatario_telefono', e.target.value)} placeholder="+502…" />
            </div>
            <div style={{ gridColumn: '1/-1' }}>
              <label style={labelStyle}>Email</label>
              <input style={fieldStyle} type="email" aria-label="Email del arrendatario" value={datos.arrendatario_email} onChange={e => setDato('arrendatario_email', e.target.value)} placeholder="correo@ejemplo.com" />
            </div>
            <div>
              <label style={labelStyle}>Monto de renta *</label>
              <input style={fieldStyle} type="number" min={0} step="0.01" aria-label="Monto de renta *" value={datos.monto_renta} onChange={e => setDato('monto_renta', e.target.value)} placeholder="0.00" />
            </div>
            <div>
              <label style={labelStyle}>Depósito</label>
              <input style={fieldStyle} type="number" min={0} step="0.01" aria-label="Depósito" value={datos.deposito} onChange={e => setDato('deposito', e.target.value)} placeholder="0.00" />
            </div>
            <div>
              <label style={labelStyle}>Día de pago (1-28)</label>
              <input style={fieldStyle} type="number" min={1} max={28} aria-label="Día de pago (1-28)" value={datos.dia_pago} onChange={e => setDato('dia_pago', e.target.value)} />
            </div>
            <div>
              <label style={labelStyle}>Fecha inicio *</label>
              <input style={fieldStyle} type="date" aria-label="Fecha inicio *" value={datos.fecha_inicio} onChange={e => setDato('fecha_inicio', e.target.value)} />
            </div>
            <div style={{ gridColumn: '1/-1' }}>
              <label style={labelStyle}>Fecha fin (opcional)</label>
              <input style={fieldStyle} type="date" aria-label="Fecha fin (opcional)" value={datos.fecha_fin} onChange={e => setDato('fecha_fin', e.target.value)} />
            </div>
            <div style={{ gridColumn: '1/-1' }}>
              <label style={labelStyle}>Notas</label>
              <input style={fieldStyle} aria-label="Notas del contrato" value={datos.notas_contrato} onChange={e => setDato('notas_contrato', e.target.value)} placeholder="Condiciones especiales, observaciones…" />
            </div>
          </div>
        </div>
      )}

      {/* Quién paga qué. Es la fuente más común de conflicto entre propietario e
        * inquilino, así que se pacta ANTES de autorizar y queda en el contrato. */}
      {pideDatosContrato && (
        <div style={{
          border: '1.5px solid var(--at-line)', borderRadius: '12px',
          padding: '16px', marginBottom: '18px', background: 'var(--at-surface-2)',
        }}>
          <div style={{ fontWeight: 700, fontSize: '14px', color: 'var(--at-ink)', marginBottom: '2px' }}>
            🧾 Responsable del pago de servicios
          </div>
          <div style={{ fontSize: '12.5px', color: 'var(--at-ink-3)', marginBottom: '14px' }}>
            Indica quién cubre cada servicio durante el arrendamiento. Queda registrado en el contrato.
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(230px, 1fr))', gap: '12px' }}>
            {SERVICIOS.map(sv => {
              const clave = sv.key.replace('resp_', '') as keyof ResponsablesServicios
              return (
                <div key={sv.key}>
                  <label style={labelStyle}>{sv.icon} {sv.label}</label>
                  <select
                    style={{ ...fieldStyle, cursor: 'pointer' }}
                    aria-label={`Responsable de ${sv.label}`}
                    value={resp[clave]}
                    onChange={e => setResp(p => ({ ...p, [clave]: e.target.value as ResponsableServicio }))}
                  >
                    <option value="propietario">Propietario</option>
                    <option value="inquilino">Inquilino</option>
                  </select>
                </div>
              )
            })}
          </div>
        </div>
      )}

      {/* Documentos de respaldo para evaluación y archivo de la administración. */}
      <div style={{
        border: '1.5px solid var(--at-line)', borderRadius: '12px',
        padding: '16px', marginBottom: '18px',
      }}>
        <div style={{ fontWeight: 700, fontSize: '14px', color: 'var(--at-ink)', marginBottom: '2px' }}>
          📎 Documentos para la administración
        </div>
        <div style={{ fontSize: '12.5px', color: 'var(--at-ink-3)', marginBottom: '12px' }}>
          Anexa el respaldo que la administración necesita para evaluar y archivar tu solicitud
          (DPI del arrendatario, contrato firmado, carta de responsabilidad…).
          Hasta {MAX_DOCS} archivos PDF, Word, Excel o imagen de 10 MB cada uno.
          Una vez enviada la solicitud ya no podrás cambiarlos.
        </div>

        {docs.map(d => (
          <div key={d.path} style={{
            display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap',
            padding: '10px 12px', marginBottom: '8px',
            background: 'var(--at-surface-2)', border: '1px solid var(--at-line)', borderRadius: '8px',
          }}>
            <span style={{ fontSize: '17px' }}>{fileIcon(d.nombre)}</span>
            <div style={{ flex: '1 1 160px', minWidth: 0 }}>
              <div style={{ fontSize: '12.5px', fontWeight: 600, color: 'var(--at-ink)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{d.nombre}</div>
              <div style={{ fontSize: '11px', color: 'var(--at-ink-3)' }}>{d.size != null ? `${(d.size / 1024).toFixed(0)} KB` : 'Subido'}</div>
            </div>
            <input
              style={{ ...fieldStyle, flex: '1 1 180px', width: 'auto', padding: '7px 10px', fontSize: '12.5px' }}
              value={d.etiqueta ?? ''}
              onChange={e => setDocs(prev => prev.map(x => x.path === d.path ? { ...x, etiqueta: e.target.value } : x))}
              placeholder="Etiqueta (ej. DPI del arrendatario)"
              aria-label={`Etiqueta de ${d.nombre}`}
            />
            <button
              type="button"
              onClick={() => quitarArchivo(d.path)}
              style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: '16px', padding: '4px', color: 'var(--at-danger)' }}
              title="Quitar"
            >🗑️</button>
          </div>
        ))}

        <input
          ref={fileRef}
          type="file"
          multiple
          accept={ACCEPT_DOCS}
          onChange={e => agregarArchivos(e.target.files)}
          style={{ display: 'none' }}
        />
        {docs.length < MAX_DOCS && (
          <button
            type="button"
            disabled={subiendo || !solicitudId}
            onClick={() => fileRef.current?.click()}
            style={{
              padding: '8px 16px', background: 'var(--at-chip)', color: 'var(--at-ink-2)',
              border: '1.5px dashed var(--at-line)', borderRadius: '8px',
              fontSize: '13px', fontWeight: 600,
              cursor: subiendo || !solicitudId ? 'not-allowed' : 'pointer',
              opacity: subiendo || !solicitudId ? 0.6 : 1,
            }}
          >{subiendo ? 'Subiendo…' : '+ Agregar documento'}</button>
        )}
      </div>

      <button
        onClick={submit}
        disabled={saving || subiendo || !solicitudId}
        style={{
          padding: '10px 24px', background: 'var(--at-accent-hover)', color: 'white',
          border: 'none', borderRadius: '9px', fontWeight: 600, fontSize: '14px',
          cursor: saving || subiendo || !solicitudId ? 'not-allowed' : 'pointer',
          opacity: saving || subiendo || !solicitudId ? 0.7 : 1,
        }}
      >{saving ? 'Enviando…' : 'Enviar solicitud'}</button>
    </div>
  )
}

// ── Main component ────────────────────────────────────────────────────────────

export function PortalRentasTab({ unidadId, unidadNombre, proyectoId, companyId, solicitudRenta, onSolicitudChange, tabsDelPropietario }: Props) {

  // Determine allowed sub-tabs based on authorization
  const tipoAprobado = solicitudRenta?.estado === 'aprobada'
    ? (solicitudRenta.tipo_aprobado ?? solicitudRenta.tipo_renta)
    : null

  // Array literal: sin useMemo cambiaba de identidad en cada render y el efecto
  // que corrige `subTab` se re-ejecutaba siempre (y no podía declararlo en deps
  // sin arriesgar un ciclo). Solo depende de `tipoAprobado`.
  const allowedSubTabs: SubTab[] = useMemo(() => (
    tipoAprobado === 'ambas'
      ? ['arrendamiento', 'str']
      : tipoAprobado === 'arrendamiento' ? ['arrendamiento']
      : tipoAprobado === 'str'           ? ['str']
      : []
  ), [tipoAprobado])

  const [subTab, setSubTab]       = useState<SubTab>('arrendamiento')
  const [loading, setLoading]     = useState(false)
  const [contratos, setContratos] = useState<ContratoArrendamiento[]>([])
  const [reservas, setReservas]   = useState<ReservaSTR[]>([])

  // Arrendamiento form
  const [showCA, setShowCA]       = useState(false)
  const [editCA, setEditCA]       = useState<ContratoArrendamiento | null>(null)
  const [formCA, setFormCA]       = useState<Partial<ContratoArrendamiento>>(blankContrato())
  const [savingCA, setSavingCA]   = useState(false)

  // Acceso del inquilino al portal (self-service del propietario)
  const [inquilinos, setInquilinos]   = useState<AccesoDeUnidad[]>([])
  // La familia del propietario: queda en pausa mientras el inquilino tenga
  // acceso y lo recupera al terminar la renta (20261231002200).
  const [familia, setFamilia]         = useState({ conAcceso: 0, enPausa: 0 })
  const [showInq, setShowInq]         = useState(false)
  const [formInq, setFormInq]         = useState<InquilinoForm>(blankInquilino())
  const [accesosInq, setAccesosInq]   = useState<PortalAcceso[]>([])
  const [savingInq, setSavingInq]     = useState(false)
  const [editAccesosInq, setEditAccesosInq] = useState<AccesoDeUnidad | null>(null)

  // STR form
  const [showSTR, setShowSTR]     = useState(false)
  const [editSTR, setEditSTR]     = useState<ReservaSTR | null>(null)
  const [formSTR, setFormSTR]     = useState<Partial<ReservaSTR>>(blankReserva())
  const [savingSTR, setSavingSTR] = useState(false)
  const [fotoUrl, setFotoUrl]                 = useState<string | null>(null)
  const [fotoDocumentoUrl, setFotoDocumentoUrl] = useState<string | null>(null)
  const [huespedes, setHuespedes]             = useState<HuespedSTRForm[]>([])
  const [reservaHuespedes, setReservaHuespedes] = useState<Record<string, HuespedSTR[]>>({})
  const [showHuespedForm, setShowHuespedForm] = useState(false)
  const [huespedForm, setHuespedForm]         = useState<Omit<HuespedSTRForm, 'id' | 'visitante_id'>>(defaultHuesped())

  const cargar = useCallback(async () => {
    if (!unidadId || solicitudRenta?.estado !== 'aprobada') return
    setLoading(true)
    const [cd, reservasData] = await Promise.all([
      fetchContratosByUnidad<ContratoArrendamiento>(unidadId),
      fetchReservasStrByUnidad<ReservaSTR>(unidadId),
    ])
    setContratos(cd)
    setReservas(reservasData)

    // Fetch group members for all reservations to show pre-registration progress.
    if (reservasData.length > 0) {
      const hd = await fetchHuespedesByReservas<HuespedSTR>(reservasData.map(r => r.id))
      const grouped: Record<string, HuespedSTR[]> = {}
      hd.forEach(h => {
        if (!grouped[h.reserva_str_id]) grouped[h.reserva_str_id] = []
        grouped[h.reserva_str_id].push(h)
      })
      setReservaHuespedes(grouped)
    } else {
      setReservaHuespedes({})
    }
    setLoading(false)
  }, [unidadId, solicitudRenta?.estado])

  useEffect(() => {
    if (solicitudRenta?.estado === 'aprobada') cargar()
    else setLoading(false)
  }, [cargar, solicitudRenta?.estado])

  // Ensure subTab is one of the allowed ones
  useEffect(() => {
    if (allowedSubTabs.length > 0 && !allowedSubTabs.includes(subTab)) {
      setSubTab(allowedSubTabs[0])
    }
  }, [allowedSubTabs, subTab])

  // Inquilino con acceso al portal: solo aplica cuando la autorización cubre
  // arrendamiento (el RPC igualmente lo exige server-side).
  const permiteArrendamiento = tipoAprobado === 'arrendamiento' || tipoAprobado === 'ambas'

  // Los accesos de la unidad traen al inquilino con lo que ve en el portal.
  const cargarInquilinos = useCallback(async () => {
    if (!unidadId || !permiteArrendamiento) { setInquilinos([]); setFamilia({ conAcceso: 0, enPausa: 0 }); return }
    const { data } = await fetchAccesosDeUnidad(unidadId)
    setInquilinos(data.filter(a => a.tipo === 'arrendatario'))
    setFamilia(familiaDelPropietario(data))
  }, [unidadId, permiteArrendamiento])

  useEffect(() => { cargarInquilinos() }, [cargarInquilinos])

  // ── Inquilino helpers ───────────────────────────────────────────────────────

  const inquilinosActivos = inquilinos.filter(i => i.activo)

  // Lo que se le puede dar al inquilino (lo que el propietario ve, sin STR) y lo
  // que se propone según quién paga el mantenimiento en la solicitud aprobada.
  const ofreciblesInq = accesosOfrecibles({
    para: 'inquilino',
    tabsDelPropietario: tabsDelPropietario ?? tabsForRol('propietario'),
    tieneStr: false,
  })
  const respMantenimiento = solicitudRenta?.resp_mantenimiento ?? null
  const ayudaInq: Partial<Record<PortalAcceso, string>> | undefined = respMantenimiento
    ? { cuenta: respMantenimiento === 'inquilino' ? 'El mantenimiento lo paga el inquilino.' : 'El mantenimiento lo pagas tú.' }
    : undefined

  function abrirAltaInquilino() {
    setFormInq(inquilinoDesdeSolicitud(solicitudRenta))
    setAccesosInq(accesosSugeridosInquilino(ofreciblesInq, solicitudRenta))
    setShowInq(true)
  }

  async function guardarAccesosInquilino(i: AccesoDeUnidad, nuevos: PortalAcceso[]): Promise<boolean> {
    const { familiaresAjustados, error } = await actualizarAccesos(unidadId, i.cliente_id, nuevos)
    if (error) { notify({ variant: 'error', title: 'No se pudieron guardar los accesos', text: mensajeErrorAccesos(error) }); return false }
    notify({
      variant: 'success',
      title: 'Accesos actualizados',
      text: familiaresAjustados > 0
        ? `También se ajustó lo que ve${familiaresAjustados === 1 ? '' : 'n'} ${familiaresAjustados} familiar${familiaresAjustados === 1 ? '' : 'es'} de su núcleo.`
        : undefined,
      duration: familiaresAjustados > 0 ? 3000 : 1400,
    })
    cargarInquilinos()
    return true
  }

  async function saveInquilino() {
    if (!formInq.nombre.trim()) { notify({ variant: 'error', title: 'Error', text: 'El nombre del inquilino es requerido.' }); return }
    if (!formInq.email.trim()) { notify({ variant: 'error', title: 'Error', text: 'El email del inquilino es requerido.' }); return }
    if (!formInq.cuiDui.trim()) { notify({ variant: 'error', title: 'Error', text: 'El DPI/CUI del inquilino es requerido.' }); return }
    if (!formInq.fechaNacimiento) { notify({ variant: 'error', title: 'Error', text: 'La fecha de nacimiento es requerida.' }); return }
    setSavingInq(true)
    const { error } = await registrarInquilino({
      unidadId,
      nombre: formInq.nombre.trim(),
      email: formInq.email.trim(),
      cuiDui: formInq.cuiDui.trim(),
      fechaNacimiento: formInq.fechaNacimiento,
      telefono: formInq.telefono,
      accesos: accesosInq,
    })
    setSavingInq(false)
    if (error) { notify({ variant: 'error', title: 'No se pudo dar acceso', text: mensajeErrorAccesos(error) }); return }
    setShowInq(false); setFormInq(blankInquilino())
    notify({
      variant: 'success',
      title: 'Acceso otorgado',
      text: 'Su inquilino ya puede crear su cuenta en la app con su DPI/CUI, fecha de nacimiento y email, y verá únicamente esta unidad, con las secciones que marcaste.' +
        (familia.conAcceso > 0 ? ` Tu familia (${personas(familia.conAcceso)}) quedó en pausa en esta unidad hasta que termine la renta.` : ''),
      duration: 5000,
    })
    cargarInquilinos()
  }

  async function removeInquilino(i: AccesoDeUnidad) {
    const r = await confirm({
      title: '¿Quitar acceso al inquilino?',
      text: `${i.cliente_nombre} y los accesos de su núcleo familiar dejarán de ver esta unidad de inmediato. Sus cuentas no se eliminan.` +
        (familia.enPausa > 0 ? ` Tu familia (${personas(familia.enPausa)}) recupera su acceso, con lo que veía.` : ''),
      icon: 'warning', variant: 'danger', confirmText: 'Quitar acceso',
    })
    if (!r.isConfirmed) return
    const { familiaresRevocados, error } = await quitarInquilino(unidadId, i.cliente_id)
    if (error) { notify({ variant: 'error', title: 'Error', text: error }); return }
    notify({
      variant: 'success',
      title: 'Acceso revocado',
      text: [
        familiaresRevocados > 0 ? `También se revocaron ${familiaresRevocados} acceso(s) de su núcleo familiar.` : '',
        familia.enPausa > 0 ? 'Tu familia recuperó su acceso a esta unidad.' : '',
      ].filter(Boolean).join(' ') || undefined,
      duration: familiaresRevocados > 0 || familia.enPausa > 0 ? 3000 : 1400,
    })
    cargarInquilinos()
  }

  // ── Contrato helpers ────────────────────────────────────────────────────────

  function openNewCA() { setEditCA(null); setFormCA(blankContrato()); setShowCA(true) }
  function openEditCA(c: ContratoArrendamiento) { setEditCA(c); setFormCA({ ...c }); setShowCA(true) }

  async function saveCA() {
    if (!formCA.arrendatario_nombre?.trim()) { notify({ variant: 'error', title: 'Error', text: 'El nombre del arrendatario es requerido.' }); return }
    if (!formCA.fecha_inicio) { notify({ variant: 'error', title: 'Error', text: 'La fecha de inicio es requerida.' }); return }
    setSavingCA(true)
    const payload = {
      company_id: companyId, project_id: proyectoId, unidad_id: unidadId,
      arrendatario_nombre: formCA.arrendatario_nombre!.trim(),
      arrendatario_identificacion: formCA.arrendatario_identificacion || null,
      arrendatario_telefono: formCA.arrendatario_telefono || null,
      arrendatario_email: formCA.arrendatario_email || null,
      monto_renta: Number(formCA.monto_renta) || 0,
      dia_pago: Number(formCA.dia_pago) || 1,
      fecha_inicio: formCA.fecha_inicio,
      fecha_fin: formCA.fecha_fin || null,
      deposito: formCA.deposito ? Number(formCA.deposito) : null,
      estado: formCA.estado ?? 'activo',
      notas: formCA.notas || null,
    }
    if (editCA) {
      const { error } = await updateCondominioRow('contratos_arrendamiento', editCA.id, payload)
      if (error) { notify({ variant: 'error', title: 'Error', text: error.message }); setSavingCA(false); return }
    } else {
      const { error } = await createCondominioRow('contratos_arrendamiento', payload)
      if (error) { notify({ variant: 'error', title: 'Error', text: error.message }); setSavingCA(false); return }
    }
    setSavingCA(false); setShowCA(false); cargar()
    notify({ variant: 'success', title: editCA ? 'Contrato actualizado' : 'Contrato creado', duration: 1400 })
  }

  async function deleteCA(c: ContratoArrendamiento) {
    const r = await confirm({ title: '¿Eliminar contrato?', text: `Arrendatario: ${c.arrendatario_nombre}`, icon: 'warning', variant: 'danger', confirmText: 'Eliminar' })
    if (!r.isConfirmed) return
    await deleteCondominioRow('contratos_arrendamiento', c.id)
    setContratos((prev: ContratoArrendamiento[]) => prev.filter((x: ContratoArrendamiento) => x.id !== c.id))
    notify({ variant: 'success', title: 'Eliminado', duration: 1200 })
  }

  // ── STR helpers ─────────────────────────────────────────────────────────────

  function resetSTRForm() {
    setShowSTR(false); setEditSTR(null); setFormSTR(blankReserva())
    setFotoUrl(null); setFotoDocumentoUrl(null)
    setHuespedes([]); setShowHuespedForm(false); setHuespedForm(defaultHuesped())
  }

  function openNewSTR() {
    setEditSTR(null); setFormSTR(blankReserva())
    setFotoUrl(null); setFotoDocumentoUrl(null)
    setHuespedes([]); setShowHuespedForm(false); setHuespedForm(defaultHuesped())
    setShowSTR(true)
  }

  function openEditSTR(r: ReservaSTR) {
    setEditSTR(r)
    setFormSTR({
      ...r,
      hora_llegada_estimada: (r.hora_llegada_estimada ?? '').slice(0, 5),
      hora_salida_estimada: (r.hora_salida_estimada ?? '').slice(0, 5),
    })
    setFotoUrl(r.foto_url ?? null)
    setFotoDocumentoUrl(r.foto_documento_url ?? null)
    setHuespedes((reservaHuespedes[r.id] ?? []).map(h => ({
      id: h.id,
      nombre: h.nombre,
      identificacion: h.identificacion ?? '',
      es_menor: h.es_menor,
      fecha_nacimiento: h.fecha_nacimiento ?? '',
      foto_url: h.foto_url ?? null,
      foto_documento_url: h.foto_documento_url ?? null,
      visitante_id: h.visitante_id,
    })))
    setShowHuespedForm(false); setHuespedForm(defaultHuesped())
    setShowSTR(true)
  }

  function calcNights(entrada: string, salida: string) {
    if (!entrada || !salida) return 0
    const d = (new Date(salida).getTime() - new Date(entrada).getTime()) / 86400000
    return d > 0 ? d : 0
  }

  const maxAdicionalesSTR = (Number(formSTR.num_adultos) || 1) + (Number(formSTR.num_ninos) || 0) - 1

  function agregarHuesped() {
    if (!huespedForm.nombre.trim()) { notify({ variant: 'error', title: 'Error', text: 'Ingrese el nombre de la persona.' }); return }
    if (huespedes.length >= maxAdicionalesSTR) {
      notify({ variant: 'warning', title: 'Capacidad', text: 'Ya se alcanzó el máximo de personas adicionales para esta reserva.' })
      return
    }
    setHuespedes(prev => [...prev, { ...huespedForm, nombre: huespedForm.nombre.trim() }])
    setHuespedForm(defaultHuesped()); setShowHuespedForm(false)
  }

  function quitarHuesped(index: number) {
    if (huespedes[index]?.visitante_id) {
      notify({ variant: 'info', title: 'No permitido', text: 'Esta persona ya registró su ingreso y no puede eliminarse.' })
      return
    }
    setHuespedes(prev => prev.filter((_, i) => i !== index))
  }

  async function saveGuests(reservaId: string) {
    const existing = reservaHuespedes[reservaId] ?? []
    const formIds = new Set(huespedes.filter(h => h.id).map(h => h.id!))

    const toDelete = existing.filter(h => !h.visitante_id && !formIds.has(h.id)).map(h => h.id)
    await deleteCondominioRowsByIds('huespedes_str', toDelete)

    for (const h of huespedes.filter(g => g.id && !g.visitante_id)) {
      await updateCondominioRow('huespedes_str', h.id!, {
        nombre: h.nombre.trim(),
        identificacion: h.identificacion.trim() || null,
        es_menor: h.es_menor,
        fecha_nacimiento: h.es_menor && h.fecha_nacimiento ? h.fecha_nacimiento : null,
        foto_url: h.foto_url,
        foto_documento_url: h.foto_documento_url,
      })
    }

    const toInsert = huespedes.filter(h => !h.id && h.nombre.trim())
    if (toInsert.length > 0) {
      await createCondominioRow('huespedes_str', toInsert.map(h => ({
        reserva_str_id: reservaId,
        nombre: h.nombre.trim(),
        identificacion: h.identificacion.trim() || null,
        es_menor: h.es_menor,
        fecha_nacimiento: h.es_menor && h.fecha_nacimiento ? h.fecha_nacimiento : null,
        foto_url: h.foto_url,
        foto_documento_url: h.foto_documento_url,
      })))
    }
  }

  async function saveSTR() {
    if (!formSTR.huesped_nombre?.trim()) { notify({ variant: 'error', title: 'Error', text: 'El nombre del huésped es requerido.' }); return }
    if (!formSTR.fecha_entrada || !formSTR.fecha_salida) { notify({ variant: 'error', title: 'Error', text: 'Las fechas de entrada y salida son requeridas.' }); return }
    setSavingSTR(true)
    const nights = calcNights(formSTR.fecha_entrada!, formSTR.fecha_salida!)
    const total  = nights * (Number(formSTR.monto_noche) || 0)
    const payload = {
      company_id: companyId, project_id: proyectoId, unidad_id: unidadId,
      huesped_nombre: formSTR.huesped_nombre!.trim(),
      huesped_email: formSTR.huesped_email || null,
      huesped_telefono: formSTR.huesped_telefono || null,
      codigo_confirmacion: formSTR.codigo_confirmacion?.trim() || null,
      fecha_reservacion: formSTR.fecha_reservacion || null,
      fecha_entrada: formSTR.fecha_entrada,
      fecha_salida: formSTR.fecha_salida,
      hora_llegada_estimada: formSTR.hora_llegada_estimada || null,
      hora_salida_estimada: formSTR.hora_salida_estimada || null,
      num_adultos: Number(formSTR.num_adultos) || 1,
      num_ninos: Number(formSTR.num_ninos) || 0,
      num_bebes: Number(formSTR.num_bebes) || 0,
      plataforma: formSTR.plataforma ?? 'directo',
      monto_noche: Number(formSTR.monto_noche) || null,
      monto_total: total || null,
      estado: formSTR.estado ?? 'confirmada',
      politica_cancelacion: formSTR.politica_cancelacion || null,
      mascotas: formSTR.mascotas ?? false,
      notas: formSTR.notas || null,
      foto_url: fotoUrl,
      foto_documento_url: fotoDocumentoUrl,
    }
    let reservaId: string | null = editSTR?.id ?? null
    if (editSTR) {
      const { error } = await updateCondominioRow('reservas_str', editSTR.id, payload)
      if (error) { notify({ variant: 'error', title: 'Error', text: error.message }); setSavingSTR(false); return }
    } else {
      const { data, error } = await createCondominioRowReturning('reservas_str', payload)
      if (error) { notify({ variant: 'error', title: 'Error', text: error.message }); setSavingSTR(false); return }
      reservaId = (data?.id as string) ?? null
    }
    if (reservaId) await saveGuests(reservaId)
    setSavingSTR(false); resetSTRForm(); cargar()
    notify({ variant: 'success', title: editSTR ? 'Reserva actualizada' : 'Reserva creada', duration: 1400 })
  }

  async function deleteSTR(r: ReservaSTR) {
    const res = await confirm({ title: '¿Eliminar reserva?', text: `Huésped: ${r.huesped_nombre}`, icon: 'warning', variant: 'danger', confirmText: 'Eliminar' })
    if (!res.isConfirmed) return
    await deleteCondominioRow('reservas_str', r.id)
    setReservas((prev: ReservaSTR[]) => prev.filter((x: ReservaSTR) => x.id !== r.id))
    notify({ variant: 'success', title: 'Eliminada', duration: 1200 })
  }

  // ── Baja de la autorización (o retiro de la solicitud pendiente) ────────────

  const [dandoBaja, setDandoBaja] = useState(false)
  async function darBaja() {
    const pendiente = solicitudRenta?.estado === 'pendiente'
    const res = await confirm({
      title: pendiente ? '¿Retirar la solicitud?' : '¿Dar de baja la autorización?',
      text: pendiente
        ? 'Tu solicitud dejará de estar en revisión. Podrás solicitar autorización de nuevo cuando quieras.'
        : 'Tu unidad dejará de estar autorizada para renta. Si tu inquilino tiene acceso al portal, él y su núcleo familiar perderán el acceso de inmediato' +
          (familia.enPausa > 0 ? `, y tu familia (${personas(familia.enPausa)}) recuperará el suyo` : '') +
          '. Podrás solicitar autorización de nuevo cuando quieras.',
      icon: 'warning', variant: 'danger',
      confirmText: pendiente ? 'Retirar solicitud' : 'Dar de baja',
    })
    if (!res.isConfirmed) return
    setDandoBaja(true)
    const { inquilinoRevocado, familiaresRevocados, error } = await darDeBajaRenta(unidadId)
    setDandoBaja(false)
    if (error) { notify({ variant: 'error', title: 'Error', text: error }); return }
    notify({
      variant: 'success',
      title: pendiente ? 'Solicitud retirada' : 'Autorización dada de baja',
      text: inquilinoRevocado
        ? `Se revocó el acceso del inquilino${familiaresRevocados > 0 ? ` y de ${familiaresRevocados} familiar${familiaresRevocados === 1 ? '' : 'es'} de su núcleo` : ''}.` +
          (familia.enPausa > 0 ? ' Tu familia recuperó su acceso a esta unidad.' : '')
        : undefined,
      duration: 2800,
    })
    onSolicitudChange()
  }

  // ── Render ──────────────────────────────────────────────────────────────────

  const fieldStyle: React.CSSProperties = {
    width: '100%', padding: '9px 12px', fontSize: '13.5px',
    border: '1.5px solid var(--at-line)', borderRadius: '8px', outline: 'none',
    boxSizing: 'border-box',
  }
  const labelStyle: React.CSSProperties = { fontSize: '12px', fontWeight: 600, color: 'var(--at-ink-2)', marginBottom: '4px', display: 'block' }
  const rowStyle: React.CSSProperties   = { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', marginBottom: '12px' }

  // ── Header (always shown) ────────────────────────────────────────────────────

  const header = (
    <div style={{ marginBottom: '20px' }}>
      <h3 style={{ margin: '0 0 4px', fontSize: '17px', fontWeight: 700, color: 'var(--at-ink)' }}>
        🏠 Rentas — {unidadNombre}
      </h3>
      <p style={{ margin: 0, fontSize: '13px', color: 'var(--at-ink-3)' }}>
        Administra los contratos de arrendamiento y reservas de corto plazo de tu unidad.
      </p>
    </div>
  )

  // ── State: no authorization or rejected ─────────────────────────────────────

  // El borrador es una solicitud a medio llenar que el propietario reservó para
  // poder adjuntar: se retoma en el formulario, no se muestra como enviada.
  if (!solicitudRenta || solicitudRenta.estado === 'borrador'
      || solicitudRenta.estado === 'rechazada' || solicitudRenta.estado === 'baja') {
    return (
      <div>
        {header}
        <SolicitudForm
          unidadId={unidadId}
          borrador={solicitudRenta?.estado === 'borrador' ? solicitudRenta : null}
          onSolicitudChange={onSolicitudChange}
          prevRechazada={solicitudRenta?.estado === 'rechazada' ? solicitudRenta : null}
          prevBaja={solicitudRenta?.estado === 'baja' ? solicitudRenta : null}
        />
      </div>
    )
  }

  // ── State: pending ───────────────────────────────────────────────────────────

  if (solicitudRenta.estado === 'pendiente') {
    const fechaSol = new Date(solicitudRenta.created_at).toLocaleDateString('es', { day: '2-digit', month: 'long', year: 'numeric' })
    return (
      <div>
        {header}
        <div style={{
          background: 'var(--at-warning-tint)', border: '1.5px solid var(--at-warning-border)',
          borderRadius: '14px', padding: '24px 28px', maxWidth: '520px',
        }}>
          <div style={{ fontSize: '32px', marginBottom: '12px' }}>⏳</div>
          <div style={{ fontWeight: 700, fontSize: '16px', color: 'var(--at-warning-strong)', marginBottom: '6px' }}>
            Solicitud en revisión
          </div>
          <div style={{ fontSize: '13px', color: 'var(--at-warning-strong)', lineHeight: 1.6 }}>
            Tu solicitud para operar <strong>{TIPO_RENTA_LABEL[solicitudRenta.tipo_renta]}</strong> fue enviada el {fechaSol} y está siendo revisada por la administración.
          </div>
          <div style={{ marginTop: '12px', fontSize: '12.5px', color: '#a16207' }}>
            Te notificaremos cuando haya una respuesta.
          </div>
          <button
            onClick={darBaja}
            disabled={dandoBaja}
            style={{
              marginTop: '16px', padding: '8px 16px', background: 'var(--at-danger-tint)',
              color: 'var(--at-danger)', border: 'none', borderRadius: '8px',
              fontSize: '12.5px', fontWeight: 600, cursor: dandoBaja ? 'default' : 'pointer',
              opacity: dandoBaja ? 0.6 : 1,
            }}
          >{dandoBaja ? 'Retirando…' : 'Retirar solicitud'}</button>
        </div>

        {/* Lo que se envió, en modo lectura: el propietario debe poder revisar
          * los datos y adjuntos que la administración está evaluando. */}
        <div style={{ maxWidth: '520px' }}>
          <DatosContratoSolicitud solicitud={solicitudRenta} titulo="📄 Datos del arrendamiento enviados" />
          <ResponsablesServiciosDetalle fuente={solicitudRenta} />
          <DocumentosSolicitudRenta documentos={documentosDe(solicitudRenta)} titulo="📎 Documentos enviados" />
        </div>
      </div>
    )
  }

  // ── State: approved — show authorized sub-tabs ───────────────────────────────

  return (
    <div>
      {header}

      {/* Authorization badge + baja */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap', marginBottom: '16px' }}>
        <div style={{
          display: 'inline-flex', alignItems: 'center', gap: '6px',
          background: 'var(--at-success-tint)', border: '1px solid var(--at-success-border)',
          borderRadius: '20px', padding: '4px 14px',
          fontSize: '12px', fontWeight: 600, color: 'var(--at-success)',
        }}>
          ✅ Autorizado: {TIPO_RENTA_LABEL[tipoAprobado!]}
          {solicitudRenta.aprobado_por && <span style={{ fontWeight: 400, opacity: 0.8 }}>— {solicitudRenta.aprobado_por}</span>}
        </div>
        <button
          onClick={darBaja}
          disabled={dandoBaja}
          style={{
            padding: '5px 14px', background: 'var(--at-danger-tint)', color: 'var(--at-danger)',
            border: '1px solid var(--at-danger-border)', borderRadius: '20px',
            fontSize: '12px', fontWeight: 600, cursor: dandoBaja ? 'default' : 'pointer',
            opacity: dandoBaja ? 0.6 : 1,
          }}
        >{dandoBaja ? 'Dando de baja…' : 'Dar de baja la autorización'}</button>
      </div>

      {/* Respaldo de la solicitud aprobada — queda a la vista de ambas partes. */}
      <div style={{ maxWidth: '620px', marginBottom: '18px' }}>
        <DatosContratoSolicitud solicitud={solicitudRenta} titulo="📄 Datos del arrendamiento enviados" />
        <ResponsablesServiciosDetalle fuente={solicitudRenta} />
        <DocumentosSolicitudRenta documentos={documentosDe(solicitudRenta)} titulo="📎 Documentos enviados" />
        <EstadoContratoSolicitud solicitud={solicitudRenta} />
      </div>

      {/* Sub-tabs */}
      <div style={{ display: 'flex', gap: '8px', marginBottom: '20px', borderBottom: '2px solid var(--at-chip)' }}>
        {allowedSubTabs.map(id => (
          <button
            key={id}
            onClick={() => setSubTab(id)}
            style={{
              padding: '9px 18px', border: 'none', cursor: 'pointer', fontWeight: 600,
              fontSize: '13px', borderRadius: '8px 8px 0 0',
              background: subTab === id ? 'var(--at-accent-hover)' : 'transparent',
              color: subTab === id ? 'white' : 'var(--at-ink-3)',
              borderBottom: subTab === id ? '2px solid var(--at-accent-hover)' : '2px solid transparent',
              marginBottom: '-2px',
            }}
          >{id === 'arrendamiento' ? '📄 Arrendamiento' : '🏨 STR / Corto Plazo'}</button>
        ))}
      </div>

      {loading ? (
        <EmptyState icon="📋" title="Cargando…" />
      ) : subTab === 'arrendamiento' ? (
        <>
          {/* Acceso del inquilino al portal — el propietario decide quién ve SU
            * unidad. La membresía 'arrendatario' le abre al inquilino el portal
            * de esta unidad (solo lo operativo: reservas, tickets, visitantes…). */}
          <div style={{ border: '1.5px solid var(--at-line)', borderRadius: '12px', padding: '16px', marginBottom: '18px', background: 'var(--at-surface-2)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '10px', flexWrap: 'wrap', marginBottom: '4px' }}>
              <div>
                <div style={{ fontWeight: 700, fontSize: '14px', color: 'var(--at-ink)' }}>👥 Acceso de mi inquilino al portal</div>
                <div style={{ fontSize: '12.5px', color: 'var(--at-ink-3)', marginTop: '2px' }}>
                  Tu inquilino podrá entrar con su propia cuenta y ver únicamente esta unidad, con las secciones que le des: reservar amenidades, reportar mantenimiento, registrar visitantes y más.
                </div>
              </div>
              {inquilinosActivos.length === 0 && (
                <button
                  onClick={abrirAltaInquilino}
                  style={{ padding: '8px 16px', background: 'var(--at-accent-hover)', color: 'white', border: 'none', borderRadius: '8px', fontSize: '13px', fontWeight: 600, cursor: 'pointer', flexShrink: 0 }}
                >+ Dar acceso</button>
              )}
            </div>

            {inquilinosActivos.length === 0 ? (
              <div style={{ fontSize: '12.5px', color: 'var(--at-ink-3)', marginTop: '8px' }}>
                Aún no has dado acceso a ningún inquilino en esta unidad.
              </div>
            ) : inquilinosActivos.map(i => (
              <div key={i.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '10px', flexWrap: 'wrap', background: 'var(--at-surface)', border: '1px solid var(--at-line)', borderRadius: '10px', padding: '10px 14px', marginTop: '10px' }}>
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontWeight: 600, fontSize: '13.5px', color: 'var(--at-ink)' }}>
                    👤 {i.cliente_nombre}
                    <span style={{
                      marginLeft: 8, padding: '2px 8px', borderRadius: 20, fontSize: 10.5, fontWeight: 700,
                      background: i.tiene_cuenta ? 'var(--at-success-tint)' : 'var(--at-warning-tint)',
                      color: i.tiene_cuenta ? 'var(--at-success)' : 'var(--at-warning-strong)',
                    }}>{i.tiene_cuenta ? '✓ Con cuenta' : 'Cuenta pendiente'}</span>
                  </div>
                  <div style={{ fontSize: '12px', color: 'var(--at-ink-2)', marginTop: '2px', overflowWrap: 'anywhere' }}>
                    {i.cliente_email && <>✉️ {i.cliente_email}</>}{i.cliente_email && i.cliente_telefono && '  ·  '}{i.cliente_telefono && <>📞 {i.cliente_telefono}</>}
                  </div>
                  {!i.tiene_cuenta && (
                    <div style={{ fontSize: '11.5px', color: 'var(--at-ink-3)', marginTop: '4px' }}>
                      Pídele que cree su cuenta en la app con su DPI/CUI, fecha de nacimiento y email.
                    </div>
                  )}
                  <AccesosChips efectivos={accesosEfectivos('arrendatario', i.accesos)} porDefecto={i.accesos === null} />
                </div>
                <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', flexShrink: 0 }}>
                  <button
                    onClick={() => setEditAccesosInq(i)}
                    style={{ padding: '7px 14px', background: 'var(--at-chip)', color: 'var(--at-ink-2)', border: 'none', borderRadius: '8px', fontSize: '12.5px', fontWeight: 600, cursor: 'pointer' }}
                  >🔑 Accesos</button>
                  <button
                    onClick={() => removeInquilino(i)}
                    style={{ padding: '7px 14px', background: 'var(--at-danger-tint)', color: 'var(--at-danger)', border: 'none', borderRadius: '8px', fontSize: '12.5px', fontWeight: 600, cursor: 'pointer' }}
                  >Quitar acceso</button>
                </div>
              </div>
            ))}
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: '14px' }}>
            <button onClick={openNewCA} style={{ padding: '8px 18px', background: 'var(--at-accent-hover)', color: 'white', border: 'none', borderRadius: '8px', fontSize: '13px', fontWeight: 600, cursor: 'pointer' }}>+ Nuevo contrato</button>
          </div>

          {contratos.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '40px', color: 'var(--at-ink-3)' }}>
              <div style={{ fontSize: '36px', marginBottom: '10px' }}>📄</div>
              <div style={{ fontSize: '14px' }}>Sin contratos de arrendamiento registrados</div>
            </div>
          ) : contratos.map(c => {
            const cfg = ESTADO_CONTRATO[c.estado]
            return (
              <div key={c.id} style={{ border: '1.5px solid var(--at-line)', borderRadius: '12px', padding: '16px', marginBottom: '10px', background: 'var(--at-surface)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '10px', flexWrap: 'wrap' }}>
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontWeight: 700, fontSize: '15px', color: 'var(--at-ink)', marginBottom: '4px' }}>👤 {c.arrendatario_nombre}</div>
                    {c.arrendatario_telefono && <div style={{ fontSize: '12.5px', color: 'var(--at-ink-2)' }}>📞 {c.arrendatario_telefono}</div>}
                    {c.arrendatario_email && <div style={{ fontSize: '12.5px', color: 'var(--at-ink-2)', overflowWrap: 'anywhere' }}>✉️ {c.arrendatario_email}</div>}
                    <div style={{ fontSize: '12.5px', color: 'var(--at-ink-2)', marginTop: '4px' }}>
                      📅 {c.fecha_inicio}{c.fecha_fin ? ` → ${c.fecha_fin}` : ' (indefinido)'}{'  '}|{'  '}💰 Renta: {c.monto_renta.toLocaleString()} · Día {c.dia_pago}
                    </div>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <span style={{ padding: '3px 10px', borderRadius: '20px', fontSize: '11.5px', fontWeight: 600, background: cfg.bg, color: cfg.color }}>{cfg.label}</span>
                    <button onClick={() => openEditCA(c)} style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: '16px', padding: '4px' }} title="Editar">✏️</button>
                    <button onClick={() => deleteCA(c)} style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: '16px', padding: '4px' }} title="Eliminar">🗑️</button>
                  </div>
                </div>
                <ResponsablesServiciosDetalle fuente={c} compacto />
                {c.notas && <div style={{ marginTop: '8px', fontSize: '12px', color: 'var(--at-ink-3)', background: 'var(--at-surface-2)', borderRadius: '6px', padding: '8px' }}>{c.notas}</div>}
              </div>
            )
          })}

          {showCA && (
            <ModalPortal>
            <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 9999, padding: '16px' }}>
              <div style={{ background: 'var(--at-surface)', borderRadius: '16px', padding: '28px', width: '100%', maxWidth: '560px', maxHeight: '90vh', overflowY: 'auto', boxShadow: '0 24px 64px rgba(0,0,0,0.2)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
                  <h3 style={{ margin: 0, fontSize: '16px', fontWeight: 700 }}>{editCA ? 'Editar contrato' : 'Nuevo contrato de arrendamiento'}</h3>
                  <button onClick={() => setShowCA(false)} style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: '20px', color: 'var(--at-ink-3)' }}>✕</button>
                </div>
                <div className="portal-form-grid" style={rowStyle}>
                  <div style={{ gridColumn: '1/-1' }}>
                    <label style={labelStyle}>Nombre del arrendatario *</label>
                    <input style={fieldStyle} value={formCA.arrendatario_nombre ?? ''} onChange={e => setFormCA(p => ({ ...p, arrendatario_nombre: e.target.value }))} placeholder="Nombre completo" />
                  </div>
                  <div>
                    <label style={labelStyle}>Identificación</label>
                    <input style={fieldStyle} value={formCA.arrendatario_identificacion ?? ''} onChange={e => setFormCA(p => ({ ...p, arrendatario_identificacion: e.target.value }))} placeholder="DPI / Pasaporte" />
                  </div>
                  <div>
                    <label style={labelStyle}>Teléfono</label>
                    <input style={fieldStyle} value={formCA.arrendatario_telefono ?? ''} onChange={e => setFormCA(p => ({ ...p, arrendatario_telefono: e.target.value }))} placeholder="+502 0000-0000" />
                  </div>
                  <div style={{ gridColumn: '1/-1' }}>
                    <label style={labelStyle}>Email</label>
                    <input style={fieldStyle} type="email" value={formCA.arrendatario_email ?? ''} onChange={e => setFormCA(p => ({ ...p, arrendatario_email: e.target.value }))} placeholder="correo@ejemplo.com" />
                  </div>
                  <div>
                    <label style={labelStyle}>Monto de renta *</label>
                    <input style={fieldStyle} type="number" min={0} value={formCA.monto_renta ?? 0} onChange={e => setFormCA(p => ({ ...p, monto_renta: Number(e.target.value) }))} />
                  </div>
                  <div>
                    <label style={labelStyle}>Día de pago (1-28)</label>
                    <input style={fieldStyle} type="number" min={1} max={28} value={formCA.dia_pago ?? 1} onChange={e => setFormCA(p => ({ ...p, dia_pago: Number(e.target.value) }))} />
                  </div>
                  <div>
                    <label style={labelStyle}>Fecha inicio *</label>
                    <input style={fieldStyle} type="date" value={formCA.fecha_inicio ?? ''} onChange={e => setFormCA(p => ({ ...p, fecha_inicio: e.target.value }))} />
                  </div>
                  <div>
                    <label style={labelStyle}>Fecha fin</label>
                    <input style={fieldStyle} type="date" value={formCA.fecha_fin ?? ''} onChange={e => setFormCA(p => ({ ...p, fecha_fin: e.target.value }))} />
                  </div>
                  <div>
                    <label style={labelStyle}>Depósito</label>
                    <input style={fieldStyle} type="number" min={0} value={formCA.deposito ?? 0} onChange={e => setFormCA(p => ({ ...p, deposito: Number(e.target.value) }))} />
                  </div>
                  <div>
                    <label style={labelStyle}>Estado</label>
                    <select style={fieldStyle} value={formCA.estado ?? 'activo'} onChange={e => setFormCA(p => ({ ...p, estado: e.target.value as EstadoContrato }))}>
                      <option value="activo">Activo</option>
                      <option value="vencido">Vencido</option>
                      <option value="terminado">Terminado</option>
                    </select>
                  </div>
                  <div style={{ gridColumn: '1/-1' }}>
                    <label style={labelStyle}>Notas</label>
                    <textarea style={{ ...fieldStyle, minHeight: '72px', resize: 'vertical' }} value={formCA.notas ?? ''} onChange={e => setFormCA(p => ({ ...p, notas: e.target.value }))} placeholder="Observaciones opcionales…" />
                  </div>
                </div>
                <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end' }}>
                  <button onClick={() => setShowCA(false)} style={{ padding: '9px 20px', background: 'var(--at-chip)', border: 'none', borderRadius: '8px', cursor: 'pointer', fontWeight: 600, fontSize: '13px', color: 'var(--at-ink-2)' }}>Cancelar</button>
                  <button onClick={saveCA} disabled={savingCA} style={{ padding: '9px 22px', background: 'var(--at-accent-hover)', color: 'white', border: 'none', borderRadius: '8px', cursor: savingCA ? 'not-allowed' : 'pointer', fontWeight: 600, fontSize: '13px', opacity: savingCA ? 0.7 : 1 }}>
                    {savingCA ? 'Guardando…' : editCA ? 'Actualizar' : 'Crear contrato'}
                  </button>
                </div>
              </div>
            </div>
            </ModalPortal>
          )}

          {showInq && (
            <ModalPortal>
            <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 9999, padding: '16px' }}>
              <div style={{ background: 'var(--at-surface)', borderRadius: '16px', padding: '28px', width: '100%', maxWidth: '520px', maxHeight: '90vh', overflowY: 'auto', boxShadow: '0 24px 64px rgba(0,0,0,0.2)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                  <h3 style={{ margin: 0, fontSize: '16px', fontWeight: 700 }}>Dar acceso a mi inquilino</h3>
                  <button onClick={() => setShowInq(false)} style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: '20px', color: 'var(--at-ink-3)' }}>✕</button>
                </div>
                <p style={{ margin: '0 0 18px', fontSize: '12.5px', color: 'var(--at-ink-3)', lineHeight: 1.5 }}>
                  Con estos datos tu inquilino creará su cuenta en la app (validando DPI/CUI + fecha de nacimiento + email) y verá <strong>solo esta unidad</strong>. Verifícalos con su documento.
                </p>
                <div className="portal-form-grid" style={rowStyle}>
                  <div style={{ gridColumn: '1/-1' }}>
                    <label style={labelStyle}>Nombre completo *</label>
                    <input style={fieldStyle} value={formInq.nombre} onChange={e => setFormInq(p => ({ ...p, nombre: e.target.value }))} placeholder="Como aparece en su documento" />
                  </div>
                  <div style={{ gridColumn: '1/-1' }}>
                    <label style={labelStyle}>Email *</label>
                    <input style={fieldStyle} type="email" value={formInq.email} onChange={e => setFormInq(p => ({ ...p, email: e.target.value }))} placeholder="correo@ejemplo.com" />
                  </div>
                  <div>
                    <label style={labelStyle}>DPI / CUI *</label>
                    <input style={fieldStyle} value={formInq.cuiDui} onChange={e => setFormInq(p => ({ ...p, cuiDui: e.target.value }))} placeholder="Número de documento" />
                  </div>
                  <div>
                    <label style={labelStyle}>Fecha de nacimiento *</label>
                    <input style={fieldStyle} type="date" value={formInq.fechaNacimiento} onChange={e => setFormInq(p => ({ ...p, fechaNacimiento: e.target.value }))} />
                  </div>
                  <div style={{ gridColumn: '1/-1' }}>
                    <label style={labelStyle}>Teléfono</label>
                    <input style={fieldStyle} value={formInq.telefono} onChange={e => setFormInq(p => ({ ...p, telefono: e.target.value }))} placeholder="+502 0000-0000" />
                  </div>
                </div>
                <div style={{ marginBottom: '16px' }}>
                  <AccesosChecklist opciones={ofreciblesInq} value={accesosInq} onChange={setAccesosInq} ayuda={ayudaInq} />
                  <div style={{ fontSize: '11.5px', color: 'var(--at-ink-3)', marginTop: '6px' }}>
                    Propuesto según quién paga cada servicio en la solicitud aprobada. Su familia no verá más que él.
                  </div>
                </div>
                {familia.conAcceso > 0 && (
                  <div role="note" style={{ marginBottom: '16px', padding: '10px 12px', borderRadius: '10px', background: 'var(--at-warning-tint)', color: 'var(--at-warning-strong)', fontSize: '12.5px', lineHeight: 1.5 }}>
                    ⏸ Mientras tu inquilino tenga acceso, <strong>tu familia ({personas(familia.conAcceso)})</strong> queda en pausa: no entrará al portal de esta unidad. Recupera su acceso, con lo que ve hoy, cuando quites el acceso al inquilino o des de baja la renta.
                  </div>
                )}
                <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end' }}>
                  <button onClick={() => setShowInq(false)} style={{ padding: '9px 20px', background: 'var(--at-chip)', border: 'none', borderRadius: '8px', cursor: 'pointer', fontWeight: 600, fontSize: '13px', color: 'var(--at-ink-2)' }}>Cancelar</button>
                  <button onClick={saveInquilino} disabled={savingInq} style={{ padding: '9px 22px', background: 'var(--at-accent-hover)', color: 'white', border: 'none', borderRadius: '8px', cursor: savingInq ? 'not-allowed' : 'pointer', fontWeight: 600, fontSize: '13px', opacity: savingInq ? 0.7 : 1 }}>
                    {savingInq ? 'Guardando…' : 'Dar acceso'}
                  </button>
                </div>
              </div>
            </div>
            </ModalPortal>
          )}
          {editAccesosInq && (
            <EditarAccesosModal
              nombre={editAccesosInq.cliente_nombre}
              opciones={ofreciblesInq}
              actuales={accesosEfectivos('arrendatario', editAccesosInq.accesos)}
              nota="Lo que le quites al inquilino también se le quita a su familia. El estado mensual STR es tuyo: no se da al inquilino."
              onCancel={() => setEditAccesosInq(null)}
              onGuardar={nuevos => guardarAccesosInquilino(editAccesosInq, nuevos)}
            />
          )}
        </>
      ) : (
        <>
          <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: '14px' }}>
            <button onClick={openNewSTR} style={{ padding: '8px 18px', background: 'var(--at-primary)', color: 'white', border: 'none', borderRadius: '8px', fontSize: '13px', fontWeight: 600, cursor: 'pointer' }}>+ Nueva reserva</button>
          </div>

          {reservas.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '40px', color: 'var(--at-ink-3)' }}>
              <div style={{ fontSize: '36px', marginBottom: '10px' }}>🏨</div>
              <div style={{ fontSize: '14px' }}>Sin reservas STR registradas</div>
            </div>
          ) : reservas.map(r => {
            const cfg    = ESTADO_STR[r.estado]
            const nights = calcNights(r.fecha_entrada, r.fecha_salida)
            const preregistrados = (reservaHuespedes[r.id] ?? []).length
            const capacidad = r.num_adultos + r.num_ninos
            return (
              <div key={r.id} style={{ border: '1.5px solid var(--at-line)', borderRadius: '12px', padding: '16px', marginBottom: '10px', background: 'var(--at-surface)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '10px', flexWrap: 'wrap' }}>
                  <div>
                    <div style={{ fontWeight: 700, fontSize: '15px', color: 'var(--at-ink)', marginBottom: '4px' }}>
                      👤 {r.huesped_nombre}
                      {preregistrados > 0 && (
                        <span style={{ marginLeft: 8, padding: '2px 8px', background: 'var(--at-primary-tint)', color: 'var(--at-primary)', borderRadius: 20, fontSize: 11, fontWeight: 700 }}>
                          +{preregistrados} pre-reg
                        </span>
                      )}
                    </div>
                    <div style={{ fontSize: '12.5px', color: 'var(--at-ink-2)' }}>
                      📅 {r.fecha_entrada} → {r.fecha_salida}{nights > 0 && ` (${nights} noche${nights !== 1 ? 's' : ''})`}
                    </div>
                    {(r.hora_llegada_estimada || r.hora_salida_estimada) && (
                      <div style={{ fontSize: '12.5px', color: 'var(--at-ink-2)', marginTop: '2px' }}>
                        🕒 {r.hora_llegada_estimada ? `Llegada ${r.hora_llegada_estimada.slice(0, 5)}` : ''}{r.hora_llegada_estimada && r.hora_salida_estimada ? ' · ' : ''}{r.hora_salida_estimada ? `Salida ${r.hora_salida_estimada.slice(0, 5)}` : ''}
                      </div>
                    )}
                    <div style={{ fontSize: '12.5px', color: 'var(--at-ink-2)', marginTop: '2px' }}>
                      👥 {r.num_adultos} adulto{r.num_adultos !== 1 ? 's' : ''}{r.num_ninos > 0 ? `, ${r.num_ninos} niño${r.num_ninos !== 1 ? 's' : ''}` : ''}{r.num_bebes > 0 ? `, ${r.num_bebes} bebé${r.num_bebes !== 1 ? 's' : ''}` : ''}{'  ·  '}🌐 {PLATAFORMAS[r.plataforma]}{r.monto_total ? `  ·  💰 ${r.monto_total.toLocaleString()}` : ''}{r.mascotas ? '  ·  🐾' : ''}
                      {preregistrados > 0 && ` · ${1 + preregistrados}/${capacidad} personas pre-registradas`}
                    </div>
                    {(r.codigo_confirmacion || (r.politica_cancelacion && r.politica_cancelacion !== 'na')) && (
                      <div style={{ fontSize: '12px', color: 'var(--at-ink-3)', marginTop: '2px' }}>
                        {r.codigo_confirmacion ? `🔖 ${r.codigo_confirmacion}` : ''}{r.codigo_confirmacion && r.politica_cancelacion && r.politica_cancelacion !== 'na' ? '  ·  ' : ''}{r.politica_cancelacion && r.politica_cancelacion !== 'na' ? `📋 ${POLITICA_CANCELACION[r.politica_cancelacion]}` : ''}
                      </div>
                    )}
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <span style={{ padding: '3px 10px', borderRadius: '20px', fontSize: '11.5px', fontWeight: 600, background: cfg.bg, color: cfg.color }}>{cfg.label}</span>
                    <button onClick={() => openEditSTR(r)} style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: '16px', padding: '4px' }} title="Editar">✏️</button>
                    <button onClick={() => deleteSTR(r)} style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: '16px', padding: '4px' }} title="Eliminar">🗑️</button>
                  </div>
                </div>
                {r.notas && <div style={{ marginTop: '8px', fontSize: '12px', color: 'var(--at-ink-3)', background: 'var(--at-surface-2)', borderRadius: '6px', padding: '8px' }}>{r.notas}</div>}
              </div>
            )
          })}

          {showSTR && (
            <ModalPortal>
            <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 9999, padding: '16px' }}>
              <div style={{ background: 'var(--at-surface)', borderRadius: '16px', padding: '28px', width: '100%', maxWidth: '560px', maxHeight: '90vh', overflowY: 'auto', boxShadow: '0 24px 64px rgba(0,0,0,0.2)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
                  <h3 style={{ margin: 0, fontSize: '16px', fontWeight: 700 }}>{editSTR ? 'Editar reserva STR' : 'Nueva reserva STR'}</h3>
                  <button onClick={resetSTRForm} style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: '20px', color: 'var(--at-ink-3)' }}>✕</button>
                </div>
                <div className="portal-form-grid" style={rowStyle}>
                  <div style={{ gridColumn: '1/-1' }}>
                    <label style={labelStyle}>Nombre del huésped *</label>
                    <input style={fieldStyle} value={formSTR.huesped_nombre ?? ''} onChange={e => setFormSTR(p => ({ ...p, huesped_nombre: e.target.value }))} placeholder="Nombre completo" />
                  </div>
                  <div>
                    <label style={labelStyle}>Teléfono</label>
                    <input style={fieldStyle} value={formSTR.huesped_telefono ?? ''} onChange={e => setFormSTR(p => ({ ...p, huesped_telefono: e.target.value }))} placeholder="+502 0000-0000" />
                  </div>
                  <div>
                    <label style={labelStyle}>Email</label>
                    <input style={fieldStyle} type="email" value={formSTR.huesped_email ?? ''} onChange={e => setFormSTR(p => ({ ...p, huesped_email: e.target.value }))} placeholder="correo@ejemplo.com" />
                  </div>
                  <div>
                    <label style={labelStyle}>Código de confirmación</label>
                    <input style={fieldStyle} value={formSTR.codigo_confirmacion ?? ''} onChange={e => setFormSTR(p => ({ ...p, codigo_confirmacion: e.target.value }))} placeholder="Ej. HMABCD123" />
                  </div>
                  <div>
                    <label style={labelStyle}>Fecha de reservación</label>
                    <input style={fieldStyle} type="date" value={formSTR.fecha_reservacion ?? ''} onChange={e => setFormSTR(p => ({ ...p, fecha_reservacion: e.target.value }))} />
                  </div>
                  <div>
                    <label style={labelStyle}>Fecha entrada *</label>
                    <input style={fieldStyle} type="date" value={formSTR.fecha_entrada ?? ''} onChange={e => setFormSTR(p => ({ ...p, fecha_entrada: e.target.value }))} />
                  </div>
                  <div>
                    <label style={labelStyle}>Fecha salida *</label>
                    <input style={fieldStyle} type="date" value={formSTR.fecha_salida ?? ''} onChange={e => setFormSTR(p => ({ ...p, fecha_salida: e.target.value }))} />
                  </div>
                  <div>
                    <label style={labelStyle}>Hora estimada de llegada</label>
                    <input style={fieldStyle} type="time" value={formSTR.hora_llegada_estimada ?? ''} onChange={e => setFormSTR(p => ({ ...p, hora_llegada_estimada: e.target.value }))} />
                  </div>
                  <div>
                    <label style={labelStyle}>Hora estimada de salida</label>
                    <input style={fieldStyle} type="time" value={formSTR.hora_salida_estimada ?? ''} onChange={e => setFormSTR(p => ({ ...p, hora_salida_estimada: e.target.value }))} />
                  </div>
                  <div>
                    <label style={labelStyle}>Adultos</label>
                    <input style={fieldStyle} type="number" min={1} value={formSTR.num_adultos ?? 1} onChange={e => setFormSTR(p => ({ ...p, num_adultos: Number(e.target.value) }))} />
                  </div>
                  <div>
                    <label style={labelStyle}>Niños</label>
                    <input style={fieldStyle} type="number" min={0} value={formSTR.num_ninos ?? 0} onChange={e => setFormSTR(p => ({ ...p, num_ninos: Number(e.target.value) }))} />
                  </div>
                  <div>
                    <label style={labelStyle}>Bebés</label>
                    <input style={fieldStyle} type="number" min={0} value={formSTR.num_bebes ?? 0} onChange={e => setFormSTR(p => ({ ...p, num_bebes: Number(e.target.value) }))} />
                  </div>
                  <div>
                    <label style={labelStyle}>Plataforma</label>
                    <select style={fieldStyle} value={formSTR.plataforma ?? 'directo'} onChange={e => setFormSTR(p => ({ ...p, plataforma: e.target.value as PlataformaSTR }))}>
                      {(Object.entries(PLATAFORMAS) as [PlataformaSTR, string][]).map(([k, v]) => (
                        <option key={k} value={k}>{v}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label style={labelStyle}>
                      Tarifa por noche
                      {formSTR.fecha_entrada && formSTR.fecha_salida && (
                        <span style={{ fontWeight: 400, color: 'var(--at-ink-3)' }}>{' '}({calcNights(formSTR.fecha_entrada, formSTR.fecha_salida)} noches = {(calcNights(formSTR.fecha_entrada, formSTR.fecha_salida) * (Number(formSTR.monto_noche) || 0)).toLocaleString()})</span>
                      )}
                    </label>
                    <input style={fieldStyle} type="number" min={0} value={formSTR.monto_noche ?? 0} onChange={e => setFormSTR(p => ({ ...p, monto_noche: Number(e.target.value) }))} />
                  </div>
                  <div>
                    <label style={labelStyle}>Estado</label>
                    <select style={fieldStyle} value={formSTR.estado ?? 'confirmada'} onChange={e => setFormSTR(p => ({ ...p, estado: e.target.value as EstadoSTR }))}>
                      <option value="confirmada">Confirmada</option>
                      <option value="en_curso">En curso</option>
                      <option value="completada">Completada</option>
                      <option value="cancelada">Cancelada</option>
                    </select>
                  </div>
                  <div>
                    <label style={labelStyle}>Política de cancelación</label>
                    <select style={fieldStyle} value={formSTR.politica_cancelacion ?? 'na'} onChange={e => setFormSTR(p => ({ ...p, politica_cancelacion: e.target.value as PoliticaCancelacionSTR }))}>
                      {(Object.entries(POLITICA_CANCELACION) as [PoliticaCancelacionSTR, string][]).map(([k, v]) => (
                        <option key={k} value={k}>{v}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label style={labelStyle}>Mascotas</label>
                    <select style={fieldStyle} value={formSTR.mascotas ? 'si' : 'no'} onChange={e => setFormSTR(p => ({ ...p, mascotas: e.target.value === 'si' }))}>
                      <option value="no">No</option>
                      <option value="si">Sí</option>
                    </select>
                  </div>
                  <div style={{ gridColumn: '1/-1' }}>
                    <label style={labelStyle}>Notas</label>
                    <textarea style={{ ...fieldStyle, minHeight: '72px', resize: 'vertical' }} value={formSTR.notas ?? ''} onChange={e => setFormSTR(p => ({ ...p, notas: e.target.value }))} placeholder="Observaciones opcionales…" />
                  </div>

                  {/* Fotos del huésped principal */}
                  <div style={{ gridColumn: '1/-1', paddingTop: '4px', borderTop: '1px solid var(--at-line)' }}>
                    <div style={{ fontSize: '12px', fontWeight: 700, color: 'var(--at-ink-3)', marginBottom: '8px' }}>
                      Fotografías del huésped principal <span style={{ fontWeight: 400, color: 'var(--at-ink-3)' }}>(opcional — se pueden completar al ingreso)</span>
                    </div>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px', maxWidth: '400px' }}>
                      <div>
                        <div style={{ fontSize: '11px', fontWeight: 600, color: 'var(--at-ink-3)', marginBottom: '4px' }}>Foto del huésped</div>
                        <ImageUploader value={fotoUrl} onChange={setFotoUrl} folder="str_guests" label="Foto del huésped" capture />
                      </div>
                      <div>
                        <div style={{ fontSize: '11px', fontWeight: 600, color: 'var(--at-ink-3)', marginBottom: '4px' }}>Foto del documento / DPI</div>
                        <ImageUploader value={fotoDocumentoUrl} onChange={setFotoDocumentoUrl} folder="str_guests" label="DPI / Documento" capture />
                      </div>
                    </div>
                  </div>

                  {/* Personas del grupo */}
                  <div style={{ gridColumn: '1/-1', borderTop: '1px solid var(--at-line)', paddingTop: '14px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '10px' }}>
                      <div style={{ fontSize: '12px', fontWeight: 700, color: 'var(--at-ink-3)' }}>
                        Personas del grupo
                        <span style={{ fontWeight: 400, color: 'var(--at-ink-3)', marginLeft: 6 }}>
                          (principal + {huespedes.length}/{maxAdicionalesSTR} adicionales pre-registradas)
                        </span>
                      </div>
                      {!showHuespedForm && huespedes.length < maxAdicionalesSTR && (
                        <button type="button" onClick={() => setShowHuespedForm(true)}
                          style={{ padding: '4px 12px', background: 'var(--at-surface-2)', color: 'var(--at-ink-2)', border: '1.5px solid var(--at-line)', borderRadius: '6px', cursor: 'pointer', fontSize: '12px', fontWeight: 600 }}>
                          + Agregar persona
                        </button>
                      )}
                    </div>

                    {/* Principal */}
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '8px 12px', background: 'var(--at-primary-tint)', border: '1px solid var(--at-primary-soft-2)', borderRadius: '8px', marginBottom: '6px' }}>
                      <div style={{ width: 26, height: 26, borderRadius: '50%', background: 'var(--at-primary)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '11px', color: 'white', fontWeight: 700, flexShrink: 0 }}>1</div>
                      <div style={{ flex: 1, fontSize: '13px', fontWeight: 600, color: 'var(--at-ink)' }}>{formSTR.huesped_nombre || 'Huésped principal'}</div>
                      <span style={{ fontSize: '10px', color: 'var(--at-primary-hover)', fontWeight: 600, padding: '2px 8px', background: 'var(--at-primary-soft)', borderRadius: '10px' }}>Principal</span>
                    </div>

                    {/* Adicionales */}
                    {huespedes.map((h, i) => (
                      <div key={i} style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '8px 12px', background: h.visitante_id ? 'var(--at-success-tint)' : 'var(--at-surface-2)', border: `1px solid ${h.visitante_id ? 'var(--at-success-border)' : 'var(--at-line)'}`, borderRadius: '8px', marginBottom: '6px' }}>
                        <div style={{ width: 26, height: 26, borderRadius: '50%', background: 'var(--at-line)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '11px', color: 'var(--at-ink-2)', fontWeight: 700, flexShrink: 0 }}>{i + 2}</div>
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <div style={{ fontSize: '13px', fontWeight: 600, color: 'var(--at-ink)' }}>
                            {h.es_menor ? '👶 ' : ''}{h.nombre}
                            {h.visitante_id && <span style={{ marginLeft: 6, fontSize: '10px', color: 'var(--at-success)', fontWeight: 600 }}>✓ Ingresado</span>}
                          </div>
                          <div style={{ fontSize: '11px', color: 'var(--at-ink-3)' }}>
                            {h.es_menor
                              ? `Menor${h.fecha_nacimiento ? ` · Nac. ${h.fecha_nacimiento}` : ''}`
                              : h.identificacion ? `DPI: ${h.identificacion}` : 'Sin documento'}
                          </div>
                        </div>
                        {!h.visitante_id && (
                          <button type="button" onClick={() => quitarHuesped(i)}
                            style={{ width: 22, height: 22, borderRadius: '50%', background: 'var(--at-danger-tint)', border: 'none', cursor: 'pointer', fontSize: '12px', color: 'var(--at-danger)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                            ×
                          </button>
                        )}
                      </div>
                    ))}

                    {/* Sub-form */}
                    {showHuespedForm && (
                      <div style={{ padding: '14px', background: 'var(--at-surface-2)', border: '1.5px solid var(--at-line)', borderRadius: '10px', display: 'flex', flexDirection: 'column', gap: '10px', marginTop: '6px' }}>
                        <div style={{ fontSize: '12px', fontWeight: 700, color: 'var(--at-ink-2)' }}>Nueva persona del grupo</div>
                        <div>
                          <label style={labelStyle}>Nombre *</label>
                          <input style={fieldStyle} value={huespedForm.nombre} onChange={e => setHuespedForm(f => ({ ...f, nombre: e.target.value }))} placeholder="Nombre completo" />
                        </div>
                        <label style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '12px', color: 'var(--at-ink-2)', cursor: 'pointer', fontWeight: 600 }}>
                          <input type="checkbox" checked={huespedForm.es_menor} onChange={e => setHuespedForm(f => ({ ...f, es_menor: e.target.checked, identificacion: '' }))} />
                          Es menor de edad
                          {huespedForm.es_menor && <span style={{ padding: '2px 7px', background: 'var(--at-warning-tint)', color: 'var(--at-warning-strong)', borderRadius: '20px', fontSize: '10px' }}>Menor</span>}
                        </label>
                        {huespedForm.es_menor ? (
                          <div>
                            <label style={labelStyle}>Fecha de nacimiento (opcional)</label>
                            <input type="date" style={fieldStyle} value={huespedForm.fecha_nacimiento} onChange={e => setHuespedForm(f => ({ ...f, fecha_nacimiento: e.target.value }))} />
                          </div>
                        ) : (
                          <div>
                            <label style={labelStyle}>DPI / Identificación</label>
                            <input style={fieldStyle} value={huespedForm.identificacion} onChange={e => setHuespedForm(f => ({ ...f, identificacion: e.target.value }))} placeholder="Número de documento" />
                          </div>
                        )}
                        <div style={{ display: 'grid', gridTemplateColumns: huespedForm.es_menor ? '1fr' : '1fr 1fr', gap: '10px' }}>
                          <div>
                            <div style={{ fontSize: '11px', color: 'var(--at-ink-3)', marginBottom: '3px' }}>Foto de la persona</div>
                            <ImageUploader value={huespedForm.foto_url} onChange={v => setHuespedForm(f => ({ ...f, foto_url: v }))} folder="str_guests" label="Foto" capture />
                          </div>
                          {!huespedForm.es_menor && (
                            <div>
                              <div style={{ fontSize: '11px', color: 'var(--at-ink-3)', marginBottom: '3px' }}>Foto del documento</div>
                              <ImageUploader value={huespedForm.foto_documento_url} onChange={v => setHuespedForm(f => ({ ...f, foto_documento_url: v }))} folder="str_guests" label="Documento" capture />
                            </div>
                          )}
                        </div>
                        <div style={{ display: 'flex', gap: '8px' }}>
                          <button type="button" onClick={agregarHuesped}
                            style={{ padding: '7px 16px', background: 'linear-gradient(135deg,var(--at-cta),var(--at-cta-2))', color: 'white', border: 'none', borderRadius: '8px', cursor: 'pointer', fontWeight: 600, fontSize: '12px' }}>
                            + Agregar
                          </button>
                          <button type="button" onClick={() => { setShowHuespedForm(false); setHuespedForm(defaultHuesped()) }}
                            style={{ padding: '7px 14px', background: 'var(--at-chip)', color: 'var(--at-ink-2)', border: 'none', borderRadius: '8px', cursor: 'pointer', fontSize: '12px' }}>
                            Cancelar
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
                <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end' }}>
                  <button onClick={resetSTRForm} style={{ padding: '9px 20px', background: 'var(--at-chip)', border: 'none', borderRadius: '8px', cursor: 'pointer', fontWeight: 600, fontSize: '13px', color: 'var(--at-ink-2)' }}>Cancelar</button>
                  <button onClick={saveSTR} disabled={savingSTR} style={{ padding: '9px 22px', background: 'var(--at-primary)', color: 'white', border: 'none', borderRadius: '8px', cursor: savingSTR ? 'not-allowed' : 'pointer', fontWeight: 600, fontSize: '13px', opacity: savingSTR ? 0.7 : 1 }}>
                    {savingSTR ? 'Guardando…' : editSTR ? 'Actualizar' : 'Crear reserva'}
                  </button>
                </div>
              </div>
            </div>
            </ModalPortal>
          )}
        </>
      )}
    </div>
  )
}
