// Tests del HANDLER de informe-proyectos (vitest, Deno stubbeado, supabase-js
// mockeado). El handler corre con service_role —sin RLS—, así que lo que aquí
// se fija es justo lo que la base NO va a hacer cumplir por él:
//   · quién puede llamarlo (cron con la service key, o el propietario; nadie más);
//   · que el propietario opera SIEMPRE sobre su empresa, diga lo que diga el body;
//   · que cada consulta va acotada a la empresa o a sus proyectos;
//   · que no repite un periodo ya entregado, y que un fallo queda registrado.
import { describe, it, expect, vi, beforeAll, beforeEach } from 'vitest'

interface Consulta {
  tabla: string
  op: 'read' | 'insert'
  filtros: Array<[string, ...unknown[]]>
  cuenta: boolean
  payload?: unknown
}

const C1 = 'c1000000-0000-0000-0000-000000000001'
const C2 = 'c2000000-0000-0000-0000-000000000002'
const P1 = 'p1000000-0000-0000-0000-000000000001'

const h = vi.hoisted(() => ({
  env: { SUPABASE_URL: 'https://fake.supabase.co', SUPABASE_SERVICE_ROLE_KEY: 'srk-secreta', SUPABASE_ANON_KEY: 'anon' } as Record<string, string>,
  served: { handler: null as null | ((req: Request) => Promise<Response>) },
  consultas: [] as Consulta[],
  subidas: [] as Array<{ bucket: string; ruta: string; bytes: Uint8Array }>,
  firmas: [] as Array<{ bucket: string; ruta: string; segundos: number }>,
  // Lo que «hay en la base»; cada test lo ajusta.
  usuario: null as null | { id: string },
  perfil: null as null | { role: string; company_id: string | null; activo: boolean },
  config: null as null | { frecuencia: string; correos_extra: string[] },
  enviosPrevios: [] as unknown[],
  gmailEmpresa: true,
  gmailPlataforma: true,
  errorEn: null as null | string,
}))

vi.mock('https://esm.sh/@supabase/supabase-js@2', () => {
  const tiene = (q: Consulta, m: string, col: string) => q.filtros.find(f => f[0] === m && f[1] === col)
  function responder(q: Consulta): unknown {
    if (h.errorEn === q.tabla) return { data: null, count: null, error: { message: 'boom' } }
    if (q.op === 'insert') return { data: { id: 'envio-nuevo' }, error: null }
    if (q.cuenta) return { count: 3, error: null }
    switch (q.tabla) {
      case 'app_users':
        return tiene(q, 'eq', 'id') ? { data: h.perfil, error: null } : { data: [{ id: 'dueno-1' }], error: null }
      case 'companies':
        return { data: { id: tiene(q, 'eq', 'id')![2], nombre: 'Las Flores', timezone: 'America/Guatemala', servicio_agua: true, servicio_condominios: true, servicio_rentas: true }, error: null }
      case 'informes_propietario_config': return { data: h.config, error: null }
      case 'informes_propietario_envios':
        return tiene(q, 'eq', 'id') ? { data: (h.enviosPrevios[0] as object) ?? null, error: null } : { data: h.enviosPrevios, error: null }
      case 'projects':
        return { data: [{ id: P1, nombre: 'Residencial Uno', moneda: 'Q', moneda_condominios: null, modulo_agua: true, modulo_condominios: true, modulo_rentas: true }], error: null }
      case 'rentas_propiedades':
        return { data: [{ id: 'prop-1', project_id: P1, unidad_id: 'u-1' }, { id: 'prop-2', project_id: null, unidad_id: null }], error: null }
      case 'registros':
        return { data: [{ fecha: '2026-11-10T15:00:00Z', contador_id: 'k1', consumo: 12, monto_calculado: 150, total_a_pagar: null, monto_pagado: 0, estado: 'pendiente', factura_estado: 'emitida' }], error: null }
      case 'company_email_configs': {
        const propia = !!tiene(q, 'eq', 'company_id')
        return { data: (propia ? h.gmailEmpresa : h.gmailPlataforma) ? [{ id: 'cfg' }] : [], error: null }
      }
      default: return { data: [], error: null }
    }
  }
  function builder(tabla: string) {
    const q: Consulta = { tabla, op: 'read', filtros: [], cuenta: false }
    const b: Record<string, unknown> = {}
    for (const m of ['eq', 'neq', 'is', 'in', 'gte', 'gt', 'lt', 'lte', 'order', 'limit', 'range']) {
      b[m] = (...a: unknown[]) => { q.filtros.push([m, ...a]); return b }
    }
    b.select = (_cols?: string, opts?: { head?: boolean }) => { if (opts?.head) q.cuenta = true; return b }
    b.insert = (payload: unknown) => { q.op = 'insert'; q.payload = payload; return b }
    const resolver = () => { h.consultas.push(q); return Promise.resolve(responder(q)) }
    b.maybeSingle = resolver
    b.then = (ok: (v: unknown) => unknown, ko?: (e: unknown) => unknown) => resolver().then(ok, ko)
    return b
  }
  return {
    createClient: (_url: string, _key: string, opts?: { global?: unknown }) => opts?.global
      ? { auth: { getUser: async () => ({ data: { user: h.usuario }, error: h.usuario ? null : { message: 'jwt' } }) } }
      : {
          from: builder,
          auth: { admin: { getUserById: async (id: string) => ({ data: { user: { email: `${id}@flores.test` } } }) } },
          storage: {
            from: (bucket: string) => ({
              upload: async (ruta: string, blob: Blob) => { h.subidas.push({ bucket, ruta, bytes: new Uint8Array(await blob.arrayBuffer()) }); return { error: null } },
              createSignedUrl: async (ruta: string, segundos: number) => { h.firmas.push({ bucket, ruta, segundos }); return { data: { signedUrl: `https://fake.supabase.co/sign/${ruta}?token=t` }, error: null } },
            }),
          },
        },
  }
})

