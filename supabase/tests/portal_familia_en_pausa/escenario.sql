-- ============================================================================
-- ESCENARIO de «portal_familia_en_pausa» (20261231002300), sobre la cadena REAL.
--
-- Se carga DESPUÉS de rls_acciones/fabricar.sql, rls_acciones/padron.sql y
-- portal_accesos_rls/escenario.sql: la unidad UA (dueño legado CLI, usuario
-- RES), el copropietario PROPR, cuatro familiares (FAMN, FAMT, FAM0, FAMC) y
-- el inquilino INQ, todos activos, con una fila fabricada en cada tabla de
-- pestaña y `pa.matriz()`.
--
-- Aquí se dice de quién es cada familia y se agregan dos que la pausa no debe
-- tocar. Y `fp.comprobar()` recorre la vida de una renta con la sesión de cada
-- persona y devuelve las invariantes incumplidas (ninguna = todo bien).
-- ============================================================================
\set ON_ERROR_STOP on

CREATE SCHEMA fp;
GRANT USAGE ON SCHEMA fp TO PUBLIC;

-- ── De quién es cada familia ────────────────────────────────────────────────
--   FAMN, FAMT, FAM0 · familia del dueño legado (núcleo CLI)
--   FAMC             · familia del copropietario (núcleo PROPR)
UPDATE public.unidad_residentes SET nucleo_cliente_id = ra.id('CLI')
 WHERE unidad_id = ra.id('UA') AND cliente_id IN (ra.id('FAMN_CLI'), ra.id('FAMT_CLI'), ra.id('FAM0_CLI'));
UPDATE public.unidad_residentes SET nucleo_cliente_id = ra.id('PROPR_CLI')
 WHERE unidad_id = ra.id('UA') AND cliente_id = ra.id('FAMC_CLI');

-- La identidad de FAMN, para intentar darle de alta de nuevo (al núcleo del
-- inquilino) mientras está en pausa.
UPDATE public.clientes
   SET cui_dui = '1111222233334', fecha_nacimiento = '1990-01-01', email = 'famn@prueba.test'
 WHERE id = ra.id('FAMN_CLI');

-- Dos familiares que la pausa NO toca (sin sesión: se mira su fila):
--   FAMI · familia del inquilino (núcleo INQ)
--   FAMX · asignado por el personal, sin núcleo
INSERT INTO ra.ids VALUES
  ('FAMI_CLI', 'c8000000-0000-0000-0000-0000000000f1'),
  ('FAMX_CLI', 'c8000000-0000-0000-0000-0000000000f2');
INSERT INTO public.clientes (id, nombre, codigo) VALUES
  (ra.id('FAMI_CLI'), 'portal_familia_en_pausa FAMI', 'FP-FAMI'),
  (ra.id('FAMX_CLI'), 'portal_familia_en_pausa FAMX', 'FP-FAMX');
INSERT INTO public.unidad_residentes (unidad_id, cliente_id, company_id, project_id, tipo, activo, nucleo_cliente_id) VALUES
  (ra.id('UA'), ra.id('FAMI_CLI'), ra.id('A'), ra.id('A1'), 'familiar', true, ra.id('INQ_CLI')),
  (ra.id('UA'), ra.id('FAMX_CLI'), ra.id('A'), ra.id('A1'), 'familiar', true, NULL);

-- ── Con la sesión de una persona ────────────────────────────────────────────
-- El resultado de `p_sql` (SELECT o DML con RETURNING) como arreglo jsonb, o
-- {"error": mensaje}. No se deshace: cada paso de la renta se apoya en el
-- anterior.
CREATE FUNCTION fp.como(p_alias text, p_sql text) RETURNS jsonb
LANGUAGE plpgsql AS $$
DECLARE
  v_id uuid := ra.id(p_alias);
  r    jsonb;
BEGIN
  PERFORM set_config('request.jwt.claim.sub', v_id::text, true);
  PERFORM set_config('request.jwt.claim.role', 'authenticated', true);
  SET LOCAL ROLE authenticated;
  BEGIN
    EXECUTE format('WITH t AS (%s) SELECT coalesce(jsonb_agg(to_jsonb(t)), ''[]''::jsonb) FROM t', p_sql) INTO r;
  EXCEPTION WHEN OTHERS THEN
    r := jsonb_build_object('error', SQLERRM);
  END;
  RESET ROLE;
  PERFORM set_config('request.jwt.claim.sub', '', true);
  RETURN r;
END;
$$;

-- Lo que el portal le abre a la persona en la unidad UA.
CREATE FUNCTION fp.ve(p_alias text) RETURNS jsonb
LANGUAGE plpgsql AS $$
DECLARE
  v_ua uuid := ra.id('UA');
  v_a1 uuid := ra.id('A1');
  r    jsonb;
