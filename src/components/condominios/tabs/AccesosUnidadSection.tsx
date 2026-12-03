import { useCallback, useEffect, useState } from 'react'
import { notify, confirm } from '../../shared/Dialog'
import { ModalPortal } from '../../shared/ModalPortal'
import {
  fetchAccesosDeUnidad,
  registrarFamiliar,
  quitarFamiliar,
  actualizarAccesos,
  type AccesoDeUnidad,
} from '../../../domain/portal/inquilinos'
import {
  accesosEfectivos, accesosOfrecibles, accesosPorDefecto, mensajeErrorAccesos,
  type PortalAcceso,
} from '../../../lib/portalAccesos'
import { tabsForRol, type PortalTab } from '../../../lib/portalTabs'
import { AccesosChecklist, AccesosChips, EditarAccesosModal } from './AccesosSelector'
import { enPausaPorRenta, familiaDelPropietario, personas } from '../../../lib/familiaEnPausa'

/**
 * "Accesos de mi unidad" — el PROPIETARIO gestiona los accesos familiares
 * (portal propietario/inquilino · 20260825000000). Reglas de producto:
 * sin renta activa da hasta 3 accesos a SU familia; con arrendatario activo la
 * familia propia se inhabilita y los hasta 3 accesos son del NÚCLEO del
 * inquilino. El servidor decide el núcleo y aplica el límite; aquí solo se
 * refleja. El inquilino titular se da de alta y de baja desde el tab Rentas.
 *
 * Qué ve cada persona (20261231001900): al dar acceso el propietario marca las
 * secciones del portal que esa persona verá, entre las que él mismo ve en la
 * unidad; después lo cambia con «Accesos». El estado mensual STR sólo se le
 * puede dar a su familia (nunca al inquilino ni a la familia del inquilino), y
 * la familia del inquilino no ve más que el inquilino. El servidor lo exige.
 *
 * Familia en pausa (20261231002300): mientras haya un inquilino con acceso, el
 * servidor pone en pausa a la familia del propietario (no entra al portal de la
 * unidad) y se la devuelve, con lo que veía, al terminar la renta. Aquí se la
 * sigue listando —«en pausa», no desaparecida— y el propietario puede quitarle
 * el acceso o cambiar lo que verá al volver.
 */

const MAX_POR_NUCLEO = 3

interface FamiliarForm {
  nombre: string
  email: string
  cuiDui: string
  fechaNacimiento: string
  telefono: string
}

const blankFamiliar = (): FamiliarForm => ({
  nombre: '', email: '', cuiDui: '', fechaNacimiento: '', telefono: '',
})

