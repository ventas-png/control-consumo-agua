import { useCallback, useEffect, useState, type CSSProperties } from 'react'
import { notify } from '../shared/Dialog'
import {
  enviarInformePropietario,
  etiquetaPeriodo,
  fetchInformePropietarioConfig,
  fetchInformePropietarioEnvios,
  leerCorreos,
  saveInformePropietarioConfig,
  urlInformePropietario,
  MAX_CORREOS_EXTRA,
  type FrecuenciaInforme,
  type InformePropietarioEnvio,
} from '../../domain/empresa/informePropietario'

// ============================================================================
// InformePropietarioConfig — informe periódico de proyectos en PDF.
// ============================================================================
// El propietario elige cada cuánto recibe por correo el PDF con lo que pasó en
// cada proyecto (Agua, Condominios, Rentas y actividad del equipo) y a qué
// correos extra llega además del suyo. Nace APAGADO. El envío lo hace el cron
// diario (dispatch_informes_propietario → edge informe-proyectos); «Enviar
// ahora» genera el del último periodo cerrado sin esperar al cron.
//
// Sólo se monta para el propietario (la ruta /empresa es suya) y la base lo hace
// cumplir: RLS de informes_propietario_config y el 403 de la función de borde.

const OPCIONES: Array<{ valor: FrecuenciaInforme; label: string; hint: string }> = [
  { valor: 'apagado', label: 'Apagado', hint: 'No se envía ningún informe.' },
  { valor: 'semanal', label: 'Semanal', hint: 'Cada lunes llega el informe de la semana anterior (lunes a domingo).' },
  { valor: 'mensual', label: 'Mensual', hint: 'El día 1 llega el informe del mes anterior completo.' },
]

const ESTADO: Record<InformePropietarioEnvio['estado'], { label: string; color: string }> = {
  enviado: { label: 'Enviado', color: 'var(--at-success, #15803d)' },
  sin_correo: { label: 'Generado, sin enviar', color: 'var(--at-warning, #b45309)' },
  fallido: { label: 'Falló', color: 'var(--at-danger, #b91c1c)' },
}

interface Props {
  companyId: string
}

