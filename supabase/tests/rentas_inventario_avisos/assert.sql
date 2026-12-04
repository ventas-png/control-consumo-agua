-- ════════════════════════════════════════════════════════════════════════════
-- Invariantes de 20261231002700_rentas_inventario_avisos_correo, ejercidas COMO
-- cada persona. El «reloj» se pasa a la función: todas las fechas son fijas.
-- ════════════════════════════════════════════════════════════════════════════
\set ON_ERROR_STOP on
\i ../housekeeping_evidencias/lib.sql

CREATE OR REPLACE FUNCTION hkt.ar(n int) RETURNS uuid LANGUAGE sql IMMUTABLE AS
  $$ SELECT ('0a000000-0000-0000-0000-' || lpad(n::text, 12, '0'))::uuid $$;
-- Correos en cola (sin RLS): el último de una persona, y cuántos hay.
CREATE OR REPLACE FUNCTION hkt.correo(n int) RETURNS jsonb LANGUAGE sql SECURITY DEFINER AS
  $$ SELECT to_jsonb(q) FROM public.email_send_queue q WHERE q.triggered_by = hkt.uid(n) ORDER BY q.id DESC LIMIT 1 $$;
CREATE OR REPLACE FUNCTION hkt.lista(n int) RETURNS text LANGUAGE sql SECURITY DEFINER AS
  $$ SELECT hkt.correo(n)->'payload'->'vars'->>'lista' $$;
CREATE OR REPLACE FUNCTION hkt.n_correos(n int DEFAULT NULL) RETURNS integer LANGUAGE sql SECURITY DEFINER AS
  $$ SELECT count(*)::int FROM public.email_send_queue q WHERE n IS NULL OR q.triggered_by = hkt.uid(n) $$;
CREATE OR REPLACE FUNCTION hkt.n_log(n int DEFAULT NULL) RETURNS integer LANGUAGE sql SECURITY DEFINER AS
  $$ SELECT count(*)::int FROM public.rentas_inventario_avisos_log l WHERE n IS NULL OR l.user_id = hkt.uid(n) $$;
-- Una revisión con fecha elegida (la función real la fecha «hoy»; aquí se necesita el pasado).
CREATE OR REPLACE FUNCTION hkt.revisada(p_prop uuid, p_fecha date) RETURNS void LANGUAGE sql SECURITY DEFINER AS
  $$ INSERT INTO public.rentas_inventario_revisiones (company_id, propiedad_id, fecha, realizada_por_nombre)
     SELECT company_id, id, p_fecha, 'Prueba' FROM public.rentas_propiedades WHERE id = p_prop $$;
GRANT EXECUTE ON ALL FUNCTIONS IN SCHEMA hkt TO anon, authenticated, service_role;

-- ── Escenario ───────────────────────────────────────────────────────────────
-- Empresa A (Gmail propio):
--   pr1 Casa Lago     independiente · cada 90 · última 01/09/2026 → tocaba 30/11/2026
--   pr2 Apto 1A       PA1           · cada 30 · última 10/11/2026 → toca   10/12/2026
--   pr4 Casa 3        PA2           · cada 30 · nunca revisada
--   pr5 Bodega        independiente · cada 30 · SIN artículos        → no se avisa
--   pr6 Local         independiente · cada 30 · INACTIVA             → no se avisa
--   pr7 Sin programa  independiente · sin periodicidad               → no se avisa
-- Empresa B (sin Gmail; sale por la plataforma): pr9 Loft B · cada 60 · nunca revisada
DO $$
BEGIN
  PERFORM hkt.root();
  UPDATE public.companies SET servicio_rentas = true;
  INSERT INTO public.company_email_configs (company_id, is_superadmin) VALUES (hkt.ca(), false), (NULL, true);
  PERFORM hkt.como(hkt.uid(1));
  INSERT INTO public.rentas_propiedades (id, company_id, nombre, inventario_revision_dias, estado) VALUES
    (hkt.pr(1), hkt.ca(), 'Casa Lago', 90, 'activa'), (hkt.pr(5), hkt.ca(), 'Bodega', 30, 'activa'),
    (hkt.pr(6), hkt.ca(), 'Local', 30, 'inactiva'),   (hkt.pr(7), hkt.ca(), 'Sin programa', NULL, 'activa');
  INSERT INTO public.rentas_propiedades (id, company_id, project_id, unidad_id, nombre, inventario_revision_dias)
    VALUES (hkt.pr(2), hkt.ca(), hkt.pa1(), hkt.un(1), 'Apto 1A', 30),
           (hkt.pr(4), hkt.ca(), hkt.pa2(), hkt.un(3), 'Casa 3', 30);
  INSERT INTO public.rentas_inventario (id, company_id, propiedad_id, nombre) VALUES
    (hkt.ar(1), hkt.ca(), hkt.pr(1), 'Sofá'), (hkt.ar(2), hkt.ca(), hkt.pr(2), 'Cama'), (hkt.ar(4), hkt.ca(), hkt.pr(4), 'Refrigerador'),
    (hkt.ar(6), hkt.ca(), hkt.pr(6), 'Mostrador'), (hkt.ar(7), hkt.ca(), hkt.pr(7), 'Silla');
  PERFORM hkt.como(hkt.uid(7));
  INSERT INTO public.rentas_propiedades (id, company_id, nombre, inventario_revision_dias) VALUES (hkt.pr(9), hkt.cb(), 'Loft B', 60);
  INSERT INTO public.rentas_inventario (id, company_id, propiedad_id, nombre) VALUES (hkt.ar(9), hkt.cb(), hkt.pr(9), 'Mesa');
  PERFORM hkt.root();
  PERFORM hkt.revisada(hkt.pr(1), DATE '2026-09-01');
  PERFORM hkt.revisada(hkt.pr(2), DATE '2026-10-01');
  PERFORM hkt.revisada(hkt.pr(2), DATE '2026-11-10');   -- la que cuenta es la última
