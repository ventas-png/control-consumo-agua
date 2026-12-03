-- ════════════════════════════════════════════════════════════════════════════
-- Invariantes de 20261231002300_rentas_cargos_reserva (+ 002400 reconocido), COMO cada persona.
--   A · catálogo: tabla con RLS, policies, triggers, ACL
--   C · coherencia: la reserva es de la propiedad; categoría según el tipo; forma
--   E · estados: cobrado exige fecha y monto; lo cobrado no se borra
--   J · reconocido ≤ reclamado; justificación si se reconoce menos
--   R · RLS: Reservas registra; Finanzas ve y marca cobrado; otros no
-- Personas: 1 dueña · 3 «Rentas completo» · 6 «Rentas solo ver» · 13 «Finanzas
--   editar» (se crea aquí) · 5 sin permisos · 7 admin de B
-- ════════════════════════════════════════════════════════════════════════════
\set ON_ERROR_STOP on
\i ../housekeeping_evidencias/lib.sql

CREATE OR REPLACE FUNCTION hkt.rr(n int) RETURNS uuid LANGUAGE sql IMMUTABLE AS
  $$ SELECT ('f4000000-0000-0000-0000-' || lpad(n::text, 12, '0'))::uuid $$;
CREATE OR REPLACE FUNCTION hkt.cg(n int) RETURNS uuid LANGUAGE sql IMMUTABLE AS
  $$ SELECT ('f5000000-0000-0000-0000-' || lpad(n::text, 12, '0'))::uuid $$;
CREATE OR REPLACE FUNCTION hkt.cargo(p_id uuid) RETURNS public.rentas_cargos_reserva LANGUAGE sql SECURITY DEFINER AS
  $$ SELECT * FROM public.rentas_cargos_reserva WHERE id = p_id $$;
GRANT EXECUTE ON ALL FUNCTIONS IN SCHEMA hkt TO anon, authenticated, service_role;

SELECT hkt.root();
-- 13 edita Finanzas (sin Reservas): ve y marca cobrado, no registra ni borra.
INSERT INTO public.roles (id, company_id, name) VALUES
  ('e0000000-0000-0000-0000-0000000000a6'::uuid, hkt.ca(), 'Finanzas editar');
INSERT INTO public.role_permissions (role_id, permission_key, effect) VALUES
  ('e0000000-0000-0000-0000-0000000000a6', 'rentas.finanzas.view', 'allow'),
  ('e0000000-0000-0000-0000-0000000000a6', 'rentas.finanzas.edit', 'allow');
INSERT INTO public.user_roles (user_id, role_id, expires_at) VALUES
  (hkt.uid(13), 'e0000000-0000-0000-0000-0000000000a6', NULL);
-- Una reserva STR de OTRA unidad de la misma empresa (Apto 2B).
INSERT INTO public.reservas_str (id, company_id, project_id, unidad_id, huesped_nombre, fecha_entrada, fecha_salida, estado, codigo_confirmacion) VALUES
  (hkt.rs(20), hkt.ca(), hkt.pa1(), hkt.un(2), 'Otra unidad', '2026-11-20', '2026-11-22', 'confirmada', 'HM-020');

DO $$
BEGIN
  PERFORM hkt.root();
  UPDATE public.companies SET servicio_rentas = true;
  PERFORM hkt.como(hkt.uid(1));
  INSERT INTO public.rentas_propiedades (id, company_id, nombre, tipo_renta) VALUES
    (hkt.pr(1), hkt.ca(), 'Casa Lago', 'corto_plazo'), (hkt.pr(6), hkt.ca(), 'Casa Mar', 'corto_plazo');
  INSERT INTO public.rentas_propiedades (id, company_id, project_id, unidad_id, nombre, tipo_renta) VALUES
    (hkt.pr(2), hkt.ca(), hkt.pa1(), hkt.un(1), 'Apto 1A', 'corto_plazo');
  INSERT INTO public.rentas_reservas (id, company_id, propiedad_id, huesped_nombre, fecha_entrada, fecha_salida) VALUES
    (hkt.rr(1), hkt.ca(), hkt.pr(1), 'Lucía', '2026-11-03', '2026-11-07'),
    (hkt.rr(6), hkt.ca(), hkt.pr(6), 'Mario', '2026-11-10', '2026-11-12');
  PERFORM hkt.como(hkt.uid(7));
  INSERT INTO public.rentas_propiedades (id, company_id, nombre, tipo_renta) VALUES (hkt.pr(9), hkt.cb(), 'Loft B', 'corto_plazo');
  PERFORM hkt.root();
