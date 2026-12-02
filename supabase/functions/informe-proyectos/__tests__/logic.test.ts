// Lógica pura del informe para el propietario: qué periodo toca, cómo se corta
// en la zona de la empresa y cómo se suma cada módulo. Los criterios de cifras
// son los de la aplicación (ver cabecera de logic.ts); estas pruebas los fijan.
import { describe, it, expect } from 'vitest'
import {
  destacadosDe, destinatarios, diasEntre, dinero, esCorreo, esFecha, hoyEnZona, inicioDiaUtc, nochesEnRango,
  periodoAnterior, periodoDesde, resumirActividad, resumirAgua, resumirCondominios, resumirRentas,
  rutaArchivo, sumarDias, totalizar, variacionPct,
  type ConteosCondominio, type FilaRegistro, type InformeProyecto, type ResumenAgua, type ResumenCondominios,
} from '../logic'

describe('periodo', () => {
  it('mensual: el mes calendario ANTERIOR completo, comparado contra el previo', () => {
    const p = periodoAnterior('mensual', '2026-12-02')
    expect(p).toMatchObject({ desde: '2026-11-01', hasta: '2026-12-01', desdePrevio: '2026-10-01', dias: 30, etiqueta: 'noviembre de 2026' })
  })
  it('mensual en enero cruza de año; febrero bisiesto tiene 29 días', () => {
    expect(periodoAnterior('mensual', '2027-01-15')).toMatchObject({ desde: '2026-12-01', hasta: '2027-01-01', etiqueta: 'diciembre de 2026', dias: 31 })
    expect(periodoAnterior('mensual', '2028-03-01').dias).toBe(29)
  })
  it('semanal: lunes a domingo de la semana ANTERIOR, sea cual sea el día en que se pida', () => {
    // 2026-12-02 es miércoles; la semana en curso empezó el lunes 30 de noviembre.
    for (const hoy of ['2026-11-30', '2026-12-02', '2026-12-06']) {
      expect(periodoAnterior('semanal', hoy)).toMatchObject({ desde: '2026-11-23', hasta: '2026-11-30', desdePrevio: '2026-11-16', dias: 7 })
    }
    expect(periodoAnterior('semanal', '2026-12-07').desde).toBe('2026-11-30')
  })
  it('la etiqueta semanal nombra el último día INCLUIDO y los dos meses si cruza', () => {
    expect(periodoDesde('semanal', '2026-11-23').etiqueta).toBe('23 al 29 de noviembre de 2026')
    expect(periodoDesde('semanal', '2026-11-30').etiqueta).toBe('30 de noviembre al 6 de diciembre de 2026')
    expect(periodoDesde('semanal', '2026-12-28').etiqueta).toBe('28 de diciembre de 2026 al 3 de enero de 2027')
  })
  it('periodoDesde mensual normaliza al día 1 (el handler rechaza un `desde` que no sea inicio)', () => {
    expect(periodoDesde('mensual', '2026-11-17').desde).toBe('2026-11-01')
  })
  it('aritmética de fechas', () => {
    expect(sumarDias('2026-12-31', 1)).toBe('2027-01-01')
    expect(diasEntre('2026-11-01', '2026-12-01')).toBe(30)
    expect(esFecha('2026-11-01')).toBe(true)
    expect(esFecha('2026-13-01')).toBe(false)
    expect(esFecha('1 de noviembre')).toBe(false)
    expect(esFecha(null)).toBe(false)
  })
})

