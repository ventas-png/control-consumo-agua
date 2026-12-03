#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
// Verificación EJECUTABLE de 20261231002000_portal_accesos_en_rls, sobre la
// cadena REAL de migraciones (no un fixture: las políticas que se prueban son
// las que producción tiene, con todas sus ramas de personal y de residente).
//
//   1 · cadena    bootstrap + TODAS las migraciones anteriores, base vacía
//   2 · escenario la unidad UA con ocho personas (dueño, personal,
//                 copropietario con selección, familia sin selección, con una
//                 sección, sin ninguna, sólo correspondencia, inquilino) y una
//                 fila FABRICADA desde el catálogo en cada tabla de pestaña
//   3 · antes     el hueco EXISTE: la familia «sólo Mi unidad» lee, da de alta,
//                 edita y llama a las RPC de todas las secciones. Si no, la
//                 prueba no probaría nada.
//   4 · migra     la migración DOS veces: la segunda no cambia la huella del
//                 auditor de drift; ninguna política existente cambia y se
//                 agregan exactamente las veinte RESTRICTIVE
//   5 · matriz    cada persona, con su sesión y el rol authenticated: lo que su
//                 selección permite queda EXACTAMENTE como antes; lo que no,
//                 negado (0 filas, 'rls' o el mensaje de rechazo de la RPC).
//                 El dueño, el copropietario, la familia sin selección y el
//                 personal: todo igual que antes.
//   6 · reversa   scripts/reversion-portal-accesos-rls.sql (C + D + E) deja la
//                 huella del esquema igual a la de antes de la migración
//   7 · mutantes  cada política sin crear y cada RPC con la membresía vieja:
//                 la matriz DEBE fallar
//
// USO:  node supabase/tests/portal_accesos_rls/run.mjs
// Requiere binarios de PostgreSQL. No toca ningún proyecto remoto.
// ════════════════════════════════════════════════════════════════════════════
import { readFileSync, writeFileSync, mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { DIR_MIGRACIONES } from '../../../scripts/schema-drift/reconstruir.mjs'
import { baseAntesDe } from '../../../scripts/rls-acciones/generar.mjs'

const AQUI = dirname(fileURLToPath(import.meta.url))
const RAIZ = join(AQUI, '../../..')
const VERSION = '20261231002000'
const MIG = join(DIR_MIGRACIONES, `${VERSION}_portal_accesos_en_rls.sql`)
const REVERSA = join(RAIZ, 'scripts/reversion-portal-accesos-rls.sql')
const HUELLA = join(RAIZ, 'scripts/schema-drift/fingerprint.sql')
const FABRICA = join(AQUI, '../rls_acciones')

// Lo que la selección de cada persona le deja ver (el dueño legado, el personal,
// el copropietario y la familia sin selección: todo).
const PERMITE = {
  RES: () => true,
  ADM: () => true,
  PROPR: () => true,
  FAMN: () => true,
  FAMT: a => a === 'tickets',
  FAM0: () => false,
  FAMC: a => a === 'correspondencia',
  INQ: a => ['cuenta', 'visitantes', 'paquetes'].includes(a),
}

const TABLAS = ['reservas_amenidades', 'prestamos_equipo', 'cuotas_condominio', 'avisos_cobro', 'recibos_digitales',
  'historial_saldos_unidad', 'cargos_adicionales_unidad', 'recargos_mora', 'convenios_cuota_cond',
  'planes_pago_condominio', 'cobranza_judicial', 'gestion_cobranza', 'tickets_mantenimiento', 'visitantes',
  'visitas_frecuentes', 'paquetes_recibidos', 'comunicados_condominio', 'solicitud_mudanza_unidad', 'mascotas',
  'vehiculos_residentes']
const RPCS = {
  'portal_reservar_amenidad(uuid, uuid, date, time without time zone, time without time zone, integer, text, text, boolean, jsonb)': 'reservas',
  'portal_cancelar_reserva(uuid)': 'reservas',
  'paquete_autorizar_salida(uuid, text, text, text, text, text, text[], text)': 'paquetes',
  'paquete_firmar_recepcion(uuid, text, text)': 'paquetes',
  'portal_reservar_mascota(uuid)': 'mascotas',
  'portal_enviar_mascota(uuid, jsonb, jsonb)': 'mascotas',
  'portal_reservar_vehiculo(uuid)': 'vehiculos',
  'portal_enviar_vehiculo(uuid, jsonb, jsonb)': 'vehiculos',
}

const trabajo = mkdtempSync(join(tmpdir(), 'par-'))
let fallo = false
const ok = m => console.log(`  ✓ ${m}`)
const mal = m => { console.log(`  ✗ ${m}`); fallo = true }
const salir = () => { if (fallo) { console.log('\n❌ portal_accesos_rls: hay invariantes incumplidas'); process.exit(1) } }

console.log(`── 1/7 · cadena de migraciones anteriores a ${VERSION}`)
const db = baseAntesDe(VERSION)
const psql = (bd, args, op = {}) => db.psql(['-X', '-q', '-v', 'ON_ERROR_STOP=1', '-d', bd, ...args], { stdio: 'pipe', ...op })
const silencioso = { env: { ...db.entorno, PGOPTIONS: '-c client_min_messages=error' } }
const aplicar = (bd, archivo, unaTx = false) => psql(bd, [...(unaTx ? ['-1'] : []), '-f', archivo], silencioso)
const copia = (de, a) => psql('template1', ['-c', `DROP DATABASE IF EXISTS ${a}`, '-c', `CREATE DATABASE ${a} TEMPLATE ${de}`])
const huella = bd => psql(bd, ['-tA', '-f', HUELLA]).trim().split('\n').sort()
const filas = (bd, sql) => psql(bd, ['-tA', '-F', '\x1f', '-R', '\x1e', '-c', sql], silencioso)
  .split('\x1e').map(l => l.replace(/^\n+|\n+$/g, '')).filter(Boolean).map(l => l.split('\x1f'))

/** La matriz de la base, con una mutación opcional que se deshace al final. */
const matriz = (bd, mutacion = '') => {
  const archivo = join(trabajo, 'matriz.sql')
  writeFileSync(archivo, ['BEGIN;', mutacion, '\\pset format unaligned', '\\pset tuples_only on',
    "\\pset fieldsep '\\x1f'", "\\pset recordsep '\\x1e'", 'SELECT persona, objeto, valor FROM pa.matriz();', 'ROLLBACK;'].join('\n'))
  const salida = psql(bd, ['-f', archivo], silencioso)
  const m = new Map()
  for (const r of salida.split('\x1e')) {
    const [persona, objeto, valor] = r.replace(/^\n+|\n+$/g, '').split('\x1f')
    if (objeto) m.set(`${persona} ${objeto}`, valor)
  }
  return m
}

/** Políticas de las tablas de pestaña, tal como están (para comparar). */
const politicas = bd => filas(bd, `
  SELECT tablename, policyname, cmd, permissive, array_to_string(roles, ','), coalesce(qual, ''), coalesce(with_check, '')
    FROM pg_policies
   WHERE schemaname = 'public' AND tablename IN (${TABLAS.map(t => `'${t}'`).join(', ')}, 'comentarios_ticket')
   ORDER BY 1, 2`).map(r => r.join(' | '))

try {
  psql('template1', ['-c', 'CREATE DATABASE antes TEMPLATE postgres'])
  ok('cadena aplicada sobre una base vacía')

  console.log('── 2/7 · escenario: la unidad, sus personas y una fila por tabla de pestaña')
  aplicar('antes', join(FABRICA, 'fabricar.sql'))
  aplicar('antes', join(FABRICA, 'padron.sql'))
  aplicar('antes', join(AQUI, 'escenario.sql'))
  const objetos = filas('antes', `
    SELECT 'ver:' || objeto, acceso, '0' FROM pa.filas
    UNION ALL SELECT objeto, acceso, 'rls' FROM pa.escrituras
    UNION ALL SELECT objeto, acceso, negada FROM pa.rpcs
    ORDER BY 1`).map(([objeto, acceso, negada]) => ({ objeto, acceso, negada }))
  const personas = Object.keys(PERMITE)
  ok(`${personas.length} personas × ${objetos.length} objetos (${objetos.filter(o => o.objeto.startsWith('ver:')).length} filas, ` +
     `${objetos.filter(o => /^(alta|editar):/.test(o.objeto)).length} escrituras, ${objetos.filter(o => o.objeto.startsWith('rpc:')).length} RPC)`)
  const cubiertas = new Set(objetos.filter(o => o.objeto.startsWith('ver:')).map(o => o.objeto.slice(4).split(':')[0]))
  const sinFila = TABLAS.filter(t => !cubiertas.has(t))
  if (sinFila.length) mal(`tablas de la migración sin fila en el escenario: ${sinFila.join(', ')}`)
  const sinRpc = Object.keys(RPCS).map(f => f.split('(')[0]).filter(f => !objetos.some(o => o.objeto === `rpc:${f}`))
  if (sinRpc.length) mal(`RPC de la migración sin llamada en el escenario: ${sinRpc.join(', ')}`)
  salir()

  console.log('── 3/7 · antes: la familia «sólo Mi unidad» llega a todo')
  const antes = matriz('antes')
  for (const o of objetos) {
    const dueno = antes.get(`RES ${o.objeto}`)
    const fam0 = antes.get(`FAM0 ${o.objeto}`)
    if (dueno === undefined || dueno === o.negada) mal(`${o.objeto}: el dueño no llega (${dueno}); el objeto no prueba nada`)
    if (fam0 === undefined || fam0 === o.negada) mal(`${o.objeto}: FAM0 ya estaba negada antes (${fam0}); el hueco no se reproduce`)
  }
  salir()
  ok(`los ${objetos.length} objetos: el dueño llega y FAM0 también (el hueco)`)

  console.log('── 4/7 · la migración, dos veces')
  const huellaAntes = huella('antes')
  const politicasAntes = politicas('antes')
  copia('antes', 'despues')
  aplicar('despues', MIG, true)
  const h1 = huella('despues')
  aplicar('despues', MIG, true)
  const h2 = huella('despues')
  if (JSON.stringify(h1) === JSON.stringify(h2)) ok('idempotente: la segunda aplicación no cambia la huella')
  else mal('la segunda aplicación cambió la huella')
  const politicasDespues = politicas('despues')
  const nuevas = politicasDespues.filter(p => !politicasAntes.includes(p))
  const perdidas = politicasAntes.filter(p => !politicasDespues.includes(p))
  if (perdidas.length) mal(`políticas existentes cambiadas o quitadas:\n      ${perdidas.join('\n      ')}`)
  else ok(`ninguna de las ${politicasAntes.length} políticas existentes cambió`)
  const esperadas = TABLAS.map(t => `${t}_accesos_portal`)
  const nombresNuevas = nuevas.map(p => p.split(' | ')[1])
  const malNuevas = nuevas.filter(p => { const c = p.split(' | '); return c[2] !== 'ALL' || c[3] !== 'RESTRICTIVE' || c[4] !== 'authenticated' })
  if (JSON.stringify([...nombresNuevas].sort()) !== JSON.stringify([...esperadas].sort())) mal(`políticas nuevas inesperadas: ${nombresNuevas.join(', ')}`)
  else if (malNuevas.length) mal(`políticas nuevas que no son RESTRICTIVE FOR ALL TO authenticated: ${malNuevas.join('; ')}`)
  else ok(`agrega exactamente las ${esperadas.length} políticas RESTRICTIVE FOR ALL TO authenticated`)
  salir()

  console.log('── 5/7 · matriz: cada persona con su sesión')
  /** Desviaciones de la matriz `m` respecto de lo esperado. */
  const desvios = m => {
    const d = []
    for (const p of personas) for (const o of objetos) {
      const clave = `${p} ${o.objeto}`
      const esperado = PERMITE[p](o.acceso) ? antes.get(clave) : o.negada
      if (m.get(clave) !== esperado) d.push(`${clave}: ${m.get(clave)} (esperado ${esperado})`)
    }
    return d
  }
  const d = desvios(matriz('despues'))
  if (d.length) mal(`la matriz difiere en ${d.length}:\n      ${d.slice(0, 40).join('\n      ')}`)
  else ok(`${personas.length * objetos.length} celdas: lo permitido igual que antes, lo vedado negado`)
  salir()

  console.log('── 6/7 · la reversión deja el esquema como antes')
  const lineas = readFileSync(REVERSA, 'utf8').split('\n')
  const desde = lineas.findIndex(l => l.startsWith('-- ── C ·'))
  const reversa = lineas.slice(desde).filter(l => l.startsWith('-- ') && !l.startsWith('-- ── ')).map(l => l.slice(3)).join('\n')
  writeFileSync(join(trabajo, 'reversa.sql'), reversa)
  copia('despues', 'revertida')
  aplicar('revertida', join(trabajo, 'reversa.sql'), true)
  const hr = huella('revertida')
  const difiere = [...hr.filter(l => !huellaAntes.includes(l)), ...huellaAntes.filter(l => !hr.includes(l))]
  if (difiere.length) mal(`la reversión no vuelve a la huella de antes:\n      ${difiere.slice(0, 10).join('\n      ')}`)
  else ok('C + D + E: huella idéntica a la de antes de la migración')
  salir()

  console.log('── 7/7 · mutantes: sin cada política o con cada RPC vieja, la matriz falla')
  const mutantes = [
    ...TABLAS.map(t => [`sin ${t}_accesos_portal`, `DROP POLICY ${t}_accesos_portal ON public.${t};`]),
    ...Object.entries(RPCS).map(([firma, acceso]) => [`${firma.split('(')[0]} con mis_unidades_ids()`,
      `DO $m$ BEGIN EXECUTE replace(pg_get_functiondef('public.${firma}'::regprocedure), ` +
      `'public.mis_unidades_ids_con(''${acceso}'')', 'public.mis_unidades_ids()'); END $m$;`]),
  ]
  let vivos = 0
  for (const [nombre, sql] of mutantes) {
    const dm = desvios(matriz('despues', sql))
    if (dm.length === 0) { mal(`mutante VIVO: ${nombre}`); vivos++ }
  }
  if (!vivos) ok(`los ${mutantes.length} mutantes mueren`)
  salir()

  console.log('\n✅ portal_accesos_rls: todas las invariantes se cumplen')
} finally {
  db.destruir()
  rmSync(trabajo, { recursive: true, force: true })
}
