// Restauración de la sesión a partir del token guardado: al arrancar sin
// conexión (app nativa o web instalada, donde el token persiste pero la sesión
// de la app no) se rehace al volver la señal, con reintentos y sin errores que
// el usuario no provocó; no pisa un login que terminó antes; y con un segundo
// factor pendiente no se abre la app: con contraseña lo resuelve el login del
// formulario; con Google/Apple se pide aquí el código.
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { renderHook, act } from '@testing-library/react'
import type { UserSession } from '../../../types'

const m = vi.hoisted(() => ({
  getSession: vi.fn(),
  signOut: vi.fn(),
  aal: vi.fn(),
  guardada: null as unknown,
  alCambiarAuth: null as null | ((evento: string, sesion: unknown) => unknown),
  storeSession: vi.fn(),
  buildSession: vi.fn(),
  perfilExiste: vi.fn(),
}))

vi.mock('../../../lib/supabase', () => ({
  supabase: {
    auth: {
      getSession: m.getSession,
      onAuthStateChange: (cb: (evento: string, sesion: unknown) => unknown) => {
        m.alCambiarAuth = cb
        return { data: { subscription: { unsubscribe: () => undefined } } }
      },
      getUser: vi.fn(),
      signOut: m.signOut,
      mfa: { getAuthenticatorAssuranceLevel: m.aal },
    },
  },
  getOAuthCallbackError: () => null,
}))
vi.mock('../../../lib/security', () => ({ logSecurityEvent: vi.fn(async () => undefined) }))
vi.mock('../../../lib/authSession', () => ({
  getStoredSession: () => m.guardada,
  storeSession: m.storeSession,
}))
vi.mock('../../../domain/auth/session', () => ({
  buildSessionFromSupabase: m.buildSession,
  refreshSessionFromSupabase: vi.fn(),
  appUserProfileExists: m.perfilExiste,
}))
vi.mock('../../../domain/auth/oauthCallbackError', () => ({ describeOAuthCallbackError: (e: unknown) => String(e) }))

import { useOAuthSession } from '../useOAuthSession'

const SESION = { user_id: 'u1', email: 'ana@example.com' } as unknown as UserSession
/** Access token (JWT sin firma válida) cuyo claim `amr` dice con qué método se entró. */
const jwt = (metodo: string) =>
  `x.${btoa(JSON.stringify({ amr: [{ method: metodo, timestamp: 1 }] })).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')}.x`
/** `provider` es con qué se CREÓ la cuenta; `metodo`, con qué se entró esta vez. */
const tokenDe = (provider: string, metodo = provider === 'email' ? 'password' : 'oauth') => ({
  data: {
    session: {
      user: { id: 'u1', email: 'ana@example.com', app_metadata: { provider } },
      expires_at: 1,
      access_token: jwt(metodo),
    },
  },
})
const AAL1_SIN_TOTP = { data: { currentLevel: 'aal1', nextLevel: 'aal1' }, error: null }
const AAL1_DEBE_TOTP = { data: { currentLevel: 'aal1', nextLevel: 'aal2' }, error: null }

function ponerConexion(hay: boolean) {
  Object.defineProperty(window.navigator, 'onLine', { configurable: true, get: () => hay })
}

/** Deja correr las promesas encadenadas del hook (getSession → perfil → sesión). */
async function asentar() {
  await act(async () => {
    await vi.advanceTimersByTimeAsync(0)
  })
}

async function vuelveLaConexion() {
  ponerConexion(true)
  await act(async () => {
    window.dispatchEvent(new Event('online'))
    await vi.advanceTimersByTimeAsync(0)
  })
}

beforeEach(() => {
  vi.useFakeTimers()
  localStorage.clear()
  m.guardada = null
  m.getSession.mockReset().mockResolvedValue(tokenDe('email'))
  m.aal.mockReset().mockResolvedValue(AAL1_SIN_TOTP)
  m.signOut.mockReset().mockResolvedValue({ error: null })
  m.storeSession.mockReset()
  m.buildSession.mockReset().mockResolvedValue(SESION)
  m.perfilExiste.mockReset().mockResolvedValue(true)
  ponerConexion(true)
})

afterEach(() => {
  vi.useRealTimers()
  ponerConexion(true)
})