END $$;

-- ── A · catálogo ────────────────────────────────────────────────────────────
DO $$
BEGIN
  PERFORM hkt.ok('A1 rentas_cargos_reserva con RLS, 4 policies, 3 triggers; anon sin privilegios',
    (SELECT relrowsecurity FROM pg_class WHERE oid = 'public.rentas_cargos_reserva'::regclass)
    AND (SELECT count(*) = 4 FROM pg_policies WHERE tablename = 'rentas_cargos_reserva')
    AND (SELECT count(*) = 3 FROM pg_trigger WHERE tgrelid = 'public.rentas_cargos_reserva'::regclass AND NOT tgisinternal)
    AND NOT has_table_privilege('anon', 'public.rentas_cargos_reserva', 'SELECT'));
  PERFORM hkt.ok('A2 el trigger de coherencia no se llama por la API',
    NOT has_function_privilege('authenticated', 'public.rentas_cargo_reserva_coherente()', 'EXECUTE'));
END $$;

-- ── C · coherencia y forma ──────────────────────────────────────────────────
DO $$
DECLARE
  ins text := 'INSERT INTO public.rentas_cargos_reserva (company_id, propiedad_id, reserva_id, reserva_str_id, tipo, categoria, descripcion, fecha, monto, moneda) '
           || 'VALUES (%L, %L, %L, %L, %L, %L, %L, %L, %s, %L)';
