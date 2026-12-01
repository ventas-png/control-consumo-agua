-- ════════════════════════════════════════════════════════════════════════════
-- Advisors de seguridad de Supabase · search_path fijo y ACL de funciones internas
--
-- POR QUÉ. El Security Advisor de producción (2026-12-01) listaba 279 avisos.
-- La gran mayoría son RPC de entrada y helpers de RLS, que necesitan el EXECUTE
-- de `authenticated` por diseño (ver supabase/SECURITY_ADVISORS.md). Esta
-- migración cierra los que NO lo necesitan: 11 avisos.
--
-- QUÉ HACE.
--   1. `search_path` fijo en las 4 funciones que no lo tenían (lint 0011). No
--      cambia qué hacen: tres son SQL puro sin tablas, y la cuarta conserva
--      `public` porque arma policies con nombres sin calificar.
--   2. `rbac_install_company_policies` deja de ser ejecutable desde la API. Es
--      una utilidad de MIGRACIONES (borra y crea policies de una tabla); la
--      corren las migraciones como dueño. Hoy la podía invocar `PUBLIC`, o sea
--      también `anon`: fallaría por no ser dueño de la tabla, pero no tiene por
--      qué estar expuesta.
--   3. Quita el EXECUTE de `authenticated` a 7 funciones SECURITY DEFINER que
--      ningún cliente llama (lint 0029). Medido contra el catálogo de
--      producción el 2026-12-01: no las usa ninguna policy, vista, CHECK,
--      DEFAULT, índice ni tarea de cron, ni ninguna función SECURITY INVOKER;
--      sólo otras SECURITY DEFINER (que corren como su dueño y no dependen de
--      este grant) o un trigger (que se dispara sin mirar el EXECUTE). Y
--      ninguna aparece en `src/` ni en `supabase/functions/`.
--        · conta_anio_cerrado, conta_periodo_cerrado  — candados del ledger
--        · conta_cuenta_para, conta_tasa_vigente      — resolutores del ledger
--        · gasto_tiene_asiento                        — helper de gastos
--        · sincronizar_estado_personal                — recalcula el estado de
--          un empleado; aceptaba el id de cualquier empresa sin mirar al caller
--        · fn_notificar_anuncio_comunidad             — función de trigger
--      Las cinco primeras respondían sobre la empresa o el proyecto que el
--      cliente pasara, sin comprobar pertenencia: dato menor, pero ajeno.
--
-- LO QUE **NO** HACE. No toca las RPC de entrada, los helpers que evalúan las
-- policies, ni las funciones cuya ACL fijan otras migraciones y sus pruebas
-- (assert_company_scope, get_my_user_id, has_admin_company_access, las
-- `conta_anular_*`, `recepcion_pieza_existe`…). No cambia ningún cuerpo ni dato.
--
-- `service_role` y el dueño conservan el EXECUTE en todas.
--
-- Idempotente: ALTER FUNCTION ... SET y REVOKE se pueden repetir.
--
-- REVERSA:
--   ALTER FUNCTION public.conta_normalizar_moneda(text) RESET search_path;
--   ALTER FUNCTION public.limpieza_tarea_trabajada(public.tareas_bloque) RESET search_path;
--   ALTER FUNCTION public.recepcion_llamada_de_cliente() RESET search_path;
--   ALTER FUNCTION public.rbac_install_company_policies(text, text) RESET search_path;
--   GRANT EXECUTE ON FUNCTION public.rbac_install_company_policies(text, text) TO PUBLIC, authenticated;
--   GRANT EXECUTE ON FUNCTION <cada una de las 7 de abajo> TO authenticated;
-- ════════════════════════════════════════════════════════════════════════════

-- ── 1. search_path fijo (lint 0011) ─────────────────────────────────────────
-- SQL puro, sin referencias a tablas ni a funciones de `public`: vacío.
ALTER FUNCTION public.conta_normalizar_moneda(text) SET search_path = '';
ALTER FUNCTION public.limpieza_tarea_trabajada(public.tareas_bloque) SET search_path = '';
ALTER FUNCTION public.recepcion_llamada_de_cliente() SET search_path = '';
-- Arma el texto de las policies con helpers sin calificar (get_my_company_id(),
-- user_has_permission()…), que se resuelven al crear la policy: necesita `public`.
ALTER FUNCTION public.rbac_install_company_policies(text, text) SET search_path = public, pg_temp;

-- ── 2. La utilidad de migraciones, fuera de la API ──────────────────────────
REVOKE EXECUTE ON FUNCTION public.rbac_install_company_policies(text, text) FROM PUBLIC, anon, authenticated;
GRANT  EXECUTE ON FUNCTION public.rbac_install_company_policies(text, text) TO service_role;

-- ── 3. Funciones internas: sin EXECUTE para el cliente (lint 0029) ──────────
REVOKE EXECUTE ON FUNCTION public.conta_anio_cerrado(uuid, uuid, integer)  FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.conta_periodo_cerrado(uuid, text)        FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.conta_cuenta_para(uuid, uuid, text)      FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.conta_tasa_vigente(uuid, text, date)     FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.gasto_tiene_asiento(uuid)                FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.sincronizar_estado_personal(uuid)        FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.fn_notificar_anuncio_comunidad()         FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION public.conta_anio_cerrado(uuid, uuid, integer)  TO service_role;
GRANT EXECUTE ON FUNCTION public.conta_periodo_cerrado(uuid, text)        TO service_role;
GRANT EXECUTE ON FUNCTION public.conta_cuenta_para(uuid, uuid, text)      TO service_role;
GRANT EXECUTE ON FUNCTION public.conta_tasa_vigente(uuid, text, date)     TO service_role;
GRANT EXECUTE ON FUNCTION public.gasto_tiene_asiento(uuid)                TO service_role;
GRANT EXECUTE ON FUNCTION public.sincronizar_estado_personal(uuid)        TO service_role;
GRANT EXECUTE ON FUNCTION public.fn_notificar_anuncio_comunidad()         TO service_role;