describe('useOAuthSession — arranque sin conexión', () => {
  it('no consulta la sesión mientras no hay señal y la restaura al volver', async () => {
    ponerConexion(false)
    const setCurrentUser = vi.fn()
    const { result } = renderHook(() => useOAuthSession(setCurrentUser))
    await asentar()
    expect(result.current.loading).toBe(false)
    expect(m.getSession).not.toHaveBeenCalled()

    await vuelveLaConexion()

    expect(m.storeSession).toHaveBeenCalledWith(SESION)
    expect(setCurrentUser).toHaveBeenCalledWith(SESION)
  })

  it('si el primer intento falla, reintenta a los 10 s y no muestra ningún error de login', async () => {
    ponerConexion(false)
    m.buildSession.mockRejectedValueOnce(new Error('timeout')).mockResolvedValue(SESION)
    const setCurrentUser = vi.fn()
    const { result } = renderHook(() => useOAuthSession(setCurrentUser))
    await asentar()

    await vuelveLaConexion()
    expect(setCurrentUser).not.toHaveBeenCalled()
    expect(result.current.oauthError).toBeNull()

    await act(async () => {
      await vi.advanceTimersByTimeAsync(10_000)
    })
    expect(setCurrentUser).toHaveBeenCalledWith(SESION)
    expect(result.current.oauthError).toBeNull()
  })

  it('deja de reintentar tras tres reintentos fallidos', async () => {
    ponerConexion(false)
    m.buildSession.mockRejectedValue(new Error('timeout'))
    const { result } = renderHook(() => useOAuthSession(vi.fn()))
    await asentar()

    await vuelveLaConexion()
    await act(async () => {
      await vi.advanceTimersByTimeAsync(120_000)
    })
    expect(m.buildSession).toHaveBeenCalledTimes(4) // el intento inicial + 3 reintentos
    expect(result.current.oauthError).toBeNull()
  })

  it('no hace nada si el usuario ya entró a mano antes de que volviera la señal', async () => {
    ponerConexion(false)
    const setCurrentUser = vi.fn()
    renderHook(() => useOAuthSession(setCurrentUser))
    await asentar()

    m.guardada = SESION
    await vuelveLaConexion()

    expect(m.getSession).not.toHaveBeenCalled()
    expect(setCurrentUser).not.toHaveBeenCalled()
  })

  it('no pisa un login que terminó mientras se armaba la sesión restaurada', async () => {
    ponerConexion(false)
    let terminar: (s: UserSession) => void = () => undefined
    m.buildSession.mockReturnValue(new Promise<UserSession>((resolve) => { terminar = resolve }))
    const setCurrentUser = vi.fn()
    renderHook(() => useOAuthSession(setCurrentUser))
    await asentar()
    await vuelveLaConexion()
    expect(m.buildSession).toHaveBeenCalledTimes(1)

    // El login del formulario termina primero y deja su sesión guardada.
    m.guardada = { ...SESION, user_id: 'otro' }
    await act(async () => {
      terminar(SESION)
      await vi.advanceTimersByTimeAsync(0)
    })

    expect(m.storeSession).not.toHaveBeenCalled()
    expect(setCurrentUser).not.toHaveBeenCalled()
  })

  it('al desmontar deja de escuchar la conexión', async () => {
    ponerConexion(false)
    const { unmount } = renderHook(() => useOAuthSession(vi.fn()))
    await asentar()
    unmount()
    await vuelveLaConexion()
    expect(m.getSession).not.toHaveBeenCalled()
  })
})