export function AccesosUnidadSection({ unidadId, tabsDelPropietario, tieneStr = false }: {
  unidadId: string
  /** Pestañas que el propietario ve en esta unidad: lo que puede dar. */
  tabsDelPropietario?: readonly PortalTab[]
  /** La unidad tiene estado mensual STR (y él puede verlo). */
  tieneStr?: boolean
}) {
  const [accesos, setAccesos] = useState<AccesoDeUnidad[]>([])
  const [showForm, setShowForm] = useState(false)
  const [form, setForm]         = useState<FamiliarForm>(blankFamiliar())
  const [seleccion, setSeleccion] = useState<PortalAcceso[]>([])
  const [saving, setSaving]     = useState(false)
  const [editando, setEditando] = useState<AccesoDeUnidad | null>(null)
  const tabs = tabsDelPropietario ?? tabsForRol('propietario')

  const cargar = useCallback(async () => {
    if (!unidadId) { setAccesos([]); return }
    const { data } = await fetchAccesosDeUnidad(unidadId)
    setAccesos(data)
  }, [unidadId])

  useEffect(() => { cargar() }, [cargar])

  const inquilino = accesos.find(a => a.tipo === 'arrendatario' && a.activo) ?? null
  const enRenta   = inquilino !== null
  // Núcleo vigente: con renta, el del inquilino; sin renta, el del propietario
  // (todo familiar cuyo núcleo NO sea el inquilino). Filas legacy (núcleo NULL,
  // asignadas por staff) se listan pero no cuentan para el límite — igual que
  // en el servidor.
  const familiares = accesos.filter(a => a.tipo === 'familiar' && a.activo)
  const familiaresNucleo = familiares.filter(f =>
    enRenta ? f.nucleo_cliente_id === inquilino?.cliente_id : f.nucleo_cliente_id !== null,
  )
  const cupoLleno = familiaresNucleo.length >= MAX_POR_NUCLEO
  // Se listan los activos y la familia en pausa por la renta.
  const visibles = accesos.filter(a => a.activo || enPausaPorRenta(a))
  const { enPausa } = familiaDelPropietario(accesos)

  const topeInquilino = inquilino ? accesosEfectivos('arrendatario', inquilino.accesos) : null
  const esFamiliaDelInquilino = (a: AccesoDeUnidad) =>
    a.tipo === 'familiar' && enRenta && a.nucleo_cliente_id === inquilino?.cliente_id
  // Lo que se le puede dar a una persona de la unidad.
  const ofreciblesPara = (a: AccesoDeUnidad | null): PortalAcceso[] => {
    const para = a?.tipo === 'arrendatario' ? 'inquilino'
      : (a ? esFamiliaDelInquilino(a) : enRenta) ? 'familia_inquilino'
      : 'familia'
    return accesosOfrecibles({ para, tabsDelPropietario: tabs, tieneStr, topeInquilino })
  }
  const ofreciblesNuevo = ofreciblesPara(null)

  function abrirForm() {
    setForm(blankFamiliar())
    setSeleccion(accesosPorDefecto(ofreciblesNuevo))
    setShowForm(true)
  }

  async function guardarAccesos(a: AccesoDeUnidad, nuevos: PortalAcceso[]): Promise<boolean> {
    const { familiaresAjustados, error } = await actualizarAccesos(unidadId, a.cliente_id, nuevos)
    if (error) { notify({ variant: 'error', title: 'No se pudieron guardar los accesos', text: mensajeErrorAccesos(error) }); return false }
    notify({
      variant: 'success',
      title: 'Accesos actualizados',
      text: familiaresAjustados > 0
        ? `También se ajustó lo que ve${familiaresAjustados === 1 ? '' : 'n'} ${familiaresAjustados} familiar${familiaresAjustados === 1 ? '' : 'es'} del inquilino.`
        : `${a.cliente_nombre} verá los cambios la próxima vez que abra el portal.`,
      duration: 3000,
    })
    cargar()
    return true
  }

  async function guardar() {
    if (!form.nombre.trim()) { notify({ variant: 'error', title: 'Error', text: 'El nombre es requerido.' }); return }
    if (!form.email.trim()) { notify({ variant: 'error', title: 'Error', text: 'El email es requerido.' }); return }
    if (!form.cuiDui.trim()) { notify({ variant: 'error', title: 'Error', text: 'El DPI/CUI es requerido.' }); return }
    if (!form.fechaNacimiento) { notify({ variant: 'error', title: 'Error', text: 'La fecha de nacimiento es requerida.' }); return }
    setSaving(true)
    const { error } = await registrarFamiliar({
      unidadId,
      nombre: form.nombre.trim(),
      email: form.email.trim(),
      cuiDui: form.cuiDui.trim(),
      fechaNacimiento: form.fechaNacimiento,
      telefono: form.telefono,
      accesos: seleccion,
    })
    setSaving(false)
    if (error) { notify({ variant: 'error', title: 'No se pudo dar acceso', text: mensajeErrorAccesos(error) }); return }
    setShowForm(false); setForm(blankFamiliar())
    notify({
      variant: 'success',
      title: 'Acceso otorgado',
      text: 'Ya puede crear su cuenta en la app con su DPI/CUI, fecha de nacimiento y email, y verá únicamente esta unidad, con las secciones que marcaste.',
      duration: 5000,
    })
    cargar()
  }

  async function quitar(a: AccesoDeUnidad) {
    const r = await confirm({
      title: '¿Quitar este acceso?',
      text: `${a.cliente_nombre} dejará de ver esta unidad en su portal de inmediato. Su cuenta no se elimina.`,
      icon: 'warning', variant: 'danger', confirmText: 'Quitar acceso',
    })
    if (!r.isConfirmed) return
    const { error } = await quitarFamiliar(unidadId, a.cliente_id)
    if (error) { notify({ variant: 'error', title: 'Error', text: error }); return }
    notify({ variant: 'success', title: 'Acceso revocado', duration: 1400 })
    cargar()
  }

  function badge(a: AccesoDeUnidad): { label: string; bg: string; color: string } {
    if (a.tipo === 'arrendatario') return { label: 'Inquilino', bg: 'var(--at-accent-tint-2)', color: 'var(--at-accent-dark)' }
    if (enRenta && a.nucleo_cliente_id === inquilino!.cliente_id) return { label: 'Familia del inquilino', bg: 'var(--at-primary-tint)', color: 'var(--at-primary)' }
    return { label: 'Mi familia', bg: 'var(--at-success-tint)', color: 'var(--at-success)' }
  }

  const fieldStyle: React.CSSProperties = {
    width: '100%', padding: '9px 12px', fontSize: '13.5px',
    border: '1.5px solid var(--at-line)', borderRadius: '8px', outline: 'none',
    boxSizing: 'border-box',
  }
  const labelStyle: React.CSSProperties = { fontSize: '12px', fontWeight: 600, color: 'var(--at-ink-2)', marginBottom: '4px', display: 'block' }

  return (
    <div style={{ border: '1.5px solid var(--at-line)', borderRadius: '14px', padding: '16px', marginBottom: '22px', background: 'var(--at-surface-2)' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '10px', flexWrap: 'wrap' }}>
        <div>
          <div style={{ fontWeight: 700, fontSize: '14px', color: 'var(--at-ink)' }}>👨‍👩‍👧 Accesos de mi unidad</div>
          <div style={{ fontSize: '12.5px', color: 'var(--at-ink-3)', marginTop: '2px' }}>
            {enRenta
              ? `Tu inmueble está en renta: los accesos familiares que des ahora son para la familia de tu inquilino (máx. 3).${enPausa > 0 ? ` Tu familia (${personas(enPausa)}) está en pausa hasta que termine la renta.` : ''}`
              : 'Da acceso a tu familia (esposa/o, hijos…) para gestionar el inmueble contigo (máx. 3).'}
          </div>
        </div>
        <button
          onClick={abrirForm}
          disabled={cupoLleno}
          title={cupoLleno ? `Límite de ${MAX_POR_NUCLEO} accesos alcanzado` : undefined}
          style={{
            padding: '8px 16px', background: cupoLleno ? 'var(--at-chip)' : 'var(--at-accent-hover)',
            color: cupoLleno ? 'var(--at-ink-3)' : 'white', border: 'none', borderRadius: '8px',
            fontSize: '13px', fontWeight: 600, cursor: cupoLleno ? 'not-allowed' : 'pointer', maxWidth: '100%',
          }}
        >
          {enRenta ? '+ Agregar familiar del inquilino' : '+ Dar acceso a mi familia'} ({familiaresNucleo.length}/{MAX_POR_NUCLEO})
        </button>
      </div>

      {visibles.length === 0 ? (
        <div style={{ fontSize: '12.5px', color: 'var(--at-ink-3)', marginTop: '10px' }}>
          Aún no has dado ningún acceso en esta unidad.
        </div>
      ) : visibles.map(a => {
        const b = badge(a)
        const pausa = enPausaPorRenta(a)
        return (
          <div key={a.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '10px', flexWrap: 'wrap', background: 'var(--at-surface)', border: '1px solid var(--at-line)', borderRadius: '10px', padding: '10px 14px', marginTop: '10px' }}>
            <div style={{ minWidth: 0 }}>
              <div style={{ fontWeight: 600, fontSize: '13.5px', color: 'var(--at-ink)' }}>
                👤 {a.cliente_nombre}
                <span style={{ marginLeft: 8, padding: '2px 8px', borderRadius: 20, fontSize: 10.5, fontWeight: 700, background: b.bg, color: b.color }}>{b.label}</span>
                {pausa && (
                  <span style={{ marginLeft: 6, padding: '2px 8px', borderRadius: 20, fontSize: 10.5, fontWeight: 700, background: 'var(--at-warning-tint)', color: 'var(--at-warning-strong)' }}>
                    ⏸ En pausa · unidad rentada
                  </span>
                )}
                <span style={{
                  marginLeft: 6, padding: '2px 8px', borderRadius: 20, fontSize: 10.5, fontWeight: 700,
                  background: a.tiene_cuenta ? 'var(--at-success-tint)' : 'var(--at-warning-tint)',
                  color: a.tiene_cuenta ? 'var(--at-success)' : 'var(--at-warning-strong)',
                }}>{a.tiene_cuenta ? '✓ Con cuenta' : 'Cuenta pendiente'}</span>
              </div>
              <div style={{ fontSize: '12px', color: 'var(--at-ink-2)', marginTop: '2px', overflowWrap: 'anywhere' }}>
                {a.cliente_email && <>✉️ {a.cliente_email}</>}{a.cliente_email && a.cliente_telefono && '  ·  '}{a.cliente_telefono && <>📞 {a.cliente_telefono}</>}
              </div>
              {pausa && (
                <div style={{ fontSize: '12px', color: 'var(--at-ink-3)', marginTop: '4px', lineHeight: 1.45 }}>
                  No entra al portal de esta unidad mientras tu inquilino tenga acceso. Recupera su acceso solo, con lo que ve hoy, cuando termine la renta.
                </div>
              )}
              {(a.tipo === 'familiar' || a.tipo === 'arrendatario') && (
                <AccesosChips efectivos={accesosEfectivos(a.tipo, a.accesos)} porDefecto={a.accesos === null} />
              )}
            </div>
            <div style={{ display: 'flex', gap: '6px', alignItems: 'center', flexWrap: 'wrap', flexShrink: 0 }}>
              {(a.tipo === 'familiar' || a.tipo === 'arrendatario') && (
                <button
                  onClick={() => setEditando(a)}
                  style={{ padding: '7px 14px', background: 'var(--at-chip)', color: 'var(--at-ink-2)', border: 'none', borderRadius: '8px', fontSize: '12.5px', fontWeight: 600, cursor: 'pointer' }}
                >🔑 Accesos</button>
              )}
              {a.tipo === 'familiar' ? (
                <button
                  onClick={() => quitar(a)}
                  style={{ padding: '7px 14px', background: 'var(--at-danger-tint)', color: 'var(--at-danger)', border: 'none', borderRadius: '8px', fontSize: '12.5px', fontWeight: 600, cursor: 'pointer' }}
                >Quitar acceso</button>
              ) : (
                <span style={{ fontSize: '11.5px', color: 'var(--at-ink-3)' }}>Alta y baja en Rentas</span>
              )}
            </div>
          </div>
        )
      })}

      {showForm && (
        <ModalPortal>
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 9999, padding: '16px' }}>
          <div style={{ background: 'var(--at-surface)', borderRadius: '16px', padding: '28px', width: '100%', maxWidth: '520px', maxHeight: '90vh', overflowY: 'auto', boxShadow: '0 24px 64px rgba(0,0,0,0.2)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
              <h3 style={{ margin: 0, fontSize: '16px', fontWeight: 700 }}>
                {enRenta ? 'Agregar familiar del inquilino' : 'Dar acceso a mi familia'}
              </h3>
              <button onClick={() => setShowForm(false)} style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: '20px', color: 'var(--at-ink-3)' }}>✕</button>
            </div>
            <p style={{ margin: '0 0 18px', fontSize: '12.5px', color: 'var(--at-ink-3)', lineHeight: 1.5 }}>
              Con estos datos la persona creará su cuenta en la app (validando DPI/CUI + fecha de nacimiento + email) y verá <strong>solo esta unidad</strong>. Verifícalos con su documento.
            </p>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', marginBottom: '12px' }}>
              <div style={{ gridColumn: '1/-1' }}>
                <label style={labelStyle}>Nombre completo *</label>
                <input style={fieldStyle} value={form.nombre} onChange={e => setForm(p => ({ ...p, nombre: e.target.value }))} placeholder="Como aparece en su documento" />
              </div>
              <div style={{ gridColumn: '1/-1' }}>
                <label style={labelStyle}>Email *</label>
                <input style={fieldStyle} type="email" value={form.email} onChange={e => setForm(p => ({ ...p, email: e.target.value }))} placeholder="correo@ejemplo.com" />
              </div>
              <div>
                <label style={labelStyle}>DPI / CUI *</label>
                <input style={fieldStyle} value={form.cuiDui} onChange={e => setForm(p => ({ ...p, cuiDui: e.target.value }))} placeholder="Número de documento" />
              </div>
              <div>
                <label style={labelStyle}>Fecha de nacimiento *</label>
                <input style={fieldStyle} type="date" value={form.fechaNacimiento} onChange={e => setForm(p => ({ ...p, fechaNacimiento: e.target.value }))} />
              </div>
              <div style={{ gridColumn: '1/-1' }}>
                <label style={labelStyle}>Teléfono</label>
                <input style={fieldStyle} value={form.telefono} onChange={e => setForm(p => ({ ...p, telefono: e.target.value }))} placeholder="+502 0000-0000" />
              </div>
            </div>
            <div style={{ marginBottom: '16px' }}>
              <AccesosChecklist
                opciones={ofreciblesNuevo}
                value={seleccion}
                onChange={setSeleccion}
                ayuda={tieneStr && !enRenta ? { str: 'Ocupación, ingresos y lo que se te acredita cada mes.' } : undefined}
              />
              {enRenta && (
                <div style={{ fontSize: '11.5px', color: 'var(--at-ink-3)', marginTop: '6px' }}>
                  La familia del inquilino sólo puede ver lo que ve el inquilino.
                </div>
              )}
            </div>
            <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end' }}>
              <button onClick={() => setShowForm(false)} style={{ padding: '9px 20px', background: 'var(--at-chip)', border: 'none', borderRadius: '8px', cursor: 'pointer', fontWeight: 600, fontSize: '13px', color: 'var(--at-ink-2)' }}>Cancelar</button>
              <button onClick={guardar} disabled={saving} style={{ padding: '9px 22px', background: 'var(--at-accent-hover)', color: 'white', border: 'none', borderRadius: '8px', cursor: saving ? 'not-allowed' : 'pointer', fontWeight: 600, fontSize: '13px', opacity: saving ? 0.7 : 1 }}>
                {saving ? 'Guardando…' : 'Dar acceso'}
              </button>
            </div>
          </div>
        </div>
        </ModalPortal>
      )}

      {editando && (
        <EditarAccesosModal
          nombre={editando.cliente_nombre}
          opciones={ofreciblesPara(editando)}
          actuales={accesosEfectivos(editando.tipo, editando.accesos)}
          nota={editando.tipo === 'arrendatario'
            ? 'Lo que le quites al inquilino también se le quita a su familia. El estado mensual STR no se da al inquilino.'
            : esFamiliaDelInquilino(editando)
              ? 'Es familia de tu inquilino: sólo puede ver lo que ve el inquilino.'
              : enPausaPorRenta(editando)
                ? 'Está en pausa mientras la unidad está rentada: esto es lo que verá cuando termine la renta.'
                : undefined}
          onCancel={() => setEditando(null)}
          onGuardar={nuevos => guardarAccesos(editando, nuevos)}
        />
      )}
    </div>
  )
}