END $$;

-- ── A · catálogo ────────────────────────────────────────────────────────────
DO $$
BEGIN
  PERFORM hkt.ok('A1 las dos tablas tienen RLS; la de preferencia: select/insert/delete (sin UPDATE); el registro: sólo select',
    (SELECT bool_and(relrowsecurity) FROM pg_class WHERE relname IN ('rentas_inventario_avisos_correo', 'rentas_inventario_avisos_log'))
    AND (SELECT array_agg(cmd ORDER BY cmd) = ARRAY['DELETE', 'INSERT', 'SELECT'] FROM pg_policies WHERE tablename = 'rentas_inventario_avisos_correo')
    AND (SELECT array_agg(cmd ORDER BY cmd) = ARRAY['SELECT'] FROM pg_policies WHERE tablename = 'rentas_inventario_avisos_log'));
  PERFORM hkt.ok('A2 authenticated no puede UPDATE la preferencia ni escribir el registro; anon, nada',
    NOT has_table_privilege('authenticated', 'public.rentas_inventario_avisos_correo', 'UPDATE')
    AND NOT has_table_privilege('authenticated', 'public.rentas_inventario_avisos_log', 'INSERT')
    AND NOT has_table_privilege('authenticated', 'public.rentas_inventario_avisos_log', 'DELETE')
    AND NOT has_table_privilege('anon', 'public.rentas_inventario_avisos_correo', 'SELECT')
    AND NOT has_table_privilege('anon', 'public.rentas_inventario_avisos_log', 'SELECT'));
  PERFORM hkt.ok('A3 la función es sólo de service_role (DEFINER, search_path vacío) y el cron diario está programado',
    NOT has_function_privilege('authenticated', 'public.enqueue_avisos_revision_inventario(timestamptz)', 'EXECUTE')
    AND NOT has_function_privilege('anon', 'public.enqueue_avisos_revision_inventario(timestamptz)', 'EXECUTE')
    AND has_function_privilege('service_role', 'public.enqueue_avisos_revision_inventario(timestamptz)', 'EXECUTE')
    AND (SELECT prosecdef AND proconfig = ARRAY['search_path=""'] FROM pg_proc WHERE proname = 'enqueue_avisos_revision_inventario')
    AND EXISTS (SELECT 1 FROM cron.job WHERE jobname = 'rentas_avisos_revision_inventario' AND schedule = '20 13 * * *'));
  PERFORM hkt.ok('A4 nace apagado: nadie recibe correos por desplegar esto',
    NOT EXISTS (SELECT 1 FROM public.rentas_inventario_avisos_correo)
    AND public.enqueue_avisos_revision_inventario('2026-12-10 14:00+00') = 0 AND hkt.n_correos() = 0 AND hkt.n_log() = 0);
END $$;

