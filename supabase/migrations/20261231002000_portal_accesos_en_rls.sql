-- ════════════════════════════════════════════════════════════════════════════
-- PORTAL: LO QUE EL PROPIETARIO QUITÓ A UNA PERSONA, TAMBIÉN LO NIEGA LA BASE
--
-- POR QUÉ
--   20261231001900 dejó que el propietario elija, persona por persona, qué
--   secciones del portal ve su familia o su inquilino (unidad_residentes.accesos).
--   Esa selección sólo ocultaba pestañas: las políticas de cada tabla seguían
--   abriendo los datos de la unidad a toda membresía activa (mis_unidades_ids),
--   así que quien conociera la API podía leer —y en algunas, escribir— lo que
--   la pantalla le escondía. Ahora la base lo niega.
--
-- QUÉ HACE
--   1. `mis_unidades_sin_acceso(acceso)`: las unidades donde QUIEN ENTRA es
--      familiar o inquilino (no propietario) y su selección no incluye ese
--      acceso. Vacío para el propietario, para quien tiene accesos NULL («lo de
--      siempre»), para el personal (sin cliente) y para anon.
--      `mis_unidades_ids_con(acceso)`: mis_unidades_ids() menos esas.
--   2. Una política RESTRICTIVE por tabla de pestaña, `<tabla>_accesos_portal`
--      (FOR ALL, TO authenticated): la fila de una unidad vedada no se ve ni se
--      escribe. Es una RESTA: no toca las políticas permisivas existentes (las
--      del personal, las del residente), así que a quien no tiene una unidad
--      vedada —todo el personal, todo propietario, toda persona sin selección—
--      no le cambia nada.
--        reservas         reservas_amenidades, prestamos_equipo
--        cuenta           cuotas_condominio, avisos_cobro, recibos_digitales,
--                         historial_saldos_unidad, cargos_adicionales_unidad,
--                         recargos_mora, convenios_cuota_cond,
--                         planes_pago_condominio, cobranza_judicial,
--                         gestion_cobranza
--        tickets          tickets_mantenimiento (y, por su EXISTS sobre el
--                         ticket, comentarios_ticket)
--        visitantes       visitantes, visitas_frecuentes
--        paquetes         paquetes_recibidos de clase ≠ 'correspondencia'
--        correspondencia  paquetes_recibidos de clase 'correspondencia' (y la
--                         vista security_invoker correspondencia_condominio, y
--                         las fotos del bucket recepcion-evidencias, cuya
--                         política lee la pieza con la RLS de quien entra)
--        anuncios         comunicados_condominio (los dirigidos a la unidad)
--        mudanza          solicitud_mudanza_unidad
--        mascotas         mascotas
--        vehiculos        vehiculos_residentes
--   3. Las RPC del portal que actúan sobre una de esas secciones (SECURITY
--      DEFINER: la RLS no las alcanza) piden la membresía CON el acceso:
--        portal_reservar_amenidad, portal_cancelar_reserva          reservas
--        paquete_autorizar_salida, paquete_firmar_recepcion          paquetes
--        portal_reservar_mascota, portal_enviar_mascota              mascotas
--        portal_reservar_vehiculo, portal_enviar_vehiculo            vehiculos
--      Se parchean EN SITIO (pg_get_functiondef + replace), como
--      20261029000000: `public.mis_unidades_ids()` → `public.mis_unidades_ids_con('…')`,
--      y sólo si aparece EXACTAMENTE una vez. Si producción tuviera otro texto,
--      la migración aborta en vez de adivinar. CREATE OR REPLACE conserva dueño
--      y ACL; el post-vuelo exige que SECURITY DEFINER, search_path y ACL sean
--      los de antes.
--
-- LO QUE **NO** CAMBIA
--   · «Mi unidad» y lo que no es de una pestaña delegable (mensajes a la
--     administración, datos de la unidad, asambleas, solicitudes de renta,
--     avisos generales del proyecto en anuncios_comunidad): siguen abiertos a
--     toda membresía activa, como antes.
--   · Dar de baja (portal_baja_mascota/vehiculo) o descartar un borrador
--     propio: sigue pudiéndolo quien lo registró o el propietario.
--   · Personas sin selección (accesos NULL): exactamente lo de antes.
--   · El cobro en línea con tarjeta (create-charge, service_role) aplica la
--     misma regla en su propio código (`residentePuedePagarCuota`).
--
-- Idempotente. REVERSA: scripts/reversion-portal-accesos-rls.sql
-- PRUEBA: supabase/tests/portal_accesos_rls/run.mjs (cadena completa).
-- ════════════════════════════════════════════════════════════════════════════

