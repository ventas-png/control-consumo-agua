// Plantilla `revision_inventario`: el correo que el cron
// enqueue_avisos_revision_inventario (20261231002700) encola para quien activó el
// aviso. Vive en código: sin esta rama send-email respondería «Template
// desconocido» y el aviso nunca saldría.
import { describe, it, expect } from 'vitest'
import { renderTemplate, sanitizeVars } from '../logic'

const vars = {
  empresa_nombre: 'Administradora Ñandú', to_name: 'María López', cuantas: '2',
  lista: 'Casa 3 — nunca se ha revisado\nCasa Lago — vencida hace 9 días (última revisión: 01/09/2026)',
}

describe('plantilla revision_inventario', () => {
  it('lista las propiedades, una por línea, y dice dónde hacer la revisión y cómo desactivar el aviso', () => {
    const r = renderTemplate('revision_inventario', vars)!
    expect(r.subject).toBe('Toca revisar el inventario de 2 propiedades | Administradora Ñandú')
    expect(r.html).toContain('white-space:pre-line')
    expect(r.html).toContain('Casa 3 — nunca se ha revisado\nCasa Lago — vencida hace 9 días')
    expect(r.html).toContain('Hola <strong>María López</strong>, estas propiedades ya tienen')
    expect(r.html).toContain('Rentas › Inventario')
    expect(r.html).toContain('Puedes desactivarlo ahí mismo')
  })

  it('con una sola propiedad habla en singular', () => {
    const r = renderTemplate('revision_inventario', { ...vars, cuantas: '1', lista: 'Apto 1A — toca hoy (última revisión: 10/11/2026)' })!
    expect(r.subject).toBe('Toca revisar el inventario de una propiedad | Administradora Ñandú')
    expect(r.html).toContain('esta propiedad ya tiene pendiente')
  })

  it('sin nombre saluda igual', () => {
    const r = renderTemplate('revision_inventario', { ...vars, to_name: '' })!
    expect(r.html).toContain('Hola, estas propiedades')
  })

  it('el nombre de una propiedad no puede meter HTML en el correo (vars saneadas, como las pasa el handler)', () => {
    const r = renderTemplate('revision_inventario', sanitizeVars({ ...vars, lista: '<img src=x onerror=alert(1)> — toca hoy' }))!
    expect(r.html).not.toContain('<img src=x')
    expect(r.html).toContain('&lt;img src=x')
  })
})
