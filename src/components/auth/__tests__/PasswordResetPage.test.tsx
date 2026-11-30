// Restablecer contraseña: quien tiene verificación en dos pasos (TOTP) también
// debe el código aquí. El enlace del correo sólo da una sesión aal1; el código
// se pide en esta pantalla y se verifica ANTES de guardar la contraseña nueva.
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'

const m = vi.hoisted(() => ({
  haySesion: vi.fn(),
  updatePassword: vi.fn(),
  signOutGlobal: vi.fn(),
  debeCodigo: vi.fn(),
  listFactors: vi.fn(),
  challenge: vi.fn(),
  verify: vi.fn(),
  notify: vi.fn(),
}))

vi.mock('../../../domain/auth/account', () => ({
  hasActiveSession: m.haySesion, updatePassword: m.updatePassword, signOutGlobal: m.signOutGlobal,
}))
vi.mock('../../../domain/auth/mfaActions', () => ({
  sesionDebeSegundoFactor: m.debeCodigo, listMfaFactors: m.listFactors,
  challengeMfaFactor: m.challenge, verifyMfaFactor: m.verify,
}))
vi.mock('../../../lib/security', () => ({ logSecurityEvent: vi.fn(async () => undefined) }))
vi.mock('../../shared/Dialog', () => ({ notify: m.notify }))
vi.mock('../../../lib/validation', () => ({
  isPasswordPwned: vi.fn(async () => false),
  PWNED_PASSWORD_MESSAGE: 'filtrada',
  validatePasswordStrength: () => ({ valid: true, message: '' }),
}))

import { PasswordResetPage } from '../PasswordResetPage'

const FACTOR = { id: 'f1', factor_type: 'totp', status: 'verified' }
const CLAVE = 'Una-Clave-Larga-2026'

async function montar() {
  render(<PasswordResetPage onBack={vi.fn()} />)
  await screen.findByLabelText('Nueva Contraseña')
}
function escribirClave() {
  fireEvent.change(screen.getByLabelText('Nueva Contraseña'), { target: { value: CLAVE } })
  fireEvent.change(screen.getByLabelText('Confirmar Contraseña'), { target: { value: CLAVE } })
}
const enviar = () => fireEvent.click(screen.getByRole('button', { name: 'Actualizar Contraseña' }))

beforeEach(() => {
  m.haySesion.mockReset().mockResolvedValue(true)
  m.updatePassword.mockReset().mockResolvedValue({ error: null })
  m.signOutGlobal.mockReset().mockResolvedValue(undefined)
  m.debeCodigo.mockReset().mockResolvedValue(false)
  m.listFactors.mockReset().mockResolvedValue({ data: { totp: [FACTOR], all: [FACTOR] }, error: null })
  m.challenge.mockReset().mockResolvedValue({ data: { id: 'c1' }, error: null })
  m.verify.mockReset().mockResolvedValue({ error: null })
  m.notify.mockReset()
})
afterEach(cleanup)

describe('PasswordResetPage', () => {
  it('sin segundo factor no pide código y guarda la contraseña', async () => {
    await montar()
    expect(screen.queryByLabelText('Código de verificación')).toBeNull()
    escribirClave()
    enviar()
    await waitFor(() => expect(m.updatePassword).toHaveBeenCalledWith(CLAVE))
    expect(m.verify).not.toHaveBeenCalled()
    await screen.findByText(/Contraseña actualizada exitosamente/)
  })

  it('con TOTP pide el código, y sin 6 dígitos no envía nada', async () => {
    m.debeCodigo.mockResolvedValue(true)
    await montar()
    escribirClave()
    fireEvent.change(screen.getByLabelText('Código de verificación'), { target: { value: '12a3' } })
    enviar()
    expect((await screen.findByRole('alert')).textContent).toContain('6 dígitos')
    expect(m.verify).not.toHaveBeenCalled()
    expect(m.updatePassword).not.toHaveBeenCalled()
  })

  it('con el código correcto verifica primero y después guarda la contraseña', async () => {
    m.debeCodigo.mockResolvedValue(true)
    const orden: string[] = []
    m.verify.mockImplementation(async () => { orden.push('verify'); return { error: null } })
    m.updatePassword.mockImplementation(async () => { orden.push('update'); return { error: null } })
    await montar()
    escribirClave()
    fireEvent.change(screen.getByLabelText('Código de verificación'), { target: { value: '123456' } })
    enviar()
    await screen.findByText(/Contraseña actualizada exitosamente/)
    expect(m.challenge).toHaveBeenCalledWith('f1')
    expect(m.verify).toHaveBeenCalledWith('f1', 'c1', '123456')
    expect(orden).toEqual(['verify', 'update'])
  })

  it('con el código incorrecto no guarda la contraseña y lo dice', async () => {
    m.debeCodigo.mockResolvedValue(true)
    m.verify.mockResolvedValue({ error: 'Invalid TOTP code entered' })
    await montar()
    escribirClave()
    fireEvent.change(screen.getByLabelText('Código de verificación'), { target: { value: '000000' } })
    enviar()
    expect((await screen.findByRole('alert')).textContent).toContain('Código incorrecto o expirado')
    expect(m.updatePassword).not.toHaveBeenCalled()
    expect(m.signOutGlobal).not.toHaveBeenCalled()
  })

  it('si el código pasó y guardar falla, al reintentar no vuelve a pedir el código', async () => {
    m.debeCodigo.mockResolvedValue(true)
    m.updatePassword.mockResolvedValueOnce({ error: 'boom' }).mockResolvedValue({ error: null })
    await montar()
    escribirClave()
    fireEvent.change(screen.getByLabelText('Código de verificación'), { target: { value: '123456' } })
    enviar()
    await waitFor(() => expect(m.notify).toHaveBeenCalled())
    expect(screen.queryByLabelText('Código de verificación')).toBeNull()
    enviar()
    await screen.findByText(/Contraseña actualizada exitosamente/)
    expect(m.verify).toHaveBeenCalledTimes(1)
  })

  it('sin sesión de recuperación muestra el enlace como inválido', async () => {
    m.haySesion.mockResolvedValue(false)
    render(<PasswordResetPage onBack={vi.fn()} />)
    await screen.findByText(/Enlace inválido o expirado/)
    expect(m.debeCodigo).not.toHaveBeenCalled()
  })
})