describe('zona horaria', () => {
  it('«hoy» es la fecha LOCAL de la empresa: a las 03:00 UTC en Guatemala sigue siendo ayer', () => {
    expect(hoyEnZona(new Date('2026-12-01T03:00:00Z'), 'America/Guatemala')).toBe('2026-11-30')
    expect(hoyEnZona(new Date('2026-12-01T07:00:00Z'), 'America/Guatemala')).toBe('2026-12-01')
  })
  it('una zona mal escrita cae a Guatemala en vez de reventar', () => {
    expect(hoyEnZona(new Date('2026-12-01T03:00:00Z'), 'Marte/Olimpo')).toBe('2026-11-30')
    expect(inicioDiaUtc('2026-11-01', 'Marte/Olimpo')).toBe('2026-11-01T06:00:00.000Z')
  })
  it('el día empieza a medianoche LOCAL: 06:00 UTC en Guatemala, 05:00 en Bogotá', () => {
    expect(inicioDiaUtc('2026-11-01', 'America/Guatemala')).toBe('2026-11-01T06:00:00.000Z')
    expect(inicioDiaUtc('2026-11-01', 'America/Bogota')).toBe('2026-11-01T05:00:00.000Z')
    expect(inicioDiaUtc('2026-11-01', 'UTC')).toBe('2026-11-01T00:00:00.000Z')
  })
  it('respeta el horario de verano del día pedido (Madrid: +2 en julio, +1 en enero)', () => {
    expect(inicioDiaUtc('2026-07-01', 'Europe/Madrid')).toBe('2026-06-30T22:00:00.000Z')
    expect(inicioDiaUtc('2026-01-01', 'Europe/Madrid')).toBe('2025-12-31T23:00:00.000Z')
  })
})

describe('destinatarios', () => {
  it('propietarios primero, sin repetidos (sin distinguir mayúsculas) y sin inválidos', () => {
    expect(destinatarios(
      ['Duena@Flores.test', null, 'socio@flores.test'],
      ['duena@flores.test', ' contador@flores.test ', 'no-es-correo', '', undefined],
    )).toEqual(['Duena@Flores.test', 'socio@flores.test', 'contador@flores.test'])
  })
  it('esCorreo rechaza lo que permitiría inyectar cabeceras o varios destinatarios', () => {
    expect(esCorreo('a@b.test')).toBe(true)
    for (const malo of ['a@b', 'a b@c.test', 'a@b.test,c@d.test', 'a@b.test\r\nBcc: x@y.test', '<a@b.test>', 42, null]) {
      expect(esCorreo(malo)).toBe(false)
    }
  })
})

describe('formato', () => {
  it('símbolo pegado, código ISO con espacio', () => {
    expect(dinero(1234.5, 'Q')).toBe('Q1,234.50')
    expect(dinero(1234.5, 'usd')).toBe('USD 1,234.50')
    expect(dinero(0.1 + 0.2, '$')).toBe('$0.30')
  })
  it('variación: sin base no hay porcentaje', () => {
    expect(variacionPct(110, 100)).toBe(10)
    expect(variacionPct(50, 100)).toBe(-50)
    expect(variacionPct(10, 0)).toBeNull()
  })
})

const reg = (o: Partial<FilaRegistro>): FilaRegistro => ({
  fecha: '2026-11-15T12:00:00Z', contador_id: 'k1', consumo: 10, monto_calculado: 100,
  total_a_pagar: null, monto_pagado: 0, estado: 'pendiente', factura_estado: 'emitida', ...o,
})

