-- Invariantes de 20261231002100_portal_invitaciones_unidad, ejercidas como cada
-- persona. Cada bloque termina con RAISE NOTICE 'OK …'; run.sh cuenta los OK.
\set ON_ERROR_STOP on

CREATE FUNCTION pg_temp.como(p_uid text) RETURNS void LANGUAGE plpgsql AS $$
BEGIN
  PERFORM set_config('app.uid', p_uid, false);
  EXECUTE 'SET ROLE authenticated';
END $$;
CREATE FUNCTION pg_temp.servicio() RETURNS void LANGUAGE plpgsql AS $$
BEGIN
  PERFORM set_config('app.uid', '', false);
  EXECUTE 'SET ROLE service_role';
END $$;
-- Token PENDIENTE de una unidad (lectura directa como postgres).
CREATE FUNCTION pg_temp.pendiente(p_unidad uuid) RETURNS text LANGUAGE sql AS $$
  SELECT token FROM public.portal_invitaciones_unidad WHERE unidad_id = p_unidad AND estado = 'pendiente'
$$;

-- ── H · Enlaces viejos: se migran y la columna queda vacía ───────────────────
DO $$
DECLARE v record; n integer;
BEGIN
  SELECT * INTO v FROM public.portal_invitaciones_unidad WHERE token = '0ece7f92c30b4345b8df93947f976464';
  IF NOT FOUND OR v.estado <> 'pendiente' OR v.unidad_id <> '01000000-0000-0000-0000-000000000001'
     OR v.expires_at < now() + interval '6 days' THEN
    RAISE EXCEPTION 'H1: el enlace viejo de Apto 1B no quedó como invitación pendiente de 7 días';
  END IF;
  SELECT count(*) INTO n FROM public.unidades WHERE token_portal IS NOT NULL;
  IF n <> 0 THEN RAISE EXCEPTION 'H1: quedan % unidades con token_portal (se filtra por portal_mis_unidades)', n; END IF;
  RAISE NOTICE 'OK H1 el enlace ya compartido sigue valiendo 7 días y unidades.token_portal queda vacío';
END $$;

-- ── A · Emitir: sólo el staff que administra la unidad ──────────────────────
DO $$
DECLARE r jsonb; viejo text := pg_temp.pendiente('01000000-0000-0000-0000-000000000001'); n integer;
BEGIN
  PERFORM pg_temp.como('a2000000-0000-0000-0000-000000000002');
  r := public.generar_invitacion_portal_unidad('01000000-0000-0000-0000-000000000001');
  RESET ROLE;
  IF r->>'token' !~ '^[0-9a-f]{64}$' OR r->>'estado' <> 'pendiente'
     OR (r->>'expires_at')::timestamptz NOT BETWEEN now() + interval '6 days 23 hours' AND now() + interval '7 days 1 hour' THEN
    RAISE EXCEPTION 'A1: la invitación emitida no tiene la forma esperada: %', r;
  END IF;
  IF (SELECT estado FROM public.portal_invitaciones_unidad WHERE token = viejo) <> 'revocada' THEN
    RAISE EXCEPTION 'A1: regenerar no revocó el enlace anterior';
  END IF;
  SELECT count(*) INTO n FROM public.portal_invitaciones_unidad
   WHERE unidad_id = '01000000-0000-0000-0000-000000000001' AND estado = 'pendiente';
  IF n <> 1 THEN RAISE EXCEPTION 'A1: Apto 1B quedó con % enlaces pendientes', n; END IF;
  IF (SELECT created_by FROM public.portal_invitaciones_unidad WHERE token = r->>'token') <> 'a2000000-0000-0000-0000-000000000002' THEN
    RAISE EXCEPTION 'A1: created_by no es quien emitió';
  END IF;
  RAISE NOTICE 'OK A1 el admin emite un enlace de 64 hex, válido 7 días, y el anterior queda revocado';
END $$;