-- ── O · activar y desactivar: cada quien lo suyo ────────────────────────────
DO $$
DECLARE ins text := 'INSERT INTO public.rentas_inventario_avisos_correo (user_id, company_id) VALUES (%L, %L)';
BEGIN
  PERFORM hkt.como(hkt.uid(13));
  EXECUTE format(ins, hkt.uid(13), hkt.ca());
  PERFORM hkt.ok('O1 una persona activa su propio aviso',
    (SELECT count(*) = 1 FROM public.rentas_inventario_avisos_correo WHERE user_id = hkt.uid(13) AND company_id = hkt.ca()));
  DELETE FROM public.rentas_inventario_avisos_correo;
  PERFORM hkt.ok('O2 no puede activárselo a OTRA persona, ni anotarse en otra empresa',
    hkt.estado_de(format(ins, hkt.uid(3), hkt.ca())) = '42501'
    AND hkt.estado_de(format(ins, hkt.uid(13), hkt.cb())) = '42501');
  EXECUTE format(ins, hkt.uid(13), hkt.ca());
  PERFORM hkt.ok('O3 no hay UPDATE: se activa o se desactiva',
    hkt.estado_de(format('UPDATE public.rentas_inventario_avisos_correo SET company_id = %L', hkt.cb())) = '42501');
  PERFORM hkt.como(hkt.uid(1));
  PERFORM hkt.ok('O4 ni la dueña ve o borra la preferencia de otra persona',
    (SELECT count(*) = 0 FROM public.rentas_inventario_avisos_correo)
    AND hkt.afectadas('DELETE FROM public.rentas_inventario_avisos_correo') = 0);
  PERFORM hkt.como(hkt.uid(13));
  PERFORM hkt.ok('O5 la persona lo desactiva y lo vuelve a activar',
    hkt.afectadas('DELETE FROM public.rentas_inventario_avisos_correo') = 1
    AND hkt.afectadas(format(ins, hkt.uid(13), hkt.ca())) = 1);
  PERFORM hkt.ok('O6 el registro de avisos no lo escribe ni lo lee una persona de la empresa',
    hkt.estado_de(format('INSERT INTO public.rentas_inventario_avisos_log (user_id, propiedad_id, tocaba, company_id) VALUES (%L, %L, current_date, %L)',
                         hkt.uid(13), hkt.pr(1), hkt.ca())) = '42501'
    AND (SELECT count(*) = 0 FROM public.rentas_inventario_avisos_log));
  PERFORM hkt.como_anon();
  PERFORM hkt.ok('O7 anon no llega a ninguna de las dos', hkt.estado_de('SELECT 1 FROM public.rentas_inventario_avisos_correo') = '42501'
    AND hkt.estado_de('SELECT public.enqueue_avisos_revision_inventario()') = '42501');
  PERFORM hkt.root();
  -- Los demás que participan lo activan (cada uno como sí mismo): dueña, quien sólo ve, operador de PA2, admin de B.
  PERFORM hkt.como(hkt.uid(1));  EXECUTE format(ins, hkt.uid(1), hkt.ca());
  PERFORM hkt.como(hkt.uid(6));  EXECUTE format(ins, hkt.uid(6), hkt.ca());
  PERFORM hkt.como(hkt.uid(4));  EXECUTE format(ins, hkt.uid(4), hkt.ca());
  PERFORM hkt.como(hkt.uid(7));  EXECUTE format(ins, hkt.uid(7), hkt.cb());
  PERFORM hkt.root();
END $$;