beforeAll(async () => {
  vi.stubGlobal('Deno', {
    env: { get: (k: string) => h.env[k] },
    serve: (fn: (req: Request) => Promise<Response>) => { h.served.handler = fn },
  })
  await import('../index.ts')
})

beforeEach(() => {
  h.consultas = []; h.subidas = []; h.firmas = []
  h.usuario = null; h.perfil = null
  h.config = { frecuencia: 'mensual', correos_extra: ['socio@flores.test', 'DUENO-1@flores.test'] }
  h.enviosPrevios = []; h.gmailEmpresa = true; h.gmailPlataforma = true; h.errorEn = null
  vi.spyOn(console, 'error').mockImplementation(() => {})
})

function llamar(body: unknown, token?: string): Promise<Response> {
  return h.served.handler!(new Request('https://edge.test/informe-proyectos', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: JSON.stringify(body),
  }))
}
const cron = (extra: object = {}) => llamar({ company_id: C1, frecuencia: 'mensual', desde: '2026-11-01', ...extra }, 'srk-secreta')
const comoUsuario = (role: string, company_id: string | null, body: object) => {
  h.usuario = { id: 'u-1' }
  h.perfil = { role, company_id, activo: true }
  return llamar(body, 'jwt-del-usuario')
}
const inserts = (tabla: string) => h.consultas.filter(q => q.tabla === tabla && q.op === 'insert').map(q => q.payload)
const envio = () => inserts('informes_propietario_envios')[0] as Record<string, unknown>

describe('quién puede llamarla', () => {
  it('sin credencial → 401 y no se toca nada', async () => {
    expect((await llamar({ accion: 'enviar' })).status).toBe(401)
    expect(h.subidas).toHaveLength(0)
  })

  it('un JWT inválido → 401', async () => {
    expect((await llamar({ accion: 'enviar' }, 'basura')).status).toBe(401)
  })

  it.each(['admin', 'operador', 'viewer', 'cliente'])('%s → 403: el informe es del propietario', async rol => {
    const res = await comoUsuario(rol, C1, { accion: 'enviar' })
    expect(res.status).toBe(403)
    expect(h.subidas).toHaveLength(0)
    expect(inserts('email_send_queue')).toHaveLength(0)
  })

  it('un propietario desactivado → 403', async () => {
    h.usuario = { id: 'u-1' }
    h.perfil = { role: 'company_owner', company_id: C1, activo: false }
    expect((await llamar({ accion: 'enviar' }, 'jwt')).status).toBe(403)
  })

  it('el propietario opera sobre SU empresa aunque el body nombre otra', async () => {
    const res = await comoUsuario('company_owner', C1, { accion: 'enviar', company_id: C2 })
    expect(res.status).toBe(200)
    expect(h.subidas[0].ruta.startsWith(`${C1}/`)).toBe(true)
    expect(envio()).toMatchObject({ company_id: C1, origen: 'manual', created_by: 'u-1' })
    expect(JSON.stringify(h.consultas)).not.toContain(C2)
  })

  it('la plataforma sí puede elegir empresa', async () => {
    const res = await comoUsuario('super_admin', null, { accion: 'enviar', company_id: C2 })
    expect(res.status).toBe(200)
    expect(h.subidas[0].ruta.startsWith(`${C2}/`)).toBe(true)
  })
})