DO $$
BEGIN
  PERFORM pg_temp.como('a3000000-0000-0000-0000-000000000003');
  PERFORM public.generar_invitacion_portal_unidad('02000000-0000-0000-0000-000000000002');
  PERFORM pg_temp.como('a1000000-0000-0000-0000-000000000001');
  PERFORM public.generar_invitacion_portal_unidad('03000000-0000-0000-0000-000000000003');
  PERFORM pg_temp.como('e1000000-0000-0000-0000-000000000001');
  PERFORM public.generar_invitacion_portal_unidad('04000000-0000-0000-0000-000000000004');
  RESET ROLE;
  RAISE NOTICE 'OK A2 operador, dueña de la empresa y super admin también emiten';
END $$;

DO $$
DECLARE quien text; antes integer; despues integer;
BEGIN
  SELECT count(*) INTO antes FROM public.portal_invitaciones_unidad;
  FOREACH quien IN ARRAY ARRAY[
    'a4000000-0000-0000-0000-000000000004',   -- visor de la misma empresa
    'b1000000-0000-0000-0000-000000000001',   -- dueño de OTRA empresa
    'd3000000-0000-0000-0000-000000000003',   -- residente (cliente)
    'f9000000-0000-0000-0000-000000000009'    -- login SIN perfil: los helpers dan NULL
  ] LOOP
    PERFORM pg_temp.como(quien);
    BEGIN
      PERFORM public.generar_invitacion_portal_unidad('01000000-0000-0000-0000-000000000001');
      RAISE EXCEPTION 'A3: % emitió un enlace de una unidad que no administra', quien;
    EXCEPTION WHEN insufficient_privilege THEN NULL;
    END;
    RESET ROLE;
  END LOOP;
  SELECT count(*) INTO despues FROM public.portal_invitaciones_unidad;
  IF despues <> antes THEN RAISE EXCEPTION 'A3: los intentos rechazados dejaron filas'; END IF;
  RAISE NOTICE 'OK A3 visor, otra empresa, residente y sesión sin perfil no emiten (42501) ni dejan rastro';
END $$;

DO $$
BEGIN
  EXECUTE 'SET ROLE anon';
  BEGIN
    PERFORM public.generar_invitacion_portal_unidad('01000000-0000-0000-0000-000000000001');
    RAISE EXCEPTION 'A4: anon ejecutó generar_invitacion_portal_unidad';
  EXCEPTION WHEN insufficient_privilege THEN NULL;
  END;
  RESET ROLE;
  RAISE NOTICE 'OK A4 anon no puede emitir';
END $$;

-- ── B · Lectura y escritura directas de la tabla ────────────────────────────
DO $$
DECLARE n integer;
BEGIN
  PERFORM pg_temp.como('a2000000-0000-0000-0000-000000000002');
  SELECT count(*) INTO n FROM public.portal_invitaciones_unidad;
  IF n = 0 THEN RAISE EXCEPTION 'B1: el admin no ve los enlaces de su proyecto'; END IF;
  FOREACH n IN ARRAY ARRAY[1, 2, 3, 4] LOOP
    PERFORM pg_temp.como((ARRAY['a4000000-0000-0000-0000-000000000004',
                                'b1000000-0000-0000-0000-000000000001',
                                'd3000000-0000-0000-0000-000000000003',
                                'f9000000-0000-0000-0000-000000000009'])[n]);
    IF (SELECT count(*) FROM public.portal_invitaciones_unidad) <> 0 THEN
      RAISE EXCEPTION 'B1: la persona % de la lista ve tokens que no puede emitir', n;
    END IF;
  END LOOP;
  RESET ROLE;
  RAISE NOTICE 'OK B1 sólo quien emite lee los tokens (visor, otra empresa, residente y sesión sin perfil: 0 filas)';
END $$;

DO $$
BEGIN
  PERFORM pg_temp.como('a2000000-0000-0000-0000-000000000002');
  BEGIN
    UPDATE public.portal_invitaciones_unidad SET expires_at = now() + interval '1 year';
    RAISE EXCEPTION 'B2: el admin escribió la tabla directamente';
  EXCEPTION WHEN insufficient_privilege THEN NULL;
  END;
  BEGIN
    INSERT INTO public.portal_invitaciones_unidad (company_id, project_id, unidad_id, token)
    VALUES ('c1000000-0000-0000-0000-000000000001', 'f1000000-0000-0000-0000-000000000001',
            '04000000-0000-0000-0000-000000000004', repeat('a', 64));
    RAISE EXCEPTION 'B2: el admin insertó un token a mano';
  EXCEPTION WHEN insufficient_privilege THEN NULL;
  END;
  EXECUTE 'SET ROLE anon';
  BEGIN
    PERFORM 1 FROM public.portal_invitaciones_unidad;
    RAISE EXCEPTION 'B2: anon lee la tabla';
  EXCEPTION WHEN insufficient_privilege THEN NULL;
  END;
  RESET ROLE;
  RAISE NOTICE 'OK B2 nadie escribe la tabla a mano y anon ni la lee';
