#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
// Verificación EJECUTABLE de 20261231002300_portal_familia_en_pausa_por_renta,
// sobre la cadena REAL de migraciones.
//
//   1 · cadena    bootstrap + TODAS las migraciones anteriores, base vacía
//   2 · escenario la unidad UA rentada (INQ activo) con la familia del dueño
//                 (FAMN, FAMT, FAM0), la del copropietario (FAMC), la del
//                 inquilino (FAMI) y un familiar sin núcleo (FAMX)
//   3 · antes     el hueco EXISTE: con la unidad rentada, la familia del dueño
//                 entra al portal de la unidad
//   4 · migra     la migración DOS veces (la segunda no cambia la huella); la
//                 familia del dueño y la del copropietario quedan en pausa, nadie
//                 más; sin el paso que pausa lo existente, la migración aborta
//   5 · matriz    cada persona, con su sesión, sobre las filas, altas, edición y
//                 RPC de las veinte tablas de pestaña: durante la renta la
//                 familia en pausa no llega a NADA y los demás, igual que antes;
//                 al quitar al inquilino, la familia vuelve EXACTAMENTE a lo de
//                 antes. Y la vida de una renta (fp.comprobar): reactivar a mano,
//                 cambiar lo que verá, darla de alta otra vez, un familiar nuevo,
//                 quitarla, fin de la renta, alta y baja por el personal,
//                 arrendatario desactivado
//   6 · reversa   scripts/reversion-portal-familia-en-pausa.sql (C) deja la
//                 huella igual a la de antes y la familia con acceso
//   7 · mutantes  cada pieza de la migración, quitada o alterada: fp.comprobar
//                 DEBE fallar
//
// USO:  node supabase/tests/portal_familia_en_pausa/run.mjs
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
const VERSION = '20261231002300'
const MIG = join(DIR_MIGRACIONES, `${VERSION}_portal_familia_en_pausa_por_renta.sql`)
const REVERSA = join(RAIZ, 'scripts/reversion-portal-familia-en-pausa.sql')
const HUELLA = join(RAIZ, 'scripts/schema-drift/fingerprint.sql')
const FABRICA = join(AQUI, '../rls_acciones')
const ACCESOS = join(AQUI, '../portal_accesos_rls')

// La familia del dueño y la del copropietario: en pausa mientras haya inquilino.
const EN_PAUSA = ['FAMN', 'FAMT', 'FAM0', 'FAMC']

const trabajo = mkdtempSync(join(tmpdir(), 'pfp-'))
let fallo = false
const ok = m => console.log(`  ✓ ${m}`)
const mal = m => { console.log(`  ✗ ${m}`); fallo = true }
const salir = () => { if (fallo) { console.log('\n❌ portal_familia_en_pausa: hay invariantes incumplidas'); process.exit(1) } }

console.log(`── 1/7 · cadena de migraciones anteriores a ${VERSION}`)
const db = baseAntesDe(VERSION)
const psql = (bd, args, op = {}) => db.psql(['-X', '-q', '-v', 'ON_ERROR_STOP=1', '-d', bd, ...args], { stdio: 'pipe', ...op })
const silencioso = { env: { ...db.entorno, PGOPTIONS: '-c client_min_messages=error' } }
const aplicar = (bd, archivo, unaTx = false) => psql(bd, [...(unaTx ? ['-1'] : []), '-f', archivo], silencioso)
const copia = (de, a) => psql('template1', ['-c', `DROP DATABASE IF EXISTS ${a}`, '-c', `CREATE DATABASE ${a} TEMPLATE ${de}`])
const huella = bd => psql(bd, ['-tA', '-f', HUELLA]).trim().split('\n').sort()
const filas = (bd, sql) => psql(bd, ['-tA', '-F', '\x1f', '-R', '\x1e', '-c', sql], silencioso)
  .split('\x1e').map(l => l.replace(/^\n+|\n+$/g, '')).filter(Boolean).map(l => l.split('\x1f'))

/** Ejecuta `cuerpo` en una transacción que se deshace; devuelve las filas del último SELECT. */
const enTx = (bd, cuerpo, consulta) => {
  const archivo = join(trabajo, 'tx.sql')
  writeFileSync(archivo, ['BEGIN;', '\\o /dev/null', cuerpo, '\\o', '\\pset format unaligned', '\\pset tuples_only on',
    "\\pset fieldsep '\\x1f'", "\\pset recordsep '\\x1e'", consulta, 'ROLLBACK;'].join('\n'))
  return psql(bd, ['-f', archivo], silencioso)
    .split('\x1e').map(l => l.replace(/^\n+|\n+$/g, '')).filter(Boolean).map(l => l.split('\x1f'))
}

