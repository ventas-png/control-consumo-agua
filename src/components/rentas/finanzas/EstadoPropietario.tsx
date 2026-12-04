import type { GastoRenta } from '../../../types'
import { CATEGORIA_GASTO_LABEL, CATEGORIAS_GASTO, MONEDA_DEFECTO, etiquetaComisionPct, type ResumenMes } from '../../../domain/rentas/finanzas'
import { formatCurrency } from '../../../lib/format'
import { tenue } from '../ui'

const num = { textAlign: 'right', fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap' } as const
const tarjeta = { border: '1px solid var(--at-line)', borderRadius: '10px', padding: '1rem', background: 'var(--at-surface)', minWidth: 0 } as const
const linea = { borderTop: '1px solid var(--at-line)', paddingTop: '0.5rem' } as const

interface Props {
  r: ResumenMes
  /** Gastos de la propiedad en el mes (se suman los del propietario en la moneda del resumen). */
  gastos: GastoRenta[]
  moneda: string
}

/**
 * El estado final del mes: ingresos − gastos a cargo del propietario. La
 * comisión de administración no se resta sola: entra aquí cuando se registra
 * como gasto (categoría «Comisión de administración»), como las limpiezas.
 */
export function EstadoPropietario({ r, gastos, moneda }: Props) {
  const $ = (n: number) => formatCurrency(n, moneda)
  const porCategoria = new Map<GastoRenta['categoria'], number>()
  for (const g of gastos) {
    if (g.a_cargo_de !== 'propietario' || (g.moneda ?? MONEDA_DEFECTO) !== moneda) continue
    porCategoria.set(g.categoria, (porCategoria.get(g.categoria) ?? 0) + g.monto)
  }
  const categorias = CATEGORIAS_GASTO.filter(c => porCategoria.has(c))

  return (
    <section style={tarjeta} aria-label="Estado del propietario">
      <h3 style={{ margin: '0 0 0.75rem', fontSize: '14px' }}>Estado del propietario</h3>
      <dl style={{ display: 'grid', gridTemplateColumns: '1fr auto', gap: '0.4rem 1rem', margin: 0, fontSize: '13px' }}>
        <dt>Ingresos del mes (acreditación)</dt><dd style={{ margin: 0, ...num }}>{$(r.acreditado)}</dd>
        {r.ingresoCancelaciones > 0 && <>
          <dt style={{ ...tenue, paddingLeft: '0.75rem' }}>incluye ingresos por cancelación</dt>
          <dd style={{ ...tenue, margin: 0, ...num }}>{$(r.ingresoCancelaciones)}</dd>
        </>}
        {r.adicionalesCobrados + r.reclamosCobrados > 0 && <>
          <dt style={{ ...tenue, paddingLeft: '0.75rem' }}>incluye adicionales y reclamos cobrados</dt>
          <dd style={{ ...tenue, margin: 0, ...num }}>{$(r.adicionalesCobrados + r.reclamosCobrados)}</dd>
        </>}
        <dt>− Gastos a su cargo</dt><dd style={{ margin: 0, ...num }}>{$(r.gastosPropietario)}</dd>
        {categorias.map(c => (
          <div key={c} style={{ display: 'contents' }}>
            <dt style={{ ...tenue, paddingLeft: '0.75rem' }}>{CATEGORIA_GASTO_LABEL[c]}{c === 'comision' ? etiquetaComisionPct(r.comisionPct) : ''}</dt>
            <dd style={{ ...tenue, margin: 0, ...num }}>{$(porCategoria.get(c) ?? 0)}</dd>
          </div>
        ))}
        <dt style={{ ...linea, fontWeight: 700 }}>Acreditación a recibir en cuenta</dt>
        <dd style={{ margin: 0, ...num, ...linea, fontWeight: 700 }}>{$(r.pagoPropietario)}</dd>
      </dl>
      {r.comisionPorRegistrar > 0 ? (
        <p role="note" style={{ margin: '0.75rem 0 0', padding: '0.5rem 0.75rem', borderRadius: '6px', background: 'var(--at-warning-tint)', color: 'var(--at-warning-strong)', fontSize: '13px' }}>
          Comisión de administración{etiquetaComisionPct(r.comisionPct)} por registrar: <strong>{$(r.comisionPorRegistrar)}</strong>,
          calculada sobre {$(r.baseComision)}. Regístrala en Gastos del mes con «Registrar comisión».
        </p>
      ) : (
        <p style={{ ...tenue, margin: '0.75rem 0 0' }}>
          {r.comisionRegistrada > 0
            ? `La comisión de administración (${$(r.comisionRegistrada)}) está registrada como gasto.`
            : r.comisionPct === 0
              ? 'Esta propiedad no tiene comisión: registra su contrato de administración en Contratos o un % en Propiedades.'
              : 'Sin comisión este mes.'}
        </p>
      )}
      {r.gastosAdministradora > 0 && (
        <p style={{ ...tenue, margin: '0.5rem 0 0' }}>
          La administradora absorbe {$(r.gastosAdministradora)} en gastos: no se descuentan al propietario.
        </p>
      )}
    </section>
  )
}