END $$;

DO $$
DECLARE rol text;
BEGIN
  FOREACH rol IN ARRAY ARRAY['anon', 'authenticated'] LOOP
    PERFORM set_config('app.uid', 'a2000000-0000-0000-0000-000000000002', false);
    EXECUTE format('SET ROLE %I', rol);
    BEGIN
      PERFORM public.preview_invitacion_portal_unidad(repeat('a', 64));
      RAISE EXCEPTION 'B3: % ejecutó preview_invitacion_portal_unidad', rol;
    EXCEPTION WHEN insufficient_privilege THEN NULL;
    END;
    BEGIN
      PERFORM public.reclamar_invitacion_portal_unidad(repeat('a', 64), gen_random_uuid(), 'X', 'x@x.test', '1');
      RAISE EXCEPTION 'B3: % ejecutó reclamar_invitacion_portal_unidad', rol;
    EXCEPTION WHEN insufficient_privilege THEN NULL;
    END;
    RESET ROLE;
  END LOOP;
  RAISE NOTICE 'OK B3 preview y reclamo sólo para service_role (anon y authenticated: 42501)';
END $$;

-- ── C · Preview (como la edge function) ─────────────────────────────────────
DO $$
DECLARE r jsonb;
BEGIN
  PERFORM pg_temp.servicio();
  r := public.preview_invitacion_portal_unidad(pg_temp.pendiente('01000000-0000-0000-0000-000000000001'));
  RESET ROLE;
  IF r->>'estado' <> 'valida' OR r->>'company_nombre' <> 'Las Flores' OR r->>'project_nombre' <> 'Edificio SQ'
     OR r#>>'{unidad,nombre}' <> 'Apto 1B' OR r#>>'{datos,nombre}' <> 'Adcare, S.A.'
     OR r#>>'{datos,email}' <> 'contacto@adcare.test' OR (r->>'tiene_dpi')::boolean THEN
    RAISE EXCEPTION 'C1: preview de Apto 1B inesperado: %', r;
  END IF;
  RAISE NOTICE 'OK C1 válido: empresa, unidad y el contacto de la ficha para precargar';
END $$;

DO $$
DECLARE r jsonb;
BEGIN
  PERFORM pg_temp.servicio();
  r := public.preview_invitacion_portal_unidad(pg_temp.pendiente('02000000-0000-0000-0000-000000000002'));
  RESET ROLE;
  IF r->>'estado' <> 'valida' OR r#>>'{datos,nombre}' <> 'Beatriz Dos' OR NOT (r->>'tiene_dpi')::boolean
     OR NOT (r->>'tiene_fecha_nacimiento')::boolean OR r::text LIKE '%2222%' OR r::text LIKE '%1980%' THEN
    RAISE EXCEPTION 'C2: preview de Apto 2A inesperado (o filtra DPI/fecha): %', r;
  END IF;
  RAISE NOTICE 'OK C2 con cliente: precarga sus datos y NO devuelve DPI ni fecha de nacimiento';
END $$;

DO $$
DECLARE r jsonb;
BEGIN
  PERFORM pg_temp.servicio();
  r := public.preview_invitacion_portal_unidad(pg_temp.pendiente('03000000-0000-0000-0000-000000000003'));
  IF r->>'estado' <> 'ya_tiene_cuenta' OR r ? 'datos' THEN RAISE EXCEPTION 'C3: Apto 3C: %', r; END IF;
  r := public.preview_invitacion_portal_unidad(repeat('b', 64));
  IF r->>'estado' <> 'no_encontrada' THEN RAISE EXCEPTION 'C3: token inventado: %', r; END IF;
  r := public.preview_invitacion_portal_unidad('0ece7f92c30b4345b8df93947f976464');
  IF r->>'estado' <> 'revocada' OR r ? 'datos' THEN RAISE EXCEPTION 'C3: token revocado: %', r; END IF;
  r := public.preview_invitacion_portal_unidad('corto');
  IF r->>'estado' <> 'no_encontrada' THEN RAISE EXCEPTION 'C3: token corto: %', r; END IF;
  RESET ROLE;
  RAISE NOTICE 'OK C3 ya_tiene_cuenta / no_encontrada / revocada sin exponer datos';
