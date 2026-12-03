-- ════════════════════════════════════════════════════════════════════════════
-- PORTAL: MIENTRAS LA UNIDAD ESTÁ RENTADA, LA FAMILIA DEL PROPIETARIO QUEDA EN
-- PAUSA
--
-- POR QUÉ
--   La regla está escrita desde 20260825000000 («con renta activa … la familia
--   propia se inhabilita»), pero nada la aplicaba: al dar acceso al inquilino,
--   la familia del propietario seguía entrando al portal de la unidad junto al
--   inquilino y su familia (visitantes, paquetería, mensajes, avisos…).
--
-- QUÉ HACE
--   1. `unidad_residentes.suspendido_por_renta`: la fila está inactiva PORQUE la
--      unidad está rentada. CHECK: sólo la lleva un familiar inactivo.
--   2. Un trigger mantiene ese estado, venga el cambio de donde venga (RPC del
--      portal, pantalla de residentes del personal, SQL):
--        · hay arrendatario activo en la unidad → los familiares ACTIVOS de la
--          familia del propietario pasan a activo = false, en pausa;
--        · ya no queda ninguno (baja del inquilino, baja de la renta, borrado
--          por el personal) → los que estaban en pausa vuelven a activo = true,
--          con lo mismo que veían.
--      Familia del propietario = familiar cuyo núcleo es un dueño de la unidad
--      (unidades.cliente_id o una fila 'propietario' activa).
--      Toda membresía del portal exige activo = true (mis_unidades_ids,
--      mis_unidad_roles, mis_proyectos_ids, mis_unidades_sin_acceso, las RPC
--      del portal, los avisos y create-charge): la pausa lo cierra todo sin
--      tocar ninguna política.
--   3. Con una persona en pausa:
--        · reactivarla a mano mientras dure la renta no sirve: el trigger la
--          vuelve a pausar;
--        · pasarla al núcleo del inquilino se rechaza (PORTAL_FAMILIAR_EN_PAUSA):
--          perdería la vuelta automática al terminar la renta;
--        · el propietario sí puede quitarle el acceso o cambiar lo que verá al
--          volver (portal_actualizar_accesos acepta a quien está en pausa).
--   4. `portal_accesos_de_unidad` devuelve `suspendido_por_renta`: el
--      propietario ve a su familia «en pausa», no desaparecida.
--   5. `portal_mis_accesos_en_pausa()`: a la persona en pausa, qué unidades
--      tiene así, para que el portal se lo explique en vez de no mostrarle nada.
--   6. Pone en pausa a quien hoy está en una unidad rentada.
--
-- LO QUE **NO** HACE
--   · No toca a la familia del inquilino (sus bajas ya la borran) ni a las
--     filas con núcleo NULL (las asigna el personal y no se sabe de quién son),
--     el mismo criterio que portal_baja_renta.
--   · No cambia la renta de corto plazo (STR): no hay arrendatario y el
--     propietario no cede la unidad.
--   · Si la administración cambia el dueño de la unidad (unidades.cliente_id)
--     no se recalcula en ese momento, sino con el siguiente cambio de
--     residentes de la unidad.
--
-- Idempotente. REVERSA: scripts/reversion-portal-familia-en-pausa.sql
-- PRUEBA: supabase/tests/portal_familia_en_pausa/run.mjs (cadena completa).
-- ════════════════════════════════════════════════════════════════════════════

BEGIN;

-- ─── 1. La marca ────────────────────────────────────────────────────────────
ALTER TABLE public.unidad_residentes
  ADD COLUMN IF NOT EXISTS suspendido_por_renta boolean NOT NULL DEFAULT false;

COMMENT ON COLUMN public.unidad_residentes.suspendido_por_renta IS
  'Familiar de la familia del propietario en pausa porque la unidad tiene arrendatario activo: activo = false mientras dure la renta y vuelve solo al terminar (trigger trg_unidad_residentes_familia_en_pausa, 20261231002200).';

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
     WHERE conname = 'unidad_residentes_suspendido_por_renta_check'
       AND conrelid = 'public.unidad_residentes'::regclass
  ) THEN
    ALTER TABLE public.unidad_residentes
      ADD CONSTRAINT unidad_residentes_suspendido_por_renta_check
      CHECK (NOT suspendido_por_renta OR (NOT activo AND tipo = 'familiar'));
  END IF;
END $$;

