import { describe, it, expect, vi, beforeEach } from 'vitest'

const sb = vi.hoisted(() => ({
  fila: null as unknown,
  error: null as { message: string } | null,
  upsert: vi.fn(),
  invoke: vi.fn(),
}))

vi.mock('../../../lib/supabase', () => ({
  supabase: {
    auth: { getUser: async () => ({ data: { user: { id: 'u1' } } }) },
    from: () => ({
      select: () => ({ eq: () => ({ maybeSingle: async () => ({ data: sb.fila, error: sb.error }) }) }),
      upsert: (...a: unknown[]) => { sb.upsert(...a); return Promise.resolve({ error: sb.error }) },
    }),
    functions: { invoke: (...a: unknown[]) => sb.invoke(...a) },
  },
}))
vi.mock('../../functionError', () => ({ extractFunctionError: async () => 'mensaje del servidor' }))

import {
  enviarInformePropietario, etiquetaPeriodo, fetchInformePropietarioConfig, leerCorreos,
  saveInformePropietarioConfig, urlInformePropietario, MAX_CORREOS_EXTRA,
} from '../informePropietario'

beforeEach(() => { sb.fila = null; sb.error = null; sb.upsert.mockReset(); sb.invoke.mockReset() })

describe('leerCorreos', () => {
  it('acepta comas, punto y coma, espacios y saltos de línea; quita repetidos sin distinguir mayúsculas', () => {
    expect(leerCorreos('socio@x.test, contador@x.test;\n SOCIO@x.test  otro@x.test')).toEqual({
      correos: ['socio@x.test', 'contador@x.test', 'otro@x.test'], invalidos: [], sobran: 0,
    })
  })
  it('separa los que no son un correo en vez de descartarlos en silencio', () => {
    expect(leerCorreos('bien@x.test, mal, otro@sin-punto')).toEqual({ correos: ['bien@x.test'], invalidos: ['mal', 'otro@sin-punto'], sobran: 0 })
  })
  it('avisa cuántos pasan del tope y nunca devuelve más de los permitidos', () => {
    const r = leerCorreos(Array.from({ length: MAX_CORREOS_EXTRA + 3 }, (_, i) => `c${i}@x.test`).join(','))
    expect(r.correos).toHaveLength(MAX_CORREOS_EXTRA)
    expect(r.sobran).toBe(3)
  })
  it('vacío es válido: el informe llega sólo al propietario', () => {
    expect(leerCorreos('  \n ')).toEqual({ correos: [], invalidos: [], sobran: 0 })
  })
})

describe('etiquetaPeriodo', () => {
  it('mensual: el mes; semanal: del lunes al domingo (hasta es el primer día EXCLUIDO)', () => {
    expect(etiquetaPeriodo({ periodo_tipo: 'mensual', periodo_desde: '2026-11-01', periodo_hasta: '2026-12-01' })).toBe('noviembre de 2026')
    expect(etiquetaPeriodo({ periodo_tipo: 'semanal', periodo_desde: '2026-11-23', periodo_hasta: '2026-11-30' })).toBe('23 al 29 de noviembre de 2026')
    expect(etiquetaPeriodo({ periodo_tipo: 'semanal', periodo_desde: '2026-11-30', periodo_hasta: '2026-12-07' })).toBe('30 de noviembre al 6 de diciembre de 2026')
  })
})

describe('configuración', () => {
  it('sin fila la empresa está APAGADA (así nace toda empresa)', async () => {
    expect(await fetchInformePropietarioConfig('c1')).toEqual({ data: { frecuencia: 'apagado', correos_extra: [] }, error: null })
  })
  it('una frecuencia desconocida en la fila se lee como apagado, no se propaga', async () => {
    sb.fila = { frecuencia: 'diario', correos_extra: ['a@x.test'] }
    expect((await fetchInformePropietarioConfig('c1')).data).toEqual({ frecuencia: 'apagado', correos_extra: ['a@x.test'] })
  })
  it('guardar hace upsert por empresa y sella quién lo cambió', async () => {
    expect(await saveInformePropietarioConfig('c1', { frecuencia: 'semanal', correos_extra: ['a@x.test'] })).toEqual({ error: null })
    expect(sb.upsert).toHaveBeenCalledWith(
      expect.objectContaining({ company_id: 'c1', frecuencia: 'semanal', correos_extra: ['a@x.test'], updated_by: 'u1' }),
      { onConflict: 'company_id' },
    )
  })
  it('devuelve el error de la base (p. ej. la RLS si no es el propietario)', async () => {
    sb.error = { message: 'new row violates row-level security policy' }
    expect((await saveInformePropietarioConfig('c1', { frecuencia: 'mensual', correos_extra: [] })).error).toContain('row-level security')
  })
})

describe('función de borde', () => {
  it('«enviar ahora» manda sólo acción y frecuencia: la empresa la decide el servidor por el JWT', async () => {
    sb.invoke.mockResolvedValue({ data: { estado: 'enviado', envio_id: 'e1', destinatarios: ['a@x.test'] }, error: null })
    const r = await enviarInformePropietario('mensual')
    expect(sb.invoke).toHaveBeenCalledWith('informe-proyectos', { body: { accion: 'enviar', frecuencia: 'mensual' } })
    expect(r).toEqual({ data: { estado: 'enviado', envio_id: 'e1', destinatarios: ['a@x.test'] }, error: null })
  })
  it('un no-2xx devuelve el mensaje real del servidor (p. ej. el 429 de «espera un par de minutos»)', async () => {
    sb.invoke.mockResolvedValue({ data: null, error: new Error('Edge Function returned a non-2xx status code') })
    expect(await enviarInformePropietario('semanal')).toEqual({ data: null, error: 'mensaje del servidor' })
  })
  it('descargar pide el enlace firmado de un envío', async () => {
    sb.invoke.mockResolvedValue({ data: { url: 'https://firmado' }, error: null })
    expect(await urlInformePropietario('e1')).toEqual({ url: 'https://firmado', error: null })
    expect(sb.invoke).toHaveBeenCalledWith('informe-proyectos', { body: { accion: 'descargar', envio_id: 'e1' } })
  })
})
