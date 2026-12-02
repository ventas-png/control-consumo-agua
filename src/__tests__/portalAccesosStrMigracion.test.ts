// Guard ESTÁTICO de 20261231001900 (accesos por persona en el portal y estado
// mensual STR del propietario). La suite SQL supabase/tests/portal_accesos_str
// lo prueba contra Postgres; esto cuida lo que un CREATE OR REPLACE descuidado
// podría perder sin que nadie corra esa suite: el aislamiento de las RPC, que el
// inquilino nunca reciba el estado STR y que a los huéspedes no se les filtren
// datos de contacto.
import { describe, it, expect } from 'vitest'
import { readFileSync, existsSync } from 'node:fs'
import { resolve } from 'node:path'

const ARCHIVO = '20261231001900_portal_accesos_por_miembro_y_str.sql'
const sql = readFileSync(resolve('supabase/migrations', ARCHIVO), 'utf8')
const sinComentarios = sql.replace(/^[ \t]*--.*$/gm, '')

/** Cuerpo de una función: desde su CREATE hasta el `$fn$;` que la cierra. */
function cuerpo(firma: string): string {
  const i = sinComentarios.search(new RegExp(`CREATE (OR REPLACE )?FUNCTION public\\.${firma}\\(`))
  expect(i, `falta ${firma}`).toBeGreaterThanOrEqual(0)
  return sinComentarios.slice(i, sinComentarios.indexOf('$fn$;', i))
}

const PUBLICAS = {
  portal_registrar_familiar: 'uuid, text, text, text, date, text, text[]',
  portal_registrar_inquilino: 'uuid, text, text, text, date, text, text[]',
  portal_actualizar_accesos: 'uuid, uuid, text[]',
  portal_accesos_de_unidad: 'uuid',
  portal_str_estado_mes: 'uuid, text',
} as const

describe(`${ARCHIVO}`, () => {
  it('las RPC del portal son SECURITY DEFINER, sin PUBLIC ni anon, para authenticated', () => {
    for (const [fn, args] of Object.entries(PUBLICAS)) {
      expect(cuerpo(fn)).toContain('SECURITY DEFINER')
      expect(sinComentarios).toContain(`REVOKE ALL ON FUNCTION public.${fn}(${args}) FROM PUBLIC, anon;`)
      expect(sinComentarios).toContain(`GRANT EXECUTE ON FUNCTION public.${fn}(${args}) TO authenticated;`)
    }
  })

  it('las de escritura fijan search_path vacío y exigen rol cliente dueño de la unidad', () => {
    for (const fn of ['portal_registrar_familiar', 'portal_registrar_inquilino', 'portal_actualizar_accesos']) {
      const c = cuerpo(fn)
      expect(c).toMatch(/SET search_path = ''/)
      expect(c).toContain("public.current_user_role() IS DISTINCT FROM 'cliente'")
      expect(c).toContain('public.mis_unidades_propietario_ids()')
    }
  })

  it('al inquilino nunca el estado STR; la familia del inquilino, dentro de lo del inquilino', () => {
    expect(cuerpo('portal_registrar_inquilino')).toContain('PORTAL_ACCESO_STR_SOLO_FAMILIA')
    const act = cuerpo('portal_actualizar_accesos')
    expect(act).toContain('PORTAL_ACCESO_STR_SOLO_FAMILIA')
    expect(act).toContain('PORTAL_ACCESO_FUERA_DEL_INQUILINO')
    expect(cuerpo('portal_registrar_familiar')).toContain('PORTAL_ACCESO_FUERA_DEL_INQUILINO')
  })

  it('el estado STR: sólo propietario o familiar con «str», y sin contacto del huésped', () => {
    const c = cuerpo('portal_str_estado_mes')
    expect(c).toMatch(/SET search_path = ''/)
    expect(c).toContain("m.rol = 'propietario'")
    expect(c).toContain("'str' = ANY (COALESCE(ur.accesos, '{}'::text[]))")
    expect(c).toContain("ERRCODE = '42501'")
    for (const campo of ['huesped_email', 'huesped_telefono', 'notas', 'foto_url', 'foto_documento_url', 'proveedor']) {
      expect(c).not.toContain(`'${campo}'`)
    }
    expect(c).toContain("g.a_cargo_de = 'propietario'")
  })

  it('las funciones internas no se exponen ni a authenticated', () => {
    for (const fn of ['portal_accesos_operativos()', 'portal_accesos_normalizar(text[])', 'portal_unidad_tiene_str(uuid)', 'unidad_residentes_accesos_por_tipo()']) {
      expect(sinComentarios).toContain(`REVOKE ALL ON FUNCTION public.${fn} FROM PUBLIC, anon, authenticated;`)
    }
  })

  it('tiene reversa, suite SQL en CI y el front llama a las RPC por su nombre', () => {
    expect(existsSync(resolve('scripts/reversion-portal-accesos-str.sql'))).toBe(true)
    expect(existsSync(resolve('supabase/tests/portal_accesos_str/run.sh'))).toBe(true)
    expect(readFileSync(resolve('.github/workflows/coverage.yml'), 'utf8')).toContain('supabase/tests/portal_accesos_str/run.sh')
    const inquilinos = readFileSync(resolve('src/domain/portal/inquilinos.ts'), 'utf8')
    expect(inquilinos).toContain("supabase.rpc('portal_actualizar_accesos'")
    expect(readFileSync(resolve('src/domain/portal/estadoStr.ts'), 'utf8')).toContain("supabase.rpc('portal_str_estado_mes'")
    const tipos = readFileSync(resolve('src/types/database.types.ts'), 'utf8')
    expect(tipos).toContain('      portal_str_estado_mes: {')
    expect(tipos).toContain('      portal_actualizar_accesos: {')
  })
})
