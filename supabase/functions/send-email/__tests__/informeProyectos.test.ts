// Plantilla `informe_proyectos` (la usa la función de borde informe-proyectos al
// encolar el correo del propietario). Vive en código: send-email sólo busca una
// plantilla en BD para la empresa, y sin esta rama respondería «Template
// desconocido» y el informe nunca saldría.
import { describe, it, expect } from 'vitest'
import { renderTemplate, sanitizeVars } from '../logic'

const vars = {
  empresa_nombre: 'Administradora Ñandú', frecuencia: 'mensual', periodo: 'noviembre de 2026',
  proyectos: '3', facturado: 'Q328,850.50 · USD 18,000.00', cobrado: 'Q280,010.00', por_cobrar: 'Q105,500.75',
  acciones: '285', attachment_url: 'https://x.supabase.co/storage/v1/object/sign/informes-propietario/c1/a.pdf?token=abc', dias_enlace: '7',
}

describe('plantilla informe_proyectos', () => {
  it('existe y arma asunto y cuerpo con el periodo, los totales y el enlace', () => {
    const r = renderTemplate('informe_proyectos', vars)!
    expect(r.subject).toBe('Informe mensual de proyectos — noviembre de 2026 | Administradora Ñandú')
    expect(r.html).toContain('noviembre de 2026')
    expect(r.html).toContain('Q328,850.50 · USD 18,000.00')
    expect(r.html).toContain(`href="${vars.attachment_url}"`)
    expect(r.html).toContain('El enlace caduca en 7 días')
  })

  it('omite las filas sin dato (una empresa sólo de Rentas no tiene facturado)', () => {
    const r = renderTemplate('informe_proyectos', { ...vars, facturado: '', cobrado: '', por_cobrar: '' })!
    expect(r.html).not.toContain('Facturado')
    expect(r.html).not.toContain('Por cobrar a hoy')
    expect(r.html).toContain('Acciones del equipo')
  })

  it('con las vars saneadas (como las pasa el handler) un enlace que no es http(s) queda neutralizado', () => {
    const r = renderTemplate('informe_proyectos', sanitizeVars({ ...vars, attachment_url: 'javascript:alert(1)', empresa_nombre: '<b>X</b>' }))!
    expect(r.html).toContain('href="#"')
    expect(r.html).not.toContain('<b>X</b>')
  })
})