describe('resumirAgua', () => {
  const inicioUtc = '2026-11-01T06:00:00.000Z'
  const base = { moneda: 'Q', inicioUtc, contadoresActivos: 4, pagos: [], abiertos: [] as FilaRegistro[] }

  it('separa periodo y periodo anterior por el INSTANTE de corte local', () => {
    const a = resumirAgua({
      ...base,
      registros: [
        reg({ fecha: '2026-11-01T05:59:59Z', consumo: 7 }),            // 31-oct 23:59 en Guatemala → previo
        reg({ fecha: '2026-11-01T06:00:00Z', consumo: 10, contador_id: 'k1' }),
        reg({ fecha: '2026-11-20T15:00:00Z', consumo: '12.5', contador_id: 'k2', monto_calculado: '50.25' }),
      ],
    })
    expect(a).toMatchObject({ lecturas: 2, consumo: 22.5, consumoPrevio: 7, facturado: 150.25 })
    expect(a.variacionConsumoPct).toBe(221)
  })

  it('contadores sin lectura = activos − contadores DISTINTOS leídos', () => {
    const a = resumirAgua({ ...base, registros: [reg({ contador_id: 'k1' }), reg({ contador_id: 'k1' }), reg({ contador_id: null })] })
    expect(a.contadoresSinLectura).toBe(3)
    expect(resumirAgua({ ...base, contadoresActivos: 0, registros: [reg({})] }).contadoresSinLectura).toBe(0)
  })

  it('una lectura ANULADA no cuenta en nada, aunque su estado legacy siga en pendiente', () => {
    const anulada = reg({ factura_estado: 'anulada', estado: 'pendiente', consumo: 999, monto_calculado: 999 })
    const a = resumirAgua({ ...base, registros: [anulada, reg({})], abiertos: [anulada] })
    expect(a).toMatchObject({ lecturas: 1, consumo: 10, facturado: 100, porCobrar: 0, recibosPendientes: 0 })
  })

  it('facturado usa monto_calculado y, sólo si falta, total_a_pagar', () => {
    const a = resumirAgua({ ...base, registros: [reg({ monto_calculado: null, total_a_pagar: 80 }), reg({ monto_calculado: 0, total_a_pagar: 80 })] })
    expect(a.facturado).toBe(80)
  })

  it('por cobrar = total − pagado, nunca negativo; mora y pendiente se cuentan aparte', () => {
    const a = resumirAgua({
      ...base, registros: [],
      abiertos: [
        reg({ estado: 'pendiente', monto_calculado: 100, monto_pagado: 30 }),
        reg({ estado: 'mora', monto_calculado: 50, monto_pagado: null }),
        reg({ estado: 'pendiente', monto_calculado: 20, monto_pagado: 45 }), // sobrepago: saldo 0
      ],
    })
    expect(a).toMatchObject({ porCobrar: 120, recibosPendientes: 2, recibosEnMora: 1 })
  })

  it('cobrado de Agua = pagos de recibo; los de cuota o cargo adicional no son suyos', () => {
    const a = resumirAgua({
      ...base, registros: [],
      pagos: [
        { monto: 100, registro_id: 'r1', cuota_id: null, cargo_adicional_id: null },
        { monto: '25.5', registro_id: 'r2', cuota_id: null, cargo_adicional_id: null },
        { monto: 900, registro_id: null, cuota_id: 'c1', cargo_adicional_id: null },
        { monto: 700, registro_id: 'r3', cuota_id: null, cargo_adicional_id: 'x1' },
      ],
    })
    expect(a.cobrado).toBe(125.5)
  })
})

const conteos: ConteosCondominio = {
  reservasAmenidades: 4, ticketsNuevos: 3, ticketsResueltos: 2, ticketsAbiertos: 1, solicitudes: 5,
  reclamos: 1, visitantes: 40, paquetes: 9, rondas: 30, rondasCompletadas: 28,
}

describe('resumirCondominios', () => {
  it('emitido, cartera y morosidad; las anuladas fuera aunque el estado legacy diga moroso', () => {
    const c = resumirCondominios({
      moneda: 'USD', conteos,
      emitidas: [
        { monto: 500, total_a_pagar: null, estado: 'pendiente', cuota_estado: 'emitida', unidad_id: 'u1' },
        { monto: 500, total_a_pagar: null, estado: 'pagado', cuota_estado: 'pagada', unidad_id: 'u2' },
        { monto: 999, total_a_pagar: null, estado: 'pendiente', cuota_estado: 'anulada', unidad_id: 'u3' },
      ],
      abiertas: [
        { monto: 500, total_a_pagar: 525, estado: 'moroso', cuota_estado: 'vencida', unidad_id: 'u1' },
        { monto: 500, total_a_pagar: null, estado: 'pendiente', cuota_estado: 'emitida', unidad_id: 'u1' },
        { monto: 300, total_a_pagar: null, estado: 'pendiente', cuota_estado: 'emitida', unidad_id: 'u4' },
        { monto: 999, total_a_pagar: null, estado: 'moroso', cuota_estado: 'anulada', unidad_id: 'u9' },
      ],
      pagos: [
        { monto: 500, registro_id: null, cuota_id: 'c1', cargo_adicional_id: null },
        { monto: 75, registro_id: null, cuota_id: null, cargo_adicional_id: 'x1' },
        { monto: 60, registro_id: 'r1', cuota_id: null, cargo_adicional_id: null }, // es de Agua
      ],
    })
    expect(c).toMatchObject({
      moneda: 'USD', cuotasEmitidas: 2, montoEmitido: 1000, cobrado: 575,
      porCobrar: 1325, cuotasMorosas: 1, montoMoroso: 525, unidadesConDeuda: 2,
      visitantes: 40, rondasCompletadas: 28,
    })
  })
})

