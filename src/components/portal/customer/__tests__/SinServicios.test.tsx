import { describe, it, expect, afterEach, vi } from 'vitest'
import { render, screen, cleanup, fireEvent } from '@testing-library/react'
import type { UserSession } from '../../../../types'
import { SinServicios } from '../SinServicios'

vi.mock('../../../perfil/EliminarCuenta', () => ({ EliminarCuenta: () => <span>eliminar-cuenta</span> }))

afterEach(cleanup)

const usuario = { name: 'Ana Inquilina', email: 'ana@ejemplo.test' } as UserSession

describe('SinServicios', () => {
  it('no habla de agua: explica que el acceso de inquilino o familiar termina', () => {
    render(<SinServicios currentUser={usuario} companies={[]} onLogout={() => {}} />)
    expect(screen.getByRole('heading', { name: 'Sin servicios activos' })).toBeDefined()
    expect(screen.getByText(/Si era inquilino o familiar en una unidad/)).toBeDefined()
    expect(screen.getByText(/cuando el propietario lo retira o cuando finaliza la renta/)).toBeDefined()
    expect(screen.queryByText(/agua/i)).toBeNull()
    expect(screen.queryByText('💧')).toBeNull()
  })

  it('con una sola empresa ligada, la nombra para que sepa a quién acudir', () => {
    render(
      <SinServicios
        currentUser={usuario}
        companies={[{ id: 'c1', nombre: 'Residencial Las Brisas' }]}
        onLogout={() => {}}
      />,
    )
    expect(screen.getByText('Si cree que esto es un error, comuníquese con Residencial Las Brisas.')).toBeDefined()
  })

  it('sin empresa o con varias, remite a la administración o a la empresa de servicios', () => {
    const generico = 'Si cree que esto es un error, comuníquese con la administración de su condominio o con su empresa de servicios.'
    render(<SinServicios currentUser={usuario} companies={[]} onLogout={() => {}} />)
    expect(screen.getByText(generico)).toBeDefined()
    cleanup()
    render(
      <SinServicios
        currentUser={usuario}
        companies={[{ id: 'c1', nombre: 'Residencial Las Brisas' }, { id: 'c2', nombre: 'Aguas del Valle' }]}
        onLogout={() => {}}
      />,
    )
    expect(screen.getByText(generico)).toBeDefined()
  })

  it('muestra la sesión, deja cerrarla y conserva el enlace para eliminar la cuenta', () => {
    const onLogout = vi.fn()
    render(<SinServicios currentUser={usuario} companies={[]} onLogout={onLogout} />)
    expect(screen.getByText(/Ana Inquilina/)).toBeDefined()
    expect(screen.getByText(/ana@ejemplo\.test/)).toBeDefined()
    expect(screen.getByText('eliminar-cuenta')).toBeDefined()
    fireEvent.click(screen.getByRole('button', { name: 'Cerrar sesión' }))
    expect(onLogout).toHaveBeenCalledOnce()
  })
})