describe('useOAuthSession — segundo factor al restaurar', () => {
  it('un token de contraseña que aún debe el código TOTP no abre la app', async () => {
    m.aal.mockResolvedValue(AAL1_DEBE_TOTP)
    const setCurrentUser = vi.fn()
    const { result } = renderHook(() => useOAuthSession(setCurrentUser))
    await asentar()

    expect(m.buildSession).not.toHaveBeenCalled()
    expect(m.storeSession).not.toHaveBeenCalled()
    expect(setCurrentUser).not.toHaveBeenCalled()
    expect(result.current.loading).toBe(false)
    expect(result.current.oauthError).toBeNull()
  })

  it('una cuenta de contraseña sin segundo factor pendiente se restaura con normalidad', async () => {
    const setCurrentUser = vi.fn()
    renderHook(() => useOAuthSession(setCurrentUser))
    await asentar()
    expect(setCurrentUser).toHaveBeenCalledWith(SESION)
  })

  it('quien entró con Google y tiene TOTP no entra: se le pide el código', async () => {
    m.getSession.mockResolvedValue(tokenDe('google'))
    m.aal.mockResolvedValue(AAL1_DEBE_TOTP)
    const setCurrentUser = vi.fn()
    const pedirCodigo = vi.fn(async () => true)
    const { result } = renderHook(() => useOAuthSession(setCurrentUser, pedirCodigo))
    await asentar()

    expect(pedirCodigo).toHaveBeenCalledWith(expect.objectContaining({ id: 'u1', email: 'ana@example.com' }))
    expect(m.buildSession).not.toHaveBeenCalled()
    expect(setCurrentUser).not.toHaveBeenCalled()
    expect(m.signOut).not.toHaveBeenCalled()
    expect(result.current.loading).toBe(false)
    expect(result.current.oauthError).toBeNull()
  })

  it('lo mismo para una cuenta creada con correo que esta vez entró con Google', async () => {
    // app_metadata.provider sigue siendo 'email', pero el token es de OAuth.
    m.getSession.mockResolvedValue(tokenDe('email', 'oauth'))
    m.aal.mockResolvedValue(AAL1_DEBE_TOTP)
    const setCurrentUser = vi.fn()
    const pedirCodigo = vi.fn(async () => true)
    renderHook(() => useOAuthSession(setCurrentUser, pedirCodigo))
    await asentar()
    expect(pedirCodigo).toHaveBeenCalledTimes(1)
    expect(setCurrentUser).not.toHaveBeenCalled()
  })

  it('si no se puede plantear el desafío, no pasa sin código: cierra la sesión a medias y avisa', async () => {
    m.getSession.mockResolvedValue(tokenDe('google'))
    m.aal.mockResolvedValue(AAL1_DEBE_TOTP)
    const setCurrentUser = vi.fn()
    const { result } = renderHook(() => useOAuthSession(setCurrentUser, vi.fn(async () => false)))
    await asentar()

    expect(setCurrentUser).not.toHaveBeenCalled()
    expect(m.signOut).toHaveBeenCalledWith({ scope: 'local' })
    expect(result.current.oauthError).toBe('No fue posible iniciar el segundo factor. Intente de nuevo.')
  })

  it('con contraseña no se plantea aquí el desafío: lo hace el login del formulario', async () => {
    m.aal.mockResolvedValue(AAL1_DEBE_TOTP)
    const pedirCodigo = vi.fn(async () => true)
    renderHook(() => useOAuthSession(vi.fn(), pedirCodigo))
    await asentar()
    expect(pedirCodigo).not.toHaveBeenCalled()
    expect(m.signOut).not.toHaveBeenCalled()
  })

  it('Google sin TOTP, o ya verificado (aal2), entra con normalidad', async () => {
    m.getSession.mockResolvedValue(tokenDe('google'))
    const setCurrentUser = vi.fn()
    const pedirCodigo = vi.fn(async () => true)
    renderHook(() => useOAuthSession(setCurrentUser, pedirCodigo))
    await asentar()
    expect(pedirCodigo).not.toHaveBeenCalled()
    expect(setCurrentUser).toHaveBeenCalledWith(SESION)
  })

  it('enlace de recuperar contraseña con TOTP pendiente: ni desafío ni sesión de la app; lo pide la pantalla de restablecer', async () => {
    m.getSession.mockResolvedValue(tokenDe('email', 'recovery'))
    m.aal.mockResolvedValue(AAL1_DEBE_TOTP)
    const setCurrentUser = vi.fn()
    const pedirCodigo = vi.fn(async () => true)
    const { result } = renderHook(() => useOAuthSession(setCurrentUser, pedirCodigo))
    await asentar()
    expect(pedirCodigo).not.toHaveBeenCalled()
    expect(m.signOut).not.toHaveBeenCalled()
    expect(m.buildSession).not.toHaveBeenCalled()
    expect(setCurrentUser).not.toHaveBeenCalled()
    expect(result.current.loading).toBe(false)
  })

  it('enlace de recuperar contraseña sin segundo factor: sigue como siempre', async () => {
    m.getSession.mockResolvedValue(tokenDe('email', 'recovery'))
    const setCurrentUser = vi.fn()
    renderHook(() => useOAuthSession(setCurrentUser, vi.fn(async () => true)))
    await asentar()
    expect(setCurrentUser).toHaveBeenCalledWith(SESION)
  })

  it('otro enlace del correo (enlace mágico) con TOTP pendiente sí pide el código', async () => {
    m.getSession.mockResolvedValue(tokenDe('email', 'magiclink'))
    m.aal.mockResolvedValue(AAL1_DEBE_TOTP)
    const setCurrentUser = vi.fn()
    const pedirCodigo = vi.fn(async () => true)
    renderHook(() => useOAuthSession(setCurrentUser, pedirCodigo))
    await asentar()
    expect(pedirCodigo).toHaveBeenCalledTimes(1)
    expect(setCurrentUser).not.toHaveBeenCalled()
  })
})

