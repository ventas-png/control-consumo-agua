// Corrección de una lectura capturada con error (migración 20261231000500).
//
// La persona compara la foto del medidor con lo que se digitó, escribe el valor
// correcto y POR QUÉ lo cambia. El consumo que se ve aquí es una vista previa:
// el consumo y el importe definitivos los recalcula el servidor, que además
// recalcula la lectura siguiente del contador si la hay.
import { useState } from 'react'
import type { Registro } from '../../types'
import { corregirLectura, formatLectura, MOTIVO_CORRECCION_MIN, type ResultadoCorreccion } from '../../domain/agua/correcciones'
import { EditModal } from '../shared/EditModal'
import { Button } from '../shared/Button'
import { PhotoLightbox } from '../shared'
import { notify } from '../shared/Dialog'
import { formatDate, formatNumber } from '../../lib/format'

interface Props {
  registro: Registro
  numeroContador: string | null
  /** La lectura posterior del mismo contador, si existe: se le avisa que cambia. */
  siguiente: Registro | null
  onClose: () => void
  onCorregida: (resultado: ResultadoCorreccion) => void
}

const campo: React.CSSProperties = {
  width: '100%', padding: 12, border: '2px solid var(--at-line)', borderRadius: 10, fontSize: 15,
  boxSizing: 'border-box', fontFamily: 'inherit', background: 'var(--at-surface)', color: 'var(--at-ink)',
}
const etiqueta: React.CSSProperties = { display: 'block', fontWeight: 600, marginBottom: 6, fontSize: 14 }
const ayuda: React.CSSProperties = { margin: '6px 0 0', fontSize: 12.5, color: 'var(--at-ink-3)', lineHeight: 1.45 }