END $$;

-- ── D · Reclamar en una unidad SIN propietario registrado ───────────────────
INSERT INTO auth.users (id, email) VALUES ('d1000000-0000-0000-0000-000000000001', 'gerencia@adcare.test');
DO $$
DECLARE tok text := pg_temp.pendiente('01000000-0000-0000-0000-000000000001'); r jsonb; c record; inv record; u record;
BEGIN
  PERFORM pg_temp.servicio();
  r := public.reclamar_invitacion_portal_unidad(tok, 'd1000000-0000-0000-0000-000000000001',
         '  Adcare, S.A.  ', 'Gerencia@Adcare.test', '2222-3333', NULL, '1234567-8', NULL);
  RESET ROLE;
  IF NOT (r->>'ok')::boolean THEN RAISE EXCEPTION 'D1: el reclamo falló: %', r; END IF;

  SELECT * INTO c FROM public.clientes WHERE id = (r->>'cliente_id')::uuid;
  IF c.codigo !~ '^PROP-[0-9A-F]{8}$' OR c.nombre IS DISTINCT FROM 'Adcare, S.A.'
     OR c.email IS DISTINCT FROM 'gerencia@adcare.test' OR c.nit IS DISTINCT FROM '1234567-8'
     OR NOT c.puede_crear_cuenta OR c.project_id IS DISTINCT FROM 'f1000000-0000-0000-0000-000000000001' THEN
    RAISE EXCEPTION 'D1: ficha de cliente inesperada: %', row_to_json(c);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM public.company_clientes WHERE company_id = 'c1000000-0000-0000-0000-000000000001' AND cliente_id = c.id) THEN
    RAISE EXCEPTION 'D1: falta el vínculo empresa ↔ cliente';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM public.unidad_residentes WHERE unidad_id = '01000000-0000-0000-0000-000000000001'
                   AND cliente_id = c.id AND tipo = 'propietario' AND activo) THEN
    RAISE EXCEPTION 'D1: falta la membresía de propietario';
  END IF;
  SELECT * INTO u FROM public.unidades WHERE id = '01000000-0000-0000-0000-000000000001';
  IF u.cliente_id IS DISTINCT FROM c.id OR u.propietario_email IS DISTINCT FROM 'gerencia@adcare.test'
     OR u.propietario_telefono IS DISTINCT FROM '2222-3333' THEN
    RAISE EXCEPTION 'D1: la ficha de la unidad no se actualizó: %', row_to_json(u);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM public.app_users WHERE id = 'd1000000-0000-0000-0000-000000000001'
                   AND role = 'cliente' AND cliente_id = c.id AND company_id IS NULL AND activo) THEN
    RAISE EXCEPTION 'D1: el perfil del portal no quedó como cliente sin company_id';
  END IF;
  SELECT * INTO inv FROM public.portal_invitaciones_unidad WHERE token = tok;
  IF inv.estado <> 'usada' OR inv.used_user_id IS DISTINCT FROM 'd1000000-0000-0000-0000-000000000001'
     OR inv.used_cliente_id IS DISTINCT FROM c.id OR inv.used_nombre IS DISTINCT FROM 'Adcare, S.A.' OR inv.used_at IS NULL THEN
    RAISE EXCEPTION 'D1: la invitación no quedó usada: %', row_to_json(inv);
  END IF;
  RAISE NOTICE 'OK D1 crea la ficha PROP-, la vincula como propietario, crea el perfil cliente y gasta el enlace';
END $$;

