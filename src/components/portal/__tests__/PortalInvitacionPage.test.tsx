import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { render, screen, fireEvent, cleanup, waitFor } from '@testing-library/react'

// La página entra a Supabase sólo por la capa domain: se mockea ahí.
const m = vi.hoisted(() => ({
  preview: vi.fn(),
  reclamar: vi.fn(),
  signIn: vi.fn(async () => ({ error: null })),
  pwned: vi.fn(async () => false),
}))
vi.mock('../../../domain/portal/invitacionUnidad', async (orig) => ({
  ...(await orig<typeof import('../../../domain/portal/invitacionUnidad')>()),
  previewInvitacionPortal: m.preview,
  reclamarInvitacionPortal: m.reclamar,
}))
vi.mock('../../../domain/onboarding/mutations', () => ({ signInWithPassword: m.signIn }))
vi.mock('../../../lib/validation', async (orig) => ({
  ...(await orig<typeof import('../../../lib/validation')>()),
  isPasswordPwned: m.pwned,
}))
vi.mock('../../../lib/supabase', () => ({ supabase: {}, db: {} }))
vi.mock('../../shared/BrandLogo', () => ({ BrandLogo: () => null }))

const { PortalInvitacionPage } = await import('../PortalInvitacionPage')

const TOKEN = 'ab'.repeat(32)
const VALIDA = {
  estado: 'valida', company_nombre: 'Prestadora', project_nombre: 'Edificio SQ', expires_at: '2026-12-09T00:00:00Z',
  unidad: { nombre: 'Apto 1B', tipo: 'apartamento', piso: 1 },
  datos: { nombre: 'Adcare, S.A.', email: 'contacto@adcare.test', telefono: '2222-1111' },
  tiene_dpi: false, tiene_nit: true, tiene_fecha_nacimiento: false,
}

const replace = vi.fn()
beforeEach(() => {
  vi.stubGlobal('location', { ...window.location, pathname: `/portal/${TOKEN}`, replace, origin: 'https://administratodo.com' })
  m.preview.mockReset(); m.reclamar.mockReset(); m.signIn.mockClear(); m.pwned.mockClear(); replace.mockClear()
})
afterEach(() => { cleanup(); vi.unstubAllGlobals() })

const campo = (etiqueta: RegExp) => screen.getByLabelText(etiqueta) as HTMLInputElement

async function llenarYEnviar() {
  await screen.findByText('Portal del residente')
  fireEvent.change(campo(/^Contraseña$/i), { target: { value: 'Clave2026segura' } })
  fireEvent.change(campo(/Confirmar contraseña/i), { target: { value: 'Clave2026segura' } })
  fireEvent.click(screen.getByRole('checkbox'))
  fireEvent.click(screen.getByRole('button', { name: 'Crear mi cuenta' }))
}

describe('PortalInvitacionPage', () => {
  it('enlace válido: muestra la unidad y precarga los datos de la ficha', async () => {
    m.preview.mockResolvedValue({ data: VALIDA, error: null })
    render(<PortalInvitacionPage />)
    expect(await screen.findByText(/Apto 1B/)).toBeTruthy()
    expect(m.preview).toHaveBeenCalledWith(TOKEN)
    expect(campo(/Nombre del propietario/i).value).toBe('Adcare, S.A.')
    expect(campo(/Correo electrónico/i).value).toBe('contacto@adcare.test')
    expect(campo(/Teléfono/i).value).toBe('2222-1111')
    expect(campo(/^NIT/i).placeholder).toMatch(/Ya registrado/)
    expect((screen.getByRole('button', { name: 'Crear mi cuenta' }) as HTMLButtonElement).disabled).toBe(true)
  })

  it('enlace usado: lo dice y no muestra el formulario', async () => {
    m.preview.mockResolvedValue({ data: { estado: 'usada', error: 'Este enlace ya fue usado.' }, error: null })
    render(<PortalInvitacionPage />)
    expect(await screen.findByText('Este enlace ya fue usado')).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Crear mi cuenta' })).toBeNull()
  })

  it('unidad con cuenta: ofrece iniciar sesión', async () => {
    m.preview.mockResolvedValue({ data: { estado: 'ya_tiene_cuenta', error: 'Inicia sesión.' }, error: null })
    render(<PortalInvitacionPage />)
    fireEvent.click(await screen.findByRole('button', { name: 'Iniciar sesión' }))
    expect(replace).toHaveBeenCalledWith('/')
  })

  it('ruta sin token: inválido sin llamar al servidor', async () => {
    vi.stubGlobal('location', { ...window.location, pathname: '/portal/', replace })
    render(<PortalInvitacionPage />)
    expect(await screen.findByText('Enlace no válido')).toBeTruthy()
    expect(m.preview).not.toHaveBeenCalled()
  })

  it('reclamo correcto: envía los datos, inicia sesión y entra al portal', async () => {
    m.preview.mockResolvedValue({ data: VALIDA, error: null })
    m.reclamar.mockResolvedValue({ data: { success: true, email: 'contacto@adcare.test' }, error: null })
    render(<PortalInvitacionPage />)
    await llenarYEnviar()
    await screen.findByText('¡Cuenta creada!')
    expect(m.reclamar).toHaveBeenCalledWith(expect.objectContaining({
      token: TOKEN, nombre: 'Adcare, S.A.', email: 'contacto@adcare.test', telefono: '2222-1111',
      password: 'Clave2026segura', legal_accepted: true, cui_dui: undefined,
    }))
    expect(m.signIn).toHaveBeenCalledWith('contacto@adcare.test', 'Clave2026segura')
  })

  it('contraseñas distintas: no llama al servidor', async () => {
    m.preview.mockResolvedValue({ data: VALIDA, error: null })
    render(<PortalInvitacionPage />)
    await screen.findByText('Portal del residente')
    fireEvent.change(campo(/^Contraseña$/i), { target: { value: 'Clave2026segura' } })
    fireEvent.change(campo(/Confirmar contraseña/i), { target: { value: 'Otra2026segura' } })
    fireEvent.click(screen.getByRole('checkbox'))
    fireEvent.click(screen.getByRole('button', { name: 'Crear mi cuenta' }))
    expect(await screen.findByRole('alert')).toBeTruthy()
    expect(m.reclamar).not.toHaveBeenCalled()
  })

  it('el enlace se gastó mientras llenaba el formulario: cambia a la pantalla de enlace usado', async () => {
    m.preview.mockResolvedValue({ data: VALIDA, error: null })
    m.reclamar.mockResolvedValue({ data: { codigo: 'usada', error: 'Este enlace ya fue usado.' }, error: null })
    render(<PortalInvitacionPage />)
    await llenarYEnviar()
    expect(await screen.findByText('Este enlace ya fue usado')).toBeTruthy()
    expect(m.signIn).not.toHaveBeenCalled()
  })

  it('correo ya registrado: muestra el error en el formulario', async () => {
    m.preview.mockResolvedValue({ data: VALIDA, error: null })
    m.reclamar.mockResolvedValue({ data: { codigo: 'email_en_uso', error: 'Ya existe una cuenta con este correo.' }, error: null })
    render(<PortalInvitacionPage />)
    await llenarYEnviar()
    await waitFor(() => expect(screen.getByRole('alert').textContent).toMatch(/Ya existe una cuenta/))
    expect(screen.getByRole('button', { name: 'Crear mi cuenta' })).toBeTruthy()
  })
})
