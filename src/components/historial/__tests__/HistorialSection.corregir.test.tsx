// Corrección de una lectura capturada con error (migración 20261231000500):
// quién ve el botón, qué exige la ventana antes de enviar, qué viaja a la base
// y cómo queda a la vista el rastro de la corrección.
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { render, screen, cleanup, fireEvent, within, waitFor } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import type { ComponentProps } from 'react'
import type { Registro, Contador } from '../../../types'
import { formatDate } from '../../../lib/format'

const mocks = vi.hoisted(() => ({
  rpc: vi.fn(),
  correcciones: vi.fn(async (): Promise<{ data: unknown[]; error: unknown }> => ({ data: [], error: null })),
  notify: vi.fn(),
}))

vi.mock('../../../lib/supabase', () => ({
  supabase: {
    rpc: mocks.rpc,
    from: () => ({ select: () => ({ or: () => ({ order: mocks.correcciones }) }) }),
  },
}))
vi.mock('../../../domain/agua/mutations', () => ({
  cambiarEstadoRegistro: vi.fn(), deleteRegistro: vi.fn(),
}))
vi.mock('../../../domain/agua/queries', async importOriginal => ({
  ...(await importOriginal<Record<string, unknown>>()),
  fetchRegistroFoto: vi.fn(async () => null),
}))
vi.mock('../../shared/Dialog', () => ({ confirm: vi.fn(), notify: mocks.notify }))

import { HistorialSection, lecturaSiguiente } from '../HistorialSection'

const base = {
  cliente_id: 'cli-1', cliente_nombre: 'María López', contador_id: 'cont-1',
  tarifa_aplicada: 25, tarifa_exceso_aplicada: 0, canon_aplicado: 20,
  tipo_cobro: 'Consumo', estado: 'pendiente', mes: 'Octubre 2026',
}
const registro = {
  ...base, id: 'reg-1', fecha: '2026-10-14', created_at: '2026-10-14T15:00:00Z',
  lectura_anterior: 1100, lectura_actual: 1145, consumo: 45, monto_calculado: 1145,
} as unknown as Registro
const posterior = {
  ...base, id: 'reg-2', cliente_nombre: 'Marta Ruiz', fecha: '2026-11-14', created_at: '2026-11-14T15:00:00Z',
  lectura_anterior: 1145, lectura_actual: 1180, consumo: 35, monto_calculado: 895,
} as unknown as Registro
const pagada = { ...registro, id: 'reg-3', cliente_nombre: 'Juan Pérez', contador_id: 'cont-9', estado: 'pagado' } as unknown as Registro

const contadores = [{ id: 'cont-1', numero_serie: 'A-100' } as unknown as Contador]
const tituloDetalle = `María López — ${formatDate('2026-10-14')}`

type SectionProps = ComponentProps<typeof HistorialSection>

function renderSection(props: Partial<SectionProps> = {}) {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  const onRegistroCorregido = vi.fn()
  render(
    <QueryClientProvider client={qc}>
      <HistorialSection
        registros={[registro]} clientes={[]} contadores={contadores}
        userRole="operator" moneda="Q" canEdit canChangeStatus canDelete
        onEstadoUpdated={vi.fn()} canCorregir onRegistroCorregido={onRegistroCorregido}
        {...props}
      />
    </QueryClientProvider>,
  )
  return { onRegistroCorregido }
}

function abrirDetalle(nombre = 'María López', titulo = tituloDetalle) {
  fireEvent.click(screen.getByRole('button', { name: new RegExp(`Ver detalles de la lectura de ${nombre}`) }))
  return screen.getByRole('dialog', { name: titulo })
}

function abrirCorreccion() {
  fireEvent.click(within(abrirDetalle()).getByRole('button', { name: 'Corregir lectura' }))
  return screen.getByRole('dialog', { name: /Corregir lectura/ })
}

beforeEach(() => {
  mocks.rpc.mockReset()
  mocks.notify.mockClear()
  mocks.correcciones.mockReset()
  mocks.correcciones.mockResolvedValue({ data: [], error: null })
})
afterEach(cleanup)

describe('quién puede corregir', () => {
  it('sin el permiso no hay botón', () => {
    renderSection({ canCorregir: false })
    expect(within(abrirDetalle()).queryByRole('button', { name: 'Corregir lectura' })).toBeNull()
  })

  it('un rol de sólo lectura no lo ve aunque llegue el permiso', () => {
    renderSection({ userRole: 'viewer' })
    expect(within(abrirDetalle()).queryByRole('button', { name: 'Corregir lectura' })).toBeNull()
  })

  it('una lectura ya pagada no se corrige', () => {
    renderSection({ registros: [pagada] })
    const dialog = abrirDetalle('Juan Pérez', `Juan Pérez — ${formatDate('2026-10-14')}`)
    expect(within(dialog).queryByRole('button', { name: 'Corregir lectura' })).toBeNull()
  })
})

