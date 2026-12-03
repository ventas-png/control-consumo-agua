import { useState } from 'react'
import { ModalPortal } from '../../shared/ModalPortal'
import {
  ACCESO_DEF, accesosAGuardar, resumenAccesos,
  type PortalAcceso,
} from '../../../lib/portalAccesos'

/**
 * Lo que el propietario marca al dar acceso a alguien (familia o inquilino):
 * las secciones del portal que esa persona verá en la unidad. «Mi unidad»
 * siempre la ve; no se lista. Ver lib/portalAccesos.
 */
export function AccesosChecklist({ opciones, value, onChange, ayuda, disabled = false }: {
  opciones: readonly PortalAcceso[]
  value: readonly PortalAcceso[]
  onChange: (next: PortalAcceso[]) => void
  /** Nota bajo una opción (p. ej. por qué se propone o no). */
  ayuda?: Partial<Record<PortalAcceso, string>>
  disabled?: boolean
}) {
  const marcados = new Set(value)
  const todos = opciones.length > 0 && opciones.every(id => marcados.has(id))
  const alternar = (id: PortalAcceso) => {
    const next = new Set(marcados)
    if (next.has(id)) next.delete(id)
    else next.add(id)
    onChange(opciones.filter(o => next.has(o)))
  }

  if (opciones.length === 0) {
    return (
      <div style={{ fontSize: '12.5px', color: 'var(--at-ink-3)' }}>
        No hay secciones que dar en esta unidad: verá sólo «Mi unidad».
      </div>
    )
  }

  return (
    <fieldset style={{ border: 'none', margin: 0, padding: 0 }} disabled={disabled}>
      <legend style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '100%', gap: '8px', marginBottom: '6px', padding: 0 }}>
        <span style={{ fontSize: '12px', fontWeight: 600, color: 'var(--at-ink-2)' }}>¿Qué podrá ver en el portal?</span>
        <button
          type="button"
          onClick={() => onChange(todos ? [] : [...opciones])}
          style={{ background: 'none', border: 'none', padding: 0, cursor: 'pointer', fontSize: '12px', fontWeight: 600, color: 'var(--at-accent-hover)' }}
        >{todos ? 'Quitar todo' : 'Marcar todo'}</button>
      </legend>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(170px, 1fr))', gap: '6px' }}>
        {opciones.map(id => {
          const d = ACCESO_DEF[id]
          const on = marcados.has(id)
          return (
            <label
              key={id}
              style={{
                display: 'flex', alignItems: 'flex-start', gap: '8px', cursor: disabled ? 'default' : 'pointer',
                padding: '8px 10px', borderRadius: '8px', fontSize: '13px',
                border: `1.5px solid ${on ? 'var(--at-accent-hover)' : 'var(--at-line)'}`,
                background: on ? 'var(--at-accent-tint-2)' : 'var(--at-surface)',
                color: 'var(--at-ink)',
              }}
            >
              <input type="checkbox" checked={on} onChange={() => alternar(id)} style={{ marginTop: '2px', flexShrink: 0 }} />
              <span style={{ minWidth: 0 }}>
                <span>{d.icon} {d.label}</span>
                {ayuda?.[id] && <span style={{ display: 'block', fontSize: '11px', color: 'var(--at-ink-3)', marginTop: '2px' }}>{ayuda[id]}</span>}
              </span>
            </label>
          )
        })}
      </div>
      <div style={{ fontSize: '11.5px', color: 'var(--at-ink-3)', marginTop: '6px' }}>
        «Mi unidad» la ve siempre. Puedes cambiar esto cuando quieras.
      </div>
    </fieldset>
  )
}

/** Lo que ve alguien, en chips (o «lo de siempre» si nunca se eligió). */
export function AccesosChips({ efectivos, porDefecto }: {
  efectivos: readonly PortalAcceso[]
  /** true si la persona no tiene selección propia (NULL en la base). */
  porDefecto: boolean
}) {
  return (
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px', marginTop: '6px', alignItems: 'center' }}>
      <span style={{ fontSize: '11px', fontWeight: 600, color: 'var(--at-ink-3)', marginRight: '2px' }}>
        Ve: {resumenAccesos(efectivos)}{porDefecto ? ' (por defecto)' : ''}
      </span>
      {efectivos.map(id => (
        <span
          key={id}
          title={ACCESO_DEF[id].label}
          style={{ padding: '1px 7px', borderRadius: '20px', fontSize: '10.5px', background: 'var(--at-chip)', color: 'var(--at-ink-2)' }}
        >{ACCESO_DEF[id].icon} {ACCESO_DEF[id].label}</span>
      ))}
    </div>
  )
}

/**
 * Modal para cambiar lo que ve una persona ya registrada. Lo que la persona
 * tenía y hoy no se ofrece (una sección que la empresa apagó) se conserva.
 */
export function EditarAccesosModal({ nombre, opciones, actuales, nota, onCancel, onGuardar }: {
  nombre: string
  opciones: readonly PortalAcceso[]
  actuales: readonly PortalAcceso[]
  nota?: string
  onCancel: () => void
  onGuardar: (accesos: PortalAcceso[]) => Promise<boolean>
}) {
  const [marcados, setMarcados] = useState<PortalAcceso[]>(() => opciones.filter(id => actuales.includes(id)))
  const [saving, setSaving] = useState(false)

  async function guardar() {
    setSaving(true)
    const ok = await onGuardar(accesosAGuardar(marcados, opciones, actuales))
    setSaving(false)
    if (ok) onCancel()
  }

  return (
    <ModalPortal>
      <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 9999, padding: '16px' }}>
        <div role="dialog" aria-label={`Accesos de ${nombre}`} style={{ background: 'var(--at-surface)', borderRadius: '16px', padding: '24px', width: '100%', maxWidth: '560px', maxHeight: '90vh', overflowY: 'auto', boxShadow: '0 24px 64px rgba(0,0,0,0.2)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px', gap: '10px' }}>
            <h3 style={{ margin: 0, fontSize: '16px', fontWeight: 700, minWidth: 0, overflowWrap: 'anywhere' }}>Accesos de {nombre}</h3>
            <button onClick={onCancel} aria-label="Cerrar" style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: '20px', color: 'var(--at-ink-3)' }}>✕</button>
          </div>
          {nota && <p style={{ margin: '0 0 14px', fontSize: '12.5px', color: 'var(--at-ink-3)', lineHeight: 1.5 }}>{nota}</p>}
          <AccesosChecklist opciones={opciones} value={marcados} onChange={setMarcados} disabled={saving} />
          <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end', marginTop: '18px' }}>
            <button onClick={onCancel} style={{ padding: '9px 20px', background: 'var(--at-chip)', border: 'none', borderRadius: '8px', cursor: 'pointer', fontWeight: 600, fontSize: '13px', color: 'var(--at-ink-2)' }}>Cancelar</button>
            <button onClick={guardar} disabled={saving} style={{ padding: '9px 22px', background: 'var(--at-accent-hover)', color: 'white', border: 'none', borderRadius: '8px', cursor: saving ? 'not-allowed' : 'pointer', fontWeight: 600, fontSize: '13px', opacity: saving ? 0.7 : 1 }}>
              {saving ? 'Guardando…' : 'Guardar accesos'}
            </button>
          </div>
        </div>
      </div>
    </ModalPortal>
  )
}
