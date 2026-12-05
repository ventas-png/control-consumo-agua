// Calendario de Manejo de Rentas: una fila por propiedad (agrupadas por
// condominio), una barra por estancia y, con permiso de Contratos, una por
// contrato de arrendamiento. Lo que se fija: qué filas y barras salen, los
// filtros, lo cancelado oculto por defecto, la navegación por fechas y el
// detalle con «Ver en Reservas» / «Ver en Contratos».
import { describe, it, expect, afterEach } from 'vitest'
import { render, screen, fireEvent, cleanup, within } from '@testing-library/react'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom'
import type { ContratoRenta, PropiedadRenta, Proyecto, ReservaUnificada } from '../../../types'
import CalendarioTab from '../tabs/CalendarioTab'

const base = {
  company_id: 'c1', codigo: null, tipo_detalle: null, estado: 'activa', direccion: null, ciudad: null,
  propietario_nombre: null, propietario_telefono: null, propietario_email: null, habitaciones: null, banos: null,
  capacidad: null, area_m2: null, tarifa_base: null, comision_pct: null, notas: null, created_at: '', updated_at: '',
}
const propiedades = [
  { ...base, id: 'a3c', nombre: 'Apto. 3C', tipo_renta: 'corto_plazo', project_id: 'p1', unidad_id: 'u1', codigo: '21B+ 3C' },
  { ...base, id: 'a5b', nombre: 'Apto 5B', tipo_renta: 'corto_plazo', project_id: 'p1', unidad_id: 'u2' },
  { ...base, id: 'a2d', nombre: 'Apto 2D', tipo_renta: 'corto_plazo', project_id: 'p2', unidad_id: 'u3', estado: 'mantenimiento' },
  { ...base, id: 'casa', nombre: 'Casa Lago', tipo_renta: 'corto_plazo', project_id: null, unidad_id: null },
  { ...base, id: 'vieja', nombre: 'Casa Vieja', tipo_renta: 'corto_plazo', project_id: null, unidad_id: null, estado: 'inactiva' },
  { ...base, id: 'lp', nombre: 'Oficina Zona 10', tipo_renta: 'largo_plazo', project_id: null, unidad_id: null },
  { ...base, id: 'loc', nombre: 'Local 4', tipo_renta: 'local_comercial', project_id: 'p1', unidad_id: null },
] as PropiedadRenta[]
const proyectos = [{ id: 'p1', nombre: '21B+' }, { id: 'p2', nombre: 'Edificio SQ' }] as Proyecto[]

const r = (id: string, propiedad_id: string, huesped: string, entrada: string, salida: string, extra: Partial<ReservaUnificada> = {}): ReservaUnificada => ({
  id, origen: 'rentas', propiedad_id, huesped_nombre: huesped, huesped_email: null, huesped_telefono: null,
  fecha_entrada: entrada, fecha_salida: salida, num_huespedes: 2, plataforma: 'airbnb', codigo_confirmacion: 'HMX1',
  monto_noche: null, monto_total: 285.3, estado: 'confirmada', notas: null, politica_cancelacion: null, num_mascotas: 0,
  huesped_pais: null, fecha_reservacion: null, hora_llegada_estimada: null, hora_salida_estimada: null,
  num_adultos: 2, num_ninos: 0, num_bebes: 0, foto_url: null, foto_documento_url: null, ...extra,
})
const reservas = [
  r('r1', 'a3c', 'Jeysson Santisteban', '2026-12-03', '2026-12-06', { estado: 'en_curso' }),
  r('r2', 'a3c', 'Sandra Elmer', '2026-12-06', '2026-12-10'),
  r('r3', 'a5b', 'María De Lourdes', '2026-12-17', '2026-12-18'),
  r('r4', 'casa', 'Carlos Baldizón', '2026-12-08', '2026-12-12', { estado: 'cancelada' }),
  r('r5', 'a5b', 'Vilma Duque', '2027-01-06', '2027-02-02'),
]

