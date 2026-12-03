// HANDLER de portal-invitacion-unidad: qué hace con el token y con el login de
// Auth según lo que respondan los RPC (que se prueban de verdad en
// supabase/tests/portal_invitaciones_unidad). Lo que se fija aquí: el reclamo
// nunca crea login si el enlace no es válido o el formulario no pasa, y SIEMPRE
// borra el login si el RPC no lo deja usarse.
import { describe, it, expect, vi, beforeAll, beforeEach } from 'vitest'

interface Estado {
  rpc: Record<string, { data: unknown; error: unknown }>
  rpcCalls: Array<{ name: string; args: Record<string, unknown> }>
  createUser: Array<Record<string, unknown>>
  createUserResult: { data: unknown; error: unknown }
  deleteUser: string[]
  legal: unknown[]
}

const h = vi.hoisted(() => ({
  st: null as unknown as Estado,
  served: { handler: null as null | ((req: Request) => Promise<Response>) },
}))

vi.mock('https://esm.sh/@supabase/supabase-js@2', () => ({
  createClient: () => ({
    rpc: async (name: string, args: Record<string, unknown>) => {
      h.st.rpcCalls.push({ name, args })
      return h.st.rpc[name] ?? { data: null, error: null }
    },
    auth: {
      admin: {
        createUser: async (a: Record<string, unknown>) => { h.st.createUser.push(a); return h.st.createUserResult },
        deleteUser: async (id: string) => { h.st.deleteUser.push(id); return { error: null } },
      },
    },
    from: () => { throw new Error('el handler no debe leer tablas directamente') },
  }),
}))
vi.mock('../../_shared/rateLimit.ts', () => ({ enforceRateLimit: async () => null, getClientIp: () => '1.1.1.1' }))
vi.mock('../../_shared/legalAcceptance.ts', () => ({
  registrarAceptacionLegal: async (_c: unknown, opts: unknown) => { h.st.legal.push(opts) },
}))

const TOKEN = 'a'.repeat(64)
const PREVIEW_VALIDA = {
  estado: 'valida', company_nombre: 'Las Flores', project_nombre: 'Edificio SQ',
  unidad: { nombre: 'Apto 1B', tipo: 'apartamento', piso: 1 },
  datos: { nombre: 'Adcare, S.A.', email: 'contacto@adcare.test', telefono: '2222-1111' },
}
const FORM = {
  nombre: 'Adcare, S.A.', email: 'Gerencia@Adcare.test', telefono: '2222-3333',
  password: 'Clave2026segura', legal_accepted: true,
}

beforeAll(async () => {
  vi.stubGlobal('Deno', {
    env: { get: (k: string) => ({ SUPABASE_URL: 'https://x.supabase.co', SUPABASE_SERVICE_ROLE_KEY: 'srk' } as Record<string, string>)[k] },
    serve: (fn: (req: Request) => Promise<Response>) => { h.served.handler = fn },
  })
  h.st = estado()
  await import('../index.ts')
})

function estado(): Estado {
  return {
    rpc: {}, rpcCalls: [], createUser: [], deleteUser: [], legal: [],
    createUserResult: { data: { user: { id: 'user-nuevo' } }, error: null },
  }
}
beforeEach(() => { Object.assign(h.st, estado()) })

async function llamar(body: Record<string, unknown>): Promise<{ status: number; json: Record<string, unknown> }> {
  const r = await h.served.handler!(new Request('https://edge.test/portal-invitacion-unidad', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Origin: 'https://administratodo.com' },
    body: JSON.stringify(body),
  }))
  return { status: r.status, json: await r.json() as Record<string, unknown> }
}
const llamadas = (name: string) => h.st.rpcCalls.filter(c => c.name === name)

describe('portal-invitacion-unidad · preview', () => {
  it('un token con forma inválida ni siquiera llega a la base', async () => {
    const r = await llamar({ action: 'preview', token: "x' OR 1=1" })
    expect(r.json).toMatchObject({ estado: 'no_encontrada' })
    expect(h.st.rpcCalls).toHaveLength(0)
  })

  it('válido: devuelve lo del RPC tal cual (token normalizado a minúsculas)', async () => {
    h.st.rpc.preview_invitacion_portal_unidad = { data: PREVIEW_VALIDA, error: null }
    const r = await llamar({ action: 'preview', token: TOKEN.toUpperCase() })
    expect(r.status).toBe(200)
    expect(r.json).toEqual(PREVIEW_VALIDA)
    expect(llamadas('preview_invitacion_portal_unidad')[0].args).toEqual({ p_token: TOKEN })
  })

  it('usada / vencida / ya_tiene_cuenta: estado + mensaje para el propietario', async () => {
    for (const estado of ['usada', 'vencida', 'ya_tiene_cuenta']) {
      h.st.rpc.preview_invitacion_portal_unidad = { data: { estado }, error: null }
      const r = await llamar({ action: 'preview', token: TOKEN })
      expect(r.json.estado).toBe(estado)
      expect(typeof r.json.error).toBe('string')
    }
  })
})