export function InformePropietarioConfig({ companyId }: Props) {
  const [frecuencia, setFrecuencia] = useState<FrecuenciaInforme>('apagado')
  const [correosTexto, setCorreosTexto] = useState('')
  const [envios, setEnvios] = useState<InformePropietarioEnvio[]>([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [enviando, setEnviando] = useState(false)
  const [abriendo, setAbriendo] = useState<string | null>(null)

  const cargarEnvios = useCallback(async () => {
    const { data } = await fetchInformePropietarioEnvios(companyId)
    setEnvios(data)
  }, [companyId])

  useEffect(() => {
    let cancelado = false
    setLoading(true)
    void Promise.all([fetchInformePropietarioConfig(companyId), fetchInformePropietarioEnvios(companyId)])
      .then(([cfg, lista]) => {
        if (cancelado) return
        if (cfg.error) notify({ variant: 'error', title: 'Error', text: `No se pudo leer la configuración del informe: ${cfg.error}` })
        setFrecuencia(cfg.data.frecuencia)
        setCorreosTexto(cfg.data.correos_extra.join('\n'))
        setEnvios(lista.data)
        setLoading(false)
      })
    return () => { cancelado = true }
  }, [companyId])

  /** Valida los correos; si algo está mal avisa y devuelve null. */
  function correosValidados(): string[] | null {
    const { correos, invalidos, sobran } = leerCorreos(correosTexto)
    if (invalidos.length > 0) {
      notify({ variant: 'warning', title: 'Correo inválido', text: `Revisa: ${invalidos.slice(0, 3).join(', ')}` })
      return null
    }
    if (sobran > 0) {
      notify({ variant: 'warning', title: 'Demasiados correos', text: `Se permiten hasta ${MAX_CORREOS_EXTRA} correos adicionales.` })
      return null
    }
    return correos
  }

  async function guardar(): Promise<boolean> {
    const correos = correosValidados()
    if (!correos) return false
    setSaving(true)
    const { error } = await saveInformePropietarioConfig(companyId, { frecuencia, correos_extra: correos })
    setSaving(false)
    if (error) {
      notify({ variant: 'error', title: 'No se pudo guardar', text: error })
      return false
    }
    setCorreosTexto(correos.join('\n'))
    notify({
      variant: 'success', title: 'Informe guardado', duration: 2500,
      text: frecuencia === 'apagado' ? 'El informe automático queda apagado.' : `Recibirás el informe ${frecuencia} en tu correo.`,
    })
    return true
  }

  async function enviarAhora() {
    // Se guarda primero: «enviar ahora» usa los correos extra GUARDADOS, no los que están a medio escribir.
    if (!(await guardar())) return
    setEnviando(true)
    const { data, error } = await enviarInformePropietario(frecuencia === 'semanal' ? 'semanal' : 'mensual')
    setEnviando(false)
    await cargarEnvios()
    if (error || !data) {
      notify({ variant: 'error', title: 'No se pudo generar el informe', text: error ?? 'Inténtalo de nuevo en unos minutos.' })
      return
    }
    if (data.estado === 'sin_correo') {
      notify({
        variant: 'warning', title: 'Informe generado, pero no se envió',
        text: 'No hay una cuenta de correo conectada para enviarlo. Puedes descargarlo aquí abajo y conectar Gmail en «Configuración de Correo».',
      })
      return
    }
    notify({ variant: 'success', title: 'Informe en camino', text: `Llegará en unos minutos a: ${data.destinatarios.join(', ')}` })
  }

  async function abrir(envio: InformePropietarioEnvio) {
    setAbriendo(envio.id)
    const { url, error } = await urlInformePropietario(envio.id)
    setAbriendo(null)
    if (error || !url) {
      notify({ variant: 'error', title: 'No se pudo abrir el informe', text: error ?? 'Inténtalo de nuevo.' })
      return
    }
    window.open(url, '_blank', 'noopener')
  }

  const ocupado = saving || enviando

  return (
    <div>
      <h2 style={{ fontSize: '22px', fontWeight: 700, marginBottom: '8px', color: 'var(--at-ink)' }}>
        Informe para el propietario
      </h2>
      <p style={{ fontSize: '13px', color: 'var(--at-ink-3)', margin: '0 0 20px', maxWidth: '640px' }}>
        Recibe por correo un PDF con lo que pasó en cada proyecto: lecturas y consumo de agua, lo facturado,
        lo cobrado y lo pendiente, el movimiento del condominio, las rentas y la actividad de tu equipo.
        Llega a tu correo de propietario; puedes sumar a socios o a tu contador.
      </p>

      {loading ? (
        <div style={{ fontSize: '13px', color: 'var(--at-ink-3)' }}>Cargando…</div>
      ) : (
        <>
          <fieldset style={{ border: 'none', padding: 0, margin: 0 }}>
            <legend style={leyendaStyle}>Frecuencia</legend>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              {OPCIONES.map(o => (
                <label
                  key={o.valor}
                  style={{
                    display: 'flex', alignItems: 'flex-start', gap: '10px', padding: '12px 14px', borderRadius: '10px', cursor: 'pointer',
                    background: 'var(--at-surface-2)',
                    border: `1.5px solid ${frecuencia === o.valor ? 'var(--at-cta)' : 'var(--at-line)'}`,
                  }}
                >
                  <input
                    type="radio" name="frecuencia-informe" value={o.valor}
                    checked={frecuencia === o.valor}
                    onChange={() => setFrecuencia(o.valor)}
                    style={{ width: 16, height: 16, marginTop: 2, flexShrink: 0 }}
                  />
                  <span>
                    <span style={{ display: 'block', fontSize: '14px', fontWeight: 700, color: 'var(--at-ink)' }}>{o.label}</span>
                    <span style={{ display: 'block', fontSize: '12px', color: 'var(--at-ink-3)' }}>{o.hint}</span>
                  </span>
                </label>
              ))}
            </div>
          </fieldset>

          <label style={{ display: 'block', marginTop: '18px' }}>
            <span style={leyendaStyle}>Correos adicionales (opcional)</span>
            <textarea
              value={correosTexto}
              onChange={ev => setCorreosTexto(ev.target.value)}
              rows={3}
              placeholder={'socio@ejemplo.com\ncontador@ejemplo.com'}
              aria-describedby="informe-correos-ayuda"
              style={{
                width: '100%', maxWidth: '480px', padding: '10px 12px', borderRadius: '8px', boxSizing: 'border-box',
                border: '1.5px solid var(--at-line)', fontSize: '16px', fontFamily: 'inherit',
                background: 'var(--at-surface)', color: 'var(--at-ink)', resize: 'vertical',
              }}
            />
            <span id="informe-correos-ayuda" style={{ display: 'block', fontSize: '12px', color: 'var(--at-ink-3)', marginTop: '4px' }}>
              Uno por línea o separados por comas. Hasta {MAX_CORREOS_EXTRA}. Tu correo de propietario siempre lo recibe.
            </span>
          </label>

          <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', marginTop: '16px' }}>
            <button
              onClick={() => void guardar()}
              disabled={ocupado}
              style={{
                padding: '11px 22px', borderRadius: '8px', border: 'none',
                background: ocupado ? 'var(--at-line-strong)' : 'linear-gradient(135deg, var(--at-cta), var(--at-cta-hover))',
                color: 'white', fontWeight: 700, fontSize: '14px', cursor: ocupado ? 'not-allowed' : 'pointer',
              }}
            >
              {saving ? 'Guardando…' : 'Guardar'}
            </button>
            <button
              onClick={() => void enviarAhora()}
              disabled={ocupado}
              title="Genera el informe del último periodo cerrado y lo envía ahora"
              style={{
                padding: '11px 22px', borderRadius: '8px', border: '1.5px solid var(--at-line-strong)',
                background: 'var(--at-surface)', color: 'var(--at-ink)', fontWeight: 700, fontSize: '14px',
                cursor: ocupado ? 'not-allowed' : 'pointer', opacity: ocupado ? 0.6 : 1,
              }}
            >
              {enviando ? 'Generando…' : `Enviar ahora el ${frecuencia === 'semanal' ? 'de la semana pasada' : 'del mes pasado'}`}
            </button>
          </div>

          <h3 style={{ ...leyendaStyle, marginTop: '26px' }}>Últimos informes</h3>
          {envios.length === 0 ? (
            <p style={{ fontSize: '13px', color: 'var(--at-ink-3)', margin: 0 }}>
              Todavía no se ha generado ninguno. Elige una frecuencia y guarda, o usa «Enviar ahora».
            </p>
          ) : (
            <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: '6px' }}>
              {envios.map(e => (
                <li
                  key={e.id}
                  style={{
                    display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap', padding: '10px 14px',
                    borderRadius: '10px', background: 'var(--at-surface-2)', border: '1px solid var(--at-line)',
                  }}
                >
                  <span style={{ flex: '1 1 220px', minWidth: 0 }}>
                    <span style={{ display: 'block', fontSize: '13px', fontWeight: 700, color: 'var(--at-ink)' }}>
                      {e.periodo_tipo === 'mensual' ? 'Mensual' : 'Semanal'} · {etiquetaPeriodo(e)}
                    </span>
                    <span style={{ display: 'block', fontSize: '12px', color: 'var(--at-ink-3)', overflowWrap: 'anywhere' }}>
                      {new Date(e.created_at).toLocaleDateString('es-GT', { day: 'numeric', month: 'short', year: 'numeric' })}
                      {' · '}{e.origen === 'programado' ? 'automático' : 'pedido a mano'}
                      {e.estado === 'enviado' && e.destinatarios.length > 0 ? ` · a ${e.destinatarios.join(', ')}` : ''}
                      {e.estado !== 'enviado' && e.error ? ` · ${e.error}` : ''}
                    </span>
                  </span>
                  <span style={{ fontSize: '12px', fontWeight: 700, color: ESTADO[e.estado].color }}>{ESTADO[e.estado].label}</span>
                  {e.archivo_path && (
                    <button
                      onClick={() => void abrir(e)}
                      disabled={abriendo === e.id}
                      style={{
                        padding: '7px 14px', borderRadius: '8px', border: '1.5px solid var(--at-line-strong)',
                        background: 'var(--at-surface)', color: 'var(--at-ink)', fontWeight: 600, fontSize: '13px', cursor: 'pointer',
                      }}
                    >
                      {abriendo === e.id ? 'Abriendo…' : 'Ver PDF'}
                    </button>
                  )}
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </div>
  )
}

const leyendaStyle: CSSProperties = {
  display: 'block', fontSize: '11px', fontWeight: 600, color: 'var(--at-ink-3)',
  textTransform: 'uppercase', letterSpacing: '0.04em', margin: '0 0 8px', padding: 0,
}
