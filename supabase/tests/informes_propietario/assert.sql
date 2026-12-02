-- Invariantes de 20261231001500_informes_propietario, ejercidas como cada persona.
-- Cada bloque termina con RAISE NOTICE 'OK …'; run.sh cuenta los OK.
\set ON_ERROR_STOP on

CREATE FUNCTION pg_temp.como(p_uid text) RETURNS void LANGUAGE plpgsql AS $$
BEGIN
  PERFORM set_config('app.uid', p_uid, false);
  EXECUTE 'SET ROLE authenticated';
END $$;

-- ── A · Configuración: sólo el PRINCIPAL de la empresa ──────────────────────
DO $$
DECLARE n integer;
BEGIN
  PERFORM pg_temp.como('a1000000-0000-0000-0000-000000000001');
  INSERT INTO public.informes_propietario_config (company_id, frecuencia, correos_extra)
  VALUES ('c1000000-0000-0000-0000-000000000001', 'mensual', ARRAY['socio@flores.test', 'contador@flores.test']);
  UPDATE public.informes_propietario_config SET frecuencia = 'mensual' WHERE company_id = 'c1000000-0000-0000-0000-000000000001';
  GET DIAGNOSTICS n = ROW_COUNT;
  IF n <> 1 THEN RAISE EXCEPTION 'A1: la propietaria no pudo actualizar su configuración'; END IF;
  RESET ROLE;
  RAISE NOTICE 'OK A1 la propietaria crea y edita la configuración de su empresa';
END $$;

DO $$
DECLARE n integer;
BEGIN
  PERFORM pg_temp.como('a2000000-0000-0000-0000-000000000002');
  SELECT count(*) INTO n FROM public.informes_propietario_config;
  IF n <> 0 THEN RAISE EXCEPTION 'A2: un administrador lee la configuración del informe (% filas)', n; END IF;
  UPDATE public.informes_propietario_config SET frecuencia = 'apagado';
  GET DIAGNOSTICS n = ROW_COUNT;
  IF n <> 0 THEN RAISE EXCEPTION 'A2: un administrador apagó el informe del propietario'; END IF;
  RESET ROLE;
  RAISE NOTICE 'OK A2 un administrador ni lee ni cambia la configuración';
END $$;

DO $$
BEGIN
  PERFORM pg_temp.como('a3000000-0000-0000-0000-000000000003');
  BEGIN
    INSERT INTO public.informes_propietario_config (company_id, frecuencia) VALUES ('c1000000-0000-0000-0000-000000000001', 'semanal');
    RAISE EXCEPTION 'A3: un operador insertó configuración';
  EXCEPTION WHEN insufficient_privilege OR unique_violation THEN NULL;
  END;
  RESET ROLE;
  RAISE NOTICE 'OK A3 un operador no escribe configuración';
END $$;

DO $$
DECLARE n integer;
BEGIN
  PERFORM pg_temp.como('b1000000-0000-0000-0000-000000000001');
  SELECT count(*) INTO n FROM public.informes_propietario_config;
  IF n <> 0 THEN RAISE EXCEPTION 'A4: el propietario de otra empresa ve la configuración ajena'; END IF;
  BEGIN
    INSERT INTO public.informes_propietario_config (company_id, frecuencia) VALUES ('c3000000-0000-0000-0000-000000000003', 'semanal');
    RAISE EXCEPTION 'A4: un propietario configuró el informe de OTRA empresa';
  EXCEPTION WHEN insufficient_privilege THEN NULL;
  END;
  INSERT INTO public.informes_propietario_config (company_id, frecuencia) VALUES ('c2000000-0000-0000-0000-000000000002', 'semanal');
  RESET ROLE;
  RAISE NOTICE 'OK A4 cada propietario sólo ve y configura SU empresa';
END $$;

DO $$
DECLARE n integer;
BEGIN
  PERFORM pg_temp.como('e1000000-0000-0000-0000-000000000001');
  SELECT count(*) INTO n FROM public.informes_propietario_config;
  IF n <> 2 THEN RAISE EXCEPTION 'A5: la plataforma debería ver las 2 configuraciones, ve %', n; END IF;
  RESET ROLE;
  SET ROLE anon;
  BEGIN
    PERFORM 1 FROM public.informes_propietario_config;
    RAISE EXCEPTION 'A5: anon lee la configuración';
  EXCEPTION WHEN insufficient_privilege THEN NULL;
  END;
  RESET ROLE;
  RAISE NOTICE 'OK A5 la plataforma ve todo; anon, nada';
