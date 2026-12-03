-- ════════════════════════════════════════════════════════════════════════════
-- Invariantes de 20261231002200_rentas_notas_cobro, ejercidas COMO cada persona.
--   A · catálogo: columna, tabla con RLS, policies, triggers, ACL
--   L · líneas y total (CHECK)
--   F · flujo: borrador → emitida (número) → pagada / anulada; inmutable al emitir
--   U · una nota viva por propiedad y periodo; número único por empresa
--   R · RLS: Finanzas ve/crea/edita/borra; otros no; otra empresa no; servicio apagado
-- Personas: 1 dueña · 13 «Rentas finanzas» (se crea aquí) · 6 sólo ver Rentas (sin
--   Finanzas al inicio; se le da «Finanzas sólo ver») · 5 sin permisos · 7 admin de B
-- ════════════════════════════════════════════════════════════════════════════
\set ON_ERROR_STOP on
\i ../housekeeping_evidencias/lib.sql

CREATE OR REPLACE FUNCTION hkt.nc(n int) RETURNS uuid LANGUAGE sql IMMUTABLE AS
  $$ SELECT ('f3000000-0000-0000-0000-' || lpad(n::text, 12, '0'))::uuid $$;
CREATE OR REPLACE FUNCTION hkt.nota(p_id uuid) RETURNS public.rentas_notas_cobro LANGUAGE sql SECURITY DEFINER AS
  $$ SELECT * FROM public.rentas_notas_cobro WHERE id = p_id $$;
GRANT EXECUTE ON ALL FUNCTIONS IN SCHEMA hkt TO anon, authenticated, service_role;

SELECT hkt.root();
INSERT INTO public.roles (id, company_id, name) VALUES
  ('e0000000-0000-0000-0000-0000000000a4'::uuid, hkt.ca(), 'Rentas finanzas');
INSERT INTO public.role_permissions (role_id, permission_key, effect)
SELECT 'e0000000-0000-0000-0000-0000000000a4', 'rentas.finanzas.' || a, 'allow'
  FROM unnest(ARRAY['view', 'create', 'edit', 'delete']) a;
INSERT INTO public.user_roles (user_id, role_id, expires_at) VALUES
  (hkt.uid(13), 'e0000000-0000-0000-0000-0000000000a4', NULL);
-- 6 (sólo ver Rentas) también ve Finanzas, sin escribir.
INSERT INTO public.roles (id, company_id, name) VALUES
  ('e0000000-0000-0000-0000-0000000000a5'::uuid, hkt.ca(), 'Finanzas sólo ver');
INSERT INTO public.role_permissions (role_id, permission_key, effect) VALUES
  ('e0000000-0000-0000-0000-0000000000a5', 'rentas.finanzas.view', 'allow');
INSERT INTO public.user_roles (user_id, role_id, expires_at) VALUES
  (hkt.uid(6), 'e0000000-0000-0000-0000-0000000000a5', NULL);

DO $$
BEGIN
  PERFORM hkt.root();
  UPDATE public.companies SET servicio_rentas = true;
  PERFORM hkt.como(hkt.uid(1));
  INSERT INTO public.rentas_propiedades (id, company_id, nombre, tipo_renta) VALUES
    (hkt.pr(1), hkt.ca(), 'Casa Lago', 'corto_plazo'), (hkt.pr(6), hkt.ca(), 'Casa Mar', 'corto_plazo');
  PERFORM hkt.como(hkt.uid(7));
  INSERT INTO public.rentas_propiedades (id, company_id, nombre, tipo_renta) VALUES (hkt.pr(9), hkt.cb(), 'Loft B', 'corto_plazo');
  PERFORM hkt.root();
END $$;

