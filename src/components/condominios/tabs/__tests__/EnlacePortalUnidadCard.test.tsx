import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { render, screen, fireEvent, cleanup, waitFor } from '@testing-library/react'

const m = vi.hoisted(() => ({
  fetch: vi.fn(),
  generar: vi.fn(),
  confirm: vi.fn(async () => ({ isConfirmed: true })),
  notify: vi.fn(),
}))
vi.mock('../../../../domain/portal/invitacionUnidad', async (orig) => ({
  ...(await orig<typeof import('../../../../domain/portal/invitacionUnidad')>()),
  fetchInvitacionPortalUnidad: m.fetch,
  generarInvitacionPortalUnidad: m.generar,
}))
vi.mock('../../../shared/Dialog', () => ({ confirm: m.confirm, notify: m.notify }))
vi.mock('../../../../lib/supabase', () => ({ supabase: {}, db: {} }))

const { EnlacePortalUnidadCard } = await import('../EnlacePortalUnidadCard')

const TOKEN = 'cd'.repeat(32)
const enDias = (d: number) => new Date(Date.now() + d * 86_400_000).toISOString()
function inv(over: Record<string, unknown> = {}) {
  return { id: 'i1', unidad_id: 'u1', token: TOKEN, estado: 'pendiente', expires_at: enDias(7), created_at: enDias(0), used_at: null, used_nombre: null, ...over }
}

const writeText = vi.fn(async () => {})
beforeEach(() => {
  Object.values(m).forEach(f => f.mockClear())
  m.confirm.mockResolvedValue({ isConfirmed: true })
  vi.stubGlobal('navigator', { clipboard: { writeText } })
  writeText.mockClear()
})
afterEach(() => { cleanup(); vi.unstubAllGlobals() })

describe('EnlacePortalUnidadCard', () => {
  it('pendiente: muestra el enlace /portal/<token>, lo copia y dice cuándo vence', async () => {
    m.fetch.mockResolvedValue({ data: inv(), error: null })
    render(<EnlacePortalUnidadCard unidadId="u1" />)
    expect(await screen.findByText(`${window.location.origin}/portal/${TOKEN}`)).toBeTruthy()
    expect(screen.getByText(/un solo uso · vence el/)).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: /Copiar/ }))
    await waitFor(() => expect(writeText).toHaveBeenCalledWith(`${window.location.origin}/portal/${TOKEN}`))
  })

  it('usado: dice por quién y ya no ofrece copiar', async () => {
    m.fetch.mockResolvedValue({ data: inv({ estado: 'usada', used_nombre: 'Adcare, S.A.', used_at: enDias(-1) }), error: null })
    render(<EnlacePortalUnidadCard unidadId="u1" />)
    expect(await screen.findByText('Adcare, S.A.')).toBeTruthy()
    expect(screen.queryByRole('button', { name: /Copiar/ })).toBeNull()
  })

  it('pendiente con fecha pasada se muestra como vencido', async () => {
    m.fetch.mockResolvedValue({ data: inv({ expires_at: enDias(-1) }), error: null })
    render(<EnlacePortalUnidadCard unidadId="u1" />)
    expect(await screen.findByText(/venció/)).toBeTruthy()
    expect(screen.queryByText(/\/portal\//)).toBeNull()
  })

  it('regenerar pide confirmación, emite, recarga y copia el nuevo', async () => {
    const nuevo = 'ef'.repeat(32)
    m.fetch.mockResolvedValueOnce({ data: inv(), error: null })
      .mockResolvedValueOnce({ data: inv({ token: nuevo }), error: null })
    m.generar.mockResolvedValue({ data: { token: nuevo, expires_at: enDias(7) }, error: null })
    render(<EnlacePortalUnidadCard unidadId="u1" />)
    fireEvent.click(await screen.findByRole('button', { name: /Regenerar/ }))
    await waitFor(() => expect(m.generar).toHaveBeenCalledWith('u1'))
    expect(m.confirm).toHaveBeenCalled()
    expect(await screen.findByText(`${window.location.origin}/portal/${nuevo}`)).toBeTruthy()
    await waitFor(() => expect(writeText).toHaveBeenCalledWith(`${window.location.origin}/portal/${nuevo}`))
  })

  it('si el servidor rechaza, avisa el error (antes se ignoraba)', async () => {
    m.fetch.mockResolvedValue({ data: null, error: null })
    m.generar.mockResolvedValue({ data: null, error: 'No autorizado para generar el enlace de esta unidad.' })
    render(<EnlacePortalUnidadCard unidadId="u1" />)
    fireEvent.click(await screen.findByRole('button', { name: 'Generar enlace' }))
    await waitFor(() => expect(m.notify).toHaveBeenCalledWith(expect.objectContaining({ variant: 'error' })))
    expect(m.confirm).not.toHaveBeenCalled()
  })
})