describe('ventana «Corregir lectura»', () => {
  it('no deja guardar sin valor válido y sin motivo', () => {
    renderSection()
    const dialog = abrirCorreccion()
    const guardar = within(dialog).getByRole('button', { name: 'Guardar corrección' }) as HTMLButtonElement
    expect(guardar.disabled).toBe(true)

    const valor = within(dialog).getByLabelText('Lectura correcta')
    const motivo = within(dialog).getByLabelText('Motivo de la corrección')

    fireEvent.change(valor, { target: { value: '1154' } })
    expect(within(dialog).getByTestId('consumo-previsto').textContent).toContain('54')
    expect(guardar.disabled).toBe(true) // falta el motivo

    fireEvent.change(motivo, { target: { value: 'corto' } })
    expect(guardar.disabled).toBe(true) // motivo de menos de 10 caracteres

    fireEvent.change(motivo, { target: { value: 'La imagen muestra 1154 y se digitó 1145' } })
    expect(guardar.disabled).toBe(false)

    // Menor que la lectura anterior.
    fireEvent.change(valor, { target: { value: '1000' } })
    expect(within(dialog).getByRole('alert').textContent).toContain('lectura anterior')
    expect(guardar.disabled).toBe(true)

    // El mismo valor que ya tiene.
    fireEvent.change(valor, { target: { value: '1145' } })
    expect(within(dialog).getByRole('alert').textContent).toContain('mismo valor')
    expect(guardar.disabled).toBe(true)
    expect(mocks.rpc).not.toHaveBeenCalled()
  })

  it('avisa de la lectura posterior y no deja pasarse de ella', () => {
    renderSection({ registros: [registro, posterior] })
    const dialog = abrirCorreccion()
    expect(within(dialog).getByTestId('aviso-siguiente').textContent).toContain('1,180')
    fireEvent.change(within(dialog).getByLabelText('Lectura correcta'), { target: { value: '1200' } })
    expect(within(dialog).getByRole('alert').textContent).toContain('lectura siguiente')
  })

  it('envía sólo el valor y el motivo, y refresca la lectura y la siguiente', async () => {
    mocks.rpc.mockResolvedValue({
      data: {
        correccion_id: 'cor-1',
        registro: { id: 'reg-1', lectura_actual: '1154', consumo: '54', monto_calculado: '1370.00' },
        siguiente: { id: 'reg-2', lectura_anterior: '1154', consumo: '26', monto_calculado: '670.00' },
      },
      error: null,
    })
    const { onRegistroCorregido } = renderSection({ registros: [registro, posterior] })
    const dialog = abrirCorreccion()
    fireEvent.change(within(dialog).getByLabelText('Lectura correcta'), { target: { value: '1154' } })
    fireEvent.change(within(dialog).getByLabelText('Motivo de la corrección'), { target: { value: '  La imagen muestra 1154 y se digitó 1145  ' } })
    fireEvent.click(within(dialog).getByRole('button', { name: 'Guardar corrección' }))

    await waitFor(() => expect(onRegistroCorregido).toHaveBeenCalledTimes(2))
    expect(mocks.rpc).toHaveBeenCalledWith('agua_lectura_corregir', {
      p_registro_id: 'reg-1', p_lectura_correcta: 1154, p_motivo: 'La imagen muestra 1154 y se digitó 1145',
    })
    // Los numeric llegan como texto: se entregan como número.
    expect(onRegistroCorregido).toHaveBeenNthCalledWith(1, { id: 'reg-1', lectura_actual: 1154, consumo: 54, monto_calculado: 1370 })
    expect(onRegistroCorregido).toHaveBeenNthCalledWith(2, { id: 'reg-2', lectura_anterior: 1154, consumo: 26, monto_calculado: 670 })
    expect(mocks.notify).toHaveBeenCalledWith(expect.objectContaining({ variant: 'success' }))
    // La ventana de corrección se cierra; el detalle sigue abierto.
    expect(screen.queryByRole('dialog', { name: /Corregir lectura/ })).toBeNull()
    expect(screen.getByRole('dialog', { name: tituloDetalle })).toBeTruthy()
  })

  it('si la base la rechaza muestra su mensaje y no cierra', async () => {
    mocks.rpc.mockResolvedValue({ data: null, error: { message: 'La lectura ya tiene una factura emitida: no se puede corregir.' } })
    const { onRegistroCorregido } = renderSection()
    const dialog = abrirCorreccion()
    fireEvent.change(within(dialog).getByLabelText('Lectura correcta'), { target: { value: '1154' } })
    fireEvent.change(within(dialog).getByLabelText('Motivo de la corrección'), { target: { value: 'La imagen muestra otro valor' } })
    fireEvent.click(within(dialog).getByRole('button', { name: 'Guardar corrección' }))

    await waitFor(() => expect(within(dialog).getByRole('alert').textContent).toContain('factura emitida'))
    expect(onRegistroCorregido).not.toHaveBeenCalled()
    expect(mocks.notify).not.toHaveBeenCalled()
  })
})