describe('corrida del cron', () => {
  it('genera el PDF, lo guarda en el bucket privado, encola los correos y registra el envío', async () => {
    const res = await cron()
    expect(res.status).toBe(200)
    expect(await res.json()).toMatchObject({ estado: 'enviado', proyectos: 1, periodo: 'noviembre de 2026' })

    expect(h.subidas).toHaveLength(1)
    expect(h.subidas[0].bucket).toBe('informes-propietario')
    expect(h.subidas[0].ruta).toMatch(new RegExp(`^${C1}/2026-11-01_mensual_.+\\.pdf$`))
    expect(String.fromCharCode(...h.subidas[0].bytes.slice(0, 8))).toBe('%PDF-1.4')
    expect(h.firmas[0]).toMatchObject({ bucket: 'informes-propietario', segundos: 7 * 86_400 })

    // Propietario + extra, sin repetir al propietario que también venía en los extra.
    const cola = inserts('email_send_queue')[0] as Array<Record<string, any>>
    expect(cola.map(c => c.payload.to_email)).toEqual(['dueno-1@flores.test', 'socio@flores.test'])
    expect(cola[0]).toMatchObject({ company_id: C1, is_superadmin: false, status: 'pending' })
    expect(cola[0].payload).toMatchObject({ company_id: C1, template_key: 'informe_proyectos', is_superadmin: false })
    expect(cola[0].payload.vars).toMatchObject({ empresa_nombre: 'Las Flores', frecuencia: 'mensual', periodo: 'noviembre de 2026', proyectos: '1', dias_enlace: '7' })
    expect(cola[0].payload.vars.attachment_url).toContain(h.subidas[0].ruta)

    expect(envio()).toMatchObject({
      company_id: C1, periodo_tipo: 'mensual', periodo_desde: '2026-11-01', periodo_hasta: '2026-12-01',
      origen: 'programado', estado: 'enviado', archivo_path: h.subidas[0].ruta, proyectos: 1, created_by: null,
      destinatarios: ['dueno-1@flores.test', 'socio@flores.test'],
    })
  })

  it('TODA lectura de datos va acotada a la empresa o a uno de sus proyectos', async () => {
    await cron()
    const lecturas = h.consultas.filter(q => q.op === 'read' && q.tabla !== 'companies')
    expect(lecturas.length).toBeGreaterThan(20)
    const sinAcotar = lecturas.filter(q => !q.filtros.some(f =>
      f[0] === 'eq' && ((f[1] === 'company_id' && f[2] === C1) || (f[1] === 'project_id' && f[2] === P1))))
    expect(sinAcotar.map(q => q.tabla)).toEqual([])
    // Las tablas sin company_id se aíslan por proyecto, que a su vez salió de la empresa.
    for (const tabla of ['registros', 'pagos', 'contadores']) {
      expect(lecturas.filter(q => q.tabla === tabla).every(q => q.filtros.some(f => f[0] === 'eq' && f[1] === 'project_id' && f[2] === P1))).toBe(true)
    }
  })

  it('corta las columnas timestamptz en la medianoche LOCAL de la empresa y las date en el día', async () => {
    await cron()
    const pagos = h.consultas.find(q => q.tabla === 'pagos')!
    expect(pagos.filtros).toContainEqual(['gte', 'created_at', '2026-11-01T06:00:00.000Z'])
    expect(pagos.filtros).toContainEqual(['lt', 'created_at', '2026-12-01T06:00:00.000Z'])
    const amenidades = h.consultas.find(q => q.tabla === 'reservas_amenidades')!
    expect(amenidades.filtros).toContainEqual(['gte', 'fecha', '2026-11-01'])
    expect(amenidades.filtros).toContainEqual(['lt', 'fecha', '2026-12-01'])
    // Lecturas: periodo + el anterior, para comparar el consumo.
    const lecturas = h.consultas.find(q => q.tabla === 'registros' && q.filtros.some(f => f[0] === 'gte'))!
    expect(lecturas.filtros).toContainEqual(['gte', 'fecha', '2026-10-01T06:00:00.000Z'])
  })

  it('excluye lo borrado y sólo cuenta pagos verificados o aplicados', async () => {
    await cron()
    for (const tabla of ['registros', 'pagos', 'cuotas_condominio']) {
      expect(h.consultas.filter(q => q.tabla === tabla).every(q => q.filtros.some(f => f[0] === 'is' && f[1] === 'deleted_at' && f[2] === null))).toBe(true)
    }
    expect(h.consultas.find(q => q.tabla === 'pagos')!.filtros).toContainEqual(['in', 'estado', ['verificado', 'aplicado']])
  })

  it('las propiedades enlazadas leen reservas_str del proyecto; las independientes, rentas_reservas', async () => {
    await cron()
    const str = h.consultas.find(q => q.tabla === 'reservas_str')!
    expect(str.filtros).toContainEqual(['in', 'unidad_id', ['u-1']])
    const sueltas = h.consultas.find(q => q.tabla === 'rentas_reservas')!
    expect(sueltas.filtros).toContainEqual(['in', 'propiedad_id', ['prop-2']])
  })

  it('si la empresa ya no tiene esa frecuencia (o lo apagó) no envía nada', async () => {
    h.config = { frecuencia: 'apagado', correos_extra: [] }
    expect(await (await cron()).json()).toEqual({ omitido: 'frecuencia no vigente' })
    h.config = null
    expect(await (await cron()).json()).toEqual({ omitido: 'frecuencia no vigente' })
    h.config = { frecuencia: 'semanal', correos_extra: [] }
    expect(await (await cron()).json()).toEqual({ omitido: 'frecuencia no vigente' })
    expect(h.subidas).toHaveLength(0)
    expect(inserts('informes_propietario_envios')).toHaveLength(0)
  })

  it('un periodo ya entregado no se repite', async () => {
    h.enviosPrevios = [{ id: 'ya' }]
    expect(await (await cron()).json()).toEqual({ omitido: 'ya enviado' })
    expect(h.subidas).toHaveLength(0)
    const previa = h.consultas.find(q => q.tabla === 'informes_propietario_envios')!
    expect(previa.filtros).toEqual(expect.arrayContaining([
      ['eq', 'company_id', C1], ['eq', 'periodo_tipo', 'mensual'], ['eq', 'periodo_desde', '2026-11-01'],
      ['eq', 'origen', 'programado'], ['neq', 'estado', 'fallido'],
    ]))
  })

  it('rechaza un `desde` que no es inicio de periodo o no es fecha', async () => {
    expect((await cron({ desde: '2026-11-17' })).status).toBe(400)
    expect(await (await cron({ desde: 'ayer' })).json()).toEqual({ omitido: 'frecuencia no vigente' })
    expect(h.subidas).toHaveLength(0)
  })

  it('sin company_id → 400', async () => {
    expect((await llamar({ frecuencia: 'mensual', desde: '2026-11-01' }, 'srk-secreta')).status).toBe(400)
  })
})

