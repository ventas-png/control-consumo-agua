// Guard ESTÁTICO de 20261231002200 (la familia del propietario en pausa
// mientras la unidad está rentada). La suite supabase/tests/portal_familia_en_pausa
// lo prueba contra Postgres; esto cuida lo que un cambio descuidado podría
// perder sin que nadie corra esa suite: que el trigger siga a la renta en altas,
// bajas y cambios, que la marca sea coherente, que la sincronización no la
// pueda llamar nadie desde el navegador y que la persona en pausa se entere.
import { describe, it, expect } from 'vitest'
import { readFileSync, existsSync } from 'node:fs'
import { resolve } from 'node:path'

const ARCHIVO = '20261231002200_portal_familia_en_pausa_por_renta.sql'
const sql = readFileSync(resolve('supabase/migrations', ARCHIVO), 'utf8')
const sinComentarios = sql.replace(/^[ \t]*--.*$/gm, '')

/** Cuerpo de una función: desde su CREATE hasta el `$fn$;` que la cierra. */
function cuerpo(nombre: string): string {
  const i = sinComentarios.search(new RegExp(`CREATE (OR REPLACE )?FUNCTION public\\.${nombre}\\(`))
  expect(i, `falta ${nombre}`).toBeGreaterThanOrEqual(0)
  return sinComentarios.slice(i, sinComentarios.indexOf('$fn$;', i))
}

describe(ARCHIVO, () => {
  it('la marca: columna con default y CHECK «sólo un familiar inactivo»', () => {
    expect(sinComentarios).toContain('ADD COLUMN IF NOT EXISTS suspendido_por_renta boolean NOT NULL DEFAULT false')
    expect(sinComentarios).toContain("CHECK (NOT suspendido_por_renta OR (NOT activo AND tipo = 'familiar'))")
  })

  it('el trigger sigue a la renta en altas, bajas y cambios de la fila', () => {
    expect(sinComentarios).toMatch(
      /CREATE TRIGGER trg_unidad_residentes_familia_en_pausa\s+AFTER INSERT OR DELETE OR UPDATE OF tipo, activo, unidad_id, cliente_id, nucleo_cliente_id\s+ON public\.unidad_residentes\s+FOR EACH ROW/)
    expect(sinComentarios).toMatch(
      /CREATE TRIGGER trg_unidad_residentes_pausa_coherente\s+BEFORE INSERT OR UPDATE ON public\.unidad_residentes/)
  })

  it('la sincronización: pausa con arrendatario activo, devuelve sin él, sólo a la familia de los dueños', () => {
    const c = cuerpo('unidad_familia_sincronizar_renta')
    expect(c).toContain('SECURITY DEFINER')
    expect(c).toMatch(/SET search_path = ''/)
    expect(c).toContain("ur.tipo = 'arrendatario' AND ur.activo")
    expect(c).toContain('SET activo = false, suspendido_por_renta = true')
    expect(c).toContain('SET activo = true, suspendido_por_renta = false')
    // Dueños: el legado de la unidad y cada copropietario activo.
    expect(c.match(/u\.cliente_id IS NOT NULL/g)).toHaveLength(2)
    expect(c.match(/p\.tipo = 'propietario' AND p\.activo/g)).toHaveLength(2)
    expect(c).toContain('pg_advisory_xact_lock')
  })

  it('a quien está en pausa no se le cambia de núcleo', () => {
    const c = cuerpo('unidad_residentes_pausa_coherente')
    expect(c).toContain('PORTAL_FAMILIAR_EN_PAUSA')
    expect(c).toContain('NEW.suspendido_por_renta := false')
  })

  it('las internas no las ejecuta nadie del navegador; la de la persona en pausa, sólo authenticated', () => {
    for (const fn of ['unidad_familia_sincronizar_renta(uuid)', 'unidad_residentes_familia_en_pausa()', 'unidad_residentes_pausa_coherente()']) {
      expect(sinComentarios).toContain(`REVOKE ALL ON FUNCTION public.${fn} FROM PUBLIC, anon, authenticated;`)
    }
    const c = cuerpo('portal_mis_accesos_en_pausa')
    expect(c).toContain('SECURITY DEFINER')
    expect(c).toMatch(/SET search_path = ''/)
    expect(c).toContain('ur.cliente_id = public.get_my_cliente_id()')
    expect(sinComentarios).toContain('REVOKE ALL ON FUNCTION public.portal_mis_accesos_en_pausa() FROM PUBLIC, anon;')
    expect(sinComentarios).toContain('GRANT EXECUTE ON FUNCTION public.portal_mis_accesos_en_pausa() TO authenticated;')
  })

  it('el propietario ve a su familia en pausa y puede cambiar lo que verá al volver', () => {
    const c = cuerpo('portal_accesos_de_unidad')
    expect(c).toContain('suspendido_por_renta boolean')
    expect(c).toContain("p_unidad_id IN (SELECT public.mis_unidades_propietario_ids())")
    expect(sinComentarios).toContain("'AND ur.cliente_id = p_cliente_id AND (ur.activo OR ur.suspendido_por_renta)'")
  })

  it('pausa lo existente y el post-vuelo lo verifica', () => {
    expect(sinComentarios).toMatch(/FOR r IN\s+SELECT DISTINCT ur\.unidad_id[\s\S]+PERFORM public\.unidad_familia_sincronizar_renta\(r\.unidad_id\)/)
    expect(sinComentarios).toContain('familiares del propietario siguen activos en unidades rentadas')
  })

  it('tiene reversa, suite en CI, cobertura en el harness y el front la usa', () => {
    expect(existsSync(resolve('scripts/reversion-portal-familia-en-pausa.sql'))).toBe(true)
    expect(existsSync(resolve('supabase/tests/portal_familia_en_pausa/run.mjs'))).toBe(true)
    expect(readFileSync(resolve('.github/workflows/coverage.yml'), 'utf8')).toContain('node supabase/tests/portal_familia_en_pausa/run.mjs')
    expect(readFileSync(resolve('src/test/rls/rlsHarness.test.ts'), 'utf8')).toContain("name: 'portal_mis_accesos_en_pausa'")
    expect(readFileSync(resolve('src/domain/portal/inquilinos.ts'), 'utf8')).toContain("supabase.rpc('portal_mis_accesos_en_pausa')")
    expect(readFileSync(resolve('src/domain/auth/session.ts'), 'utf8')).toContain("supabase.rpc('portal_mis_accesos_en_pausa')")
  })
})