END $$;

-- ── B · Los correos extra tienen forma de correo, también por la API ────────
DO $$
DECLARE
  casos text[] := ARRAY[
    'sin-arroba',
    'a@b',
    'dos@correos.test, otro@correos.test',          -- una coma dentro de un elemento
    E'a@b.test\r\nBcc: espia@x.test',                -- inyección de cabecera
    '"Nombre" <a@b.test>'
  ];
  caso text;
BEGIN
  FOREACH caso IN ARRAY casos LOOP
    BEGIN
      UPDATE public.informes_propietario_config SET correos_extra = ARRAY[caso]
       WHERE company_id = 'c1000000-0000-0000-0000-000000000001';
      RAISE EXCEPTION 'B1: se aceptó el correo inválido «%»', caso;
    EXCEPTION WHEN check_violation THEN NULL;
    END;
  END LOOP;
  BEGIN
    UPDATE public.informes_propietario_config
       SET correos_extra = (SELECT array_agg('c' || g || '@flores.test') FROM generate_series(1, 11) g)
     WHERE company_id = 'c1000000-0000-0000-0000-000000000001';
    RAISE EXCEPTION 'B1: se aceptaron 11 correos extra';
  EXCEPTION WHEN check_violation THEN NULL;
  END;
  UPDATE public.informes_propietario_config
     SET correos_extra = (SELECT array_agg('c' || g || '@flores.test') FROM generate_series(1, 10) g)
   WHERE company_id = 'c1000000-0000-0000-0000-000000000001';
  UPDATE public.informes_propietario_config SET correos_extra = '{}' WHERE company_id = 'c1000000-0000-0000-0000-000000000001';
  BEGIN
    UPDATE public.informes_propietario_config SET frecuencia = 'diario' WHERE company_id = 'c1000000-0000-0000-0000-000000000001';
    RAISE EXCEPTION 'B1: se aceptó una frecuencia desconocida';
  EXCEPTION WHEN check_violation THEN NULL;
  END;
  RAISE NOTICE 'OK B1 correos inválidos, inyección de cabecera, más de 10 y frecuencia desconocida se rechazan';
END $$;

-- ── C · Registro de envíos: lo lee el principal, no lo escribe nadie por la API ─
INSERT INTO public.informes_propietario_envios (id, company_id, periodo_tipo, periodo_desde, periodo_hasta, origen, estado, archivo_path)
VALUES ('f0000000-0000-0000-0000-000000000001', 'c1000000-0000-0000-0000-000000000001', 'mensual', '2026-10-01', '2026-11-01', 'manual', 'enviado', 'c1/x.pdf');

DO $$
DECLARE n integer;
BEGIN
  PERFORM pg_temp.como('a1000000-0000-0000-0000-000000000001');
  SELECT count(*) INTO n FROM public.informes_propietario_envios;
  IF n <> 1 THEN RAISE EXCEPTION 'C1: la propietaria no ve sus envíos'; END IF;
  BEGIN
    INSERT INTO public.informes_propietario_envios (company_id, periodo_tipo, periodo_desde, periodo_hasta, origen, estado)
    VALUES ('c1000000-0000-0000-0000-000000000001', 'mensual', '2026-11-01', '2026-12-01', 'programado', 'enviado');
    RAISE EXCEPTION 'C1: la propietaria escribió un envío por la API (bloquearía el informe real del cron)';
  EXCEPTION WHEN insufficient_privilege THEN NULL;
  END;
  BEGIN
    DELETE FROM public.informes_propietario_envios;
    RAISE EXCEPTION 'C1: la propietaria borró el registro de envíos';
  EXCEPTION WHEN insufficient_privilege THEN NULL;
  END;
  RESET ROLE;
  PERFORM pg_temp.como('a2000000-0000-0000-0000-000000000002');
  SELECT count(*) INTO n FROM public.informes_propietario_envios;
  IF n <> 0 THEN RAISE EXCEPTION 'C1: un administrador ve los envíos del propietario'; END IF;
  RESET ROLE;
  PERFORM pg_temp.como('b1000000-0000-0000-0000-000000000001');
  SELECT count(*) INTO n FROM public.informes_propietario_envios;
  IF n <> 0 THEN RAISE EXCEPTION 'C1: otra empresa ve los envíos'; END IF;
  RESET ROLE;
  RAISE NOTICE 'OK C1 los envíos los lee sólo el principal de la empresa y nadie los escribe por la API';