const k = (id: string, propiedad_id: string, inquilino: string, inicio: string, fin: string | null, extra: Partial<ContratoRenta> = {}): ContratoRenta => ({
  id, company_id: 'c1', propiedad_id, inquilino_nombre: inquilino, inquilino_identificacion: null, inquilino_telefono: '5555-1234',
  inquilino_email: null, fecha_inicio: inicio, fecha_fin: fin, renta_mensual: 800, deposito: 800, moneda: 'USD', dia_pago: 5,
  estado: 'vigente', notas: null, tipo: 'arrendamiento', created_at: '', updated_at: '', ...extra,
})
const contratos = [
  k('c1', 'lp', 'Inversiones Lux', '2026-06-01', null),
  k('c2', 'loc', 'Ana Ruiz', '2026-01-01', '2026-12-15'),
  k('c3', 'loc', 'Cancelado SA', '2026-12-16', '2027-06-30', { estado: 'cancelado' }),
  // Con el propietario: fija la comisión, no ocupa.
  k('adm', 'a3c', 'Dueño del 3C', '2026-01-01', null, { tipo: 'administracion' }),
]

/** Muestra la ruta actual, para comprobar a dónde lleva «Ver en Reservas». */
function Ubicacion() {
  const l = useLocation()
  return <output aria-label="ruta">{l.pathname}{l.search}</output>
}

/** Sin permiso de Contratos (por defecto) el calendario es sólo de reservas de corto plazo. */
function montar({ lista = reservas, verContratos = false } = {}) {
  return render(
    <MemoryRouter initialEntries={['/rentas/calendario']}>
      <Routes>
        <Route path="*" element={<>
          <CalendarioTab propiedades={propiedades} reservas={lista} proyectos={proyectos} liquidaciones={new Map()}
            contratos={contratos} verContratos={verContratos} hoy="2026-12-04" />
          <Ubicacion />
        </>} />
      </Routes>
    </MemoryRouter>,
  )
}
const fila = (nombre: string) => screen.getByRole('group', { name: new RegExp(`^${nombre.replace(/[.+]/g, '\\$&')}:`) })
const barra = (huesped: string) => screen.queryByRole('button', { name: new RegExp(`Ver la reserva: ${huesped}`) })
const barraContrato = (inquilino: string) => screen.queryByRole('button', { name: new RegExp(`Ver el contrato: ${inquilino}`) })

afterEach(cleanup)

describe('filas y barras', () => {
  it('una fila por propiedad de corto plazo, agrupadas por condominio; las inactivas sin reservas no salen', () => {
    montar()
    expect(fila('Apto. 3C')).toBeTruthy()
    expect(fila('Apto 5B')).toBeTruthy()
    expect(fila('Casa Lago')).toBeTruthy()
    expect(screen.queryByRole('group', { name: /^Oficina Zona 10/ })).toBeNull()
    expect(screen.queryByRole('group', { name: /^Casa Vieja/ })).toBeNull()
    expect(screen.getByText(/🏢 21B\+ · 2/)).toBeTruthy()
    expect(screen.getByText(/🏠 Independientes · 1/)).toBeTruthy()
    expect(within(fila('Apto 2D')).getByText('En mantenimiento')).toBeTruthy()
  })

  it('cada estancia de la ventana es una barra en la fila de su propiedad', () => {
    montar()
    expect(within(fila('Apto. 3C')).getByRole('button', { name: /Jeysson Santisteban.*En curso/ })).toBeTruthy()
    expect(within(fila('Apto. 3C')).getByRole('button', { name: /Sandra Elmer.*Confirmada/ })).toBeTruthy()
    expect(within(fila('Apto 5B')).getByRole('button', { name: /María De Lourdes/ })).toBeTruthy()
    // Fuera de la ventana (2 de dic + 31 días).
    expect(barra('Vilma Duque')).toBeNull()
  })

  it('las canceladas se ocultan hasta pedirlas', () => {
    montar()
    expect(barra('Carlos Baldizón')).toBeNull()
    fireEvent.click(screen.getByRole('checkbox', { name: 'Mostrar canceladas' }))
    expect(within(fila('Casa Lago')).getByRole('button', { name: /Carlos Baldizón.*Cancelada/ })).toBeTruthy()
  })

  it('resume la ocupación del periodo', () => {
    montar()
    // 2 dic + 31 días; 4 propiedades a la vista. Noches: 3C 3+4, 5B 1 = 8 de 124.
    expect(screen.getByText(/Ocupación/).closest('p')?.textContent).toMatch(/Ocupación 6% \(8 de 124 noches\)/)
  })
})

