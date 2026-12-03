-- ════════════════════════════════════════════════════════════════════════════
-- Recuperación de 20261231002200_portal_familia_en_pausa_por_renta
--
-- NO es una migración: se ejecuta a mano, por bloques, sólo si hace falta.
-- Regla general: preferir AVANZAR con una migración nueva.
--   A · inventario (solo lectura)
--   B · devolver el acceso a la familia en pausa SIN tocar el esquema
--       (reversible: B2 vuelve a encender la pausa)
--   C · quitar la pausa: devuelve el acceso a quien está en pausa, quita los
--       triggers, la RPC nueva y la columna, y deja portal_accesos_de_unidad y
--       portal_actualizar_accesos como antes
-- C: cada línea comentada con «-- » es SQL; se descomenta el bloque. Deja el
-- esquema exactamente como antes de la migración (la prueba
-- supabase/tests/portal_familia_en_pausa lo comprueba).
-- Con el front nuevo publicado, después de C la familia vuelve a listarse como
-- siempre (la columna nueva simplemente no llega).
-- ════════════════════════════════════════════════════════════════════════════

-- ── A · Inventario (solo lectura) ───────────────────────────────────────────
-- Quién está en pausa, en qué unidad, y quién es el inquilino.
SELECT u.nombre AS unidad, cl.nombre AS familiar, ur.nucleo_cliente_id,
       (SELECT string_agg(ci.nombre, ', ')
          FROM public.unidad_residentes a JOIN public.clientes ci ON ci.id = a.cliente_id
         WHERE a.unidad_id = ur.unidad_id AND a.tipo = 'arrendatario' AND a.activo) AS inquilino
  FROM public.unidad_residentes ur
  JOIN public.unidades u ON u.id = ur.unidad_id
  JOIN public.clientes cl ON cl.id = ur.cliente_id
 WHERE ur.suspendido_por_renta
 ORDER BY u.nombre, cl.nombre;

-- ── B · Devolver el acceso sin tocar el esquema ─────────────────────────────
-- B1: apaga el trigger (si no, la pausa vuelve sola) y reactiva.
-- ALTER TABLE public.unidad_residentes DISABLE TRIGGER trg_unidad_residentes_familia_en_pausa;
-- UPDATE public.unidad_residentes SET activo = true, suspendido_por_renta = false, updated_at = now()
--  WHERE suspendido_por_renta;
-- B2 (para volver a la regla): enciende el trigger y pausa lo que corresponda.
-- ALTER TABLE public.unidad_residentes ENABLE TRIGGER trg_unidad_residentes_familia_en_pausa;
-- SELECT public.unidad_familia_sincronizar_renta(unidad_id)
--   FROM (SELECT DISTINCT unidad_id FROM public.unidad_residentes WHERE tipo = 'arrendatario' AND activo) t;

-- ── C · Quitar la pausa ─────────────────────────────────────────────────────
-- DROP TRIGGER IF EXISTS trg_unidad_residentes_familia_en_pausa ON public.unidad_residentes;
-- UPDATE public.unidad_residentes SET activo = true, suspendido_por_renta = false, updated_at = now()
--  WHERE suspendido_por_renta;
-- DROP TRIGGER IF EXISTS trg_unidad_residentes_pausa_coherente ON public.unidad_residentes;
-- DROP FUNCTION IF EXISTS public.unidad_residentes_familia_en_pausa();
-- DROP FUNCTION IF EXISTS public.unidad_residentes_pausa_coherente();
-- DROP FUNCTION IF EXISTS public.unidad_familia_sincronizar_renta(uuid);
-- DROP FUNCTION IF EXISTS public.portal_mis_accesos_en_pausa();
-- DO $$
-- DECLARE
--   v_def   text := pg_get_functiondef('public.portal_actualizar_accesos(uuid, uuid, text[])'::regprocedure);
--   v_nuevo constant text := 'AND ur.cliente_id = p_cliente_id AND (ur.activo OR ur.suspendido_por_renta)';
-- BEGIN
--   IF position(v_nuevo IN v_def) > 0 THEN
--     EXECUTE replace(v_def, v_nuevo, 'AND ur.cliente_id = p_cliente_id AND ur.activo = true');
--   END IF;
-- END $$;
-- DROP FUNCTION IF EXISTS public.portal_accesos_de_unidad(uuid);
-- CREATE FUNCTION public.portal_accesos_de_unidad(p_unidad_id uuid)
-- RETURNS TABLE (
--   id uuid,
--   cliente_id uuid,
--   tipo text,
--   nucleo_cliente_id uuid,
--   activo boolean,
--   created_at timestamptz,
--   cliente_nombre text,
--   cliente_email text,
--   cliente_telefono text,
--   tiene_cuenta boolean,
--   accesos text[]
-- )
-- LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
-- AS $fn$
--   SELECT ur.id, ur.cliente_id, ur.tipo, ur.nucleo_cliente_id, ur.activo, ur.created_at,
--          cl.nombre, cl.email, cl.telefono,
--          EXISTS (SELECT 1 FROM public.app_users au WHERE au.cliente_id = ur.cliente_id),
--          ur.accesos
--   FROM public.unidad_residentes ur
--   JOIN public.clientes cl ON cl.id = ur.cliente_id
--   WHERE ur.unidad_id = p_unidad_id
--     AND ur.tipo <> 'propietario'
--     AND p_unidad_id IN (SELECT public.mis_unidades_propietario_ids())
--   ORDER BY CASE ur.tipo WHEN 'arrendatario' THEN 0 ELSE 1 END, ur.created_at
-- $fn$;
-- REVOKE ALL ON FUNCTION public.portal_accesos_de_unidad(uuid) FROM PUBLIC, anon;
-- GRANT EXECUTE ON FUNCTION public.portal_accesos_de_unidad(uuid) TO authenticated;
-- COMMENT ON FUNCTION public.portal_accesos_de_unidad(uuid) IS
--   'Accesos no-propietario de una unidad propia (inquilino + familiares con su núcleo, si ya tienen cuenta y qué ven en el portal), para «Accesos de mi unidad». 0 filas si la unidad no es del llamante.';
-- ALTER TABLE public.unidad_residentes DROP CONSTRAINT IF EXISTS unidad_residentes_suspendido_por_renta_check;
-- ALTER TABLE public.unidad_residentes DROP COLUMN IF EXISTS suspendido_por_renta;