export function CorregirLecturaModal({ registro, numeroContador, siguiente, onClose, onCorregida }: Props) {
  const [valor, setValor] = useState('')
  const [motivo, setMotivo] = useState('')
  const [guardando, setGuardando] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [verFoto, setVerFoto] = useState(false)

  const nueva = valor.trim() === '' ? NaN : Number(valor)
  const anterior = Number(registro.lectura_anterior ?? 0)
  const esReset = registro.es_reset === true
  const motivoLimpio = motivo.trim()

  // Las mismas reglas que el servidor, para avisar antes de enviar. El servidor
  // las vuelve a aplicar: aquí sólo se ahorra un viaje.
  let aviso: string | null = null
  if (!Number.isNaN(nueva)) {
    if (nueva < 0) aviso = 'La lectura no puede ser negativa.'
    else if (nueva === Number(registro.lectura_actual)) aviso = 'Es el mismo valor que ya tiene la lectura.'
    else if (!esReset && nueva < anterior) aviso = `No puede ser menor que la lectura anterior (${formatLectura(anterior)}).`
    else if (siguiente && !siguiente.es_reset && nueva > Number(siguiente.lectura_actual)) {
      aviso = `No puede ser mayor que la lectura siguiente de este contador (${formatLectura(siguiente.lectura_actual)} del ${formatDate(siguiente.fecha)}).`
    }
  }
  const consumoNuevo = Number.isNaN(nueva) || aviso
    ? null
    : esReset
      ? (Number(registro.lectura_final_retirada ?? 0) - anterior) + nueva
      : nueva - anterior
  const listo = !Number.isNaN(nueva) && !aviso && motivoLimpio.length >= MOTIVO_CORRECCION_MIN

  async function guardar() {
    if (!listo || guardando) return
    setGuardando(true)
    setError(null)
    const { data, error: err } = await corregirLectura(registro.id, nueva, motivoLimpio)
    setGuardando(false)
    if (err || !data) {
      setError(err ?? 'No se pudo corregir la lectura.')
      return
    }
    notify({ variant: 'success', title: 'Lectura corregida', text: `${formatLectura(registro.lectura_actual)} → ${formatLectura(nueva)}. Quedó registrado con su motivo.` })
    onCorregida(data)
  }

  return (
    <>
      <EditModal
        title="✏️ Corregir lectura"
        subtitle={`${registro.cliente_nombre ?? 'Lectura'} · ${formatDate(registro.fecha)}${numeroContador ? ` · Contador ${numeroContador}` : ''}`}
        maxWidth="520px"
        fullScreenOnMobile
        closeOnBackdropClick={!guardando}
        closeOnEscape={!guardando && !verFoto}
        onClose={() => { if (!guardando) onClose() }}
        footer={<>
          <Button variant="secondary" onClick={onClose} disabled={guardando}>Cancelar</Button>
          <Button onClick={guardar} disabled={!listo} loading={guardando} loadingText="Guardando…">Guardar corrección</Button>
        </>}
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'center', justifyContent: 'space-between', background: 'var(--at-surface-2)', borderRadius: 10, padding: '10px 12px' }}>
            <div style={{ fontSize: 13.5, lineHeight: 1.5 }}>
              <div>Lectura anterior: <strong>{formatLectura(anterior)}</strong></div>
              <div>Lectura registrada: <strong data-testid="lectura-registrada">{formatLectura(registro.lectura_actual)}</strong> · consumo {formatNumber(registro.consumo)} m³</div>
            </div>
            <Button variant="secondary" onClick={() => setVerFoto(true)} aria-label="Ver imagen de la lectura">🖼️ Ver imagen</Button>
          </div>

          <div>
            <label htmlFor="corregir-lectura-valor" style={etiqueta}>Lectura correcta</label>
            <input
              id="corregir-lectura-valor"
              type="number"
              inputMode="decimal"
              min={0}
              step="any"
              value={valor}
              onChange={e => setValor(e.target.value)}
              placeholder="El valor que muestra el medidor en la imagen"
              style={campo}
              autoFocus
            />
            {aviso
              ? <p role="alert" style={{ ...ayuda, color: 'var(--at-danger-strong)' }}>{aviso}</p>
              : consumoNuevo !== null && (
                <p style={ayuda} data-testid="consumo-previsto">
                  Consumo: <strong>{formatNumber(consumoNuevo)} m³</strong> (antes {formatNumber(registro.consumo)} m³). El importe se recalcula al guardar.
                </p>
              )}
          </div>

          <div>
            <label htmlFor="corregir-lectura-motivo" style={etiqueta}>Motivo de la corrección</label>
            <textarea
              id="corregir-lectura-motivo"
              value={motivo}
              onChange={e => setMotivo(e.target.value)}
              rows={3}
              maxLength={500}
              placeholder="Ej.: la imagen del medidor muestra 1154 y se digitó 1145"
              style={{ ...campo, resize: 'vertical' }}
            />
            <p style={ayuda}>
              Obligatorio (mínimo {MOTIVO_CORRECCION_MIN} caracteres). Queda guardado junto con su usuario, la fecha y el valor anterior.
            </p>
          </div>

          {siguiente && (
            <p style={{ ...ayuda, margin: 0, background: 'var(--at-warning-tint)', color: 'var(--at-warning-strong)', borderRadius: 8, padding: '8px 10px' }} data-testid="aviso-siguiente">
              Este contador tiene una lectura posterior ({formatLectura(siguiente.lectura_actual)} del {formatDate(siguiente.fecha)}). Su consumo e importe también se recalculan con el valor corregido.
            </p>
          )}

          {error && (
            <p role="alert" style={{ margin: 0, background: 'var(--at-danger-tint)', color: 'var(--at-danger-strong)', borderRadius: 8, padding: '8px 10px', fontSize: 13.5 }}>
              {error}
            </p>
          )}
        </div>
      </EditModal>

      {verFoto && (
        <PhotoLightbox
          registroId={registro.id}
          label={`${registro.cliente_nombre ?? 'Lectura'} · ${formatDate(registro.fecha)}`}
          onClose={() => setVerFoto(false)}
        />
      )}
    </>
  )
}