INSERT INTO auth.users (id, email) VALUES ('d1000000-0000-0000-0000-000000000002', 'intruso@x.test');
DO $$
DECLARE tok text; r jsonb; n integer;
BEGIN
  SELECT token INTO tok FROM public.portal_invitaciones_unidad WHERE used_user_id = 'd1000000-0000-0000-0000-000000000001';
  SELECT count(*) INTO n FROM public.app_users;
  PERFORM pg_temp.servicio();
  r := public.reclamar_invitacion_portal_unidad(tok, 'd1000000-0000-0000-0000-000000000002', 'Intruso', 'intruso@x.test', '1');
  RESET ROLE;
  IF (r->>'ok')::boolean OR r->>'codigo' <> 'usada' THEN RAISE EXCEPTION 'D2: el segundo uso respondió %', r; END IF;
  IF (SELECT count(*) FROM public.app_users) <> n THEN RAISE EXCEPTION 'D2: el segundo uso creó un perfil'; END IF;
  RAISE NOTICE 'OK D2 un solo uso: el mismo enlace otra vez responde «usada» y no crea nada';
END $$;

-- ── E · Reclamar con propietario registrado SIN cuenta: se actualiza ────────
INSERT INTO auth.users (id, email) VALUES ('d2000000-0000-0000-0000-000000000002', 'beatriz@nuevo.test');
DO $$
DECLARE r jsonb; c record; n_cli integer;
BEGIN
  SELECT count(*) INTO n_cli FROM public.clientes;
  PERFORM pg_temp.servicio();
  r := public.reclamar_invitacion_portal_unidad(pg_temp.pendiente('02000000-0000-0000-0000-000000000002'),
         'd2000000-0000-0000-0000-000000000002', 'Beatriz Dos López', 'beatriz@nuevo.test', '5555-9999');
  RESET ROLE;
  IF NOT (r->>'ok')::boolean OR (r->>'cliente_id')::uuid <> '0c200000-0000-0000-0000-000000000002' THEN
    RAISE EXCEPTION 'E1: no reutilizó la ficha del propietario: %', r;
  END IF;
  IF (SELECT count(*) FROM public.clientes) <> n_cli THEN RAISE EXCEPTION 'E1: creó una ficha duplicada'; END IF;
  SELECT * INTO c FROM public.clientes WHERE id = '0c200000-0000-0000-0000-000000000002';
  IF c.nombre IS DISTINCT FROM 'Beatriz Dos López' OR c.email IS DISTINCT FROM 'beatriz@nuevo.test'
     OR c.telefono IS DISTINCT FROM '5555-9999'
     OR c.cui_dui IS DISTINCT FROM '2222' OR c.fecha_nacimiento IS DISTINCT FROM '1980-02-02' THEN
    RAISE EXCEPTION 'E1: los datos no se aplicaron (o se borró lo que no vino): %', row_to_json(c);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM public.unidad_residentes WHERE unidad_id = '02000000-0000-0000-0000-000000000002'
                   AND cliente_id = c.id AND tipo = 'propietario') THEN
    RAISE EXCEPTION 'E1: falta la membresía de propietario';
  END IF;
  RAISE NOTICE 'OK E1 con ficha existente: actualiza sus datos al momento y conserva DPI y fecha';
END $$;

-- ── F · Propietario CON cuenta: no se crea otra ─────────────────────────────
INSERT INTO auth.users (id, email) VALUES ('d3000000-0000-0000-0000-00000000000f', 'otro@x.test');
DO $$
DECLARE r jsonb;
BEGIN
  PERFORM pg_temp.servicio();
  r := public.reclamar_invitacion_portal_unidad(pg_temp.pendiente('03000000-0000-0000-0000-000000000003'),
         'd3000000-0000-0000-0000-00000000000f', 'Otro', 'otro@x.test', '1');
  RESET ROLE;
  IF (r->>'ok')::boolean OR r->>'codigo' <> 'ya_tiene_cuenta' THEN RAISE EXCEPTION 'F1: Apto 3C respondió %', r; END IF;
  IF EXISTS (SELECT 1 FROM public.app_users WHERE id = 'd3000000-0000-0000-0000-00000000000f') THEN
    RAISE EXCEPTION 'F1: se creó un segundo perfil para la unidad';
  END IF;
  IF pg_temp.pendiente('03000000-0000-0000-0000-000000000003') IS NULL THEN
    RAISE EXCEPTION 'F1: el enlace se gastó sin crear cuenta';
  END IF;
  RAISE NOTICE 'OK F1 la unidad con propietario que ya tiene cuenta responde «ya_tiene_cuenta»';
