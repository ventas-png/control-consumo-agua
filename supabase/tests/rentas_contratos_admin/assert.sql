-- ════════════════════════════════════════════════════════════════════════════
-- Invariantes de 20261231001800_rentas_contratos_administracion, ejercidas COMO
-- cada persona. Storage se ejerce con las sentencias que la API ejecuta.
--   A · catálogo: columnas, bucket privado sólo PDF, policies, ACL
--   T · tipo y tramos de comisión (CHECK) + coherencia con el tipo de propiedad
--   U · un vigente por propiedad Y tipo
--   P · PDF: sólo en la carpeta de SU propiedad
--   S · subir y ver: empresa, alcance por proyecto, permiso, ruta exacta
--   D · borrar: sólo lo que ningún contrato nombra
--   G · servicio apagado
-- Personas: 1 dueña · 3 «Rentas completo» (PA1) · 6 sólo ver · 5 sin permisos ·
--   13 inventarista (sin contratos) · 7 admin de B · 14 plataforma
-- ════════════════════════════════════════════════════════════════════════════
\set ON_ERROR_STOP on
\i ../housekeeping_evidencias/lib.sql

CREATE OR REPLACE FUNCTION hkt.ct(n int) RETURNS uuid LANGUAGE sql IMMUTABLE AS
  $$ SELECT ('f2000000-0000-0000-0000-' || lpad(n::text, 12, '0'))::uuid $$;
GRANT EXECUTE ON ALL FUNCTIONS IN SCHEMA hkt TO anon, authenticated, service_role;

-- Escenario: en A una de corto plazo (1), una de largo plazo (6) y una de PA2 (4); una en B (9).
DO $$
BEGIN
  PERFORM hkt.root();
  UPDATE public.companies SET servicio_rentas = true;
  PERFORM hkt.como(hkt.uid(1));
  INSERT INTO public.rentas_propiedades (id, company_id, nombre, tipo_renta) VALUES
    (hkt.pr(1), hkt.ca(), 'Casa Lago', 'corto_plazo'), (hkt.pr(6), hkt.ca(), 'Apto Zona 10', 'largo_plazo');
  INSERT INTO public.rentas_propiedades (id, company_id, project_id, unidad_id, nombre, tipo_renta)
    VALUES (hkt.pr(4), hkt.ca(), hkt.pa2(), hkt.un(3), 'Casa 3', 'corto_plazo');
  PERFORM hkt.como(hkt.uid(7));
  INSERT INTO public.rentas_propiedades (id, company_id, nombre, tipo_renta) VALUES (hkt.pr(9), hkt.cb(), 'Loft B', 'corto_plazo');
  PERFORM hkt.root();
END $$;