END $$;

-- ── D · Bucket privado y sin políticas para clientes ────────────────────────
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM storage.buckets WHERE id = 'informes-propietario' AND public = false
                   AND allowed_mime_types = ARRAY['application/pdf']) THEN
    RAISE EXCEPTION 'D1: el bucket informes-propietario no existe, es público o admite otros tipos';
  END IF;
  RAISE NOTICE 'OK D1 bucket informes-propietario privado y sólo PDF';
END $$;

-- ── E · El despacho no es ejecutable por clientes ───────────────────────────
DO $$
BEGIN
  IF has_function_privilege('authenticated', 'public.dispatch_informes_propietario(timestamptz)', 'EXECUTE')
     OR has_function_privilege('anon', 'public.dispatch_informes_propietario(timestamptz)', 'EXECUTE') THEN
    RAISE EXCEPTION 'E1: authenticated o anon pueden ejecutar el despacho (dispararían informes de todas las empresas)';
  END IF;
  IF NOT has_function_privilege('service_role', 'public.dispatch_informes_propietario(timestamptz)', 'EXECUTE') THEN
    RAISE EXCEPTION 'E1: service_role no puede ejecutar el despacho';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM cron.job WHERE jobname = 'informes_propietario_diario' AND schedule = '10 12 * * *') THEN
    RAISE EXCEPTION 'E1: falta el cron diario';
  END IF;
  RAISE NOTICE 'OK E1 el despacho es sólo de service_role y el cron diario está programado';
END $$;

-- ── F · Cuándo se pide el informe ───────────────────────────────────────────
-- Estado: c1 mensual (Guatemala) · c2 semanal (zona inválida → Guatemala) · c3 suspendida.
INSERT INTO public.informes_propietario_config (company_id, frecuencia) VALUES ('c3000000-0000-0000-0000-000000000003', 'mensual');

DO $$
DECLARE n integer;
BEGIN
  n := public.dispatch_informes_propietario('2026-12-02 12:10+00');
  IF n <> 0 OR EXISTS (SELECT 1 FROM net.llamadas) THEN RAISE EXCEPTION 'F1: sin secretos en el vault debía omitirse'; END IF;
  RAISE NOTICE 'OK F1 sin secretos del vault no llama a nadie y no falla';
END $$;

INSERT INTO vault.decrypted_secrets VALUES ('edge_function_url', 'https://x.supabase.co/functions/v1'), ('service_role_key', 'sk-prueba');

DO $$
DECLARE n integer; c1 jsonb; c2 jsonb;
BEGIN
  -- Miércoles 2 de diciembre: día 2 del mes (mensual en ventana) y tercer día de la semana (semanal en ventana).
  n := public.dispatch_informes_propietario('2026-12-02 12:10+00');
  SELECT body INTO c1 FROM net.llamadas WHERE body->>'company_id' = 'c1000000-0000-0000-0000-000000000001';
  SELECT body INTO c2 FROM net.llamadas WHERE body->>'company_id' = 'c2000000-0000-0000-0000-000000000002';
  IF n <> 2 THEN RAISE EXCEPTION 'F2: esperaba 2 llamadas (c1 y c2), hubo %', n; END IF;
  IF c1->>'frecuencia' <> 'mensual' OR c1->>'desde' <> '2026-11-01' THEN RAISE EXCEPTION 'F2: c1 mal: %', c1; END IF;
  IF c2->>'frecuencia' <> 'semanal' OR c2->>'desde' <> '2026-11-23' THEN RAISE EXCEPTION 'F2: c2 mal (zona inválida debe caer a Guatemala): %', c2; END IF;
  IF EXISTS (SELECT 1 FROM net.llamadas WHERE body->>'company_id' = 'c3000000-0000-0000-0000-000000000003') THEN
    RAISE EXCEPTION 'F2: se pidió informe para una empresa suspendida';
  END IF;
  IF EXISTS (SELECT 1 FROM net.llamadas WHERE url <> 'https://x.supabase.co/functions/v1/informe-proyectos'
                OR headers->>'Authorization' <> 'Bearer sk-prueba' OR timeout_milliseconds < 60000) THEN
    RAISE EXCEPTION 'F2: URL, credencial o tiempo de espera incorrectos';
  END IF;
  RAISE NOTICE 'OK F2 mes anterior para la mensual, semana anterior para la semanal, nada para la suspendida';