describe('resumirRentas', () => {
  const periodo = periodoDesde('mensual', '2026-11-01')
  const conceptos = [
    { id: 'tarifa', bloque: 'huesped', signo: 1 },
    { id: 'pago', bloque: 'anfitrion', signo: 1 },
    { id: 'comision_plataforma', bloque: 'anfitrion', signo: '-1' },
  ]

  it('noches sólo dentro del rango', () => {
    expect(nochesEnRango('2026-10-29', '2026-11-03', '2026-11-01', '2026-12-01')).toBe(2)
    expect(nochesEnRango('2026-11-28', '2026-12-05', '2026-11-01', '2026-12-01')).toBe(3)
    expect(nochesEnRango('2026-12-05', '2026-12-08', '2026-11-01', '2026-12-01')).toBe(0)
  })

  it('el dinero cuenta entero en el periodo en que la reserva ENTRA; la ocupación, por noches', () => {
    const r = resumirRentas({
      periodo, propiedades: 2, conceptos, contratos: [],
      reservas: [
        // Entró en octubre: aporta 2 noches, ningún dinero ni estadía.
        { id: 'a', origen: 'rentas', fecha_entrada: '2026-10-29', fecha_salida: '2026-11-03', estado: 'completada', monto_total: 900 },
        // Con desglose: lo acreditado es el bloque anfitrión con signo (1000 − 150).
        { id: 'b', origen: 'rentas', fecha_entrada: '2026-11-10', fecha_salida: '2026-11-14', estado: 'completada', monto_total: 5555 },
        // Sin desglose: monto_total, en USD por defecto.
        { id: 'c', origen: 'condominio', fecha_entrada: '2026-11-28', fecha_salida: '2026-12-05', estado: 'confirmada', monto_total: '300' },
      ],
      liquidaciones: [
        { reserva_id: 'b', reserva_str_id: null, moneda: 'GTQ', importes: { tarifa: 1200, pago: 1000, comision_plataforma: 150 }, cancelacion_tipo: null, cancelacion_ingreso: null },
      ],
    })
    expect(r).toMatchObject({ propiedades: 2, estadias: 2, nochesOcupadas: 9, ocupacionPct: 15, cancelaciones: 0 })
    expect(r.ingresos).toEqual({ GTQ: 850, USD: 300 })
  })

  it('una cancelada cuenta como cancelación y sólo aporta lo que quedó a favor', () => {
    const r = resumirRentas({
      periodo, propiedades: 1, conceptos, contratos: [],
      reservas: [
        { id: 'p', origen: 'rentas', fecha_entrada: '2026-11-05', fecha_salida: '2026-11-08', estado: 'cancelada', monto_total: 400 },
        { id: 'q', origen: 'rentas', fecha_entrada: '2026-11-12', fecha_salida: '2026-11-15', estado: 'cancelada', monto_total: 400 },
        { id: 'z', origen: 'rentas', fecha_entrada: '2026-10-12', fecha_salida: '2026-10-15', estado: 'cancelada', monto_total: 400 },
      ],
      liquidaciones: [
        { reserva_id: 'p', reserva_str_id: null, moneda: 'USD', importes: null, cancelacion_tipo: 'penalizacion', cancelacion_ingreso: 120 },
        { reserva_id: 'q', reserva_str_id: null, moneda: 'USD', importes: null, cancelacion_tipo: 'reembolso_total', cancelacion_ingreso: 400 },
      ],
    })
    expect(r).toMatchObject({ estadias: 0, nochesOcupadas: 0, cancelaciones: 2 })
    expect(r.ingresos).toEqual({ USD: 120 })
  })

  it('la liquidación de una reserva de condominio no se confunde con una de rentas con el mismo id', () => {
    const r = resumirRentas({
      periodo, propiedades: 1, conceptos, contratos: [],
      reservas: [{ id: 'x', origen: 'condominio', fecha_entrada: '2026-11-05', fecha_salida: '2026-11-06', estado: 'completada', monto_total: 70 }],
      liquidaciones: [{ reserva_id: 'x', reserva_str_id: null, moneda: 'EUR', importes: { pago: 999 }, cancelacion_tipo: null, cancelacion_ingreso: null }],
    })
    expect(r.ingresos).toEqual({ USD: 70 })
  })

  it('la renta de contratos entra sólo en el informe MENSUAL y sólo si el contrato cubre el mes', () => {
    const contratos = [
      { renta_mensual: 800, moneda: 'USD', fecha_inicio: '2026-01-01', fecha_fin: null, estado: 'vigente' },
      { renta_mensual: 500, moneda: 'GTQ', fecha_inicio: '2026-11-30', fecha_fin: '2027-11-29', estado: 'vigente' },
      { renta_mensual: 999, moneda: 'USD', fecha_inicio: '2026-01-01', fecha_fin: '2026-10-31', estado: 'finalizado' },
      { renta_mensual: 999, moneda: 'USD', fecha_inicio: '2026-01-01', fecha_fin: null, estado: 'cancelado' },
      { renta_mensual: 999, moneda: 'USD', fecha_inicio: '2026-12-01', fecha_fin: null, estado: 'vigente' },
    ]
    const mensual = resumirRentas({ periodo, propiedades: 2, conceptos, contratos, reservas: [], liquidaciones: [] })
    expect(mensual.ingresos).toEqual({ USD: 800, GTQ: 500 })
    const semanal = resumirRentas({ periodo: periodoDesde('semanal', '2026-11-23'), propiedades: 2, conceptos, contratos, reservas: [], liquidaciones: [] })
    expect(semanal.ingresos).toEqual({})
  })

  it('la ocupación no pasa de 100% aunque haya reservas solapadas, y sin propiedades es 0', () => {
    const llena = { fecha_entrada: '2026-11-01', fecha_salida: '2026-12-01', estado: 'completada', monto_total: 0 }
    const r = resumirRentas({
      periodo, propiedades: 1, conceptos, contratos: [], liquidaciones: [],
      reservas: [{ id: 'a', origen: 'rentas', ...llena }, { id: 'b', origen: 'rentas', ...llena }],
    })
    expect(r).toMatchObject({ nochesOcupadas: 30, ocupacionPct: 100 })
    expect(resumirRentas({ periodo, propiedades: 0, conceptos, contratos: [], liquidaciones: [], reservas: [] }).ocupacionPct).toBe(0)
  })
})