BEGIN;

-- ─── 1. Qué unidades le quedan vedadas a quien entra, por sección ───────────
CREATE OR REPLACE FUNCTION public.mis_unidades_sin_acceso(p_acceso text)
RETURNS uuid[]
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $fn$
  -- Familiar o inquilino con una selección que no incluye el acceso. El dueño
  -- legado (unidades.cliente_id) nunca: el propietario lo ve todo.
  SELECT COALESCE(array_agg(ur.unidad_id), '{}'::uuid[])
    FROM public.unidad_residentes ur
   WHERE ur.cliente_id = public.get_my_cliente_id()
     AND ur.activo
     AND ur.tipo <> 'propietario'
     AND ur.accesos IS NOT NULL
     AND NOT (p_acceso = ANY (ur.accesos))
     AND NOT EXISTS (
       SELECT 1 FROM public.unidades u
        WHERE u.id = ur.unidad_id AND u.cliente_id = ur.cliente_id
     )
$fn$;
COMMENT ON FUNCTION public.mis_unidades_sin_acceso(text) IS
  'Unidades donde quien entra es familiar o inquilino y su selección (unidad_residentes.accesos) no incluye el acceso. Vacío para propietario, accesos NULL, personal y anon. Lo usan las políticas RESTRICTIVE <tabla>_accesos_portal (20261231002000).';

CREATE OR REPLACE FUNCTION public.mis_unidades_ids_con(p_acceso text)
RETURNS SETOF uuid
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $fn$
  SELECT m
    FROM public.mis_unidades_ids() m
   WHERE NOT (m = ANY (public.mis_unidades_sin_acceso(p_acceso)))
$fn$;
COMMENT ON FUNCTION public.mis_unidades_ids_con(text) IS
  'mis_unidades_ids() sin las unidades donde la selección de quien entra no incluye el acceso. La usan las RPC del portal de cada sección (20261231002000).';