END $$;

-- ── G · DPI de otra persona: no se adopta su ficha ──────────────────────────
INSERT INTO auth.users (id, email) VALUES ('d4000000-0000-0000-0000-000000000004', 'cuatro@x.test');
DO $$
DECLARE r jsonb; n_cli integer;
BEGIN
  SELECT count(*) INTO n_cli FROM public.clientes;
  PERFORM pg_temp.servicio();
  r := public.reclamar_invitacion_portal_unidad(pg_temp.pendiente('04000000-0000-0000-0000-000000000004'),
         'd4000000-0000-0000-0000-000000000004', 'Cuatro', 'cuatro@x.test', '4444', '9999');
  RESET ROLE;
  IF (r->>'ok')::boolean OR r->>'codigo' <> 'dpi_en_uso' THEN RAISE EXCEPTION 'G1: DPI ajeno respondió %', r; END IF;
  IF (SELECT count(*) FROM public.clientes) <> n_cli
     OR EXISTS (SELECT 1 FROM public.app_users WHERE id = 'd4000000-0000-0000-0000-000000000004')
     OR pg_temp.pendiente('04000000-0000-0000-0000-000000000004') IS NULL THEN
    RAISE EXCEPTION 'G1: el rechazo dejó cambios o gastó el enlace';
  END IF;
  RAISE NOTICE 'OK G1 un DPI de otra ficha se rechaza («dpi_en_uso») sin tocar nada';
END $$;

-- ── V · Vencimiento ─────────────────────────────────────────────────────────
DO $$
DECLARE tok text := pg_temp.pendiente('04000000-0000-0000-0000-000000000004'); r jsonb;
BEGIN
  UPDATE public.portal_invitaciones_unidad SET expires_at = now() - interval '1 minute' WHERE token = tok;
  PERFORM pg_temp.servicio();
  r := public.preview_invitacion_portal_unidad(tok);
  IF r->>'estado' <> 'vencida' OR r ? 'datos' THEN RAISE EXCEPTION 'V1: preview de un enlace vencido: %', r; END IF;
  r := public.reclamar_invitacion_portal_unidad(tok, 'd4000000-0000-0000-0000-000000000004', 'Cuatro', 'cuatro@x.test', '4444');
  RESET ROLE;
  IF (r->>'ok')::boolean OR r->>'codigo' <> 'vencida' THEN RAISE EXCEPTION 'V1: reclamo vencido respondió %', r; END IF;
  IF (SELECT estado FROM public.portal_invitaciones_unidad WHERE token = tok) <> 'vencida' THEN
    RAISE EXCEPTION 'V1: el enlace vencido no quedó marcado';
  END IF;
  IF EXISTS (SELECT 1 FROM public.app_users WHERE id = 'd4000000-0000-0000-0000-000000000004') THEN
    RAISE EXCEPTION 'V1: un enlace vencido creó perfil';
  END IF;
  RAISE NOTICE 'OK V1 a los 7 días el enlace vence: preview y reclamo lo rechazan y queda «vencida»';
END $$;

DO $$
DECLARE r jsonb;
BEGIN
  PERFORM pg_temp.servicio();
  r := public.reclamar_invitacion_portal_unidad(repeat('c', 64), 'd4000000-0000-0000-0000-000000000004', '', 'x@x.test', '1');
  IF r->>'codigo' <> 'datos_incompletos' THEN RAISE EXCEPTION 'V2: nombre vacío respondió %', r; END IF;
  r := public.reclamar_invitacion_portal_unidad(repeat('c', 64), 'd4000000-0000-0000-0000-000000000004', 'X', 'x@x.test', '1');
  IF r->>'codigo' <> 'no_encontrada' THEN RAISE EXCEPTION 'V2: token inventado respondió %', r; END IF;
  RESET ROLE;
  RAISE NOTICE 'OK V2 datos incompletos y token inventado se rechazan con su código';
END $$;