describe('filtros', () => {
  it('por condominio deja sólo sus propiedades y acota el selector de propiedad', () => {
    montar()
    fireEvent.change(screen.getByRole('combobox', { name: 'Filtrar por condominio' }), { target: { value: 'p1' } })
    expect(fila('Apto. 3C')).toBeTruthy()
    expect(screen.queryByRole('group', { name: /^Casa Lago/ })).toBeNull()
    expect(screen.queryByRole('group', { name: /^Apto 2D/ })).toBeNull()
    const opciones = [...(screen.getByRole('combobox', { name: 'Filtrar por propiedad' }) as HTMLSelectElement).options].map(o => o.textContent)
    expect(opciones).toEqual(['Todas las propiedades', 'Apto. 3C', 'Apto 5B'])
  })

  it('las independientes se eligen como un grupo', () => {
    montar()
    fireEvent.change(screen.getByRole('combobox', { name: 'Filtrar por condominio' }), { target: { value: '__independientes' } })
    expect(fila('Casa Lago')).toBeTruthy()
    expect(screen.queryByRole('group', { name: /^Apto\. 3C/ })).toBeNull()
  })

  it('por propiedad deja una sola fila', () => {
    montar()
    fireEvent.change(screen.getByRole('combobox', { name: 'Filtrar por propiedad' }), { target: { value: 'a5b' } })
    expect(within(screen.getByRole('region', { name: 'Calendario de reservas' })).getAllByRole('group')).toHaveLength(1)
    expect(fila('Apto 5B')).toBeTruthy()
  })
})

describe('navegación por fechas', () => {
  it('ir a un mes muestra sus estancias; «Hoy» vuelve', () => {
    montar()
    fireEvent.change(screen.getByRole('combobox', { name: 'Ir al mes' }), { target: { value: '2027-01' } })
    expect(barra('Vilma Duque')).toBeTruthy()
    expect(barra('Sandra Elmer')).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'Hoy' }))
    expect(barra('Sandra Elmer')).toBeTruthy()
  })

  it('las flechas mueven la ventana', () => {
    montar()
    fireEvent.click(screen.getByRole('button', { name: 'Avanzar 14 días' }))
    fireEvent.click(screen.getByRole('button', { name: 'Avanzar 14 días' }))
    // Ventana del 30 de dic al 29 de ene: ya no se ve la del 3 de diciembre.
    expect(barra('Jeysson Santisteban')).toBeNull()
    expect(barra('Vilma Duque')).toBeTruthy()
  })
})

describe('detalle', () => {
  it('tocar una barra abre la reserva y «Ver en Reservas» lleva filtrado a su propiedad y mes', () => {
    montar()
    fireEvent.click(barra('Sandra Elmer')!)
    const d = screen.getByRole('dialog')
    expect(within(d).getByText('Sandra Elmer')).toBeTruthy()
    expect(within(d).getByText(/Airbnb · HMX1/)).toBeTruthy()
    expect(within(d).getByText('4')).toBeTruthy() // noches
    fireEvent.click(within(d).getByRole('button', { name: 'Ver en Reservas' }))
    expect(screen.getByRole('status', { name: 'ruta' }).textContent).toBe('/rentas/reservas?propiedad=a3c&mes=2026-12')
  })
})