-- ─── 2. El estado de la familia según la renta de la unidad ─────────────────
-- Interna: la llama el trigger. SECURITY DEFINER porque quien da de alta o de
-- baja al inquilino (el propietario por RPC, el personal por la pantalla de
-- residentes) no necesariamente puede actualizar las filas de la familia.
CREATE OR REPLACE FUNCTION public.unidad_familia_sincronizar_renta(p_unidad_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $fn$
BEGIN
  IF p_unidad_id IS NULL THEN
    RETURN;
  END IF;

  -- Dos cambios de residentes de la misma unidad a la vez (alta del inquilino
  -- y alta de un familiar, p. ej.) se ordenan aquí: el segundo espera y, al
  -- seguir, la consulta siguiente ya ve lo que el primero confirmó.
  PERFORM pg_advisory_xact_lock(hashtextextended('unidad_familia_renta:' || p_unidad_id::text, 0));

  IF EXISTS (SELECT 1 FROM public.unidad_residentes ur
              WHERE ur.unidad_id = p_unidad_id AND ur.tipo = 'arrendatario' AND ur.activo) THEN
    UPDATE public.unidad_residentes f
       SET activo = false, suspendido_por_renta = true, updated_at = now()
     WHERE f.unidad_id = p_unidad_id
       AND f.tipo = 'familiar'
       AND f.activo
       AND f.nucleo_cliente_id IN (
             SELECT u.cliente_id FROM public.unidades u
              WHERE u.id = p_unidad_id AND u.cliente_id IS NOT NULL
             UNION
             SELECT p.cliente_id FROM public.unidad_residentes p
              WHERE p.unidad_id = p_unidad_id AND p.tipo = 'propietario' AND p.activo);
  ELSE
    UPDATE public.unidad_residentes f
       SET activo = true, suspendido_por_renta = false, updated_at = now()
     WHERE f.unidad_id = p_unidad_id
       AND f.suspendido_por_renta
       AND f.nucleo_cliente_id IN (
             SELECT u.cliente_id FROM public.unidades u
              WHERE u.id = p_unidad_id AND u.cliente_id IS NOT NULL
             UNION
             SELECT p.cliente_id FROM public.unidad_residentes p
              WHERE p.unidad_id = p_unidad_id AND p.tipo = 'propietario' AND p.activo);
  END IF;
END;
$fn$;

COMMENT ON FUNCTION public.unidad_familia_sincronizar_renta(uuid) IS
  'Interna (trigger): con arrendatario activo en la unidad pone en pausa a la familia del propietario; sin ninguno, la reactiva (20261231002200).';

-- Después de cada cambio que puede mover la renta o el grupo de dueños de la
-- unidad, o de un familiar que ENTRA activo (alta, reactivación, cambio de
-- núcleo o de unidad) a una unidad que puede estar rentada. Al reactivar a la
-- familia, sus propias actualizaciones lo vuelven a disparar una vez; esa
-- pasada ya no encuentra nada que cambiar. Al pausarla, no (quedan inactivos).
CREATE OR REPLACE FUNCTION public.unidad_residentes_familia_en_pausa()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $fn$
BEGIN
  IF TG_OP = 'DELETE' THEN
    IF OLD.tipo IN ('arrendatario', 'propietario') THEN
      PERFORM public.unidad_familia_sincronizar_renta(OLD.unidad_id);
    END IF;
    RETURN NULL;
  END IF;

  IF NEW.tipo IN ('arrendatario', 'propietario')
     OR (TG_OP = 'UPDATE' AND OLD.tipo IN ('arrendatario', 'propietario'))
     OR (NEW.tipo = 'familiar' AND NEW.activo
         AND (TG_OP = 'INSERT'
              OR NOT OLD.activo
              OR OLD.tipo IS DISTINCT FROM NEW.tipo
              OR OLD.nucleo_cliente_id IS DISTINCT FROM NEW.nucleo_cliente_id
              OR OLD.unidad_id IS DISTINCT FROM NEW.unidad_id)) THEN
    PERFORM public.unidad_familia_sincronizar_renta(NEW.unidad_id);
  END IF;
  IF TG_OP = 'UPDATE' AND OLD.unidad_id IS DISTINCT FROM NEW.unidad_id
     AND OLD.tipo IN ('arrendatario', 'propietario') THEN
    PERFORM public.unidad_familia_sincronizar_renta(OLD.unidad_id);
  END IF;
  RETURN NULL;
END;
$fn$;

DROP TRIGGER IF EXISTS trg_unidad_residentes_familia_en_pausa ON public.unidad_residentes;
CREATE TRIGGER trg_unidad_residentes_familia_en_pausa
  AFTER INSERT OR DELETE OR UPDATE OF tipo, activo, unidad_id, cliente_id, nucleo_cliente_id
  ON public.unidad_residentes
  FOR EACH ROW EXECUTE FUNCTION public.unidad_residentes_familia_en_pausa();

-- Antes de guardar: la marca sólo dice «inactiva por la renta». Si la fila se
-- activa o deja de ser familiar, se quita (y si la unidad sigue rentada, el
-- trigger de arriba la vuelve a pausar). A quien está en pausa no se le cambia
-- de núcleo.
CREATE OR REPLACE FUNCTION public.unidad_residentes_pausa_coherente()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $fn$
BEGIN
  IF TG_OP = 'UPDATE' AND OLD.suspendido_por_renta
     AND NEW.nucleo_cliente_id IS DISTINCT FROM OLD.nucleo_cliente_id THEN
    RAISE EXCEPTION 'PORTAL_FAMILIAR_EN_PAUSA: esa persona es de tu familia y su acceso está en pausa mientras la unidad está rentada; lo recupera sola cuando termine la renta.'
      USING ERRCODE = '22023';
  END IF;
  IF NEW.suspendido_por_renta AND (NEW.activo OR NEW.tipo IS DISTINCT FROM 'familiar') THEN
    NEW.suspendido_por_renta := false;
  END IF;
  RETURN NEW;
END;
$fn$;

DROP TRIGGER IF EXISTS trg_unidad_residentes_pausa_coherente ON public.unidad_residentes;
CREATE TRIGGER trg_unidad_residentes_pausa_coherente
  BEFORE INSERT OR UPDATE ON public.unidad_residentes
  FOR EACH ROW EXECUTE FUNCTION public.unidad_residentes_pausa_coherente();

REVOKE ALL ON FUNCTION public.unidad_familia_sincronizar_renta(uuid) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.unidad_residentes_familia_en_pausa() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.unidad_residentes_pausa_coherente() FROM PUBLIC, anon, authenticated;

-- ─── 3. El propietario ve a su familia en pausa ─────────────────────────────
-- Cambia la forma de la tabla devuelta: hay que soltarla y volverla a crear.
-- El front publicado lee las columnas por nombre; una más no lo rompe.
DROP FUNCTION IF EXISTS public.portal_accesos_de_unidad(uuid);
CREATE FUNCTION public.portal_accesos_de_unidad(p_unidad_id uuid)
RETURNS TABLE (
  id uuid,
  cliente_id uuid,
  tipo text,
  nucleo_cliente_id uuid,
  activo boolean,
  created_at timestamptz,
  cliente_nombre text,
  cliente_email text,
  cliente_telefono text,
  tiene_cuenta boolean,
  accesos text[],
  suspendido_por_renta boolean
)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $fn$
  SELECT ur.id, ur.cliente_id, ur.tipo, ur.nucleo_cliente_id, ur.activo, ur.created_at,
         cl.nombre, cl.email, cl.telefono,
         EXISTS (SELECT 1 FROM public.app_users au WHERE au.cliente_id = ur.cliente_id),
         ur.accesos,
         ur.suspendido_por_renta
  FROM public.unidad_residentes ur
  JOIN public.clientes cl ON cl.id = ur.cliente_id
  WHERE ur.unidad_id = p_unidad_id
    AND ur.tipo <> 'propietario'
    AND p_unidad_id IN (SELECT public.mis_unidades_propietario_ids())
  ORDER BY CASE ur.tipo WHEN 'arrendatario' THEN 0 ELSE 1 END, ur.created_at
$fn$;

REVOKE ALL ON FUNCTION public.portal_accesos_de_unidad(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.portal_accesos_de_unidad(uuid) TO authenticated;
COMMENT ON FUNCTION public.portal_accesos_de_unidad(uuid) IS
  'Accesos no-propietario de una unidad propia (inquilino + familiares con su núcleo, si ya tienen cuenta, qué ven en el portal y si están en pausa por la renta), para «Accesos de mi unidad». 0 filas si la unidad no es del llamante (20261231002200).';

-- ─── 4. Cambiar lo que verá al volver ───────────────────────────────────────
-- portal_actualizar_accesos buscaba sólo membresías activas. Se parchea EN
-- SITIO (como 20261231002000): la condición aparece exactamente una vez; si
-- producción tuviera otro texto, la migración aborta en vez de adivinar.
CREATE TEMP TABLE pausa_antes ON COMMIT DROP AS
  SELECT p.oid AS firma, p.prosecdef, p.proconfig, p.proacl, p.provolatile
    FROM pg_proc p
   WHERE p.oid = 'public.portal_actualizar_accesos(uuid, uuid, text[])'::regprocedure;

DO $parche$
DECLARE
  v_def   text := pg_get_functiondef('public.portal_actualizar_accesos(uuid, uuid, text[])'::regprocedure);
  v_viejo constant text := 'AND ur.cliente_id = p_cliente_id AND ur.activo = true';
  v_nuevo constant text := 'AND ur.cliente_id = p_cliente_id AND (ur.activo OR ur.suspendido_por_renta)';
  v_veces int;
BEGIN
  IF position(v_nuevo IN v_def) > 0 THEN
    RETURN;   -- ya parcheada
  END IF;
  v_veces := (length(v_def) - length(replace(v_def, v_viejo, ''))) / length(v_viejo);
  IF v_veces <> 1 THEN
    RAISE EXCEPTION 'portal_familia_en_pausa: portal_actualizar_accesos debe contener «%» exactamente una vez (lo hace % veces); no se adivina',
      v_viejo, v_veces;
  END IF;
  EXECUTE replace(v_def, v_viejo, v_nuevo);
END
$parche$;

-- ─── 5. A la persona en pausa: qué unidades y por qué ───────────────────────
CREATE OR REPLACE FUNCTION public.portal_mis_accesos_en_pausa()
RETURNS TABLE (unidad_id uuid, unidad text, proyecto text)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $fn$
  SELECT u.id, u.nombre, pr.nombre
    FROM public.unidad_residentes ur
    JOIN public.unidades u ON u.id = ur.unidad_id AND u.activo
    LEFT JOIN public.projects pr ON pr.id = u.project_id
   WHERE ur.cliente_id = public.get_my_cliente_id()
     AND ur.suspendido_por_renta
   ORDER BY pr.nombre, u.nombre
$fn$;

REVOKE ALL ON FUNCTION public.portal_mis_accesos_en_pausa() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.portal_mis_accesos_en_pausa() TO authenticated;
COMMENT ON FUNCTION public.portal_mis_accesos_en_pausa() IS
  'Las unidades donde quien entra es familiar del propietario y su acceso está en pausa porque la unidad está rentada (vuelve al terminar la renta). Vacío para el personal y para quien no tiene ninguna (20261231002200).';

-- ─── 6. Quien hoy está en una unidad rentada ────────────────────────────────
DO $$
DECLARE
  r record;
BEGIN
  FOR r IN
    SELECT DISTINCT ur.unidad_id
      FROM public.unidad_residentes ur
     WHERE ur.tipo = 'arrendatario' AND ur.activo
     ORDER BY ur.unidad_id
  LOOP
    PERFORM public.unidad_familia_sincronizar_renta(r.unidad_id);
  END LOOP;
END $$;

-- ─── 7. Post-vuelo ──────────────────────────────────────────────────────────
DO $postvuelo$
DECLARE
  v_n   int;
  v_def text := pg_get_functiondef('public.portal_actualizar_accesos(uuid, uuid, text[])'::regprocedure);
BEGIN
  -- portal_actualizar_accesos: la condición nueva, nada de la vieja, y lo demás
  -- (SECURITY DEFINER, search_path, ACL, volatilidad) igual que antes.
  IF position('AND ur.cliente_id = p_cliente_id AND (ur.activo OR ur.suspendido_por_renta)' IN v_def) = 0
     OR position('AND ur.cliente_id = p_cliente_id AND ur.activo = true' IN v_def) > 0
     OR NOT EXISTS (
       SELECT 1 FROM pausa_antes a JOIN pg_proc p ON p.oid = a.firma
        WHERE p.prosecdef IS NOT DISTINCT FROM a.prosecdef
          AND p.proconfig IS NOT DISTINCT FROM a.proconfig
          AND p.proacl IS NOT DISTINCT FROM a.proacl
          AND p.provolatile IS NOT DISTINCT FROM a.provolatile) THEN
    RAISE EXCEPTION 'portal_familia_en_pausa: post-vuelo de portal_actualizar_accesos fallido';
  END IF;

  -- Ninguna unidad rentada con familia del propietario activa.
  SELECT count(*) INTO v_n
    FROM public.unidad_residentes f
   WHERE f.tipo = 'familiar' AND f.activo
     AND EXISTS (SELECT 1 FROM public.unidad_residentes a
                  WHERE a.unidad_id = f.unidad_id AND a.tipo = 'arrendatario' AND a.activo)
     AND f.nucleo_cliente_id IN (
           SELECT u.cliente_id FROM public.unidades u WHERE u.id = f.unidad_id
           UNION
           SELECT p.cliente_id FROM public.unidad_residentes p
            WHERE p.unidad_id = f.unidad_id AND p.tipo = 'propietario' AND p.activo);
  IF v_n > 0 THEN
    RAISE EXCEPTION 'portal_familia_en_pausa: % familiares del propietario siguen activos en unidades rentadas', v_n;
  END IF;

  IF has_function_privilege('anon', 'public.portal_mis_accesos_en_pausa()', 'EXECUTE')
     OR NOT has_function_privilege('authenticated', 'public.portal_mis_accesos_en_pausa()', 'EXECUTE')
     OR has_function_privilege('authenticated', 'public.unidad_familia_sincronizar_renta(uuid)', 'EXECUTE') THEN
    RAISE EXCEPTION 'portal_familia_en_pausa: ACL distinta de la declarada';
  END IF;
END
$postvuelo$;

COMMIT;
