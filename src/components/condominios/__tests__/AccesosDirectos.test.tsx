// Accesos directos del panel: secciones visibles por permiso y orden por uso.
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { render, screen, fireEvent, cleanup, within } from '@testing-library/react'
import type { UserSession } from '../../../types'
import { claveUsoCondominios, registrarUso } from '../../../lib/usoSecciones'

vi.mock('../../../lib/supabase', () => ({ supabase: { from: () => ({}) }, db: { from: () => ({}) } }))

const { AccesosDirectos } = await import('../AccesosDirectos')

function usuario(tabs: string[]): UserSession {
  return {
    user_id: 'u1', company_id: 'emp-1', role: 'operador',
    permissions: new Set(tabs.map(t => `condominios.tab.${t}`)),
  } as unknown as UserSession
}

const etiquetas = (testId: string) =>
  within(screen.getByTestId(testId)).getAllByRole('button').map(b => b.textContent ?? '')

beforeEach(() => window.localStorage.clear())
afterEach(cleanup)

describe('AccesosDirectos', () => {
  it('solo ofrece las pantallas permitidas y oculta las secciones sin acceso', () => {
    render(<AccesosDirectos currentUser={usuario(['visitantes', 'paqueteria', 'cuotas'])} onNavigatePath={() => {}} />)

    const frecuentes = etiquetas('accesos-frecuentes')
    expect(frecuentes).toHaveLength(3)
    expect(frecuentes.some(t => t.includes('Mantenimiento'))).toBe(false)

    // Solo las secciones con alguna pantalla permitida; el resto no aparece.
    const orden = etiquetas('accesos-secciones')
    expect(orden).toHaveLength(2)
    expect(orden.some(t => t.includes('Seguridad'))).toBe(true)
    expect(orden.some(t => t.includes('Finanzas'))).toBe(true)
    expect(orden.some(t => t.includes('Recursos Humanos'))).toBe(false)
  })

  it('pone primero la pantalla más usada', () => {
    const clave = claveUsoCondominios('u1')
    registrarUso(clave, 'paqueteria'); registrarUso(clave, 'paqueteria'); registrarUso(clave, 'cuotas')
    render(<AccesosDirectos currentUser={usuario(['visitantes', 'paqueteria', 'cuotas'])} onNavigatePath={() => {}} />)

    const frecuentes = etiquetas('accesos-frecuentes')
    expect(frecuentes[0]).toContain('Paquetería')
    expect(frecuentes[1]).toContain('Cuotas')
    expect(frecuentes[2]).toContain('Visitantes')
    // La sección más usada también pasa adelante.
    expect(etiquetas('accesos-secciones')[0]).toContain('Seguridad')
  })

  it('ignora el historial de pantallas que ya no tiene permitidas', () => {
    registrarUso(claveUsoCondominios('u1'), 'contabilidad')
    render(<AccesosDirectos currentUser={usuario(['visitantes'])} onNavigatePath={() => {}} />)
    expect(etiquetas('accesos-frecuentes')).toHaveLength(1)
  })

  it('navega a la pantalla, directo o desde su sección', () => {
    const ir = vi.fn()
    render(<AccesosDirectos currentUser={usuario(['visitantes', 'paqueteria'])} onNavigatePath={ir} />)

    fireEvent.click(within(screen.getByTestId('accesos-frecuentes')).getByRole('button', { name: /Visitantes/ }))
    expect(ir).toHaveBeenLastCalledWith('/condominios/visitantes')

    fireEvent.click(within(screen.getByTestId('accesos-secciones')).getByRole('button', { name: /Seguridad/ }))
    fireEvent.click(within(screen.getByRole('region', { name: /Seguridad/ })).getByRole('button', { name: /Paquetería/ }))
    expect(ir).toHaveBeenLastCalledWith('/condominios/paqueteria')
  })

  it('avisa cuando el usuario no tiene ninguna pantalla', () => {
    render(<AccesosDirectos currentUser={usuario([])} onNavigatePath={() => {}} />)
    expect(screen.getByText(/todavía no tiene pantallas/)).toBeTruthy()
  })
})