-- ── E · a quién le llega, por qué propiedades y con qué texto ───────────────
DO $$
DECLARE n integer; c jsonb;
BEGIN
  -- 03:00 UTC del 10 son las 21:00 del 9 en Guatemala: Apto 1A (toca el 10) aún NO.
  n := public.enqueue_avisos_revision_inventario('2026-12-10 03:00+00');
  PERFORM hkt.ok('E1 «hoy» se mide en la zona de la empresa: a las 21:00 del día 9 todavía no toca lo del 10',
    hkt.lista(13) = 'Casa Lago — vencida hace 9 días (última revisión: 01/09/2026)');
  PERFORM hkt.ok('E2 la dueña recibe TODO lo que ya toca de su empresa, en UN correo: lo nunca revisado primero',
    hkt.n_correos(1) = 1
    AND hkt.lista(1) = E'Casa 3 — nunca se ha revisado\nCasa Lago — vencida hace 9 días (última revisión: 01/09/2026)'
    AND hkt.correo(1)->'payload'->'vars'->>'cuantas' = '2');
  PERFORM hkt.ok('E3 el operador de PA2 recibe la de su proyecto y la independiente, no la de PA1',
    hkt.lista(4) = E'Casa 3 — nunca se ha revisado\nCasa Lago — vencida hace 9 días (última revisión: 01/09/2026)');
  PERFORM hkt.ok('E4 quien sólo puede VER el inventario no recibe nada aunque lo haya activado', hkt.n_correos(6) = 0 AND hkt.n_log(6) = 0);
  c := hkt.correo(7);
  PERFORM hkt.ok('E5 la empresa sin Gmail propio sale por la cuenta de la plataforma, y una zona mal escrita no la detiene',
    (c->>'is_superadmin')::boolean AND (c->'payload'->>'is_superadmin')::boolean
    AND c->'payload'->'vars'->>'lista' = 'Loft B — nunca se ha revisado' AND c->'payload'->'vars'->>'empresa_nombre' = 'Empresa B');
  c := hkt.correo(13);
  PERFORM hkt.ok('E6 el correo va a la dirección de acceso de la persona, con la plantilla y el remitente de SU empresa',
    c->'payload'->>'to_email' = 'u13@prueba.test' AND c->'payload'->>'template_key' = 'revision_inventario'
    AND c->'payload'->>'to_name' = 'Operador asignado' AND c->>'company_id' = hkt.ca()::text
    AND NOT (c->>'is_superadmin')::boolean AND c->>'status' = 'pending' AND c->'payload'->>'company_id' = hkt.ca()::text);
  PERFORM hkt.ok('E7 no se avisa de propiedades sin artículos, inactivas o sin periodicidad',
    NOT EXISTS (SELECT 1 FROM public.rentas_inventario_avisos_log WHERE propiedad_id IN (hkt.pr(5), hkt.pr(6), hkt.pr(7)))
    AND hkt.lista(1) NOT LIKE '%Bodega%' AND hkt.lista(1) NOT LIKE '%Local%' AND hkt.lista(1) NOT LIKE '%Sin programa%');
  PERFORM hkt.ok('E8 devuelve cuántos correos encoló: uno por persona con algo nuevo', n = 4 AND hkt.n_correos() = 4);
END $$;

-- ── N · no se repite; avisa de nuevo cuando toca la siguiente ───────────────
DO $$
DECLARE n integer;
BEGIN
  n := public.enqueue_avisos_revision_inventario('2026-12-10 04:00+00');
  PERFORM hkt.ok('N1 volver a correr el mismo día no manda nada', n = 0 AND hkt.n_correos() = 4);

  -- 14:00 UTC del 10 ya es día 10 en Guatemala: ahora sí toca Apto 1A.
  n := public.enqueue_avisos_revision_inventario('2026-12-10 14:00+00');
  PERFORM hkt.ok('N2 al llegar la fecha se avisa SÓLO lo nuevo: «toca hoy», sin repetir lo ya avisado',
    hkt.lista(13) = 'Apto 1A — toca hoy (última revisión: 10/11/2026)' AND hkt.correo(13)->'payload'->'vars'->>'cuantas' = '1'
    AND hkt.lista(1) = 'Apto 1A — toca hoy (última revisión: 10/11/2026)'
    AND n = 2 AND hkt.n_correos(4) = 1 AND hkt.n_correos(7) = 1);

  n := public.enqueue_avisos_revision_inventario('2026-12-25 14:00+00');
  PERFORM hkt.ok('N3 si la revisión sigue sin hacerse, NO insiste cada día', n = 0);

  -- Se revisa Apto 1A el 11/12: la siguiente toca el 10/01/2027.
  PERFORM hkt.revisada(hkt.pr(2), DATE '2026-12-11');
  n := public.enqueue_avisos_revision_inventario('2027-01-09 14:00+00');
  PERFORM hkt.ok('N4 hecha la revisión, el día anterior a la siguiente aún no avisa', n = 0);
  n := public.enqueue_avisos_revision_inventario('2027-01-11 14:00+00');
  PERFORM hkt.ok('N5 …y cuando vence la siguiente vuelve a avisar, con el atraso en palabras',
    n = 2 AND hkt.lista(13) = 'Apto 1A — venció ayer (última revisión: 11/12/2026)');
END $$;