-- ── A · catálogo ────────────────────────────────────────────────────────────
DO $$
BEGIN
  PERFORM hkt.ok('A1 tarifa_limpieza en la propiedad (opcional, ≥ 0)',
    (SELECT is_nullable = 'YES' FROM information_schema.columns WHERE table_name = 'rentas_propiedades' AND column_name = 'tarifa_limpieza')
    AND hkt.estado_de(format('UPDATE public.rentas_propiedades SET tarifa_limpieza = -1 WHERE id = %L', hkt.pr(1))) = '23514');
  PERFORM hkt.ok('A2 rentas_notas_cobro con RLS, 4 policies, 4 triggers; anon sin privilegios',
    (SELECT relrowsecurity FROM pg_class WHERE oid = 'public.rentas_notas_cobro'::regclass)
    AND (SELECT count(*) = 4 FROM pg_policies WHERE tablename = 'rentas_notas_cobro')
    AND (SELECT count(*) = 4 FROM pg_trigger WHERE tgrelid = 'public.rentas_notas_cobro'::regclass AND NOT tgisinternal)
    AND NOT has_table_privilege('anon', 'public.rentas_notas_cobro', 'SELECT'));
  PERFORM hkt.ok('A3 el trigger de flujo no se llama por la API; las validaciones sí (las usa el CHECK)',
    NOT has_function_privilege('authenticated', 'public.rentas_nota_cobro_flujo()', 'EXECUTE')
    AND has_function_privilege('authenticated', 'public.rentas_nota_lineas_validas(jsonb)', 'EXECUTE')
    AND NOT has_function_privilege('anon', 'public.rentas_nota_lineas_validas(jsonb)', 'EXECUTE'));
END $$;

-- ── L · líneas y total ──────────────────────────────────────────────────────
DO $$
DECLARE
  ins text := 'INSERT INTO public.rentas_notas_cobro (company_id, propiedad_id, periodo, moneda, lineas, total) VALUES (%L, %L, %L, %L, %L, %s)';
  buena text := '[{"tipo": "comision", "descripcion": "Comisión 20%", "fecha": null, "cantidad": 1, "precio": 150.5, "monto": 150.5},'
             || ' {"tipo": "limpieza", "descripcion": "Limpieza de salida", "fecha": "2026-12-04", "cantidad": 2, "precio": 25, "monto": 50}]';
BEGIN
  PERFORM hkt.como(hkt.uid(13));
  EXECUTE format(ins, hkt.ca(), hkt.pr(1), '2026-12', 'USD', buena, 200.5);
  PERFORM hkt.ok('L1 Finanzas guarda un borrador con comisión y limpiezas; total = suma',
    (SELECT estado = 'borrador' AND numero IS NULL AND total = 200.5 AND creado_por = hkt.uid(13)
       FROM public.rentas_notas_cobro WHERE propiedad_id = hkt.pr(1)));
  PERFORM hkt.ok('L2 total distinto de la suma → 23514',
    hkt.estado_de(format(ins, hkt.ca(), hkt.pr(6), '2026-12', 'USD', buena, 199)) = '23514');
  PERFORM hkt.ok('L3 líneas inválidas: monto ≠ cantidad × precio, tipo raro, sin descripción, cantidad 0, precio negativo, fecha imposible, clave extra → 23514',
    hkt.estado_de(format(ins, hkt.ca(), hkt.pr(6), '2026-12', 'USD', '[{"tipo": "servicio", "descripcion": "x", "cantidad": 2, "precio": 10, "monto": 25}]', 25)) = '23514'
    AND hkt.estado_de(format(ins, hkt.ca(), hkt.pr(6), '2026-12', 'USD', '[{"tipo": "regalo", "descripcion": "x", "cantidad": 1, "precio": 10, "monto": 10}]', 10)) = '23514'
    AND hkt.estado_de(format(ins, hkt.ca(), hkt.pr(6), '2026-12', 'USD', '[{"tipo": "servicio", "descripcion": " ", "cantidad": 1, "precio": 10, "monto": 10}]', 10)) = '23514'
    AND hkt.estado_de(format(ins, hkt.ca(), hkt.pr(6), '2026-12', 'USD', '[{"tipo": "servicio", "descripcion": "x", "cantidad": 0, "precio": 10, "monto": 0}]', 0)) = '23514'
    AND hkt.estado_de(format(ins, hkt.ca(), hkt.pr(6), '2026-12', 'USD', '[{"tipo": "servicio", "descripcion": "x", "cantidad": 1, "precio": -5, "monto": -5}]', -5)) = '23514'
    AND hkt.estado_de(format(ins, hkt.ca(), hkt.pr(6), '2026-12', 'USD', '[{"tipo": "servicio", "descripcion": "x", "fecha": "2026-02-30", "cantidad": 1, "precio": 10, "monto": 10}]', 10)) = '23514'
    AND hkt.estado_de(format(ins, hkt.ca(), hkt.pr(6), '2026-12', 'USD', '[{"tipo": "servicio", "descripcion": "x", "cantidad": 1, "precio": 10, "monto": 10, "extra": 1}]', 10)) = '23514');
  PERFORM hkt.ok('L4 periodo y moneda con forma: 2026-13 / usd → 23514',
    hkt.estado_de(format(ins, hkt.ca(), hkt.pr(6), '2026-13', 'USD', '[]', 0)) = '23514'
    AND hkt.estado_de(format(ins, hkt.ca(), hkt.pr(6), '2026-12', 'usd', '[]', 0)) = '23514');
  PERFORM hkt.ok('L5 no se crea ya emitida (23514)',
    hkt.estado_de(format('INSERT INTO public.rentas_notas_cobro (company_id, propiedad_id, periodo, estado, numero, emitida_en) VALUES (%L, %L, %L, %L, 1, now())',
      hkt.ca(), hkt.pr(6), '2026-11', 'emitida')) = '23514');