-- ── A · catálogo ────────────────────────────────────────────────────────────
DO $$
BEGIN
  PERFORM hkt.ok('A1 tipo (arrendamiento por defecto), comision_tarifas y documento_url',
    (SELECT column_default LIKE '''arrendamiento''%' AND is_nullable = 'NO' FROM information_schema.columns
      WHERE table_name = 'rentas_contratos' AND column_name = 'tipo')
    AND (SELECT count(*) = 2 AND bool_and(is_nullable = 'YES') FROM information_schema.columns
      WHERE table_name = 'rentas_contratos' AND column_name IN ('comision_tarifas', 'documento_url')));
  PERFORM hkt.ok('A2 bucket rentas-contratos privado, 20 MiB, sólo application/pdf',
    (SELECT NOT public AND file_size_limit = 20971520 AND allowed_mime_types = ARRAY['application/pdf']
       FROM storage.buckets WHERE id = 'rentas-contratos'));
  PERFORM hkt.ok('A3 policies del bucket: select/insert/delete para authenticated, ninguna de UPDATE',
    (SELECT array_agg(cmd ORDER BY cmd) = ARRAY['DELETE', 'INSERT', 'SELECT'] AND bool_and(roles = '{authenticated}')
       FROM pg_policies WHERE schemaname = 'storage' AND tablename = 'objects' AND policyname LIKE 'rentas\_contratos\_docs\_%'));
  PERFORM hkt.ok('A4 funciones: la de la policy, DEFINER con search_path vacío; authenticated sí, anon no',
    has_function_privilege('authenticated', 'public.rentas_contrato_doc_permitido(text, text)', 'EXECUTE')
    AND NOT has_function_privilege('anon', 'public.rentas_contrato_doc_permitido(text, text)', 'EXECUTE')
    AND (SELECT prosecdef AND proconfig = ARRAY['search_path=""'] FROM pg_proc
          WHERE oid = 'public.rentas_contrato_doc_permitido(text, text)'::regprocedure)
    AND has_function_privilege('authenticated', 'public.rentas_tarifas_validas(jsonb, date, date)', 'EXECUTE')
    AND NOT has_function_privilege('anon', 'public.rentas_tarifas_validas(jsonb, date, date)', 'EXECUTE')
    AND NOT has_function_privilege('authenticated', 'public.rentas_hija_coherente()', 'EXECUTE'));
END $$;

-- ── T · tipo y tramos ───────────────────────────────────────────────────────
DO $$
DECLARE
  ins text := 'INSERT INTO public.rentas_contratos (company_id, propiedad_id, inquilino_nombre, fecha_inicio, fecha_fin, renta_mensual, deposito, dia_pago, tipo, comision_tarifas) VALUES (%L, %L, %L, %L, %L, %s, %s, %s, %L, %L)';
  ca uuid := hkt.ca();
  p1 uuid := hkt.pr(1);
BEGIN
  PERFORM hkt.como(hkt.uid(3));
  INSERT INTO public.rentas_contratos (id, company_id, propiedad_id, inquilino_nombre, fecha_inicio, fecha_fin, renta_mensual, tipo, comision_tarifas)
    VALUES (hkt.ct(1), ca, p1, 'Propietaria Lago', '2026-01-01', '2026-12-31', 0, 'administracion',
            '[{"desde": "2026-01-01", "pct": 20}, {"desde": "2026-04-01", "pct": 18}]');
  PERFORM hkt.ok('T1 contrato de administración con dos tramos en una propiedad de CORTO plazo',
    (SELECT tipo = 'administracion' AND jsonb_array_length(comision_tarifas) = 2 FROM public.rentas_contratos WHERE id = hkt.ct(1)));
  PERFORM hkt.ok('T2 un arrendamiento en una de corto plazo sigue prohibido (23514)',
    hkt.estado_de(format(ins, ca, p1, 'Inquilino', '2026-01-01', NULL, 500, 'NULL', 'NULL', 'arrendamiento', NULL)) = '23514');
  PERFORM hkt.ok('T3 cambiar a arrendamiento un contrato de una de corto plazo también (23514)',
    hkt.estado_de(format('UPDATE public.rentas_contratos SET tipo = %L, comision_tarifas = NULL WHERE id = %L', 'arrendamiento', hkt.ct(1))) = '23514');
  PERFORM hkt.ok('T4 administración sin tramos, o con renta, depósito o día de pago → 23514',
    hkt.estado_de(format(ins, ca, hkt.pr(6), 'P', '2026-01-01', NULL, 0, 'NULL', 'NULL', 'administracion', NULL)) = '23514'
    AND hkt.estado_de(format(ins, ca, hkt.pr(6), 'P', '2026-01-01', NULL, 0, 'NULL', 'NULL', 'administracion', '[]')) = '23514'
    AND hkt.estado_de(format(ins, ca, hkt.pr(6), 'P', '2026-01-01', NULL, 100, 'NULL', 'NULL', 'administracion', '[{"desde": "2026-01-01", "pct": 10}]')) = '23514'
    AND hkt.estado_de(format(ins, ca, hkt.pr(6), 'P', '2026-01-01', NULL, 0, '50', 'NULL', 'administracion', '[{"desde": "2026-01-01", "pct": 10}]')) = '23514'
    AND hkt.estado_de(format(ins, ca, hkt.pr(6), 'P', '2026-01-01', NULL, 0, 'NULL', '5', 'administracion', '[{"desde": "2026-01-01", "pct": 10}]')) = '23514');
  PERFORM hkt.ok('T5 tramos inválidos: no empieza con el contrato, desordenados, repetidos, después del fin, % fuera de rango, fecha imposible, forma rara → 23514',
    hkt.estado_de(format(ins, ca, hkt.pr(6), 'P', '2026-01-01', '2026-12-31', 0, 'NULL', 'NULL', 'administracion', '[{"desde": "2026-02-01", "pct": 10}]')) = '23514'
    AND hkt.estado_de(format(ins, ca, hkt.pr(6), 'P', '2026-01-01', '2026-12-31', 0, 'NULL', 'NULL', 'administracion', '[{"desde": "2026-01-01", "pct": 10}, {"desde": "2026-05-01", "pct": 9}, {"desde": "2026-03-01", "pct": 8}]')) = '23514'
    AND hkt.estado_de(format(ins, ca, hkt.pr(6), 'P', '2026-01-01', '2026-12-31', 0, 'NULL', 'NULL', 'administracion', '[{"desde": "2026-01-01", "pct": 10}, {"desde": "2026-01-01", "pct": 9}]')) = '23514'
    AND hkt.estado_de(format(ins, ca, hkt.pr(6), 'P', '2026-01-01', '2026-12-31', 0, 'NULL', 'NULL', 'administracion', '[{"desde": "2026-01-01", "pct": 10}, {"desde": "2027-02-01", "pct": 9}]')) = '23514'
    AND hkt.estado_de(format(ins, ca, hkt.pr(6), 'P', '2026-01-01', NULL, 0, 'NULL', 'NULL', 'administracion', '[{"desde": "2026-01-01", "pct": 101}]')) = '23514'
    AND hkt.estado_de(format(ins, ca, hkt.pr(6), 'P', '2026-01-01', NULL, 0, 'NULL', 'NULL', 'administracion', '[{"desde": "2026-01-01", "pct": -1}]')) = '23514'
    AND hkt.estado_de(format(ins, ca, hkt.pr(6), 'P', '2026-01-01', NULL, 0, 'NULL', 'NULL', 'administracion', '[{"desde": "2026-01-01", "pct": 10}, {"desde": "2026-02-30", "pct": 9}]')) = '23514'
    AND hkt.estado_de(format(ins, ca, hkt.pr(6), 'P', '2026-01-01', NULL, 0, 'NULL', 'NULL', 'administracion', '[{"desde": "2026-01-01", "pct": "10"}]')) = '23514'
    AND hkt.estado_de(format(ins, ca, hkt.pr(6), 'P', '2026-01-01', NULL, 0, 'NULL', 'NULL', 'administracion', '[{"desde": "2026-01-01", "pct": 10, "extra": 1}]')) = '23514'
    AND hkt.estado_de(format(ins, ca, hkt.pr(6), 'P', '2026-01-01', NULL, 0, 'NULL', 'NULL', 'administracion', '{"desde": "2026-01-01", "pct": 10}')) = '23514');
  PERFORM hkt.ok('T6 un arrendamiento no lleva tramos (23514); uno normal sigue entrando',
    hkt.estado_de(format(ins, ca, hkt.pr(6), 'Inquilino', '2026-01-01', NULL, 500, 'NULL', 'NULL', 'arrendamiento', '[{"desde": "2026-01-01", "pct": 10}]')) = '23514'
    AND hkt.estado_de(format(ins, ca, hkt.pr(6), 'Inquilino', '2026-01-01', NULL, 500, '500', '1', 'arrendamiento', NULL)) = 'SIN_ERROR');
  PERFORM hkt.ok('T7 un tipo desconocido → 23514',
    hkt.estado_de(format(ins, ca, hkt.pr(6), 'P', '2026-01-01', NULL, 0, 'NULL', 'NULL', 'otro', NULL)) = '23514');
  PERFORM hkt.ok('T8 mover el inicio sin mover el primer tramo → 23514',
    hkt.estado_de(format('UPDATE public.rentas_contratos SET fecha_inicio = %L WHERE id = %L', '2026-02-01', hkt.ct(1))) = '23514');
END $$;

-- ── U · un vigente por propiedad y tipo ─────────────────────────────────────
DO $$
DECLARE
  ins text := 'INSERT INTO public.rentas_contratos (company_id, propiedad_id, inquilino_nombre, fecha_inicio, renta_mensual, tipo, comision_tarifas) VALUES (%L, %L, %L, %L, %s, %L, %L)';
BEGIN
  PERFORM hkt.como(hkt.uid(3));
  EXECUTE format(ins, hkt.ca(), hkt.pr(6), 'Inquilino', '2026-01-01', 500, 'arrendamiento', NULL);
  EXECUTE format(ins, hkt.ca(), hkt.pr(6), 'Propietario', '2026-01-01', 0, 'administracion', '[{"desde": "2026-01-01", "pct": 8}]');
  PERFORM hkt.ok('U1 la de largo plazo tiene su arrendamiento vigente Y su contrato de administración vigente',
    (SELECT count(*) = 2 FROM public.rentas_contratos WHERE propiedad_id = hkt.pr(6) AND estado = 'vigente'));
  PERFORM hkt.ok('U2 … pero no dos vigentes del mismo tipo (23505)',
    hkt.estado_de(format(ins, hkt.ca(), hkt.pr(6), 'Otro', '2026-01-01', 0, 'administracion', '[{"desde": "2026-01-01", "pct": 9}]')) = '23505'
    AND hkt.estado_de(format(ins, hkt.ca(), hkt.pr(6), 'Otro', '2026-01-01', 300, 'arrendamiento', NULL)) = '23505');
END $$;

-- ── P · PDF en la carpeta de su propiedad ───────────────────────────────────
DO $$
DECLARE upd text := 'UPDATE public.rentas_contratos SET documento_url = %L WHERE id = %L';
BEGIN
  PERFORM hkt.como(hkt.uid(3));
  UPDATE public.rentas_contratos SET documento_url = hkt.rf(hkt.ca(), hkt.pr(1), 'contrato.pdf') WHERE id = hkt.ct(1);
  PERFORM hkt.ok('P1 el contrato guarda su PDF en la carpeta de su propiedad',
    (SELECT documento_url LIKE '%/contrato.pdf' FROM public.rentas_contratos WHERE id = hkt.ct(1)));
  PERFORM hkt.ok('P2 PDF en la carpeta de OTRA propiedad, de otra empresa, con subcarpeta o URL → 23514',
    hkt.estado_de(format(upd, hkt.rf(hkt.ca(), hkt.pr(6), 'x.pdf'), hkt.ct(1))) = '23514'
    AND hkt.estado_de(format(upd, hkt.rf(hkt.cb(), hkt.pr(9), 'x.pdf'), hkt.ct(1))) = '23514'
    AND hkt.estado_de(format(upd, hkt.rf(hkt.ca(), hkt.pr(1), 'sub/x.pdf'), hkt.ct(1))) = '23514'
    AND hkt.estado_de(format(upd, 'https://ejemplo.test/x.pdf', hkt.ct(1))) = '23514');
END $$;

-- ── S · subir y ver ─────────────────────────────────────────────────────────
DO $$
DECLARE
  f1 text := hkt.rf(hkt.ca(), hkt.pr(1), 'contrato.pdf');
  f2 text := hkt.rf(hkt.ca(), hkt.pr(1), 'suelto.pdf');
BEGIN
  PERFORM hkt.como(hkt.uid(3));
  PERFORM hkt.ok('S1 quien gestiona contratos sube a la carpeta de una propiedad a su alcance',
    hkt.afectadas(hkt.subir_sql(f1)) = 1 AND hkt.afectadas(hkt.subir_sql(f2)) = 1);
  PERFORM hkt.ok('S2 … pero no a una propiedad de un proyecto ajeno, a otra empresa, ni con otra forma de ruta → 42501',
    hkt.estado_de(hkt.subir_sql(hkt.rf(hkt.ca(), hkt.pr(4), 'x.pdf'))) = '42501'
    AND hkt.estado_de(hkt.subir_sql(hkt.rf(hkt.cb(), hkt.pr(9), 'x.pdf'))) = '42501'
    AND hkt.estado_de(hkt.subir_sql(hkt.ca()::text || '/x.pdf')) = '42501'
    AND hkt.estado_de(hkt.subir_sql(hkt.rf(hkt.ca(), hkt.pr(1), 'sub/x.pdf'))) = '42501'
    AND hkt.estado_de(hkt.subir_sql('x/y/z.pdf')) = '42501');
  PERFORM hkt.ok('S3 un archivo no se sustituye (sin policy de UPDATE)',
    hkt.afectadas(format('UPDATE storage.objects SET name = %L WHERE bucket_id = %L AND name = %L',
      hkt.rf(hkt.ca(), hkt.pr(1), 'otro.pdf'), 'rentas-contratos', f2)) = 0);
  PERFORM hkt.como(hkt.uid(6));
  PERFORM hkt.ok('S4 solo-ver los ve y no sube', cardinality(hkt.visibles()) = 2 AND hkt.estado_de(hkt.subir_sql(hkt.rf(hkt.ca(), hkt.pr(1), 'y.pdf'))) = '42501');
  PERFORM hkt.como(hkt.uid(13));
  PERFORM hkt.ok('S5 sin permisos de Contratos (inventarista) no ve ninguno ni sube',
    cardinality(hkt.visibles()) = 0 AND hkt.estado_de(hkt.subir_sql(hkt.rf(hkt.ca(), hkt.pr(1), 'i.pdf'))) = '42501');
  PERFORM hkt.como(hkt.uid(5));
  PERFORM hkt.ok('S6 sin permisos de Rentas no ve ninguno', cardinality(hkt.visibles()) = 0);
  PERFORM hkt.como(hkt.uid(7));
  PERFORM hkt.ok('S7 la admin de B no ve los de A ni sube ahí',
    cardinality(hkt.visibles()) = 0 AND hkt.estado_de(hkt.subir_sql(hkt.rf(hkt.ca(), hkt.pr(1), 'z.pdf'))) = '42501');
  PERFORM hkt.como(hkt.uid(14));
  PERFORM hkt.ok('S8 la plataforma los lee y no sube', cardinality(hkt.visibles()) = 2
    AND hkt.estado_de(hkt.subir_sql(hkt.rf(hkt.ca(), hkt.pr(1), 'p.pdf'))) = '42501');
  PERFORM hkt.como_anon();
  PERFORM hkt.ok('S9 anon no ve nada', cardinality(hkt.visibles()) = 0);
END $$;

-- ── D · borrar ──────────────────────────────────────────────────────────────
DO $$
DECLARE
  f1 text := hkt.rf(hkt.ca(), hkt.pr(1), 'contrato.pdf');   -- lo nombra el contrato
  f2 text := hkt.rf(hkt.ca(), hkt.pr(1), 'suelto.pdf');     -- nadie lo nombra
BEGIN
  PERFORM hkt.como(hkt.uid(6));
  PERFORM hkt.ok('D1 solo-ver no borra ni uno huérfano', hkt.afectadas(hkt.borrar_sql(f2)) = 0 AND hkt.existe(f2));
  PERFORM hkt.como(hkt.uid(3));
  PERFORM hkt.ok('D2 el PDF que nombra un contrato no se borra', hkt.afectadas(hkt.borrar_sql(f1)) = 0 AND hkt.existe(f1));
  PERFORM hkt.ok('D3 el huérfano sí', hkt.afectadas(hkt.borrar_sql(f2)) = 1 AND NOT hkt.existe(f2));
  UPDATE public.rentas_contratos SET documento_url = NULL WHERE id = hkt.ct(1);
  PERFORM hkt.ok('D4 en cuanto el contrato lo suelta, se retira', hkt.afectadas(hkt.borrar_sql(f1)) = 1);
END $$;

-- ── G · servicio apagado ────────────────────────────────────────────────────
DO $$
BEGIN
  PERFORM hkt.como(hkt.uid(3));
  PERFORM hkt.afectadas(hkt.subir_sql(hkt.rf(hkt.ca(), hkt.pr(6), 'zona10.pdf')));
  PERFORM hkt.root();
  UPDATE public.companies SET servicio_rentas = false WHERE id = hkt.ca();
  PERFORM hkt.como(hkt.uid(1));
  PERFORM hkt.ok('G1 servicio apagado: ni la dueña ve los PDF, ni sube',
    cardinality(hkt.visibles()) = 0
    AND hkt.estado_de(hkt.subir_sql(hkt.rf(hkt.ca(), hkt.pr(6), 'n.pdf'))) = '42501');
  PERFORM hkt.root();
  UPDATE public.companies SET servicio_rentas = true WHERE id = hkt.ca();
END $$;