describe('portal-invitacion-unidad · claim', () => {
  it('enlace no válido: no crea login', async () => {
    h.st.rpc.preview_invitacion_portal_unidad = { data: { estado: 'usada' }, error: null }
    const r = await llamar({ action: 'claim', token: TOKEN, ...FORM })
    expect(r.json.codigo).toBe('usada')
    expect(h.st.createUser).toHaveLength(0)
  })

  it('formulario o contraseña inválidos: no crea login', async () => {
    h.st.rpc.preview_invitacion_portal_unidad = { data: PREVIEW_VALIDA, error: null }
    expect((await llamar({ action: 'claim', token: TOKEN, ...FORM, legal_accepted: false })).json.error).toBeTruthy()
    expect((await llamar({ action: 'claim', token: TOKEN, ...FORM, password: 'corta' })).json.error).toBeTruthy()
    expect(h.st.createUser).toHaveLength(0)
    expect(llamadas('reclamar_invitacion_portal_unidad')).toHaveLength(0)
  })

  it('éxito: crea el login confirmado, reclama con sus datos, registra la aceptación legal', async () => {
    h.st.rpc.preview_invitacion_portal_unidad = { data: PREVIEW_VALIDA, error: null }
    h.st.rpc.reclamar_invitacion_portal_unidad = { data: { ok: true, cliente_id: 'cli-1' }, error: null }
    const r = await llamar({ action: 'claim', token: TOKEN, ...FORM, nit: '1234567-8' })
    expect(r.json).toEqual({ success: true, email: 'gerencia@adcare.test' })
    expect(h.st.createUser[0]).toMatchObject({ email: 'gerencia@adcare.test', password: FORM.password, email_confirm: true })
    expect(llamadas('reclamar_invitacion_portal_unidad')[0].args).toEqual({
      p_token: TOKEN, p_user_id: 'user-nuevo', p_nombre: 'Adcare, S.A.', p_email: 'gerencia@adcare.test',
      p_telefono: '2222-3333', p_cui_dui: null, p_nit: '1234567-8', p_fecha_nacimiento: null,
    })
    expect(h.st.legal).toEqual([{ userId: 'user-nuevo', clientIp: '1.1.1.1', userAgent: null }])
    expect(h.st.deleteUser).toHaveLength(0)
  })

  it('el RPC rechaza (p. ej. carrera: ya usada): se borra el login y se explica', async () => {
    h.st.rpc.preview_invitacion_portal_unidad = { data: PREVIEW_VALIDA, error: null }
    h.st.rpc.reclamar_invitacion_portal_unidad = { data: { ok: false, codigo: 'usada' }, error: null }
    const r = await llamar({ action: 'claim', token: TOKEN, ...FORM })
    expect(r.json.codigo).toBe('usada')
    expect(h.st.deleteUser).toEqual(['user-nuevo'])
    expect(h.st.legal).toHaveLength(0)
  })

  it('el RPC falla: se borra el login', async () => {
    h.st.rpc.preview_invitacion_portal_unidad = { data: PREVIEW_VALIDA, error: null }
    h.st.rpc.reclamar_invitacion_portal_unidad = { data: null, error: { message: 'boom' } }
    const r = await llamar({ action: 'claim', token: TOKEN, ...FORM })
    expect(r.json.error).toBeTruthy()
    expect(h.st.deleteUser).toEqual(['user-nuevo'])
  })

  it('correo ya registrado: no reclama y lo dice', async () => {
    h.st.rpc.preview_invitacion_portal_unidad = { data: PREVIEW_VALIDA, error: null }
    h.st.createUserResult = { data: null, error: { message: 'A user with this email address has already been registered', code: 'email_exists' } }
    const r = await llamar({ action: 'claim', token: TOKEN, ...FORM })
    expect(r.json.codigo).toBe('email_en_uso')
    expect(llamadas('reclamar_invitacion_portal_unidad')).toHaveLength(0)
    expect(h.st.deleteUser).toHaveLength(0)
  })

  it('contraseña rechazada por Auth (filtrada): mensaje específico', async () => {
    h.st.rpc.preview_invitacion_portal_unidad = { data: PREVIEW_VALIDA, error: null }
    h.st.createUserResult = { data: null, error: { message: 'weak', code: 'weak_password', reasons: ['pwned'] } }
    const r = await llamar({ action: 'claim', token: TOKEN, ...FORM })
    expect(String(r.json.error)).toMatch(/filtraciones/)
  })
})