END $$;

DO $$
DECLARE n integer;
BEGIN
  TRUNCATE net.llamadas;
  -- 01:00 UTC del 1 de diciembre son las 19:00 del 30 de noviembre en Guatemala:
  -- noviembre aún no cerró para c1. (Y es lunes 30: la semanal de c2 sí toca.)
  n := public.dispatch_informes_propietario('2026-12-01 01:00+00');
  IF EXISTS (SELECT 1 FROM net.llamadas WHERE body->>'company_id' = 'c1000000-0000-0000-0000-000000000001') THEN
    RAISE EXCEPTION 'F3: se pidió el mensual antes de que cerrara el mes en la zona de la empresa';
  END IF;
  IF n <> 1 THEN RAISE EXCEPTION 'F3: esperaba sólo la semanal de c2, hubo %', n; END IF;
  RAISE NOTICE 'OK F3 «hoy» se mide en la zona horaria de la empresa';
END $$;

DO $$
DECLARE n integer;
BEGIN
  TRUNCATE net.llamadas;
  -- Domingo 6: fuera de la ventana mensual (día 6) y de la semanal (séptimo día).
  n := public.dispatch_informes_propietario('2026-12-06 12:10+00');
  IF n <> 0 THEN RAISE EXCEPTION 'F4: fuera de ventana no debía pedirse nada, hubo %', n; END IF;
  RAISE NOTICE 'OK F4 pasada la ventana de reintento no se persigue un periodo viejo';
END $$;

DO $$
DECLARE n integer;
BEGIN
  TRUNCATE net.llamadas;
  -- Un 'fallido' programado y un 'enviado' MANUAL del mismo periodo no cuentan: se reintenta.
  INSERT INTO public.informes_propietario_envios (company_id, periodo_tipo, periodo_desde, periodo_hasta, origen, estado) VALUES
    ('c1000000-0000-0000-0000-000000000001', 'mensual', '2026-11-01', '2026-12-01', 'programado', 'fallido'),
    ('c1000000-0000-0000-0000-000000000001', 'mensual', '2026-11-01', '2026-12-01', 'manual', 'enviado');
  n := public.dispatch_informes_propietario('2026-12-03 12:10+00');
  IF NOT EXISTS (SELECT 1 FROM net.llamadas WHERE body->>'company_id' = 'c1000000-0000-0000-0000-000000000001') THEN
    RAISE EXCEPTION 'F5: tras un fallo no se reintentó al día siguiente';
  END IF;
  -- Ya enviado por el cron: no se repite. 'sin_correo' también cierra el periodo.
  TRUNCATE net.llamadas;
  INSERT INTO public.informes_propietario_envios (company_id, periodo_tipo, periodo_desde, periodo_hasta, origen, estado) VALUES
    ('c1000000-0000-0000-0000-000000000001', 'mensual', '2026-11-01', '2026-12-01', 'programado', 'enviado'),
    ('c2000000-0000-0000-0000-000000000002', 'semanal', '2026-11-23', '2026-11-30', 'programado', 'sin_correo');
  n := public.dispatch_informes_propietario('2026-12-02 12:10+00');
  IF n <> 0 THEN RAISE EXCEPTION 'F5: se repitió un informe ya entregado (% llamadas)', n; END IF;
  RAISE NOTICE 'OK F5 un fallo se reintenta; un periodo ya entregado no se repite';
END $$;

DO $$
DECLARE n integer;
BEGIN
  TRUNCATE net.llamadas;
  UPDATE public.informes_propietario_config SET frecuencia = 'apagado' WHERE company_id = 'c2000000-0000-0000-0000-000000000002';
  n := public.dispatch_informes_propietario('2026-12-08 12:10+00');   -- martes: tocaría la semanal de c2
  IF n <> 0 THEN RAISE EXCEPTION 'F6: se pidió informe con la frecuencia apagada'; END IF;
  RAISE NOTICE 'OK F6 apagado no envía';
END $$;