describe('resumirActividad', () => {
  it('cuenta por persona, módulo y acción; ordena de mayor a menor y corta en el tope', () => {
    const filas = [
      ...Array(5).fill({ usuario_nombre: 'Ana', modulo: 'Agua', accion: 'crear' }),
      ...Array(3).fill({ usuario_nombre: 'Luis', modulo: 'Tickets', accion: 'cerrar' }),
      { usuario_nombre: '  ', modulo: null, accion: 'reabrir' },
    ]
    const a = resumirActividad(filas, 2)
    expect(a.total).toBe(9)
    expect(a.porUsuario).toEqual([['Ana', 5], ['Luis', 3]])
    expect(a.porModulo).toEqual([['Agua', 5], ['Tickets', 3]])
    expect(a.porAccion).toEqual([['Altas', 5], ['Cierres', 3], ['reabrir', 1]])
  })
  it('sin filas, todo vacío', () => {
    expect(resumirActividad([])).toEqual({ total: 0, porUsuario: [], porModulo: [], porAccion: [] })
  })
})

const agua = (o: Partial<ResumenAgua> = {}): ResumenAgua => ({
  moneda: 'Q', lecturas: 100, contadoresActivos: 100, contadoresSinLectura: 0, consumo: 1000, consumoPrevio: 1000,
  variacionConsumoPct: 0, facturado: 5000, cobrado: 4000, porCobrar: 1500, recibosPendientes: 10, recibosEnMora: 0, ...o,
})
const condominio = (o: Partial<ResumenCondominios> = {}): ResumenCondominios => ({
  moneda: 'Q', cuotasEmitidas: 10, montoEmitido: 2000, cobrado: 1800, porCobrar: 400, cuotasMorosas: 0, montoMoroso: 0,
  unidadesConDeuda: 0, ...conteos, ticketsAbiertos: 0, reclamos: 0, ...o,
})
const actividad = resumirActividad([{ usuario_nombre: 'Ana', modulo: 'Agua', accion: 'crear' }])

