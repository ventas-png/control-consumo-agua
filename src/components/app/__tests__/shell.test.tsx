// Selector superior del portal del residente: Condominios, Agua y —con una
// unidad en renta corta cuyo estado puede ver— STR (20261231001900).
import { describe, it, expect, vi, afterEach } from 'vitest'
import { render, screen, cleanup, fireEvent } from '@testing-library/react'
import type { UserSession } from '../../../types'

vi.mock('../../../lib/supabase', () => ({ supabase: { from: () => ({}) }, db: { from: () => ({}) } }))
vi.mock('../lazySections', () => ({
  CondominiosClientPortal: () => <div>portal-condominios</div>,
  CustomerPortal: () => <div>portal-agua</div>,
  StrClientPortal: () => <div>portal-str</div>,
}))
vi.mock('../../shared/SessionContext', () => ({ useSession: () => ({}) }))
vi.mock('../../../hooks/usePresence', () => ({ usePresence: () => ({ others: [] }) }))

const { DualServicePortal } = await import('../shell')
const yo = { user_id: 'u', name: 'P', role: 'cliente' } as UserSession

afterEach(cleanup)

describe('DualServicePortal', () => {
  it('sin módulos explícitos es el selector de siempre: Condominios / Agua', () => {
    render(<DualServicePortal currentUser={yo} onLogout={() => {}} />)
    expect(screen.getAllByRole('tab').map(t => t.textContent)).toEqual(['🏢 Condominios', '💧 Agua'])
    expect(screen.getByText('portal-condominios')).toBeTruthy()
  })

  it('con STR agrega el botón y abre el estado mensual', () => {
    render(<DualServicePortal currentUser={yo} onLogout={() => {}} modulos={['condominios', 'str']} />)
    expect(screen.getAllByRole('tab').map(t => t.textContent)).toEqual(['🏢 Condominios', '🏨 STR'])
    fireEvent.click(screen.getByRole('tab', { name: '🏨 STR' }))
    expect(screen.getByText('portal-str')).toBeTruthy()
    expect(screen.getByRole('tab', { name: '🏨 STR' }).getAttribute('aria-selected')).toBe('true')
  })
})