-- ── C · sin cuenta de correo no se pierde el aviso ──────────────────────────
DO $$
DECLARE n integer; antes integer := hkt.n_log(7);
BEGIN
  PERFORM hkt.revisada(hkt.pr(9), DATE '2026-12-01');          -- Loft B, cada 60 → toca 30/01/2027
  UPDATE public.company_email_configs SET is_active = false WHERE is_superadmin;
  n := public.enqueue_avisos_revision_inventario('2027-02-01 14:00+00');
  PERFORM hkt.ok('C1 sin Gmail de la empresa NI de la plataforma: no se encola y tampoco se da por avisado',
    hkt.n_correos(7) = 1 AND hkt.n_log(7) = antes);
  UPDATE public.company_email_configs SET is_active = true WHERE is_superadmin;
  n := public.enqueue_avisos_revision_inventario('2027-02-02 14:00+00');
  PERFORM hkt.ok('C2 en cuanto hay cuenta, el aviso pendiente sale',
    hkt.n_correos(7) = 2 AND hkt.lista(7) = 'Loft B — vencida hace 3 días (última revisión: 01/12/2026)');
END $$;

-- ── X · quién deja de recibir ───────────────────────────────────────────────
DO $$
DECLARE n integer; b1 integer; b13 integer; b4 integer;
BEGIN
  -- Todo vuelve a tocar: Casa Lago (01/09 + 90 ya avisada) se revisa y vence otra vez.
  PERFORM hkt.revisada(hkt.pr(1), DATE '2027-01-01');          -- cada 90 → toca 01/04/2027
  -- La dueña activa además a un residente y a una cuenta deshabilitada (como plataforma, por debajo de la RLS).
  INSERT INTO public.rentas_inventario_avisos_correo (user_id, company_id) VALUES (hkt.uid(8), hkt.ca()), (hkt.uid(9), hkt.ca());
  b1 := hkt.n_correos(1); b13 := hkt.n_correos(13); b4 := hkt.n_correos(4);

  UPDATE public.companies SET servicio_rentas = false WHERE id = hkt.ca();
  n := public.enqueue_avisos_revision_inventario('2027-04-02 14:00+00');
  PERFORM hkt.ok('X1 con el servicio de Rentas apagado no sale ningún correo de esa empresa, ni se da nada por avisado',
    n = 0 AND hkt.n_correos(1) = b1 AND hkt.n_correos(13) = b13 AND NOT EXISTS (SELECT 1 FROM public.rentas_inventario_avisos_log WHERE tocaba = DATE '2027-04-01'));
  UPDATE public.companies SET servicio_rentas = true WHERE id = hkt.ca();

  UPDATE public.companies SET suspended_at = now() WHERE id = hkt.ca();
  n := public.enqueue_avisos_revision_inventario('2027-04-02 14:00+00');
  PERFORM hkt.ok('X2 una empresa suspendida tampoco', n = 0 AND hkt.n_correos(1) = b1);
  UPDATE public.companies SET suspended_at = NULL WHERE id = hkt.ca();

  UPDATE public.app_users SET activo = false WHERE id = hkt.uid(13);
  DELETE FROM public.user_roles WHERE user_id = hkt.uid(4);     -- pierde el rol «Rentas completo»
  n := public.enqueue_avisos_revision_inventario('2027-04-02 14:00+00');
  PERFORM hkt.ok('X3 una cuenta deshabilitada, quien perdió el permiso, un residente: ninguno recibe; la dueña sí',
    n = 1 AND hkt.n_correos(13) = b13 AND hkt.n_correos(4) = b4 AND hkt.n_correos(8) = 0 AND hkt.n_correos(9) = 0
    AND hkt.n_correos(1) = b1 + 1 AND hkt.lista(1) LIKE 'Casa Lago — venció ayer%');
  PERFORM hkt.ok('X4 …y no hizo falta que desactivaran nada: su preferencia sigue ahí',
    (SELECT count(*) = 2 FROM public.rentas_inventario_avisos_correo WHERE user_id IN (hkt.uid(13), hkt.uid(4))));

  UPDATE public.app_users SET activo = true, company_id = hkt.cb() WHERE id = hkt.uid(13);   -- se fue a la empresa B
  n := public.enqueue_avisos_revision_inventario('2027-04-02 14:00+00');
  PERFORM hkt.ok('X5 quien cambió de empresa no recibe avisos de la anterior', n = 0 AND hkt.n_correos(13) = b13);

  DELETE FROM public.rentas_propiedades WHERE id = hkt.pr(2);
  PERFORM hkt.ok('X6 al eliminar la propiedad se va su registro de avisos',
    NOT EXISTS (SELECT 1 FROM public.rentas_inventario_avisos_log WHERE propiedad_id = hkt.pr(2)));
END $$;