describe('destacadosDe', () => {
  it('un proyecto sin novedades no inventa frases', () => {
    expect(destacadosDe({ id: '1', nombre: 'P', agua: agua(), condominios: condominio(), actividad })).toEqual([])
  })
  it('avisa de lo que el propietario debe ver, con sus cifras y el singular correcto', () => {
    const d = destacadosDe({
      id: '1', nombre: 'P', actividad,
      agua: agua({ variacionConsumoPct: 14, consumo: 6240, consumoPrevio: 5480, contadoresSinLectura: 1, recibosEnMora: 1, porCobrar: 300 }),
      condominios: condominio({ cuotasMorosas: 2, montoMoroso: 800, unidadesConDeuda: 1 }),
    }, 10)
    expect(d).toEqual([
      'El consumo de agua subió 14% frente al periodo anterior (6,240 m³ contra 5,480 m³).',
      '1 contador activo quedó sin lectura en el periodo, de 100.',
      'Agua: 1 recibo en mora; Q300.00 por cobrar en total.',
      'Condominio: 2 cuotas morosas por Q800.00, en 1 unidad con deuda.',
    ])
  })
  it('una variación menor al 10% no es noticia; una bajada sí se nombra como bajada', () => {
    expect(destacadosDe({ id: '1', nombre: 'P', actividad, agua: agua({ variacionConsumoPct: 9 }) })).toEqual([])
    expect(destacadosDe({ id: '1', nombre: 'P', actividad, agua: agua({ variacionConsumoPct: -25, consumo: 750 }) })[0]).toContain('bajó 25%')
  })
  it('equipo sin actividad y rentas con baja ocupación se señalan; respeta el tope', () => {
    const p = {
      id: '1', nombre: 'P', actividad: resumirActividad([]),
      rentas: { propiedades: 2, estadias: 1, nochesOcupadas: 3, ocupacionPct: 5, cancelaciones: 1, ingresos: {} },
    }
    expect(destacadosDe(p)).toEqual([
      'Rentas: 1 reserva cancelada en el periodo.',
      'Rentas: ocupación de 5% (3 noches ocupadas).',
      'El equipo no registró actividad en la bitácora durante el periodo.',
    ])
    expect(destacadosDe(p, 1)).toHaveLength(1)
  })
})

describe('totalizar', () => {
  it('suma Agua y Condominio POR MONEDA y nunca mezcla monedas; Rentas va aparte', () => {
    const proyectos: InformeProyecto[] = [
      { id: '1', nombre: 'A', agua: agua(), condominios: condominio(), actividad, destacados: [] },
      { id: '2', nombre: 'B', condominios: condominio({ moneda: 'USD', montoEmitido: 900, cobrado: 100, porCobrar: 50 }), actividad, destacados: [],
        rentas: { propiedades: 1, estadias: 1, nochesOcupadas: 3, ocupacionPct: 10, cancelaciones: 0, ingresos: { USD: 250, GTQ: 40 } } },
      { id: null, nombre: 'Sin proyecto', actividad: resumirActividad([]), destacados: [],
        rentas: { propiedades: 1, estadias: 0, nochesOcupadas: 0, ocupacionPct: 0, cancelaciones: 0, ingresos: { USD: 10 } } },
    ]
    expect(totalizar(proyectos)).toEqual({
      totales: [
        { moneda: 'Q', facturado: 7000, cobrado: 5800, porCobrar: 1900 },
        { moneda: 'USD', facturado: 900, cobrado: 100, porCobrar: 50 },
      ],
      rentas: { USD: 260, GTQ: 40 },
      lecturas: 100, consumo: 1000, acciones: 2,
    })
  })
})

describe('rutaArchivo', () => {
  it('cuelga del id de la empresa (es el aislamiento del bucket) y no deja caracteres raros', () => {
    const ruta = rutaArchivo('c1', periodoDesde('mensual', '2026-11-01'), '2026-12-02T12:10:00.123Z')
    expect(ruta).toBe('c1/2026-11-01_mensual_2026-12-02T12-10-00-123Z.pdf')
    expect(ruta.split('/')).toHaveLength(2)
  })
})
