// La tarjeta «Informe para el propietario»: nace apagada, valida los correos
// antes de guardar, y «Enviar ahora» guarda primero (el servidor usa los correos
// GUARDADOS) y dice con claridad cuándo el PDF se generó pero no se envió.
import { describe, it, expect, beforeEach, vi } from 'vitest'
import { render, screen, cleanup, fireEvent, waitFor } from '@testing-library/react'

const dom = vi.hoisted(() => ({
  fetchConfig: vi.fn(), fetchEnvios: vi.fn(), guardar: vi.fn(), enviar: vi.fn(), url: vi.fn(), notify: vi.fn(),
}))

vi.mock('../../shared/Dialog', () => ({ notify: dom.notify }))
vi.mock('../../../domain/empresa/informePropietario', async () => {
  const real = await vi.importActual<typeof import('../../../domain/empresa/informePropietario')>('../../../domain/empresa/informePropietario')
  return {
    ...real,
    fetchInformePropietarioConfig: dom.fetchConfig,
    fetchInformePropietarioEnvios: dom.fetchEnvios,
    saveInformePropietarioConfig: dom.guardar,
    enviarInformePropietario: dom.enviar,
    urlInformePropietario: dom.url,
  }
})
vi.mock('../../../lib/supabase', () => ({ supabase: {} }))

import { InformePropietarioConfig } from '../InformePropietarioConfig'

const ENVIO = {
  id: 'e1', periodo_tipo: 'mensual', periodo_desde: '2026-11-01', periodo_hasta: '2026-12-01', origen: 'programado',
  estado: 'enviado', error: null, archivo_path: 'c1/a.pdf', destinatarios: ['duena@x.test'], proyectos: 3, created_at: '2026-12-01T12:10:00Z',
}

beforeEach(() => {
  cleanup()
  Object.values(dom).forEach(f => f.mockReset())
  dom.fetchConfig.mockResolvedValue({ data: { frecuencia: 'apagado', correos_extra: [] }, error: null })
  dom.fetchEnvios.mockResolvedValue({ data: [], error: null })
  dom.guardar.mockResolvedValue({ error: null })
})

const cargar = async () => {
  render(<InformePropietarioConfig companyId="c1" />)
  await waitFor(() => expect(screen.queryByText('Cargando…')).toBeNull())
}
const radio = (nombre: RegExp) => screen.getByRole('radio', { name: nombre }) as HTMLInputElement
const correos = () => screen.getByRole('textbox') as HTMLTextAreaElement