BEGIN
  PERFORM hkt.como(hkt.uid(3));
  INSERT INTO public.rentas_cargos_reserva (id, company_id, propiedad_id, reserva_id, tipo, categoria, descripcion, fecha, monto, comisionable)
    VALUES (hkt.cg(1), hkt.ca(), hkt.pr(1), hkt.rr(1), 'adicional', 'early_checkin', 'Early check-in 10 am', '2026-11-03', 25, true);
  PERFORM hkt.ok('C1 Reservas registra un adicional de la reserva: pendiente, USD, sin cobro, creado_por sellado',
    (hkt.cargo(hkt.cg(1))).estado = 'pendiente' AND (hkt.cargo(hkt.cg(1))).moneda = 'USD'
    AND (hkt.cargo(hkt.cg(1))).cobrado_en IS NULL AND (hkt.cargo(hkt.cg(1))).creado_por = hkt.uid(3));
  PERFORM hkt.ok('C2 la reserva de OTRA propiedad → 23514',
    hkt.estado_de(format(ins, hkt.ca(), hkt.pr(6), hkt.rr(1), NULL, 'adicional', 'compra', 'Agua', '2026-11-04', 10, 'USD')) = '23514');
  PERFORM hkt.ok('C3 sin reserva, o con las dos → 23514',
    hkt.estado_de(format(ins, hkt.ca(), hkt.pr(1), NULL, NULL, 'adicional', 'compra', 'Agua', '2026-11-04', 10, 'USD')) = '23514'
    AND hkt.estado_de(format(ins, hkt.ca(), hkt.pr(2), hkt.rr(1), hkt.rs(1), 'adicional', 'compra', 'Agua', '2026-11-04', 10, 'USD')) = '23514');
  INSERT INTO public.rentas_cargos_reserva (id, company_id, propiedad_id, reserva_str_id, tipo, categoria, descripcion, fecha, monto, comisionable)
    VALUES (hkt.cg(2), hkt.ca(), hkt.pr(2), hkt.rs(1), 'reclamo', 'danio', 'Lámpara rota', '2026-11-12', 80, false);
  PERFORM hkt.ok('C4 un reclamo sobre la reserva STR de la unidad enlazada', (hkt.cargo(hkt.cg(2))).tipo = 'reclamo');
  PERFORM hkt.ok('C5 reserva STR de otra unidad, de otra empresa, o en una propiedad sin unidad → 23514',
    hkt.estado_de(format(ins, hkt.ca(), hkt.pr(2), NULL, hkt.rs(20), 'reclamo', 'faltante', 'Toallas', '2026-11-22', 30, 'USD')) = '23514'
    AND hkt.estado_de(format(ins, hkt.ca(), hkt.pr(2), NULL, hkt.rs(6), 'reclamo', 'faltante', 'Toallas', '2026-11-22', 30, 'USD')) = '23514'
    AND hkt.estado_de(format(ins, hkt.ca(), hkt.pr(1), NULL, hkt.rs(1), 'reclamo', 'faltante', 'Toallas', '2026-11-22', 30, 'USD')) = '23514');
  PERFORM hkt.ok('C6 la categoría depende del tipo: adicional «danio» y reclamo «early_checkin» → 23514',
    hkt.estado_de(format(ins, hkt.ca(), hkt.pr(1), hkt.rr(1), NULL, 'adicional', 'danio', 'x', '2026-11-04', 10, 'USD')) = '23514'
    AND hkt.estado_de(format(ins, hkt.ca(), hkt.pr(1), hkt.rr(1), NULL, 'reclamo', 'early_checkin', 'x', '2026-11-04', 10, 'USD')) = '23514');
  PERFORM hkt.ok('C7 forma: monto 0, moneda «usd», descripción vacía, tipo raro → 23514',
    hkt.estado_de(format(ins, hkt.ca(), hkt.pr(1), hkt.rr(1), NULL, 'adicional', 'compra', 'x', '2026-11-04', 0, 'USD')) = '23514'
    AND hkt.estado_de(format(ins, hkt.ca(), hkt.pr(1), hkt.rr(1), NULL, 'adicional', 'compra', 'x', '2026-11-04', 10, 'usd')) = '23514'
    AND hkt.estado_de(format(ins, hkt.ca(), hkt.pr(1), hkt.rr(1), NULL, 'adicional', 'compra', '  ', '2026-11-04', 10, 'USD')) = '23514'
    AND hkt.estado_de(format(ins, hkt.ca(), hkt.pr(1), hkt.rr(1), NULL, 'regalo', 'otro', 'x', '2026-11-04', 10, 'USD')) = '23514');
  PERFORM hkt.ok('C8 al editar, no se mueve a la reserva de otra propiedad (23514)',
    hkt.estado_de(format('UPDATE public.rentas_cargos_reserva SET reserva_id = %L WHERE id = %L', hkt.rr(6), hkt.cg(1))) = '23514');
END $$;

