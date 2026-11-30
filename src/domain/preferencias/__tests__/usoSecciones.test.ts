// Sincronización del historial de uso con la cuenta (user_preferences).
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { claveUsoCondominios, leerUso, registrarUso } from '../../../lib/usoSecciones'

const h = vi.hoisted(() => ({
  remoto: { data: null as unknown, error: null as unknown },
  upsert: vi.fn(async (_fila: { user_id: string; uso_secciones: Record<string, { p: number; t: number }> }) => ({ error: null })),
}))

vi.mock('../../../lib/supabase', () => ({
  supabase: {
    from: () => ({
      select: () => ({ eq: () => ({ maybeSingle: async () => h.remoto }) }),
      upsert: h.upsert,
    }),
  },
}))

const { sincronizarUsoCondominios } = await import('../usoSecciones')
const clave = claveUsoCondominios('u1')

beforeEach(() => {
  window.localStorage.clear()
  h.upsert.mockClear()
  h.remoto = { data: null, error: null }
})

describe('sincronizarUsoCondominios', () => {
  it('trae a este dispositivo lo usado en otro y sube lo local', async () => {
    const t = Date.now()
    registrarUso(clave, 'visitantes', t)
    h.remoto = { data: { uso_secciones: { paqueteria: { p: 5, t } } }, error: null }

    const fusion = await sincronizarUsoCondominios('u1')

    expect(Object.keys(fusion ?? {}).sort()).toEqual(['paqueteria', 'visitantes'])
    expect(leerUso(clave).paqueteria.p).toBe(5)
    expect(h.upsert).toHaveBeenCalledTimes(1)
    expect(h.upsert.mock.calls[0][0].user_id).toBe('u1')
    expect(Object.keys(h.upsert.mock.calls[0][0].uso_secciones).sort()).toEqual(['paqueteria', 'visitantes'])
  })

  it('no escribe si la cuenta ya está al día', async () => {
    registrarUso(clave, 'visitantes', Date.now())
    h.remoto = { data: { uso_secciones: leerUso(clave) }, error: null }
    await sincronizarUsoCondominios('u1')
    expect(h.upsert).not.toHaveBeenCalled()
  })

  it('si la consulta falla conserva lo local y no escribe', async () => {
    registrarUso(clave, 'visitantes')
    h.remoto = { data: null, error: { message: 'column does not exist' } }
    expect(await sincronizarUsoCondominios('u1')).toBeNull()
    expect(leerUso(clave).visitantes.p).toBe(1)
    expect(h.upsert).not.toHaveBeenCalled()
  })
})
