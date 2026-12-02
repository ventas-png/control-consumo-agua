import { describe, it, expect, vi } from 'vitest'

vi.mock('../../../lib/supabase', () => ({ supabase: {}, db: {} }))
const { tokenDeRuta, estadoEfectivo } = await import('../invitacionUnidad')

describe('tokenDeRuta', () => {
  it('extrae el token de /portal/<token> (con o sin barra final) en minúsculas', () => {
    expect(tokenDeRuta('/portal/0ECE7F92c30b4345b8df93947f976464')).toBe('0ece7f92c30b4345b8df93947f976464')
    expect(tokenDeRuta('/portal/abc/')).toBe('abc')
  })
  it('cualquier otra ruta no es un enlace', () => {
    expect(tokenDeRuta('/portal/')).toBe('')
    expect(tokenDeRuta('/portal/a/b')).toBe('')
    expect(tokenDeRuta('/clientes')).toBe('')
    expect(tokenDeRuta('/portal/%E0%A4%A')).toBe('')
  })
})

describe('estadoEfectivo', () => {
  const ahora = Date.parse('2026-12-02T12:00:00Z')
  it('una pendiente con fecha pasada ya está vencida', () => {
    expect(estadoEfectivo({ estado: 'pendiente', expires_at: '2026-12-02T11:59:59Z' }, ahora)).toBe('vencida')
    expect(estadoEfectivo({ estado: 'pendiente', expires_at: '2026-12-09T12:00:00Z' }, ahora)).toBe('pendiente')
  })
  it('los demás estados no cambian', () => {
    expect(estadoEfectivo({ estado: 'usada', expires_at: '2020-01-01T00:00:00Z' }, ahora)).toBe('usada')
  })
})