END $$;

-- ── U · una viva por propiedad y periodo ────────────────────────────────────
DO $$
BEGIN
  PERFORM hkt.como(hkt.uid(13));
  PERFORM hkt.ok('U1 una segunda nota viva para la misma propiedad y mes → 23505',
    hkt.estado_de(format('INSERT INTO public.rentas_notas_cobro (company_id, propiedad_id, periodo) VALUES (%L, %L, %L)',
      hkt.ca(), hkt.pr(1), '2026-12')) = '23505');
END $$;

-- ── F · flujo ───────────────────────────────────────────────────────────────
DO $$
DECLARE v_id uuid; v_id2 uuid;
BEGIN
  PERFORM hkt.como(hkt.uid(13));
  SELECT id INTO v_id FROM public.rentas_notas_cobro WHERE propiedad_id = hkt.pr(1) AND periodo = '2026-12';
  UPDATE public.rentas_notas_cobro SET notas = 'Gracias' WHERE id = v_id;
  PERFORM hkt.ok('F1 el borrador se edita', (hkt.nota(v_id)).notas = 'Gracias');
  PERFORM hkt.ok('F2 un borrador sólo pasa a emitida (23514 a pagada)',
    hkt.estado_de(format('UPDATE public.rentas_notas_cobro SET estado = %L, pagada_en = %L WHERE id = %L', 'pagada', '2026-12-31', v_id)) = '23514');
  INSERT INTO public.rentas_notas_cobro (id, company_id, propiedad_id, periodo) VALUES (hkt.nc(2), hkt.ca(), hkt.pr(6), '2026-12');
  PERFORM hkt.ok('F3 una nota sin líneas no se emite (23514)',
    hkt.estado_de(format('UPDATE public.rentas_notas_cobro SET estado = %L WHERE id = %L', 'emitida', hkt.nc(2))) = '23514');
  UPDATE public.rentas_notas_cobro SET estado = 'emitida' WHERE id = v_id;
  PERFORM hkt.ok('F4 al emitir recibe el número 1 y la fecha de emisión',
    (hkt.nota(v_id)).numero = 1 AND (hkt.nota(v_id)).emitida_en IS NOT NULL);
  PERFORM hkt.ok('F5 emitida no cambia de líneas, total, moneda ni número (23514)',
    hkt.estado_de(format('UPDATE public.rentas_notas_cobro SET lineas = %L, total = 0 WHERE id = %L', '[]', v_id)) = '23514'
    AND hkt.estado_de(format('UPDATE public.rentas_notas_cobro SET moneda = %L WHERE id = %L', 'GTQ', v_id)) = '23514'
    AND hkt.estado_de(format('UPDATE public.rentas_notas_cobro SET numero = 9 WHERE id = %L', v_id)) = '23514');
  PERFORM hkt.ok('F6 pagada exige fecha de pago (23514 sin ella)',
    hkt.estado_de(format('UPDATE public.rentas_notas_cobro SET estado = %L WHERE id = %L', 'pagada', v_id)) = '23514');
  UPDATE public.rentas_notas_cobro SET estado = 'pagada', pagada_en = '2027-01-05' WHERE id = v_id;
  PERFORM hkt.ok('F7 emitida → pagada con su fecha', (hkt.nota(v_id)).estado = 'pagada');
  UPDATE public.rentas_notas_cobro SET estado = 'emitida', pagada_en = NULL WHERE id = v_id;
  PERFORM hkt.ok('F8 pagada → emitida deshace el pago', (hkt.nota(v_id)).estado = 'emitida' AND (hkt.nota(v_id)).pagada_en IS NULL);
  PERFORM hkt.ok('F9 una emitida no vuelve a borrador (23514) ni se borra (0 filas)',
    hkt.estado_de(format('UPDATE public.rentas_notas_cobro SET estado = %L, numero = NULL, emitida_en = NULL WHERE id = %L', 'borrador', v_id)) = '23514'
    AND hkt.afectadas(format('DELETE FROM public.rentas_notas_cobro WHERE id = %L', v_id)) = 0);
  UPDATE public.rentas_notas_cobro SET estado = 'anulada' WHERE id = v_id;
  PERFORM hkt.ok('F10 anulada es final (23514 al reabrir)',
    hkt.estado_de(format('UPDATE public.rentas_notas_cobro SET estado = %L WHERE id = %L', 'emitida', v_id)) = '23514');
  INSERT INTO public.rentas_notas_cobro (id, company_id, propiedad_id, periodo, lineas, total)
    VALUES (hkt.nc(3), hkt.ca(), hkt.pr(1), '2026-12', '[{"tipo": "servicio", "descripcion": "Lavandería", "cantidad": 1, "precio": 30, "monto": 30}]', 30);
  UPDATE public.rentas_notas_cobro SET estado = 'emitida' WHERE id = hkt.nc(3);
  PERFORM hkt.ok('F11 anulada, el mes admite otra nota, que recibe el número siguiente (2)',
    (hkt.nota(hkt.nc(3))).numero = 2);
  PERFORM hkt.ok('F12 el borrador sí se borra',
    hkt.afectadas(format('DELETE FROM public.rentas_notas_cobro WHERE id = %L', hkt.nc(2))) = 1);