describe('desde qué cuenta sale y qué pasa si no hay', () => {
  it('sin Gmail de la empresa sale desde la cuenta de la plataforma', async () => {
    h.gmailEmpresa = false
    await cron()
    const cola = inserts('email_send_queue')[0] as Array<Record<string, any>>
    expect(cola[0].is_superadmin).toBe(true)
    expect(cola[0].payload.is_superadmin).toBe(true)
    expect(envio().estado).toBe('enviado')
  })

  it('sin ninguna cuenta: el PDF se guarda, NO se encola nada y queda «sin_correo» con el motivo', async () => {
    h.gmailEmpresa = false; h.gmailPlataforma = false
    const res = await cron()
    expect(await res.json()).toMatchObject({ estado: 'sin_correo' })
    expect(h.subidas).toHaveLength(1)
    expect(inserts('email_send_queue')).toHaveLength(0)
    expect(envio()).toMatchObject({ estado: 'sin_correo', archivo_path: h.subidas[0].ruta, error: 'No hay una cuenta de correo conectada para enviar' })
  })
})

describe('fallos', () => {
  it('si una consulta falla NO se envía un informe a medias: queda «fallido» con el motivo y responde 500', async () => {
    h.errorEn = 'cuotas_condominio'
    const res = await cron()
    expect(res.status).toBe(500)
    expect(h.subidas).toHaveLength(0)
    expect(inserts('email_send_queue')).toHaveLength(0)
    expect(envio()).toMatchObject({ estado: 'fallido', origen: 'programado', error: 'cuotas_condominio: boom' })
  })
})