describe('useOAuthSession — evento SIGNED_IN', () => {
  it('no llama a Supabase desde dentro del callback: el trabajo sale a un temporizador', async () => {
    m.getSession.mockResolvedValue({ data: { session: null } })
    const setCurrentUser = vi.fn()
    renderHook(() => useOAuthSession(setCurrentUser, vi.fn(async () => true)))
    await asentar()
    m.aal.mockClear()

    m.getSession.mockResolvedValue(tokenDe('google'))
    m.getSession.mockClear()
    const devuelto = m.alCambiarAuth!('SIGNED_IN', tokenDe('google').data.session)
    // Síncrono y sin promesa: supabase-js no se queda esperando nada nuestro.
    expect(devuelto).toBeUndefined()
    expect(m.getSession).not.toHaveBeenCalled()
    expect(m.aal).not.toHaveBeenCalled()

    await asentar()
    expect(m.aal).toHaveBeenCalledTimes(1)
    expect(setCurrentUser).toHaveBeenCalledWith(SESION)
  })

  it('si entre el evento y el trabajo se cerró la sesión, no hace nada (ni manda a completar la cuenta)', async () => {
    m.getSession.mockResolvedValue({ data: { session: null } })
    const setCurrentUser = vi.fn()
    const { result } = renderHook(() => useOAuthSession(setCurrentUser, vi.fn(async () => true)))
    await asentar()
    m.aal.mockClear()
    m.perfilExiste.mockClear()

    // Llega SIGNED_IN, pero para cuando corre el temporizador ya no hay sesión.
    m.alCambiarAuth!('SIGNED_IN', tokenDe('google').data.session)
    await asentar()

    expect(m.aal).not.toHaveBeenCalled()
    expect(m.perfilExiste).not.toHaveBeenCalled()
    expect(setCurrentUser).not.toHaveBeenCalled()
    expect(result.current.needsOnboarding).toBe(false)
  })

  it('tampoco si la sesión vigente ya es de otra persona', async () => {
    m.getSession.mockResolvedValue({ data: { session: null } })
    const setCurrentUser = vi.fn()
    renderHook(() => useOAuthSession(setCurrentUser, vi.fn(async () => true)))
    await asentar()
    m.aal.mockClear()
    const otra = tokenDe('google')
    otra.data.session.user.id = 'u2'
    m.getSession.mockResolvedValue(otra)
    m.alCambiarAuth!('SIGNED_IN', tokenDe('google').data.session)
    await asentar()
    expect(m.aal).not.toHaveBeenCalled()
    expect(setCurrentUser).not.toHaveBeenCalled()
  })

  it('al desmontar se cancela lo que quedó pendiente', async () => {
    m.getSession.mockResolvedValue({ data: { session: null } })
    const { unmount } = renderHook(() => useOAuthSession(vi.fn(), vi.fn(async () => true)))
    await asentar()
    m.aal.mockClear()
    m.alCambiarAuth!('SIGNED_IN', tokenDe('google').data.session)
    unmount()
    await asentar()
    expect(m.aal).not.toHaveBeenCalled()
  })
})