END $$;

-- ── R · RLS ─────────────────────────────────────────────────────────────────
DO $$
DECLARE ins text := 'INSERT INTO public.rentas_notas_cobro (company_id, propiedad_id, periodo) VALUES (%L, %L, %L)';
BEGIN
  PERFORM hkt.como(hkt.uid(6));
  PERFORM hkt.ok('R1 Finanzas sólo ver: ve las notas, pero no crea (42501), no cambia ni borra (0 filas)',
    (SELECT count(*) = 2 FROM public.rentas_notas_cobro)
    AND hkt.estado_de(format(ins, hkt.ca(), hkt.pr(6), '2026-10')) = '42501'
    AND hkt.afectadas(format('UPDATE public.rentas_notas_cobro SET notas = %L WHERE id = %L', 'x', hkt.nc(3))) = 0);
  PERFORM hkt.como(hkt.uid(5));
  PERFORM hkt.ok('R2 sin permisos no ve nada', (SELECT count(*) = 0 FROM public.rentas_notas_cobro));
  PERFORM hkt.como(hkt.uid(7));
  PERFORM hkt.ok('R3 la admin de B no ve las de A ni crea en una propiedad de A',
    (SELECT count(*) = 0 FROM public.rentas_notas_cobro WHERE company_id = hkt.ca())
    AND hkt.estado_de(format(ins, hkt.ca(), hkt.pr(6), '2026-10')) = '42501');
  PERFORM hkt.ok('R4 … ni la apunta a una propiedad de A desde su empresa (23514 o 42501)',
    hkt.estado_de(format(ins, hkt.cb(), hkt.pr(6), '2026-10')) IN ('23514', '42501', '23503'));
  PERFORM hkt.como_anon();
  PERFORM hkt.ok('R5 anon no ve nada', hkt.estado_de('SELECT 1 FROM public.rentas_notas_cobro') = '42501');
  PERFORM hkt.root();
  UPDATE public.companies SET servicio_rentas = false WHERE id = hkt.ca();
  PERFORM hkt.como(hkt.uid(13));
  PERFORM hkt.ok('R6 servicio apagado: Finanzas no ve ni crea',
    (SELECT count(*) = 0 FROM public.rentas_notas_cobro)
    AND hkt.estado_de(format(ins, hkt.ca(), hkt.pr(6), '2026-10')) = '42501');
  PERFORM hkt.root();
  UPDATE public.companies SET servicio_rentas = true WHERE id = hkt.ca();
END $$;