BEGIN
  r := fp.como(p_alias, format(
    'SELECT %L::uuid IN (SELECT public.mis_unidades_ids()) AS unidad,
            %L::uuid IN (SELECT public.mis_proyectos_ids()) AS proyecto,
            (SELECT count(*) FROM public.portal_mis_unidades() u WHERE (u ->> ''id'')::uuid = %L) AS portal,
            (SELECT count(*) FROM public.unidades WHERE id = %L) AS fila_unidad',
    v_ua, v_a1, v_ua, v_ua)) -> 0;
  IF to_regprocedure('public.portal_mis_accesos_en_pausa()') IS NOT NULL THEN
    r := r || jsonb_build_object('en_pausa',
           fp.como(p_alias, 'SELECT unidad_id FROM public.portal_mis_accesos_en_pausa()'));
  END IF;
  RETURN r;
END;
$$;

-- La fila de un cliente en UA (NULL si no hay).
CREATE FUNCTION fp.fila(p_cli text) RETURNS public.unidad_residentes
LANGUAGE sql AS $$
  SELECT * FROM public.unidad_residentes WHERE unidad_id = ra.id('UA') AND cliente_id = ra.id(p_cli)
$$;

-- ── La vida de una renta ────────────────────────────────────────────────────
-- Se llama con la migración aplicada: INQ es arrendatario activo desde antes,
-- así que la familia del dueño y la del copropietario ya están en pausa.
CREATE FUNCTION fp.comprobar() RETURNS SETOF text
LANGUAGE plpgsql AS $$
DECLARE
  v_ua    uuid := ra.id('UA');
  a       text;
  f       public.unidad_residentes;
  v       jsonb;
  v_pausa constant text[] := ARRAY['FAMN', 'FAMT', 'FAM0', 'FAMC'];