/** La matriz de la base, después de `previo` (SQL), deshecho al final. */
const matriz = (bd, previo = '') => {
  const m = new Map()
  for (const [persona, objeto, valor] of enTx(bd, previo, 'SELECT persona, objeto, valor FROM pa.matriz();')) {
    if (objeto) m.set(`${persona} ${objeto}`, valor)
  }
  return m
}

/** Las invariantes incumplidas de la vida de una renta, después de `mutacion`. */
const comprobar = (bd, mutacion = '') => enTx(bd, mutacion, 'SELECT * FROM fp.comprobar();').map(r => r[0])

// El propietario quita a su inquilino, con su sesión.
const FIN_DE_RENTA = `
SELECT ra.id('UA') AS fp_ua, ra.id('INQ_CLI') AS fp_inq \\gset
SELECT set_config('request.jwt.claim.sub', ra.id('RES')::text, true),
       set_config('request.jwt.claim.role', 'authenticated', true);
SET LOCAL ROLE authenticated;
SELECT public.portal_quitar_inquilino(:'fp_ua', :'fp_inq');
RESET ROLE;
SELECT set_config('request.jwt.claim.sub', '', true);`

try {
  psql('template1', ['-c', 'CREATE DATABASE antes TEMPLATE postgres'])
  ok('cadena aplicada sobre una base vacía')

  console.log('── 2/7 · escenario: la unidad rentada y cuatro familias')
  aplicar('antes', join(FABRICA, 'fabricar.sql'))
  aplicar('antes', join(FABRICA, 'padron.sql'))
  // El escenario de portal_accesos_rls abre el borrador de mascota y de
  // vehículo de cada persona ANTES de 20261231002000, cuando todos podían.
  // Aquí esa migración ya está en la cadena: se abren con la selección en NULL
  // («lo de siempre») y después se repone la de cada persona.
  const esc = readFileSync(join(ACCESOS, 'escenario.sql'), 'utf8')
  const iBorr = esc.indexOf('CREATE TABLE pa.borradores')
  const iFin = esc.indexOf('-- Una llamada, deshecha siempre')
  if (iBorr < 0 || iFin < iBorr) throw new Error('no encontré el bloque de borradores en portal_accesos_rls/escenario.sql')
  writeFileSync(join(trabajo, 'escenario-accesos.sql'), esc.slice(0, iBorr) +
    "UPDATE public.unidad_residentes SET accesos = NULL WHERE unidad_id = ra.id('UA');\n" +
    esc.slice(iBorr, iFin) +
    "UPDATE public.unidad_residentes ur SET accesos = p.accesos FROM pa.personas p\n" +
    " WHERE p.tipo IS NOT NULL AND ur.unidad_id = ra.id('UA') AND ur.cliente_id = ra.id(p.alias || '_CLI');\n" +
    esc.slice(iFin))
  aplicar('antes', join(trabajo, 'escenario-accesos.sql'))
  aplicar('antes', join(AQUI, 'escenario.sql'))
  const objetos = filas('antes', `
    SELECT 'ver:' || objeto, '0' FROM pa.filas
    UNION ALL SELECT objeto, 'rls' FROM pa.escrituras
    UNION ALL SELECT objeto, negada FROM pa.rpcs
    ORDER BY 1`).map(([objeto, negada]) => ({ objeto, negada }))
  const personas = filas('antes', 'SELECT alias FROM pa.personas ORDER BY 1').map(r => r[0])
  ok(`${personas.length} personas × ${objetos.length} objetos; INQ arrendatario activo`)

  console.log('── 3/7 · antes: con la unidad rentada, la familia del dueño entra')
  const antes = matriz('antes')
  const entraAntes = enTx('antes', '', `
    SELECT a, (fp.ve(a) ->> 'unidad'), (fp.ve(a) ->> 'portal') FROM unnest(ARRAY[${EN_PAUSA.map(a => `'${a}'`).join(', ')}]) a;`)
  for (const [a, unidad, portal] of entraAntes) {
    if (unidad !== 'true' || portal !== '1') mal(`${a} no entraba antes (unidad=${unidad}, portal=${portal}); la prueba no probaría nada`)
  }
  for (const o of objetos) {
    if (antes.get(`RES ${o.objeto}`) === o.negada) mal(`${o.objeto}: el dueño no llega; el objeto no prueba nada`)
    if (antes.get(`FAMN ${o.objeto}`) === o.negada) mal(`${o.objeto}: FAMN (sin selección) ya estaba negada antes`)
  }
  salir()
  ok(`${EN_PAUSA.join(', ')} entran a la unidad rentada; FAMN llega a los ${objetos.length} objetos (el hueco)`)

  console.log('── 4/7 · la migración, dos veces')
  const huellaAntes = huella('antes')
  copia('antes', 'despues')
  aplicar('despues', MIG, true)
  const h1 = huella('despues')
  aplicar('despues', MIG, true)
  const h2 = huella('despues')
  if (JSON.stringify(h1) === JSON.stringify(h2)) ok('idempotente: la segunda aplicación no cambia la huella')
  else mal('la segunda aplicación cambió la huella')
  const estado = Object.fromEntries(filas('despues', `
    SELECT i.alias, ur.activo::text || '/' || ur.suspendido_por_renta::text
      FROM public.unidad_residentes ur JOIN ra.ids i ON i.id = ur.cliente_id
     WHERE ur.unidad_id = 'c6000000-0000-0000-0000-0000000000a1'`))
  const esperado = { FAMN_CLI: 'false/true', FAMT_CLI: 'false/true', FAM0_CLI: 'false/true', FAMC_CLI: 'false/true',
    FAMI_CLI: 'true/false', FAMX_CLI: 'true/false', INQ_CLI: 'true/false', PROPR_CLI: 'true/false' }
  const difiereEstado = Object.entries(esperado).filter(([k, v]) => estado[k] !== v).map(([k, v]) => `${k}: ${estado[k]} (esperado ${v})`)
  if (difiereEstado.length) mal(`estado después de migrar:\n      ${difiereEstado.join('\n      ')}`)
  else ok('en pausa la familia del dueño y la del copropietario; la del inquilino, la sin núcleo y los titulares, intactos')

  const texto = readFileSync(MIG, 'utf8')
  const i6 = texto.indexOf('-- ─── 6.')
  const i7 = texto.indexOf('-- ─── 7.')
  if (i6 < 0 || i7 < i6) mal('no encontré los pasos 6 y 7 en la migración')
  else {
    writeFileSync(join(trabajo, 'sin-paso-6.sql'), texto.slice(0, i6) + texto.slice(i7))
    copia('antes', 'sinpaso6')
    let aborto = false
    try { aplicar('sinpaso6', join(trabajo, 'sin-paso-6.sql'), true) } catch { aborto = true }
    if (aborto) ok('sin el paso que pausa lo existente, el post-vuelo aborta la migración')
    else mal('sin el paso 6 la migración aplica igual: el post-vuelo no vigila la familia activa en unidades rentadas')
  }
  salir()

  console.log('── 5/7 · matriz y vida de una renta, con la sesión de cada persona')
  /** Desviaciones de la matriz respecto de lo esperado: `negadas` no llegan a nada; el resto, como antes. */
  const desvios = (m, negadas) => {
    const d = []
    for (const p of personas) for (const o of objetos) {
      const clave = `${p} ${o.objeto}`
      const esperado = negadas.includes(p) ? o.negada : antes.get(clave)
      if (m.get(clave) !== esperado) d.push(`${clave}: ${m.get(clave)} (esperado ${esperado})`)
    }
    return d
  }
  const durante = desvios(matriz('despues'), EN_PAUSA)
  if (durante.length) mal(`durante la renta la matriz difiere en ${durante.length}:\n      ${durante.slice(0, 40).join('\n      ')}`)
  else ok(`durante la renta: ${EN_PAUSA.join(', ')} no llegan a nada; los demás, igual que antes (${personas.length * objetos.length} celdas)`)
  const despues = desvios(matriz('despues', FIN_DE_RENTA), ['INQ'])
  if (despues.length) mal(`al terminar la renta la matriz difiere en ${despues.length}:\n      ${despues.slice(0, 40).join('\n      ')}`)
  else ok('al quitar al inquilino: la familia vuelve exactamente a lo de antes y el inquilino ya no llega')
  const vida = comprobar('despues')
  if (vida.length) mal(`la vida de una renta incumple ${vida.length}:\n      ${vida.join('\n      ')}`)
  else ok('vida de una renta: pausa, reactivar a mano, cambiar accesos, alta repetida, familiar nuevo, quitar, fin, personal, desactivar')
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
  else ok('C: huella idéntica a la de antes de la migración')
  const inactivos = filas('revertida', `SELECT count(*) FROM public.unidad_residentes WHERE tipo = 'familiar' AND NOT activo`)[0][0]
  if (inactivos !== '0') mal(`después de revertir quedan ${inactivos} familiares sin acceso`)
  else ok('C: la familia que estaba en pausa recupera el acceso')
  const matrizRevertida = desvios(matriz('revertida'), [])
  if (matrizRevertida.length) mal(`después de revertir la matriz difiere de la de antes en ${matrizRevertida.length}`)
  else ok('C: la matriz vuelve a ser la de antes de la migración')
  salir()

  console.log('── 7/7 · mutantes: sin cada pieza, la vida de una renta falla')
  const enSitio = (firma, de, a) =>
    `DO $m$ BEGIN EXECUTE replace(pg_get_functiondef('public.${firma}'::regprocedure), ${lit(de)}, ${lit(a)}); END $m$;`
  const mutantes = [
    ['sin el trigger que sigue a la renta', 'DROP TRIGGER trg_unidad_residentes_familia_en_pausa ON public.unidad_residentes;'],
    ['el trigger sin DELETE', `DROP TRIGGER trg_unidad_residentes_familia_en_pausa ON public.unidad_residentes;
      CREATE TRIGGER trg_unidad_residentes_familia_en_pausa AFTER INSERT OR UPDATE OF tipo, activo, unidad_id, cliente_id, nucleo_cliente_id
      ON public.unidad_residentes FOR EACH ROW EXECUTE FUNCTION public.unidad_residentes_familia_en_pausa();`],
    ['el trigger sin UPDATE', `DROP TRIGGER trg_unidad_residentes_familia_en_pausa ON public.unidad_residentes;
      CREATE TRIGGER trg_unidad_residentes_familia_en_pausa AFTER INSERT OR DELETE
      ON public.unidad_residentes FOR EACH ROW EXECUTE FUNCTION public.unidad_residentes_familia_en_pausa();`],
    ['sin pausar', enSitio('unidad_familia_sincronizar_renta(uuid)', 'SET activo = false, suspendido_por_renta = true', 'SET activo = activo, suspendido_por_renta = suspendido_por_renta')],
    ['sin devolver el acceso', enSitio('unidad_familia_sincronizar_renta(uuid)', 'SET activo = true, suspendido_por_renta = false', 'SET activo = activo, suspendido_por_renta = suspendido_por_renta')],
    ['sin la familia de los copropietarios', enSitio('unidad_familia_sincronizar_renta(uuid)', "p.tipo = 'propietario'", "p.tipo = 'nadie'")],
    ['sin la coherencia de la marca', 'DROP TRIGGER trg_unidad_residentes_pausa_coherente ON public.unidad_residentes;'],
    ['permite cambiar de núcleo a quien está en pausa', enSitio('unidad_residentes_pausa_coherente()', 'RAISE EXCEPTION', 'RAISE NOTICE')],
    ['portal_actualizar_accesos sólo con activos', enSitio('portal_actualizar_accesos(uuid, uuid, text[])',
      'AND (ur.activo OR ur.suspendido_por_renta)', 'AND ur.activo = true')],
    ['portal_accesos_de_unidad sin la marca', enSitio('portal_accesos_de_unidad(uuid)', 'ur.suspendido_por_renta', 'false')],
    ['portal_mis_accesos_en_pausa vacía', enSitio('portal_mis_accesos_en_pausa()', 'AND ur.suspendido_por_renta', 'AND false')],
  ]
  // Un mutante muere por una invariante incumplida, no porque su SQL no aplique
  // (eso sería un mutante mal escrito, y no probaría nada).
  let vivos = 0
  for (const [nombre, sql] of mutantes) {
    let fallas
    try { fallas = comprobar('despues', sql) } catch (e) {
      mal(`mutante que no aplica: ${nombre}: ${String(e.stderr ?? e.message ?? e).split('\n')[0]}`); vivos++; continue
    }
    if (fallas.length === 0) { mal(`mutante VIVO: ${nombre}`); vivos++ }
    else console.log(`    · ${nombre} → ${fallas[0].slice(0, 110)}`)
  }
  if (!vivos) ok(`los ${mutantes.length} mutantes mueren`)
  salir()

  console.log('\n✅ portal_familia_en_pausa: todas las invariantes se cumplen')
} finally {
  db.destruir()
  rmSync(trabajo, { recursive: true, force: true })
}

/** Literal SQL con comillas simples duplicadas. */
function lit(s) { return `'${s.replaceAll("'", "''")}'` }
