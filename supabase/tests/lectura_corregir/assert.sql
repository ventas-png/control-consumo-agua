-- ════════════════════════════════════════════════════════════════════════════
-- Invariantes de 20261231000500_agua_lectura_corregir. Cada llamada se hace
-- COMO `authenticated` con la identidad de una persona (`t.como`).
--
--   A · catálogo y ACL
--   B · quién puede corregir
--   C · qué se valida antes de tocar nada
--   D · la corrección: lo que cambia, lo que no, y el rastro
--   E · la lectura siguiente del mismo contador
--   F · sólo pendientes
--   G · el registro de correcciones: quién lo lee, nadie lo escribe
-- ════════════════════════════════════════════════════════════════════════════
\set ON_ERROR_STOP on
SET client_min_messages = notice;

CREATE SCHEMA t;
GRANT USAGE ON SCHEMA t TO authenticated, anon;

CREATE FUNCTION t.ok(p_nombre text, p_cond boolean) RETURNS void LANGUAGE plpgsql AS $$
BEGIN
  IF p_cond IS DISTINCT FROM true THEN RAISE EXCEPTION 'FALLO %', p_nombre; END IF;
  RAISE NOTICE 'OK    %', p_nombre;
END $$;

-- Ejecuta una sentencia COMO authenticated con la identidad dada. Devuelve
-- «ok» o «SQLSTATE: mensaje». Si falla, no deja nada escrito (subtransacción).
CREATE FUNCTION t.como(p_uid uuid, p_sql text) RETURNS text LANGUAGE plpgsql AS $$
DECLARE v text := 'ok';
BEGIN
  PERFORM set_config('app.uid', COALESCE(p_uid::text, ''), true);
  EXECUTE 'SET LOCAL ROLE authenticated';
  BEGIN
    EXECUTE p_sql;
  EXCEPTION WHEN OTHERS THEN
    v := SQLSTATE || ': ' || SQLERRM;
  END;
  EXECUTE 'RESET ROLE';
  PERFORM set_config('app.uid', '', true);
  RETURN v;
END $$;

-- Lo mismo, devolviendo cuántas filas ve de una tabla.
CREATE FUNCTION t.ve(p_uid uuid, p_tabla text) RETURNS int LANGUAGE plpgsql AS $$
DECLARE n int;
BEGIN
  PERFORM set_config('app.uid', p_uid::text, true);
  EXECUTE 'SET LOCAL ROLE authenticated';
  EXECUTE format('SELECT count(*) FROM public.%I', p_tabla) INTO n;
  EXECUTE 'RESET ROLE';
  PERFORM set_config('app.uid', '', true);
  RETURN n;
END $$;

CREATE FUNCTION t.corregir(p_uid uuid, p_reg uuid, p_valor numeric, p_motivo text DEFAULT 'La foto del medidor dice otro valor')
RETURNS text LANGUAGE sql AS $$
  SELECT t.como(p_uid, format('SELECT public.agua_lectura_corregir(%L, %s, %L)',
                              p_reg, COALESCE(p_valor::text, 'NULL'), p_motivo))
$$;

CREATE FUNCTION t.reg(p_key text) RETURNS public.registros LANGUAGE sql AS
  $$ SELECT * FROM public.registros WHERE idempotency_key = p_key $$;

-- El importe que da el motor para un consumo con la tarifa PLANA del fixture
-- (3.75 / exceso 6.50 / canon 20 / mínimo 5) y derecho de servicio de M-1 (20).
CREATE FUNCTION t.plana(p_consumo numeric, p_derecho numeric DEFAULT 20) RETURNS numeric LANGUAGE sql AS
  $$ SELECT c.total FROM public.agua_costo_tarifa(p_consumo, 3.75, 6.50, 20.00, 5, NULL, p_derecho) c $$;

GRANT EXECUTE ON ALL FUNCTIONS IN SCHEMA t TO authenticated, anon;

