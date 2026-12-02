import { describe, it, expect } from 'vitest'
import { mensajeCodigo, tokenConFormaValida, validarDatosReclamo } from '../logic.ts'

const base = { nombre: '  Adcare, S.A. ', email: ' Gerencia@Adcare.TEST ', telefono: '+502 2222-3333', legal_accepted: true }

describe('portal-invitacion-unidad · validarDatosReclamo', () => {
  it('normaliza: recorta, pasa el correo a minúsculas y los opcionales vacíos a null', () => {
    const r = validarDatosReclamo({ ...base, cui_dui: '  ', nit: ' 1234567-8 ', fecha_nacimiento: '' })
    expect(r).toEqual({
      ok: true,
      datos: { nombre: 'Adcare, S.A.', email: 'gerencia@adcare.test', telefono: '+502 2222-3333', cui_dui: null, nit: '1234567-8', fecha_nacimiento: null },
    })
  })

  it('exige nombre, correo y teléfono', () => {
    for (const falta of ['nombre', 'email', 'telefono'] as const) {
      const r = validarDatosReclamo({ ...base, [falta]: '' })
      expect(r.ok).toBe(false)
    }
  })

  it('rechaza correo y teléfono mal formados', () => {
    expect(validarDatosReclamo({ ...base, email: 'sin-arroba' }).ok).toBe(false)
    expect(validarDatosReclamo({ ...base, telefono: 'llámame' }).ok).toBe(false)
  })

  it('rechaza fechas inexistentes o futuras y acepta una válida', () => {
    expect(validarDatosReclamo({ ...base, fecha_nacimiento: '1990-02-30' }).ok).toBe(false)
    expect(validarDatosReclamo({ ...base, fecha_nacimiento: '01/02/1990' }).ok).toBe(false)
    expect(validarDatosReclamo({ ...base, fecha_nacimiento: '2999-01-01' }).ok).toBe(false)
    const r = validarDatosReclamo({ ...base, fecha_nacimiento: '1990-02-28' })
    expect(r.ok && r.datos.fecha_nacimiento).toBe('1990-02-28')
  })

  it('sin aceptar los términos no hay reclamo (click-wrap)', () => {
    expect(validarDatosReclamo({ ...base, legal_accepted: false }).ok).toBe(false)
    expect(validarDatosReclamo({ ...base, legal_accepted: 'true' }).ok).toBe(false)
  })
})

describe('portal-invitacion-unidad · tokens y mensajes', () => {
  it('acepta los 64 hex nuevos y los 32 hex heredados; nada más', () => {
    expect(tokenConFormaValida('a'.repeat(64))).toBe(true)
    expect(tokenConFormaValida('0ece7f92c30b4345b8df93947f976464')).toBe(true)
    expect(tokenConFormaValida('a'.repeat(31))).toBe(false)
    expect(tokenConFormaValida('z'.repeat(64))).toBe(false)
    expect(tokenConFormaValida("' OR 1=1 --")).toBe(false)
  })

  it('cada estado tiene su mensaje y lo desconocido cae en el genérico', () => {
    const codigos = ['no_encontrada', 'usada', 'revocada', 'vencida', 'ya_tiene_cuenta', 'dpi_en_uso', 'datos_incompletos']
    const mensajes = codigos.map(mensajeCodigo)
    expect(new Set(mensajes).size).toBe(codigos.length)
    expect(mensajeCodigo('ya_tiene_cuenta')).toMatch(/Inicia sesión/)
    expect(mensajeCodigo('otro')).toBe(mensajeCodigo(undefined))
  })
})