-- ── E · estados ─────────────────────────────────────────────────────────────
DO $$
BEGIN
  PERFORM hkt.como(hkt.uid(3));
  PERFORM hkt.ok('E1 cobrado sin fecha o sin monto cobrado → 23514; pendiente con fecha de cobro → 23514',
    hkt.estado_de(format('UPDATE public.rentas_cargos_reserva SET estado = %L WHERE id = %L', 'cobrado', hkt.cg(1))) = '23514'
    AND hkt.estado_de(format('UPDATE public.rentas_cargos_reserva SET estado = %L, cobrado_en = %L WHERE id = %L', 'cobrado', '2026-12-02', hkt.cg(1))) = '23514'
    AND hkt.estado_de(format('UPDATE public.rentas_cargos_reserva SET estado = %L, cobrado_en = %L, monto_cobrado = 0 WHERE id = %L', 'cobrado', '2026-12-02', hkt.cg(1))) = '23514'
    AND hkt.estado_de(format('UPDATE public.rentas_cargos_reserva SET cobrado_en = %L WHERE id = %L', '2026-12-02', hkt.cg(1))) = '23514');
  UPDATE public.rentas_cargos_reserva SET estado = 'en_proceso' WHERE id = hkt.cg(2);
  PERFORM hkt.ok('E2 un reclamo pasa a en proceso', (hkt.cargo(hkt.cg(2))).estado = 'en_proceso');
  UPDATE public.rentas_cargos_reserva SET estado = 'cobrado', cobrado_en = '2026-12-02', monto_cobrado = 25 WHERE id = hkt.cg(1);
  PERFORM hkt.ok('E3 cobrado con fecha y monto',
    (hkt.cargo(hkt.cg(1))).estado = 'cobrado' AND (hkt.cargo(hkt.cg(1))).monto_cobrado = 25);
  PERFORM hkt.ok('E4 lo cobrado no se borra (0 filas)',
    hkt.afectadas(format('DELETE FROM public.rentas_cargos_reserva WHERE id = %L', hkt.cg(1))) = 0);
  INSERT INTO public.rentas_cargos_reserva (id, company_id, propiedad_id, reserva_id, tipo, categoria, descripcion, fecha, monto)
    VALUES (hkt.cg(3), hkt.ca(), hkt.pr(6), hkt.rr(6), 'adicional', 'limpieza', 'Limpieza extra', '2026-11-11', 20);
  UPDATE public.rentas_cargos_reserva SET estado = 'descartado' WHERE id = hkt.cg(3);
  PERFORM hkt.ok('E5 descartado, y lo no cobrado sí se borra',
    (hkt.cargo(hkt.cg(3))).estado = 'descartado'
    AND hkt.afectadas(format('DELETE FROM public.rentas_cargos_reserva WHERE id = %L', hkt.cg(3))) = 1);
END $$;

-- ── J · reconocido y justificación (20261231002400) ─────────────────────────
DO $$
DECLARE
  upd text := 'UPDATE public.rentas_cargos_reserva SET monto_reconocido = %s, justificacion = %L WHERE id = %L';
BEGIN
  PERFORM hkt.como(hkt.uid(3));
  PERFORM hkt.ok('J1 reconocer más de lo reclamado, o negativo → 23514',
    hkt.estado_de(format(upd, 81, 'x', hkt.cg(2))) = '23514'
    AND hkt.estado_de(format(upd, -1, 'x', hkt.cg(2))) = '23514');
  PERFORM hkt.ok('J2 reconocer menos sin justificación (o en blanco) → 23514',
    hkt.estado_de(format(upd, 60, NULL, hkt.cg(2))) = '23514'
    AND hkt.estado_de(format(upd, 60, '   ', hkt.cg(2))) = '23514');
  UPDATE public.rentas_cargos_reserva SET monto_reconocido = 60,
    justificacion = 'Airbnb reconoce el 75 %: depreciación de la lámpara' WHERE id = hkt.cg(2);
  PERFORM hkt.ok('J3 reconocer menos con justificación; el 100 % no la exige',
    (hkt.cargo(hkt.cg(2))).monto_reconocido = 60
    AND hkt.afectadas(format(upd, 80, NULL, hkt.cg(2))) = 1);
  UPDATE public.rentas_cargos_reserva SET monto_reconocido = 60,
    justificacion = 'Airbnb reconoce el 75 %: depreciación de la lámpara' WHERE id = hkt.cg(2);
  PERFORM hkt.ok('J4 bajar lo reclamado por debajo de lo reconocido → 23514',
    hkt.estado_de(format('UPDATE public.rentas_cargos_reserva SET monto = 50 WHERE id = %L', hkt.cg(2))) = '23514');
END $$;