DO $$
DECLARE
  ADA   constant uuid := 'e0000000-0000-0000-0000-00000000000d';
  LUCIA constant uuid := 'e0000000-0000-0000-0000-000000000001';
  NADIA constant uuid := 'e0000000-0000-0000-0000-000000000003';
  CURRO constant uuid := 'e0000000-0000-0000-0000-000000000004';
  CORA  constant uuid := 'e0000000-0000-0000-0000-0000000000f1';
  DORA  constant uuid := 'e0000000-0000-0000-0000-0000000000f2';
  L1 uuid := (t.reg('lectura-corregir-L1')).id;  L2 uuid := (t.reg('lectura-corregir-L2')).id;
  K1 uuid := (t.reg('lectura-corregir-K1')).id;
  D1 uuid := (t.reg('lectura-corregir-D1')).id;  D2 uuid := (t.reg('lectura-corregir-D2')).id;
  antes public.registros; r public.registros; c public.agua_lecturas_correcciones;
  v text; n int;
BEGIN
  -- ── A · catálogo y ACL ────────────────────────────────────────────────────
  PERFORM t.ok('A1 el permiso agua.tabla.correct existe en el catálogo, en la categoría de Historial',
    EXISTS (SELECT 1 FROM public.permissions WHERE key = 'agua.tabla.correct' AND category = 'agua_tabla'));
  PERFORM t.ok('A2 la RPC la ejecuta authenticated y no anon ni PUBLIC',
    has_function_privilege('authenticated', 'public.agua_lectura_corregir(uuid,numeric,text)', 'EXECUTE')
    AND NOT has_function_privilege('anon', 'public.agua_lectura_corregir(uuid,numeric,text)', 'EXECUTE'));
  PERFORM t.ok('A3 el registro de correcciones tiene RLS y authenticated sólo puede leerlo',
    (SELECT relrowsecurity FROM pg_class WHERE oid = 'public.agua_lecturas_correcciones'::regclass)
    AND has_table_privilege('authenticated', 'public.agua_lecturas_correcciones', 'SELECT')
    AND NOT has_table_privilege('authenticated', 'public.agua_lecturas_correcciones', 'INSERT')
    AND NOT has_table_privilege('authenticated', 'public.agua_lecturas_correcciones', 'UPDATE')
    AND NOT has_table_privilege('authenticated', 'public.agua_lecturas_correcciones', 'DELETE')
    AND NOT has_table_privilege('anon', 'public.agua_lecturas_correcciones', 'SELECT'));

  -- ── B · quién ─────────────────────────────────────────────────────────────
  PERFORM t.ok('B1 sin sesión no se corrige',
    t.corregir(NULL, L2, 128) LIKE '42501:%');
  PERFORM t.ok('B2 quien captura y cobra pero NO tiene el permiso de corregir, no corrige',
    t.corregir(LUCIA, L2, 128) LIKE '42501:%');
  PERFORM t.ok('B3 la dueña de OTRA empresa no corrige',
    t.corregir(NADIA, L2, 128) LIKE '42501:%');
  PERFORM t.ok('B4 con el permiso, pero sin alcance sobre ese proyecto, no corrige',
    t.corregir(DORA, L2, 128) LIKE '42501:%');
  PERFORM t.ok('B5 una cuenta sin permisos no corrige',
    t.corregir(CURRO, L2, 128) LIKE '42501:%');
  PERFORM t.ok('B6 ningún intento rechazado dejó nada: la lectura sigue en 125 y no hay correcciones',
    (t.reg('lectura-corregir-L2')).lectura_actual = 125 AND NOT EXISTS (SELECT 1 FROM public.agua_lecturas_correcciones));

  -- ── C · validaciones ──────────────────────────────────────────────────────
  PERFORM t.ok('C1 sin motivo (o con uno de compromiso) no se corrige',
    t.corregir(CORA, L2, 128, 'error') LIKE '22023:%motivo%'
    AND t.corregir(CORA, L2, 128, '          ') LIKE '22023:%motivo%');
  PERFORM t.ok('C2 la lectura corregida tiene que ser un número ≥ 0',
    t.corregir(CORA, L2, -1) LIKE '22023:%' AND t.corregir(CORA, L2, NULL) LIKE '22023:%');
  PERFORM t.ok('C3 el mismo valor no es una corrección',
    t.corregir(CORA, L2, 125) LIKE '22023:%ya tiene ese valor%');
  PERFORM t.ok('C4 no puede quedar por debajo de su lectura anterior (110)',
    t.corregir(CORA, L2, 109) LIKE '22023:%menor que su lectura anterior%');
  PERFORM t.ok('C5 una lectura que no existe: no encontrada',
    t.corregir(CORA, gen_random_uuid(), 128) LIKE 'P0002:%');

  -- ── D · la corrección ─────────────────────────────────────────────────────
  antes := t.reg('lectura-corregir-L2');
  PERFORM t.ok('D1 con el permiso y alcance, la supervisora corrige la última lectura (125 → 128)',
    t.corregir(CORA, L2, 128, '  La foto muestra 128, se digitó 125  ') = 'ok');
  r := t.reg('lectura-corregir-L2');
  PERFORM t.ok('D2 cambian la lectura, el consumo (15 → 18) y el importe, recalculado por el motor de la captura',
    r.lectura_actual = 128 AND r.consumo = 18 AND antes.consumo = 15
    AND r.monto_calculado = t.plana(18) AND r.monto_calculado <> antes.monto_calculado);
  PERFORM t.ok('D3 NO cambian: lectura anterior, fecha, contador, cliente, proyecto, quién la capturó, estado ni secuencia',
    r.lectura_anterior = antes.lectura_anterior AND r.fecha = antes.fecha
    AND r.contador_id = antes.contador_id AND r.cliente_id IS NOT DISTINCT FROM antes.cliente_id
    AND r.project_id = antes.project_id AND r.creado_por = antes.creado_por AND r.creado_por = ADA
    AND r.estado = 'pendiente' AND r.secuencia = antes.secuencia
    AND r.fecha_lectura_anterior = antes.fecha_lectura_anterior AND r.dias_servicio = antes.dias_servicio);
  SELECT * INTO c FROM public.agua_lecturas_correcciones WHERE registro_id = L2;
  PERFORM t.ok('D4 queda UNA fila en el registro: antes y después, motivo (recortado), quién y cuándo',
    (SELECT count(*) FROM public.agua_lecturas_correcciones) = 1
    AND c.lectura_antes = 125 AND c.lectura_despues = 128
    AND c.consumo_antes = 15 AND c.consumo_despues = 18
    AND c.monto_antes = antes.monto_calculado AND c.monto_despues = r.monto_calculado
    AND c.motivo = 'La foto muestra 128, se digitó 125'
    AND c.corregido_por = CORA AND c.corregido_por_nombre = 'Cora Supervisora'
    AND c.corregido_at IS NOT NULL AND c.siguiente_registro_id IS NULL
    AND c.project_id = r.project_id AND c.company_id = 'aaaaaaaa-0000-0000-0000-00000000000a');
  PERFORM t.ok('D5 y una entrada en security_logs con el evento, el usuario y los dos valores',
    (SELECT count(*) = 1 AND bool_and(user_id = CORA
            AND (details ->> 'lectura_antes')::numeric = 125 AND (details ->> 'lectura_despues')::numeric = 128
            AND details ->> 'registro_id' = L2::text)
       FROM public.security_logs WHERE event_type = 'agua_lectura.corregir'));

  -- La llave no sobrevive a la RPC: en la MISMA transacción, un UPDATE directo
  -- de la lectura sigue rechazado.
  PERFORM t.ok('D6 tras corregir, la llave quedó apagada: el UPDATE directo de la lectura sigue rechazado',
    COALESCE(current_setting('agua.lectura_correccion_autorizada', true), 'off') = 'off'
    AND t.como(ADA, format('UPDATE public.registros SET lectura_actual = 999 WHERE id = %L', L2)) LIKE '42501:%inmutable%');

  -- ── E · la lectura siguiente ──────────────────────────────────────────────
  PERFORM t.ok('E1 no puede superar a la lectura siguiente del contador (128)',
    t.corregir(CORA, L1, 130) LIKE '22023:%mayor que la lectura siguiente%');
  PERFORM t.ok('E2 la dueña corrige una lectura que YA tiene una posterior (110 → 114)',
    t.corregir(ADA, L1, 114) = 'ok');
  PERFORM t.ok('E3 la corregida: consumo 14 (114 − 100)',
    (t.reg('lectura-corregir-L1')).lectura_actual = 114 AND (t.reg('lectura-corregir-L1')).consumo = 14
    AND (t.reg('lectura-corregir-L1')).monto_calculado = t.plana(14));
  r := t.reg('lectura-corregir-L2');
  PERFORM t.ok('E4 la siguiente toma 114 como anterior y se recalcula: consumo 14 (128 − 114); su lectura no cambia',
    r.lectura_anterior = 114 AND r.lectura_actual = 128 AND r.consumo = 14 AND r.monto_calculado = t.plana(14));
  SELECT * INTO c FROM public.agua_lecturas_correcciones WHERE registro_id = L1;
  PERFORM t.ok('E5 el registro dice qué lectura siguiente se movió y cuánto',
    c.siguiente_registro_id = L2 AND c.siguiente_consumo_antes = 18 AND c.siguiente_consumo_despues = 14
    AND c.siguiente_monto_antes = t.plana(18) AND c.siguiente_monto_despues = t.plana(14)
    AND c.corregido_por = ADA AND c.corregido_por_nombre = 'Ada Dueña');

  -- Cambio de medidor (proyecto Dos): D1 = 8 · D2 = reset, retirado 20, nuevo 3.
  PERFORM t.ok('E6 la que tiene el permiso sobre Dos corrige ahí: en un cambio de medidor el consumo es (retirado − anterior) + nueva',
    t.corregir(DORA, D2, 5) = 'ok'
    AND (t.reg('lectura-corregir-D2')).consumo = (20 - 8) + 5 AND (t.reg('lectura-corregir-D2')).es_reset
    AND (t.reg('lectura-corregir-D2')).lectura_final_retirada = 20);
  PERFORM t.ok('E7 la anterior a un cambio de medidor no puede superar la lectura final del retirado (20)',
    t.corregir(DORA, D1, 25) LIKE '22023:%medidor retirado%');
  PERFORM t.ok('E8 y si se corrige dentro del rango, la del cambio de medidor se recalcula: (20 − 10) + 5',
    t.corregir(DORA, D1, 10) = 'ok' AND (t.reg('lectura-corregir-D2')).lectura_anterior = 10
    AND (t.reg('lectura-corregir-D2')).consumo = 15 AND (t.reg('lectura-corregir-D2')).lectura_actual = 5);

  -- ── F · sólo pendientes ───────────────────────────────────────────────────
  -- Escalonada, y la tarifa tiene que estar vigente.
  UPDATE public.tarifas SET activa = false WHERE id = '7a000000-0000-0000-0000-000000000002';
  PERFORM t.ok('F1 con la tarifa del contador fuera de vigencia no se corrige',
    t.corregir(ADA, K1, 13) LIKE '22023:%no está vigente%');
  UPDATE public.tarifas SET activa = true WHERE id = '7a000000-0000-0000-0000-000000000002';

  PERFORM t.ok('F2 una lectura en mora no se corrige',
    t.como(ADA, format('SELECT public.agua_registro_cambiar_estado(%L, ''mora'')', K1)) = 'ok'
    AND t.corregir(ADA, K1, 13) LIKE '22023:%sólo se corrigen lecturas pendientes%'
    AND t.como(ADA, format('SELECT public.agua_registro_cambiar_estado(%L, ''pendiente'')', K1)) = 'ok');

  INSERT INTO public.payment_requests (cliente_id, registro_id, company_id, monto, provider, estado)
  VALUES (gen_random_uuid(), K1, 'aaaaaaaa-0000-0000-0000-00000000000a', 10, 'sandbox', 'pending');
  PERFORM t.ok('F3 con una solicitud de pago en curso no se corrige',
    t.corregir(ADA, K1, 13) LIKE '22023:%sólo se corrigen lecturas pendientes%');
  UPDATE public.payment_requests SET estado = 'failed' WHERE registro_id = K1;
  PERFORM t.ok('F4 si esa solicitud falló, sí; y con tarifa escalonada el importe es el del motor',
    t.corregir(ADA, K1, 13) = 'ok' AND (t.reg('lectura-corregir-K1')).consumo = 13
    AND (t.reg('lectura-corregir-K1')).monto_calculado = (
      SELECT c2.total FROM public.agua_costo_tarifa(13, 0, 0, 15.00, 3,
        '[{"desde_m3":0,"hasta_m3":10,"precio_m3":2.5},{"desde_m3":10,"hasta_m3":30,"precio_m3":4.25},{"desde_m3":30,"hasta_m3":null,"precio_m3":9}]'::jsonb,
        (SELECT cantidad_derecho_servicio_m3 FROM public.contadores WHERE id = 'c0000000-0000-0000-0000-000000000002')) c2));

  PERFORM t.ok('F5 se emite la factura de la lectura posterior de M-1',
    t.como(ADA, format('SELECT public.agua_factura_emitir(%L)', L2)) = 'ok'
    AND (t.reg('lectura-corregir-L2')).factura_estado = 'emitida');
  PERFORM t.ok('F6 una lectura ya facturada no se corrige',
    t.corregir(ADA, L2, 129) LIKE '22023:%sólo se corrigen lecturas pendientes%');
  PERFORM t.ok('F7 ni la anterior a ella: la facturada depende de su valor',
    t.corregir(ADA, L1, 115) LIKE '22023:%lectura siguiente%ya está facturada%');
  PERFORM t.ok('F8 y nada cambió: 114 y 128, con la siguiente apoyada en 114',
    (t.reg('lectura-corregir-L1')).lectura_actual = 114 AND (t.reg('lectura-corregir-L2')).lectura_actual = 128
    AND (t.reg('lectura-corregir-L2')).lectura_anterior = 114);

  UPDATE public.registros SET deleted_at = now() WHERE id = K1;
  PERFORM t.ok('F9 una lectura eliminada no se corrige',
    t.corregir(ADA, K1, 14) LIKE 'P0002:%');

  -- ── G · el registro de correcciones ───────────────────────────────────────
  SELECT count(*) INTO n FROM public.agua_lecturas_correcciones;
  PERFORM t.ok('G1 hay una fila por cada corrección hecha (5) y ninguna por las rechazadas', n = 5);
  PERFORM t.ok('G2 lo lee quien ve las lecturas de ese proyecto: la dueña todo, cada supervisora lo de su proyecto',
    t.ve(ADA, 'agua_lecturas_correcciones') = 5
    AND t.ve(CORA, 'agua_lecturas_correcciones') = 3
    AND t.ve(DORA, 'agua_lecturas_correcciones') = 2
    AND t.ve(LUCIA, 'agua_lecturas_correcciones') = 3);
  PERFORM t.ok('G3 no lo lee la empresa vecina ni una cuenta sin permisos',
    t.ve(NADIA, 'agua_lecturas_correcciones') = 0 AND t.ve(CURRO, 'agua_lecturas_correcciones') = 0);
  PERFORM t.ok('G4 nadie lo escribe a mano: ni insertar, ni editar, ni borrar',
    t.como(ADA, 'DELETE FROM public.agua_lecturas_correcciones') LIKE '42501:%'
    AND t.como(ADA, 'UPDATE public.agua_lecturas_correcciones SET motivo = ''otro motivo distinto''') LIKE '42501:%'
    AND t.como(ADA, format('INSERT INTO public.agua_lecturas_correcciones (registro_id, contador_id, project_id, company_id, motivo, lectura_antes, lectura_despues, consumo_despues, monto_despues, corregido_por) SELECT id, contador_id, project_id, ''aaaaaaaa-0000-0000-0000-00000000000a'', ''fabricada a mano'', 1, 2, 1, 1, %L FROM public.registros LIMIT 1', ADA)) LIKE '42501:%'
    AND (SELECT count(*) FROM public.agua_lecturas_correcciones) = 5);
END $$;
