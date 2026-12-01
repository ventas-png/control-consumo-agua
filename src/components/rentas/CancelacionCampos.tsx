import type { TipoCancelacionRenta } from '../../types'
import {
  TIPOS_CANCELACION, TIPO_CANCELACION_AYUDA, TIPO_CANCELACION_LABEL, datosDeCancelacion,
} from '../../domain/rentas/finanzas'
import { formatCurrency } from '../../lib/format'
import { campo, etiqueta, tenue } from './ui'

/** Lo que el operario escribe; se convierte con `datosDeCancelacion`. */
export interface FormCancelacion {
  tipo: TipoCancelacionRenta | ''
  ingreso: string
  devuelto: string
}

export const formCancelacionVacio = (): FormCancelacion => ({ tipo: '', ingreso: '', devuelto: '' })

interface Props {
  valor: FormCancelacion
  onChange: (v: FormCancelacion) => void
  /** Lo que se le cobró a la reserva (del desglose o su total); null si no se conoce. */
  totalCobrado: number | null
  moneda: string
  /** Prefijo de los id de los campos. */
  idPrefijo: string
}

/**
 * Qué pasó con el dinero al cancelar: penalización (queda algo a favor),
 * devolución parcial (por cuánto) o devolución total (no se acredita nada).
 * Lo que queda a favor es el «ingreso por cancelación» de Finanzas.
 */
export function CancelacionCampos({ valor, onChange, totalCobrado, moneda, idPrefijo }: Props) {
  const set = (cambio: Partial<FormCancelacion>) => onChange({ ...valor, ...cambio })
  const resultado = valor.tipo ? datosDeCancelacion(valor.tipo, valor, totalCobrado) : null
  const pideIngreso = valor.tipo === 'penalizacion' || (valor.tipo === 'reembolso_parcial' && totalCobrado === null)

  return (
    <fieldset style={{ border: '1px solid var(--at-line)', borderRadius: '10px', padding: '0.75rem 0.9rem', margin: 0 }}>
      <legend style={{ fontWeight: 600, fontSize: '14px', padding: '0 0.35rem' }}>¿Qué pasó con el dinero de la reserva?</legend>
      {totalCobrado !== null && (
        <p style={{ ...tenue, margin: '0 0 0.6rem' }}>Se le cobró {formatCurrency(totalCobrado, moneda)} a esta reserva.</p>
      )}
      <div role="radiogroup" aria-label="Resultado de la cancelación" style={{ display: 'grid', gap: '0.45rem' }}>
        {TIPOS_CANCELACION.map(t => (
          <label key={t} style={{ display: 'flex', gap: '0.5rem', alignItems: 'flex-start', cursor: 'pointer' }}>
            <input type="radio" name={`${idPrefijo}-tipo`} value={t} checked={valor.tipo === t}
              onChange={() => set({ tipo: t })} style={{ marginTop: '0.2rem' }} />
            <span>
              <span style={{ fontWeight: 600 }}>{TIPO_CANCELACION_LABEL[t]}</span>
              <span style={{ ...tenue, display: 'block' }}>{TIPO_CANCELACION_AYUDA[t]}</span>
            </span>
          </label>
        ))}
      </div>
      {(valor.tipo === 'reembolso_parcial' || pideIngreso) && (
        <div style={{ display: 'grid', gap: '0.6rem', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 200px), 1fr))', marginTop: '0.75rem' }}>
          {valor.tipo === 'reembolso_parcial' && (
            <div>
              <label htmlFor={`${idPrefijo}-devuelto`} style={etiqueta}>Monto devuelto al huésped ({moneda})</label>
              <input id={`${idPrefijo}-devuelto`} type="text" inputMode="decimal" value={valor.devuelto}
                onChange={e => set({ devuelto: e.target.value })} style={campo} />
            </div>
          )}
          {pideIngreso && (
            <div>
              <label htmlFor={`${idPrefijo}-ingreso`} style={etiqueta}>Monto que queda a favor ({moneda})</label>
              <input id={`${idPrefijo}-ingreso`} type="text" inputMode="decimal" value={valor.ingreso}
                onChange={e => set({ ingreso: e.target.value })} style={campo} />
            </div>
          )}
        </div>
      )}
      {resultado?.ok && (
        <p role="status" style={{ margin: '0.6rem 0 0', fontSize: '13px' }}>
          {resultado.datos.ingreso > 0
            ? <>Se acreditan <strong>{formatCurrency(resultado.datos.ingreso, moneda)}</strong> como ingreso por cancelación.</>
            : <>No se acredita nada por esta reserva.</>}
        </p>
      )}
    </fieldset>
  )
}