describe('rastro de la corrección en el detalle', () => {
  it('muestra antes → después, quién y el motivo', async () => {
    mocks.correcciones.mockResolvedValue({
      data: [{
        id: 'cor-1', registro_id: 'reg-1', motivo: 'La imagen muestra 1145 y se digitó 1415',
        lectura_antes: '1415', lectura_despues: '1145', consumo_antes: '315', consumo_despues: '45',
        monto_antes: '7895.00', monto_despues: '1145.00', siguiente_registro_id: null,
        corregido_por: 'u-9', corregido_por_nombre: 'Cora Supervisora', corregido_at: '2026-10-15T16:00:00Z',
      }],
      error: null,
    })
    renderSection()
    const dialog = abrirDetalle()
    const bloque = await within(dialog).findByTestId('correcciones-lectura')
    expect(bloque.textContent).toContain('1,415 → 1,145')
    expect(bloque.textContent).toContain('Cora Supervisora')
    expect(bloque.textContent).toContain('La imagen muestra 1145 y se digitó 1415')
  })

  it('sin correcciones (o sin la tabla) no aparece el bloque', async () => {
    mocks.correcciones.mockResolvedValue({ data: [], error: { message: 'relation does not exist' } })
    renderSection()
    const dialog = abrirDetalle()
    await waitFor(() => expect(mocks.correcciones).toHaveBeenCalled())
    expect(within(dialog).queryByTestId('correcciones-lectura')).toBeNull()
  })
})

describe('rastro en la lectura siguiente, recalculada por corregir la anterior', () => {
  it('dice que se recalculó, con su importe antes → después, quién y el motivo', async () => {
    mocks.correcciones.mockResolvedValue({
      data: [{
        id: 'cor-2', registro_id: 'reg-0', motivo: 'La imagen muestra 1109 y se digitó 1100',
        lectura_antes: '1100', lectura_despues: '1109', consumo_antes: '50', consumo_despues: '59',
        monto_antes: '1270.00', monto_despues: '1495.00', siguiente_registro_id: 'reg-1',
        siguiente_monto_antes: '1145.00', siguiente_monto_despues: '920.00',
        corregido_por: 'u-9', corregido_por_nombre: 'Cora Supervisora', corregido_at: '2026-10-20T16:00:00Z',
      }],
      error: null,
    })
    renderSection()
    const dialog = abrirDetalle()
    const bloque = await within(dialog).findByTestId('recalculos-lectura')
    expect(bloque.textContent).toContain('Recalculada porque se corrigió la lectura anterior')
    expect(bloque.textContent).toContain('Lectura anterior: 1,100 → 1,109')
    expect(bloque.textContent).toContain('1,145.00')
    expect(bloque.textContent).toContain('920.00')
    expect(bloque.textContent).toContain('Cora Supervisora')
    // No es una corrección de SU valor: ese bloque no aparece.
    expect(within(dialog).queryByTestId('correcciones-lectura')).toBeNull()
  })
})

describe('lecturas con decimales', () => {
  it('el modal muestra el valor guardado con sus decimales, no redondeado', () => {
    const conDecimales = { ...registro, lectura_actual: 1153.6 } as unknown as Registro
    renderSection({ registros: [conDecimales] })
    const modal = abrirCorreccion()
    expect(within(modal).getByTestId('lectura-registrada').textContent).toBe('1,153.6')
  })
  it('el detalle muestra el mismo valor que el modal, también con decimales', () => {
    const conDecimales = { ...registro, lectura_actual: 1153.6 } as unknown as Registro
    renderSection({ registros: [conDecimales] })
    const dialog = abrirDetalle()
    expect(dialog.textContent).toContain('1,153.6')
  })
})

describe('lecturaSiguiente', () => {
  it('con la misma fecha manda la secuencia, como en la base, no la hora de creación', () => {
    const cambio = { ...registro, id: 'reg-a', secuencia: 7, created_at: '2026-10-14T18:00:00Z' } as unknown as Registro
    const primeraDelNuevo = { ...registro, id: 'reg-b', secuencia: 8, created_at: '2026-10-14T09:00:00Z' } as unknown as Registro
    const otra = { ...posterior, id: 'reg-c', secuencia: 9 } as unknown as Registro
    expect(lecturaSiguiente(cambio, [otra, primeraDelNuevo, cambio])?.id).toBe('reg-b')
    expect(lecturaSiguiente(primeraDelNuevo, [otra, primeraDelNuevo, cambio])?.id).toBe('reg-c')
  })


  it('es la inmediata posterior del mismo contador', () => {
    const tercera = { ...posterior, id: 'reg-4', fecha: '2026-12-14' } as unknown as Registro
    const ajena = { ...posterior, id: 'reg-5', contador_id: 'cont-2', fecha: '2026-10-20' } as unknown as Registro
    expect(lecturaSiguiente(registro, [tercera, ajena, posterior, registro])?.id).toBe('reg-2')
    expect(lecturaSiguiente(tercera, [tercera, ajena, posterior, registro])).toBeNull()
  })
})