describe('sin propiedades de corto plazo', () => {
  it('lo explica en vez de dibujar una rejilla vacía', () => {
    render(
      <MemoryRouter>
        <CalendarioTab propiedades={[propiedades[5]]} reservas={[]} proyectos={[]} liquidaciones={new Map()}
          contratos={[]} verContratos={false} hoy="2026-12-04" />
      </MemoryRouter>,
    )
    expect(screen.getByText('No hay propiedades de corto plazo')).toBeTruthy()
    expect(screen.queryByRole('region', { name: 'Calendario de reservas' })).toBeNull()
  })
})

describe('contratos de largo plazo (con permiso de Contratos)', () => {
  it('las propiedades de largo plazo salen con su contrato; los de administración no se dibujan', () => {
    montar({ verContratos: true })
    expect(screen.getByRole('heading', { name: 'Calendario de ocupación' })).toBeTruthy()
    expect(within(fila('Oficina Zona 10')).getByText('Largo plazo')).toBeTruthy()
    expect(within(fila('Oficina Zona 10')).getByRole('button', { name: /Inversiones Lux.*plazo indefinido.*800\.00\/mes.*Vigente/ })).toBeTruthy()
    expect(within(fila('Local 4')).getByRole('button', { name: /Ver el contrato: Ana Ruiz/ })).toBeTruthy()
    expect(barraContrato('Dueño del 3C')).toBeNull()
    // Las reservas siguen ahí.
    expect(within(fila('Apto. 3C')).getByRole('button', { name: /Sandra Elmer/ })).toBeTruthy()
  })

  it('sin permiso de Contratos, el calendario es sólo de corto plazo', () => {
    montar()
    expect(screen.getByRole('heading', { name: 'Calendario de reservas' })).toBeTruthy()
    expect(screen.queryByRole('group', { name: /^Local 4/ })).toBeNull()
    expect(barraContrato('Inversiones Lux')).toBeNull()
  })

  it('los cancelados se ocultan hasta pedirlos', () => {
    montar({ verContratos: true })
    expect(barraContrato('Cancelado SA')).toBeNull()
    fireEvent.click(screen.getByRole('checkbox', { name: 'Mostrar canceladas' }))
    expect(within(fila('Local 4')).getByRole('button', { name: /Cancelado SA.*Cancelado/ })).toBeTruthy()
  })

  it('el resumen cuenta los días de contrato y los que vencen en el periodo', () => {
    montar({ verContratos: true })
    // 6 propiedades × 31 días. Noches: 3C 7, 5B 1, Oficina 31 (indefinido), Local 4 14 (hasta el 15).
    const texto = screen.getByText(/Ocupación/).closest('p')?.textContent ?? ''
    expect(texto).toMatch(/Ocupación 28% \(53 de 186 noches\)/)
    expect(texto).toMatch(/1 contrato vence/)
    expect(texto).toMatch(/3 libres hoy/)
  })

  it('el filtro por tipo de renta deja sólo ese tipo', () => {
    montar({ verContratos: true })
    fireEvent.change(screen.getByRole('combobox', { name: 'Filtrar por tipo de renta' }), { target: { value: 'largo_plazo' } })
    const region = screen.getByRole('region', { name: 'Calendario de ocupación' })
    expect(within(region).getAllByRole('group').map(g => g.getAttribute('aria-label'))).toEqual(['Oficina Zona 10: 1 contrato en el periodo'])
  })

  it('tocar un contrato abre su detalle y «Ver en Contratos» lleva filtrado a su propiedad', () => {
    montar({ verContratos: true })
    fireEvent.click(barraContrato('Inversiones Lux')!)
    const d = screen.getByRole('dialog')
    expect(within(d).getByText('Plazo indefinido')).toBeTruthy()
    expect(within(d).getByText('5 de cada mes')).toBeTruthy()
    fireEvent.click(within(d).getByRole('button', { name: 'Ver en Contratos' }))
    expect(screen.getByRole('status', { name: 'ruta' }).textContent).toBe('/rentas/contratos?propiedad=lp')
  })
})