BEGIN
  -- ── a · durante la renta ──────────────────────────────────────────────────
  FOREACH a IN ARRAY v_pausa LOOP
    f := fp.fila(a || '_CLI');
    IF f.activo OR NOT f.suspendido_por_renta THEN
      RETURN NEXT format('renta: %s debería estar en pausa (activo=%s, pausa=%s)', a, f.activo, f.suspendido_por_renta);
    END IF;
    v := fp.ve(a);
    IF (v ->> 'unidad')::boolean OR (v ->> 'proyecto')::boolean OR (v ->> 'portal')::int > 0 OR (v ->> 'fila_unidad')::int > 0 THEN
      RETURN NEXT format('renta: %s todavía entra a la unidad: %s', a, v);
    END IF;
    IF v -> 'en_pausa' IS DISTINCT FROM jsonb_build_array(jsonb_build_object('unidad_id', v_ua)) THEN
      RETURN NEXT format('renta: a %s el portal no le dice que está en pausa: %s', a, v -> 'en_pausa');
    END IF;
  END LOOP;
  FOREACH a IN ARRAY ARRAY['FAMI', 'FAMX', 'INQ', 'PROPR'] LOOP
    f := fp.fila(a || '_CLI');
    IF NOT f.activo OR f.suspendido_por_renta THEN
      RETURN NEXT format('renta: %s no debería estar en pausa (activo=%s, pausa=%s)', a, f.activo, f.suspendido_por_renta);
    END IF;
  END LOOP;
  FOREACH a IN ARRAY ARRAY['RES', 'PROPR', 'INQ'] LOOP
    v := fp.ve(a);
    IF NOT (v ->> 'unidad')::boolean OR (v ->> 'portal')::int <> 1 THEN
      RETURN NEXT format('renta: %s perdió la unidad: %s', a, v);
    END IF;
  END LOOP;
  FOREACH a IN ARRAY ARRAY['RES', 'PROPR', 'INQ', 'ADM'] LOOP
    v := fp.ve(a);
    IF v -> 'en_pausa' IS DISTINCT FROM '[]'::jsonb THEN
      RETURN NEXT format('renta: a %s se le listan accesos en pausa: %s', a, v -> 'en_pausa');
    END IF;
  END LOOP;

  -- El propietario ve a su familia en pausa (no desaparecida).
  v := fp.como('RES', format(
    'SELECT cliente_id, activo, suspendido_por_renta FROM public.portal_accesos_de_unidad(%L) WHERE tipo = ''familiar''', v_ua));
  FOREACH a IN ARRAY v_pausa LOOP
    IF NOT v @> jsonb_build_array(jsonb_build_object('cliente_id', ra.id(a || '_CLI'), 'activo', false, 'suspendido_por_renta', true)) THEN
      RETURN NEXT format('renta: el propietario no ve a %s en pausa: %s', a, v);
    END IF;
  END LOOP;
  IF NOT v @> jsonb_build_array(jsonb_build_object('cliente_id', ra.id('FAMI_CLI'), 'activo', true, 'suspendido_por_renta', false)) THEN
    RETURN NEXT format('renta: el propietario no ve a la familia del inquilino activa: %s', v);
  END IF;

  -- Reactivarla a mano no sirve mientras dure la renta.
  BEGIN
    UPDATE public.unidad_residentes SET activo = true WHERE unidad_id = v_ua AND cliente_id = ra.id('FAMN_CLI');
  EXCEPTION WHEN OTHERS THEN
    RETURN NEXT 'renta: reactivar a mano falla: ' || SQLERRM;
  END;
  f := fp.fila('FAMN_CLI');
  IF f.activo OR NOT f.suspendido_por_renta THEN
    RETURN NEXT format('renta: reactivada a mano, FAMN quedó con acceso (activo=%s, pausa=%s)', f.activo, f.suspendido_por_renta);
  END IF;

  -- El propietario cambia lo que verá FAMT al volver.
  v := fp.como('RES', format(
    'SELECT public.portal_actualizar_accesos(%L, %L, ARRAY[''tickets'', ''visitantes'']) AS r', v_ua, ra.id('FAMT_CLI')));
  f := fp.fila('FAMT_CLI');
  IF v ? 'error' OR f.accesos IS DISTINCT FROM ARRAY['tickets', 'visitantes'] OR f.activo THEN
    RETURN NEXT format('renta: el propietario no puede cambiar lo que verá FAMT al volver: %s (accesos=%s, activo=%s)', v, f.accesos, f.activo);
  END IF;

  -- Darle de alta otra vez la pasaría al núcleo del inquilino: rechazado.
  v := fp.como('RES', format(
    'SELECT public.portal_registrar_familiar(%L, %L, %L, %L, %L::date, NULL, NULL::text[]) AS r',
    v_ua, 'FAMN', 'famn@prueba.test', '1111222233334', '1990-01-01'));
  f := fp.fila('FAMN_CLI');
  IF coalesce(v ->> 'error', '') NOT LIKE 'PORTAL_FAMILIAR_EN_PAUSA%' THEN
    RETURN NEXT format('renta: el alta de FAMN en pausa no se rechazó: %s', v);
  END IF;
  IF f.nucleo_cliente_id IS DISTINCT FROM ra.id('CLI') OR f.activo OR NOT f.suspendido_por_renta THEN
    RETURN NEXT format('renta: FAMN cambió (núcleo=%s, activo=%s, pausa=%s)', f.nucleo_cliente_id, f.activo, f.suspendido_por_renta);
  END IF;

  -- Un familiar nuevo con la unidad rentada es del núcleo del inquilino, con acceso.
  v := fp.como('RES', format(
    'SELECT public.portal_registrar_familiar(%L, %L, %L, %L, %L::date, NULL, NULL::text[]) AS r',
    v_ua, 'Nuevo del inquilino', 'nuevo@prueba.test', '9999888877776', '1985-05-05'));
  IF v ? 'error' THEN
    RETURN NEXT format('renta: no se pudo dar de alta a un familiar del inquilino: %s', v);
  ELSE
    INSERT INTO ra.ids VALUES ('NUEVO_CLI', (v -> 0 -> 'r' ->> 'cliente_id')::uuid);
    f := fp.fila('NUEVO_CLI');
    IF f.nucleo_cliente_id IS DISTINCT FROM ra.id('INQ_CLI') OR NOT f.activo OR f.suspendido_por_renta THEN
      RETURN NEXT format('renta: el familiar nuevo no quedó activo en el núcleo del inquilino (núcleo=%s, activo=%s)', f.nucleo_cliente_id, f.activo);
    END IF;
  END IF;

  -- El propietario puede quitarle el acceso a alguien en pausa.
  v := fp.como('RES', format('SELECT public.portal_quitar_familiar(%L, %L)::text AS r', v_ua, ra.id('FAM0_CLI')));
  IF v ? 'error' OR (fp.fila('FAM0_CLI')).id IS NOT NULL THEN
    RETURN NEXT format('renta: el propietario no pudo quitar a FAM0 en pausa: %s', v);
  END IF;

  -- ── b · fin de la renta: el propietario quita a su inquilino ──────────────
  v := fp.como('RES', format('SELECT public.portal_quitar_inquilino(%L, %L) AS r', v_ua, ra.id('INQ_CLI')));
  IF v ? 'error' THEN
    RETURN NEXT format('fin: portal_quitar_inquilino falló: %s', v);
  END IF;
  FOREACH a IN ARRAY ARRAY['FAMN', 'FAMT', 'FAMC'] LOOP
    f := fp.fila(a || '_CLI');
    IF NOT f.activo OR f.suspendido_por_renta THEN
      RETURN NEXT format('fin: %s no recuperó el acceso (activo=%s, pausa=%s)', a, f.activo, f.suspendido_por_renta);
    END IF;
    v := fp.ve(a);
    IF NOT (v ->> 'unidad')::boolean OR (v ->> 'portal')::int <> 1 OR v -> 'en_pausa' IS DISTINCT FROM '[]'::jsonb THEN
      RETURN NEXT format('fin: %s todavía no entra a la unidad: %s', a, v);
    END IF;
  END LOOP;
  IF (fp.fila('FAMT_CLI')).accesos IS DISTINCT FROM ARRAY['tickets', 'visitantes'] THEN
    RETURN NEXT format('fin: FAMT no volvió con lo que el propietario eligió: %s', (fp.fila('FAMT_CLI')).accesos);
  END IF;
  IF (fp.fila('FAMN_CLI')).accesos IS NOT NULL OR (fp.fila('FAMC_CLI')).accesos IS DISTINCT FROM ARRAY['correspondencia'] THEN
    RETURN NEXT 'fin: la familia no volvió con lo mismo que veía';
  END IF;
  IF (fp.fila('FAMI_CLI')).id IS NOT NULL OR (fp.fila('NUEVO_CLI')).id IS NOT NULL THEN
    RETURN NEXT 'fin: la familia del inquilino sigue en la unidad';
  END IF;
  IF NOT (fp.fila('FAMX_CLI')).activo THEN
    RETURN NEXT 'fin: el familiar sin núcleo perdió el acceso';
  END IF;

  -- ── c · otra renta, dada de alta por el personal en su pantalla ───────────
  v := fp.como('ADM', format(
    'INSERT INTO public.unidad_residentes (unidad_id, cliente_id, company_id, project_id, tipo, activo)
     VALUES (%L, %L, %L, %L, ''arrendatario'', true) RETURNING id',
    v_ua, ra.id('INQ_CLI'), ra.id('A'), ra.id('A1')));
  IF v ? 'error' THEN
    RETURN NEXT format('personal: no pudo dar de alta al arrendatario: %s', v);
  END IF;
  FOREACH a IN ARRAY ARRAY['FAMN', 'FAMT', 'FAMC'] LOOP
    f := fp.fila(a || '_CLI');
    IF f.activo OR NOT f.suspendido_por_renta THEN
      RETURN NEXT format('personal: con el alta del arrendatario, %s no quedó en pausa', a);
    END IF;
  END LOOP;

  -- ── d · el personal lo da de baja (borra la fila) ─────────────────────────
  v := fp.como('ADM', format(
    'DELETE FROM public.unidad_residentes WHERE unidad_id = %L AND tipo = ''arrendatario'' RETURNING id', v_ua));
  IF v ? 'error' OR jsonb_array_length(v) <> 1 THEN
    RETURN NEXT format('personal: no pudo dar de baja al arrendatario: %s', v);
  END IF;
  FOREACH a IN ARRAY ARRAY['FAMN', 'FAMT', 'FAMC'] LOOP
    f := fp.fila(a || '_CLI');
    IF NOT f.activo OR f.suspendido_por_renta THEN
      RETURN NEXT format('personal: con la baja del arrendatario, %s no recuperó el acceso', a);
    END IF;
  END LOOP;

  -- ── e · desactivar al arrendatario también termina la renta ───────────────
  BEGIN
    INSERT INTO public.unidad_residentes (unidad_id, cliente_id, company_id, project_id, tipo, activo)
    VALUES (v_ua, ra.id('INQ_CLI'), ra.id('A'), ra.id('A1'), 'arrendatario', true);
  EXCEPTION WHEN OTHERS THEN
    RETURN NEXT 'activo: no se pudo volver a dar de alta al arrendatario: ' || SQLERRM;
    RETURN;
  END;
  IF (fp.fila('FAMN_CLI')).activo THEN
    RETURN NEXT 'activo: con arrendatario de nuevo, FAMN no quedó en pausa';
  END IF;
  BEGIN
    UPDATE public.unidad_residentes SET activo = false WHERE unidad_id = v_ua AND tipo = 'arrendatario';
  EXCEPTION WHEN OTHERS THEN
    RETURN NEXT 'activo: no se pudo desactivar al arrendatario: ' || SQLERRM;
    RETURN;
  END;
  IF NOT (fp.fila('FAMN_CLI')).activo THEN
    RETURN NEXT 'activo: con el arrendatario inactivo, FAMN no recuperó el acceso';
  END IF;
END;
$$;