describe('pedidos del propietario', () => {
  it('«enviar» sin frecuencia usa la configurada y el último periodo CERRADO', async () => {
    h.config = { frecuencia: 'semanal', correos_extra: [] }
    const res = await comoUsuario('company_owner', C1, { accion: 'enviar' })
    expect(res.status).toBe(200)
    const e = envio()
    expect(e.periodo_tipo).toBe('semanal')
    expect(new Date(`${e.periodo_hasta}T00:00:00Z`).getUTCDay()).toBe(1)          // termina un lunes (excluido)
    expect(Date.parse(`${e.periodo_hasta}T00:00:00Z`)).toBeLessThanOrEqual(Date.now()) // ya cerró
  })

  it('con el informe apagado, «enviar» manda el mensual', async () => {
    h.config = null
    await comoUsuario('company_owner', C1, { accion: 'enviar' })
    expect(envio().periodo_tipo).toBe('mensual')
  })

  it('un segundo informe manual enseguida → 429, sin generar nada', async () => {
    h.enviosPrevios = [{ id: 'reciente' }]
    const res = await comoUsuario('company_owner', C1, { accion: 'enviar' })
    expect(res.status).toBe(429)
    expect(h.subidas).toHaveLength(0)
  })

  it('«descargar» busca el envío DENTRO de su empresa y devuelve un enlace corto', async () => {
    h.enviosPrevios = [{ archivo_path: `${C1}/a.pdf` }]
    const res = await comoUsuario('company_owner', C1, { accion: 'descargar', envio_id: 'e-1' })
    expect(await res.json()).toEqual({ url: `https://fake.supabase.co/sign/${C1}/a.pdf?token=t` })
    const q = h.consultas.find(c => c.tabla === 'informes_propietario_envios')!
    expect(q.filtros).toEqual(expect.arrayContaining([['eq', 'id', 'e-1'], ['eq', 'company_id', C1]]))
    expect(h.firmas[0].segundos).toBe(600)
    expect(h.subidas).toHaveLength(0)
  })

  it('«descargar» un envío que no es suyo (o sin archivo) → 404', async () => {
    h.enviosPrevios = []
    expect((await comoUsuario('company_owner', C1, { accion: 'descargar', envio_id: 'ajeno' })).status).toBe(404)
    h.enviosPrevios = [{ archivo_path: null }]
    expect((await comoUsuario('company_owner', C1, { accion: 'descargar', envio_id: 'fallido' })).status).toBe(404)
  })

  it('«descargar» con la service key no existe: es una acción de persona', async () => {
    h.enviosPrevios = [{ archivo_path: `${C1}/a.pdf` }]
    const res = await llamar({ accion: 'descargar', envio_id: 'e-1', company_id: C1, frecuencia: 'mensual', desde: '2026-11-01' }, 'srk-secreta')
    expect(await res.json()).not.toHaveProperty('url')
  })
})

describe('protocolo', () => {
  it('OPTIONS responde al preflight y GET → 405', async () => {
    const opt = await h.served.handler!(new Request('https://edge.test/informe-proyectos', { method: 'OPTIONS' }))
    expect(opt.status).toBe(200)
    const get = await h.served.handler!(new Request('https://edge.test/informe-proyectos', { method: 'GET' }))
    expect(get.status).toBe(405)
  })
  it('cuerpo que no es JSON → 400', async () => {
    const res = await h.served.handler!(new Request('https://edge.test/informe-proyectos', { method: 'POST', headers: { Authorization: 'Bearer srk-secreta' }, body: '{' }))
    expect(res.status).toBe(400)
  })
})