-- Las evalúan las políticas con la identidad de quien consulta.
REVOKE ALL ON FUNCTION public.mis_unidades_sin_acceso(text) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.mis_unidades_ids_con(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.mis_unidades_sin_acceso(text) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.mis_unidades_ids_con(text) TO authenticated, service_role;

-- ─── 2. Una política RESTRICTIVE por tabla de pestaña ───────────────────────
-- `(SELECT …)::uuid[]` hace que el arreglo se calcule UNA vez por consulta
-- (initplan), no por fila; el cast hace que ANY lo lea como arreglo y no como
-- subconsulta. `unidad_id IS NULL`: una fila sin unidad no es de ninguna
-- unidad vedada (y sin esa rama, NULL = ANY(…) la ocultaría a todos).
DO $accesos$
DECLARE
  r record;
  v_expr text;
BEGIN
  FOR r IN
    SELECT * FROM (VALUES
      ('reservas_amenidades',       'reservas'),
      ('prestamos_equipo',          'reservas'),
      ('cuotas_condominio',         'cuenta'),
      ('avisos_cobro',              'cuenta'),
      ('recibos_digitales',         'cuenta'),
      ('historial_saldos_unidad',   'cuenta'),
      ('cargos_adicionales_unidad', 'cuenta'),
      ('recargos_mora',             'cuenta'),
      ('convenios_cuota_cond',      'cuenta'),
      ('planes_pago_condominio',    'cuenta'),
      ('cobranza_judicial',         'cuenta'),
      ('gestion_cobranza',          'cuenta'),
      ('tickets_mantenimiento',     'tickets'),
      ('visitantes',                'visitantes'),
      ('visitas_frecuentes',        'visitantes'),
      ('comunicados_condominio',    'anuncios'),
      ('solicitud_mudanza_unidad',  'mudanza'),
      ('mascotas',                  'mascotas'),
      ('vehiculos_residentes',      'vehiculos')
    ) AS t(tabla, acceso)
  LOOP
    v_expr := format(
      'unidad_id IS NULL OR NOT (unidad_id = ANY ((SELECT public.mis_unidades_sin_acceso(%L))::uuid[]))',
      r.acceso);
    EXECUTE format('DROP POLICY IF EXISTS %I ON public.%I', r.tabla || '_accesos_portal', r.tabla);
    EXECUTE format(
      'CREATE POLICY %I ON public.%I AS RESTRICTIVE FOR ALL TO authenticated USING (%s) WITH CHECK (%s)',
      r.tabla || '_accesos_portal', r.tabla, v_expr, v_expr);
  END LOOP;
END
$accesos$;

-- Paquetería y correspondencia comparten tabla: la clase elige el acceso.
DROP POLICY IF EXISTS paquetes_recibidos_accesos_portal ON public.paquetes_recibidos;
CREATE POLICY paquetes_recibidos_accesos_portal ON public.paquetes_recibidos
  AS RESTRICTIVE FOR ALL TO authenticated
  USING (
    unidad_id IS NULL
    OR NOT (unidad_id = ANY (
      CASE WHEN clase = 'correspondencia'
           THEN (SELECT public.mis_unidades_sin_acceso('correspondencia'))
           ELSE (SELECT public.mis_unidades_sin_acceso('paquetes'))
      END))
  )
  WITH CHECK (
    unidad_id IS NULL
    OR NOT (unidad_id = ANY (
      CASE WHEN clase = 'correspondencia'
           THEN (SELECT public.mis_unidades_sin_acceso('correspondencia'))
           ELSE (SELECT public.mis_unidades_sin_acceso('paquetes'))
      END))
  );

-- ─── 3. Las RPC de cada sección piden la membresía con el acceso ────────────
CREATE TEMP TABLE accrls_rpc (firma regprocedure PRIMARY KEY, acceso text NOT NULL) ON COMMIT DROP;
INSERT INTO accrls_rpc VALUES
  ('public.portal_reservar_amenidad(uuid, uuid, date, time without time zone, time without time zone, integer, text, text, boolean, jsonb)', 'reservas'),
  ('public.portal_cancelar_reserva(uuid)',                                       'reservas'),
  ('public.paquete_autorizar_salida(uuid, text, text, text, text, text, text[], text)', 'paquetes'),
  ('public.paquete_firmar_recepcion(uuid, text, text)',                          'paquetes'),
  ('public.portal_reservar_mascota(uuid)',                                       'mascotas'),
  ('public.portal_enviar_mascota(uuid, jsonb, jsonb)',                           'mascotas'),
  ('public.portal_reservar_vehiculo(uuid)',                                      'vehiculos'),
  ('public.portal_enviar_vehiculo(uuid, jsonb, jsonb)',                          'vehiculos');

-- Cómo estaba cada una (para el post-vuelo).
CREATE TEMP TABLE accrls_antes ON COMMIT DROP AS
  SELECT r.firma, p.prosecdef, p.proconfig, p.proacl, p.provolatile
    FROM accrls_rpc r JOIN pg_proc p ON p.oid = r.firma;

DO $parche$
DECLARE
  r      record;
  v_def  text;
  v_veces int;
  v_viejo constant text := 'public.mis_unidades_ids()';
BEGIN
  FOR r IN SELECT * FROM accrls_rpc ORDER BY firma::text LOOP
    v_def := pg_get_functiondef(r.firma);
    v_veces := (length(v_def) - length(replace(v_def, v_viejo, ''))) / length(v_viejo);
    IF v_veces = 0 AND position(format('public.mis_unidades_ids_con(%L)', r.acceso) IN v_def) > 0 THEN
      CONTINUE;   -- ya migrada
    END IF;
    IF v_veces <> 1 THEN
      RAISE EXCEPTION 'portal_accesos_rls: % debe llamar a % exactamente una vez (lo hace % veces); no se adivina',
        r.firma, v_viejo, v_veces;
    END IF;
    EXECUTE replace(v_def, v_viejo, format('public.mis_unidades_ids_con(%L)', r.acceso));
  END LOOP;
END
$parche$;

-- ─── 4. Post-vuelo ──────────────────────────────────────────────────────────
DO $postvuelo$
DECLARE
  v_falta text;
BEGIN
  -- Cada RPC: el acceso que le toca, nada de la llamada vieja, y lo demás igual.
  SELECT string_agg(r.firma::text, ', ') INTO v_falta
    FROM accrls_rpc r
    JOIN pg_proc p ON p.oid = r.firma
    JOIN accrls_antes a ON a.firma = r.firma
   WHERE position(format('public.mis_unidades_ids_con(%L)', r.acceso) IN pg_get_functiondef(r.firma)) = 0
      OR position('public.mis_unidades_ids()' IN pg_get_functiondef(r.firma)) > 0
      OR p.prosecdef IS DISTINCT FROM a.prosecdef
      OR p.proconfig IS DISTINCT FROM a.proconfig
      OR p.proacl IS DISTINCT FROM a.proacl
      OR p.provolatile IS DISTINCT FROM a.provolatile;
  IF v_falta IS NOT NULL THEN
    RAISE EXCEPTION 'portal_accesos_rls: post-vuelo de RPC fallido en %', v_falta;
  END IF;

  -- Veinte políticas RESTRICTIVE, FOR ALL, TO authenticated.
  SELECT string_agg(t, ', ') INTO v_falta
    FROM unnest(ARRAY['reservas_amenidades', 'prestamos_equipo', 'cuotas_condominio', 'avisos_cobro',
                      'recibos_digitales', 'historial_saldos_unidad', 'cargos_adicionales_unidad',
                      'recargos_mora', 'convenios_cuota_cond', 'planes_pago_condominio',
                      'cobranza_judicial', 'gestion_cobranza', 'tickets_mantenimiento', 'visitantes',
                      'visitas_frecuentes', 'paquetes_recibidos', 'comunicados_condominio',
                      'solicitud_mudanza_unidad', 'mascotas', 'vehiculos_residentes']) AS t
   WHERE NOT EXISTS (
     SELECT 1 FROM pg_policy pol
      WHERE pol.polrelid = ('public.' || t)::regclass
        AND pol.polname = t || '_accesos_portal'
        AND NOT pol.polpermissive
        AND pol.polcmd = '*'
        AND pol.polroles = ARRAY['authenticated'::regrole::oid]
        AND pg_get_expr(pol.polqual, pol.polrelid) LIKE '%mis_unidades_sin_acceso%'
        AND pg_get_expr(pol.polwithcheck, pol.polrelid) LIKE '%mis_unidades_sin_acceso%'
   );
  IF v_falta IS NOT NULL THEN
    RAISE EXCEPTION 'portal_accesos_rls: falta la política restrictiva en %', v_falta;
  END IF;

  IF has_function_privilege('anon', 'public.mis_unidades_sin_acceso(text)', 'EXECUTE')
     OR has_function_privilege('anon', 'public.mis_unidades_ids_con(text)', 'EXECUTE')
     OR NOT has_function_privilege('authenticated', 'public.mis_unidades_sin_acceso(text)', 'EXECUTE')
     OR NOT has_function_privilege('authenticated', 'public.mis_unidades_ids_con(text)', 'EXECUTE') THEN
    RAISE EXCEPTION 'portal_accesos_rls: ACL de los helpers distinta de la declarada';
  END IF;
END
$postvuelo$;

COMMIT;