-- ── R · RLS ─────────────────────────────────────────────────────────────────
DO $$
DECLARE
  ins text := 'INSERT INTO public.rentas_cargos_reserva (company_id, propiedad_id, reserva_id, tipo, categoria, descripcion, fecha, monto) '
           || 'VALUES (%L, %L, %L, %L, %L, %L, %L, %s)';
BEGIN
  PERFORM hkt.como(hkt.uid(6));
  PERFORM hkt.ok('R1 Reservas sólo ver: ve los cargos, no registra (42501) ni cambia (0 filas)',
    (SELECT count(*) = 2 FROM public.rentas_cargos_reserva)
    AND hkt.estado_de(format(ins, hkt.ca(), hkt.pr(1), hkt.rr(1), 'adicional', 'compra', 'Agua', '2026-11-04', 10)) = '42501'
    AND hkt.afectadas(format('UPDATE public.rentas_cargos_reserva SET notas = %L WHERE id = %L', 'x', hkt.cg(2))) = 0);
  PERFORM hkt.como(hkt.uid(13));
  UPDATE public.rentas_cargos_reserva SET estado = 'cobrado', cobrado_en = '2026-12-05', monto_cobrado = 60 WHERE id = hkt.cg(2);
  PERFORM hkt.ok('R2 Finanzas (editar) ve y marca cobrado un reclamo por menos de lo reclamado',
    (SELECT count(*) = 2 FROM public.rentas_cargos_reserva)
    AND (hkt.cargo(hkt.cg(2))).estado = 'cobrado' AND (hkt.cargo(hkt.cg(2))).monto_cobrado = 60);
  PERFORM hkt.ok('R3 … pero no registra (42501) ni borra (0 filas)',
    hkt.estado_de(format(ins, hkt.ca(), hkt.pr(1), hkt.rr(1), 'adicional', 'compra', 'Agua', '2026-11-04', 10)) = '42501'
    AND hkt.afectadas(format('UPDATE public.rentas_cargos_reserva SET estado = %L, cobrado_en = NULL, monto_cobrado = NULL WHERE id = %L', 'pendiente', hkt.cg(2))) = 1
    AND hkt.afectadas(format('DELETE FROM public.rentas_cargos_reserva WHERE id = %L', hkt.cg(2))) = 0);
  PERFORM hkt.como(hkt.uid(5));
  PERFORM hkt.ok('R4 sin permisos no ve nada', (SELECT count(*) = 0 FROM public.rentas_cargos_reserva));
  PERFORM hkt.como(hkt.uid(7));
  PERFORM hkt.ok('R5 la admin de B no ve los de A ni registra en una propiedad de A',
    (SELECT count(*) = 0 FROM public.rentas_cargos_reserva WHERE company_id = hkt.ca())
    AND hkt.estado_de(format(ins, hkt.ca(), hkt.pr(1), hkt.rr(1), 'adicional', 'compra', 'Agua', '2026-11-04', 10)) = '42501'
    AND hkt.estado_de(format(ins, hkt.cb(), hkt.pr(1), hkt.rr(1), 'adicional', 'compra', 'Agua', '2026-11-04', 10)) IN ('23514', '42501', '23503'));
  PERFORM hkt.como_anon();
  PERFORM hkt.ok('R6 anon no ve nada', hkt.estado_de('SELECT 1 FROM public.rentas_cargos_reserva') = '42501');
  PERFORM hkt.root();
  UPDATE public.companies SET servicio_rentas = false WHERE id = hkt.ca();
  PERFORM hkt.como(hkt.uid(3));
  PERFORM hkt.ok('R7 servicio apagado: Reservas no ve ni registra',
    (SELECT count(*) = 0 FROM public.rentas_cargos_reserva)
    AND hkt.estado_de(format(ins, hkt.ca(), hkt.pr(1), hkt.rr(1), 'adicional', 'compra', 'Agua', '2026-11-04', 10)) = '42501');
  PERFORM hkt.root();
  UPDATE public.companies SET servicio_rentas = true WHERE id = hkt.ca();
END $$;
