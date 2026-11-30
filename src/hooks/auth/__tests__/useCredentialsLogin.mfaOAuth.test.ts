// Segundo factor para quien entra SIN contraseña (Google / Apple): el desafío
// TOTP que plantea useOAuthSession usa el mismo estado y la misma verificación
// que el login con contraseña.
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { renderHook, act } from '@testing-library/react'
import type { UserSession } from '../../../types'

const m = vi.hoisted(() => ({
  listFactors: vi.fn(),
  challenge: vi.fn(),
  verify: vi.fn(),
  getSession: vi.fn(),
  signOut: vi.fn(),
  storeSession: vi.fn(),
  buildSession: vi.fn(),
}))

vi.mock('../../../lib/supabase', () => ({
  supabase: {
    auth: {
      getSession: m.getSession,
      signOut: m.signOut,
      mfa: { listFactors: m.listFactors, challenge: m.challenge, verify: m.verify },
    },
  },
}))
vi.mock('../../../lib/security', () => ({ logSecurityEvent: vi.fn(async () => undefined) }))
vi.mock('../../../lib/slo', () => ({ measureSLO: (_: string, f: () => unknown) => f(), reportSLOError: vi.fn() }))
vi.mock('../../../lib/authSession', () => ({ storeSession: m.storeSession }))
vi.mock('../../../domain/auth/session', () => ({ buildSessionFromSupabase: m.buildSession }))

import { useCredentialsLogin } from '../useCredentialsLogin'

const SESION = { user_id: 'u1', email: 'ana@example.com' } as unknown as UserSession
const USUARIO = { id: 'u1', email: 'ana@example.com' }
const FACTOR = { id: 'f1', factor_type: 'totp', status: 'verified' }

beforeEach(() => {
  sessionStorage.clear()
  m.listFactors.mockReset().mockResolvedValue({ data: { totp: [FACTOR], all: [FACTOR] }, error: null })
  m.challenge.mockReset().mockResolvedValue({ data: { id: 'c1' }, error: null })
  m.verify.mockReset().mockResolvedValue({ error: null })
  m.getSession.mockReset().mockResolvedValue({ data: { session: { user: USUARIO, expires_at: 1 } } })
  m.signOut.mockReset().mockResolvedValue({ error: null })
  m.storeSession.mockReset()
  m.buildSession.mockReset().mockResolvedValue(SESION)
})

describe('useCredentialsLogin — startMfaChallenge (Google / Apple)', () => {
  it('plantea el desafío con el factor TOTP verificado y lo deja en mfaChallenge', async () => {
    const { result } = renderHook(() => useCredentialsLogin(vi.fn()))
    let planteado = false
    await act(async () => {
      planteado = await result.current.startMfaChallenge(USUARIO)
    })
    expect(planteado).toBe(true)
    expect(m.challenge).toHaveBeenCalledWith({ factorId: 'f1' })
    expect(result.current.mfaChallenge).toEqual({ factorId: 'f1', challengeId: 'c1', email: 'ana@example.com' })
  })

  it('con el código correcto arma la sesión de la app, igual que con contraseña', async () => {
    const setCurrentUser = vi.fn()
    const { result } = renderHook(() => useCredentialsLogin(setCurrentUser))
    await act(async () => {
      await result.current.startMfaChallenge(USUARIO)
    })
    let error: string | null = 'pendiente'
    await act(async () => {
      error = await result.current.verifyMfaChallenge('123456')
    })
    expect(error).toBeNull()
    expect(m.verify).toHaveBeenCalledWith({ factorId: 'f1', challengeId: 'c1', code: '123456' })
    expect(m.storeSession).toHaveBeenCalledWith(SESION)
    expect(setCurrentUser).toHaveBeenCalledWith(SESION)
    expect(result.current.mfaChallenge).toBeNull()
  })

  it('un código incorrecto no arma la sesión', async () => {
    m.verify.mockResolvedValue({ error: { message: 'Invalid TOTP code entered' } })
    const setCurrentUser = vi.fn()
    const { result } = renderHook(() => useCredentialsLogin(setCurrentUser))
    await act(async () => {
      await result.current.startMfaChallenge(USUARIO)
    })
    let error: string | null = null
    await act(async () => {
      error = await result.current.verifyMfaChallenge('000000')
    })
    expect(error).toBeTruthy()
    expect(setCurrentUser).not.toHaveBeenCalled()
    expect(result.current.mfaChallenge).not.toBeNull()
  })

  it('no crea un segundo desafío si el evento de inicio de sesión se repite', async () => {
    const { result } = renderHook(() => useCredentialsLogin(vi.fn()))
    await act(async () => {
      await Promise.all([result.current.startMfaChallenge(USUARIO), result.current.startMfaChallenge(USUARIO)])
      await result.current.startMfaChallenge(USUARIO)
    })
    expect(m.challenge).toHaveBeenCalledTimes(1)
  })

  it('devuelve false si no hay factor verificado o el desafío falla, y permite reintentar', async () => {
    const { result } = renderHook(() => useCredentialsLogin(vi.fn()))
    m.listFactors.mockResolvedValueOnce({ data: { totp: [], all: [] }, error: null })
    let r = true
    await act(async () => {
      r = await result.current.startMfaChallenge(USUARIO)
    })
    expect(r).toBe(false)

    m.challenge.mockResolvedValueOnce({ data: null, error: { message: 'boom' } })
    await act(async () => {
      r = await result.current.startMfaChallenge(USUARIO)
    })
    expect(r).toBe(false)
    expect(result.current.mfaChallenge).toBeNull()

    await act(async () => {
      r = await result.current.startMfaChallenge(USUARIO)
    })
    expect(r).toBe(true)
  })

  it('cancelar cierra la sesión a medias y permite plantear otro desafío después', async () => {
    const { result } = renderHook(() => useCredentialsLogin(vi.fn()))
    await act(async () => {
      await result.current.startMfaChallenge(USUARIO)
    })
    await act(async () => {
      await result.current.cancelMfaChallenge()
    })
    expect(m.signOut).toHaveBeenCalled()
    expect(result.current.mfaChallenge).toBeNull()
    await act(async () => {
      await result.current.startMfaChallenge(USUARIO)
    })
    expect(m.challenge).toHaveBeenCalledTimes(2)
  })
})
