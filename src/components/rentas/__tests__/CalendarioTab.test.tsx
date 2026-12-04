// Calendario de reservas de Manejo de Rentas: una fila por propiedad de corto
// plazo (agrupadas por condominio) y una barra por estancia. Lo que se fija: qué
// filas y barras salen, los filtros por condominio y propiedad, las canceladas
// ocultas por defecto, la navegación por fechas y el detalle con «Ver en Reservas».
import { describe, it, expect, afterEach } from 'vitest'
import { render, screen, fireEvent, cleanup, within } from '@testing-library/react'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom'
import type { PropiedadRenta, Proyecto, ReservaUnificada } from '../../../types'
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

/** Muestra la ruta actual, para comprobar a dónde lleva «Ver en Reservas». */
function Ubicacion() {
  const l = useLocation()
  return <output aria-label="ruta">{l.pathname}{l.search}</output>
}

function montar(lista = reservas) {
  return render(
    <MemoryRouter initialEntries={['/rentas/calendario']}>
      <Routes>
        <Route path="*" element={<>
          <CalendarioTab propiedades={propiedades} reservas={lista} proyectos={proyectos} liquidaciones={new Map()} hoy="2026-12-04" />
          <Ubicacion />
        </>} />
      </Routes>
    </MemoryRouter>,
  )
}
const fila = (nombre: string) => screen.getByRole('group', { name: new RegExp(`^${nombre.replace(/[.+]/g, '\\$&')}:`) })
const barra = (huesped: string) => screen.queryByRole('button', { name: new RegExp(`Ver la reserva: ${huesped}`) })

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
        <CalendarioTab propiedades={[propiedades[5]]} reservas={[]} proyectos={[]} liquidaciones={new Map()} hoy="2026-12-04" />
      </MemoryRouter>,
    )
    expect(screen.getByText('No hay propiedades de corto plazo')).toBeTruthy()
    expect(screen.queryByRole('region', { name: 'Calendario de reservas' })).toBeNull()
  })
})
