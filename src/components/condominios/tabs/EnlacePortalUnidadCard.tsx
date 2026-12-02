import { useCallback, useEffect, useState } from 'react'
import { notify, confirm } from '../../shared/Dialog'
import {
  estadoEfectivo,
  fetchInvitacionPortalUnidad,
  generarInvitacionPortalUnidad,
  urlInvitacionPortal,
  type InvitacionPortalUnidad,
} from '../../../domain/portal/invitacionUnidad'

// Tarjeta del STAFF en Portal Resid. › Mi unidad: emite, copia y regenera el
// enlace de un solo uso con el que el propietario actualiza sus datos y crea su
// cuenta (/portal/<token>, migración 20261231002000). Muestra el estado del
// último enlace: pendiente (con vencimiento), usado (por quién y cuándo),
// vencido o reemplazado.

const fecha = (iso: string) => new Date(iso).toLocaleDateString('es', { day: '2-digit', month: 'short', year: 'numeric' })

const btnPrimario = { padding: '7px 14px', background: 'var(--at-accent-hover)', color: 'white', border: 'none', borderRadius: '7px', cursor: 'pointer', fontSize: '13px', fontWeight: 600, whiteSpace: 'nowrap' } as const
const btnSecundario = { padding: '7px 14px', background: 'var(--at-warning-tint)', color: 'var(--at-warning-strong)', border: '1px solid var(--at-warning-border)', borderRadius: '7px', cursor: 'pointer', fontSize: '13px', fontWeight: 600, whiteSpace: 'nowrap' } as const

export function EnlacePortalUnidadCard({ unidadId }: { unidadId: string }) {
  const [inv, setInv] = useState<InvitacionPortalUnidad | null>(null)
  const [cargando, setCargando] = useState(true)
  const [generando, setGenerando] = useState(false)

  const cargar = useCallback(async () => {
    const { data } = await fetchInvitacionPortalUnidad(unidadId)
    setInv(data)
    setCargando(false)
  }, [unidadId])

  useEffect(() => { setCargando(true); void cargar() }, [cargar])

  const estado = inv ? estadoEfectivo(inv) : null
  const url = inv && estado === 'pendiente' ? urlInvitacionPortal(inv.token) : null

  async function copiar(u: string) {
    try {
      await navigator.clipboard.writeText(u)
      notify({ variant: 'success', title: '¡Enlace copiado!', duration: 1200 })
    } catch {
      notify({ variant: 'warning', title: 'No se pudo copiar', text: 'Selecciona el enlace y cópialo manualmente.' })
    }
  }

  async function generar() {
    if (estado === 'pendiente') {
      const { isConfirmed } = await confirm({
        title: '¿Generar un enlace nuevo?',
        text: 'El enlace actual dejará de funcionar. Tendrás que compartir el nuevo con el propietario.',
        confirmText: 'Generar nuevo',
        icon: 'warning',
      })
      if (!isConfirmed) return
    }
    setGenerando(true)
    const { data, error } = await generarInvitacionPortalUnidad(unidadId)
    setGenerando(false)
    if (error || !data) {
      notify({ variant: 'error', title: 'No se pudo generar el enlace', text: error ?? 'Intenta de nuevo.' })
      return
    }
    await cargar()
    void copiar(urlInvitacionPortal(data.token))
  }

  return (
    <div style={{ background: 'var(--at-accent-tint-2)', border: '1.5px solid var(--at-accent-soft-2)', borderRadius: '14px', padding: '16px', marginBottom: '22px' }}>
      <div style={{ fontWeight: 700, fontSize: '13.5px', color: 'var(--at-accent-dark)', marginBottom: '8px' }}>🔗 Enlace del portal del residente</div>

      {cargando ? (
        <span style={{ fontSize: '13px', color: 'var(--at-ink-3)' }}>Cargando…</span>
      ) : url ? (
        <div style={{ display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap' }}>
          <code style={{ flex: 1, minWidth: 0, background: 'var(--at-surface)', border: '1px solid var(--at-accent-soft-2)', borderRadius: '7px', padding: '7px 10px', fontSize: '12px', color: '#4c1d95', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
            {url}
          </code>
          <button type="button" onClick={() => void copiar(url)} style={btnPrimario}>📋 Copiar</button>
          <button type="button" onClick={() => void generar()} disabled={generando} style={btnSecundario}>
            {generando ? 'Generando…' : '🔄 Regenerar'}
          </button>
        </div>
      ) : (
        <div style={{ display: 'flex', gap: '10px', alignItems: 'center', flexWrap: 'wrap' }}>
          <span style={{ fontSize: '13px', color: 'var(--at-ink-2)' }}>
            {!inv && 'Sin enlace activo.'}
            {inv && estado === 'usada' && <>✅ Usado{inv.used_nombre ? <> por <strong>{inv.used_nombre}</strong></> : null}{inv.used_at ? ` el ${fecha(inv.used_at)}` : ''}. El propietario ya tiene su cuenta.</>}
            {inv && estado === 'vencida' && <>⌛ El último enlace venció el {fecha(inv.expires_at)} sin usarse.</>}
            {inv && estado === 'revocada' && 'El último enlace fue anulado.'}
          </span>
          <button type="button" onClick={() => void generar()} disabled={generando} style={btnPrimario}>
            {generando ? 'Generando…' : inv ? 'Generar enlace nuevo' : 'Generar enlace'}
          </button>
        </div>
      )}

      <p style={{ margin: '8px 0 0', fontSize: '11.5px', color: 'var(--at-accent-hover)', opacity: 0.85 }}>
        {url && inv
          ? <>Enlace de un solo uso · vence el {fecha(inv.expires_at)}. Compártelo con el propietario: al abrirlo actualiza sus datos y crea su cuenta del portal.</>
          : <>Enlace de un solo uso, válido 7 días. Al abrirlo, el propietario actualiza sus datos y crea su cuenta del portal.</>}
      </p>
    </div>
  )
}