describe('InformePropietarioConfig', () => {
  it('nace apagado y sin informes', async () => {
    await cargar()
    expect(radio(/Apagado/).checked).toBe(true)
    expect(screen.getByText(/Todavía no se ha generado ninguno/)).toBeTruthy()
  })

  it('muestra la configuración guardada', async () => {
    dom.fetchConfig.mockResolvedValue({ data: { frecuencia: 'semanal', correos_extra: ['socio@x.test', 'contador@x.test'] }, error: null })
    await cargar()
    expect(radio(/Semanal/).checked).toBe(true)
    expect(correos().value).toBe('socio@x.test\ncontador@x.test')
  })

  it('guarda la frecuencia elegida y los correos ya limpios', async () => {
    await cargar()
    fireEvent.click(radio(/Mensual/))
    fireEvent.change(correos(), { target: { value: 'socio@x.test, SOCIO@x.test; contador@x.test' } })
    fireEvent.click(screen.getByRole('button', { name: 'Guardar' }))
    await waitFor(() => expect(dom.guardar).toHaveBeenCalledWith('c1', { frecuencia: 'mensual', correos_extra: ['socio@x.test', 'contador@x.test'] }))
    await waitFor(() => expect(dom.notify).toHaveBeenCalledWith(expect.objectContaining({ variant: 'success' })))
  })

  it('un correo inválido NO se guarda y se le dice cuál es', async () => {
    await cargar()
    fireEvent.change(correos(), { target: { value: 'socio@x.test, no-es-correo' } })
    fireEvent.click(screen.getByRole('button', { name: 'Guardar' }))
    await waitFor(() => expect(dom.notify).toHaveBeenCalledWith(expect.objectContaining({ variant: 'warning', text: expect.stringContaining('no-es-correo') })))
    expect(dom.guardar).not.toHaveBeenCalled()
  })

  it('«Enviar ahora» guarda primero y luego pide el informe de la frecuencia elegida', async () => {
    dom.enviar.mockResolvedValue({ data: { estado: 'enviado', envio_id: 'e1', destinatarios: ['duena@x.test'] }, error: null })
    await cargar()
    fireEvent.click(radio(/Semanal/))
    fireEvent.click(screen.getByRole('button', { name: /Enviar ahora el de la semana pasada/ }))
    await waitFor(() => expect(dom.enviar).toHaveBeenCalledWith('semanal'))
    expect(dom.guardar.mock.invocationCallOrder[0]).toBeLessThan(dom.enviar.mock.invocationCallOrder[0])
    await waitFor(() => expect(dom.notify).toHaveBeenCalledWith(expect.objectContaining({ title: 'Informe en camino', text: expect.stringContaining('duena@x.test') })))
  })

  it('con el informe apagado, «Enviar ahora» manda el mensual', async () => {
    dom.enviar.mockResolvedValue({ data: { estado: 'enviado', envio_id: 'e1', destinatarios: [] }, error: null })
    await cargar()
    fireEvent.click(screen.getByRole('button', { name: /Enviar ahora el del mes pasado/ }))
    await waitFor(() => expect(dom.enviar).toHaveBeenCalledWith('mensual'))
  })

  it('si guardar falla, no se envía nada', async () => {
    dom.guardar.mockResolvedValue({ error: 'sin permiso' })
    await cargar()
    fireEvent.click(screen.getByRole('button', { name: /Enviar ahora/ }))
    await waitFor(() => expect(dom.notify).toHaveBeenCalledWith(expect.objectContaining({ variant: 'error', text: 'sin permiso' })))
    expect(dom.enviar).not.toHaveBeenCalled()
  })

  it('«generado pero sin enviar» se avisa como advertencia, no como éxito', async () => {
    dom.enviar.mockResolvedValue({ data: { estado: 'sin_correo', envio_id: 'e2', destinatarios: [] }, error: null })
    await cargar()
    fireEvent.click(screen.getByRole('button', { name: /Enviar ahora/ }))
    await waitFor(() => expect(dom.notify).toHaveBeenCalledWith(expect.objectContaining({ variant: 'warning', title: 'Informe generado, pero no se envió' })))
    expect(dom.notify).not.toHaveBeenCalledWith(expect.objectContaining({ title: 'Informe en camino' }))
  })

  it('el error del servidor (p. ej. el límite de un informe cada 2 minutos) se muestra tal cual', async () => {
    dom.enviar.mockResolvedValue({ data: null, error: 'Ya se generó un informe hace un momento.' })
    await cargar()
    fireEvent.click(screen.getByRole('button', { name: /Enviar ahora/ }))
    await waitFor(() => expect(dom.notify).toHaveBeenCalledWith(expect.objectContaining({ variant: 'error', text: 'Ya se generó un informe hace un momento.' })))
  })

  it('lista los informes y «Ver PDF» abre el enlace firmado', async () => {
    dom.fetchEnvios.mockResolvedValue({ data: [ENVIO, { ...ENVIO, id: 'e0', estado: 'fallido', archivo_path: null, error: 'registros: timeout' }], error: null })
    dom.url.mockResolvedValue({ url: 'https://firmado/a.pdf', error: null })
    const abrir = vi.spyOn(window, 'open').mockReturnValue(null)
    await cargar()
    expect(screen.getAllByText(/Mensual · noviembre de 2026/)).toHaveLength(2)
    expect(screen.getByText('Falló')).toBeTruthy()
    expect(screen.getByText(/registros: timeout/)).toBeTruthy()
    const botones = screen.getAllByRole('button', { name: 'Ver PDF' })
    expect(botones).toHaveLength(1) // el fallido no tiene archivo
    fireEvent.click(botones[0])
    await waitFor(() => expect(abrir).toHaveBeenCalledWith('https://firmado/a.pdf', '_blank', 'noopener'))
    expect(dom.url).toHaveBeenCalledWith('e1')
    abrir.mockRestore()
  })
})
