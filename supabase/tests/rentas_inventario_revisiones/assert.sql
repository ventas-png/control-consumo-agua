-- ════════════════════════════════════════════════════════════════════════════
-- Invariantes de 20261231001700_rentas_inventario_revisiones, ejercidas COMO
-- cada persona (JWT emulado + rol authenticated/anon).
-- ════════════════════════════════════════════════════════════════════════════
\set ON_ERROR_STOP on
\i ../housekeeping_evidencias/lib.sql

CREATE OR REPLACE FUNCTION hkt.ar(n int) RETURNS uuid LANGUAGE sql IMMUTABLE AS
  $$ SELECT ('0a000000-0000-0000-0000-' || lpad(n::text, 12, '0'))::uuid $$;
-- Un artículo de la revisión, como lo manda la pantalla.
CREATE OR REPLACE FUNCTION hkt.it(n int, p_estado text, p_reemplazo boolean DEFAULT false, p_nota text DEFAULT NULL) RETURNS jsonb
  LANGUAGE sql IMMUTABLE AS
  $$ SELECT jsonb_build_object('articulo_id', hkt.ar(n), 'estado', p_estado, 'requiere_reemplazo', p_reemplazo, 'nota', p_nota) $$;
-- La llamada, como texto (para hkt.estado_de / hkt.mensaje_de).
CREATE OR REPLACE FUNCTION hkt.rev_sql(p_prop uuid, p_items jsonb) RETURNS text LANGUAGE sql IMMUTABLE AS
  $$ SELECT format('SELECT public.rentas_inventario_registrar_revision(%L, NULL, %L::jsonb)', p_prop, p_items) $$;
-- El inventario sin RLS, para saber qué quedó de verdad.
CREATE OR REPLACE FUNCTION hkt.art(n int) RETURNS public.rentas_inventario LANGUAGE sql SECURITY DEFINER AS
  $$ SELECT i FROM public.rentas_inventario i WHERE id = hkt.ar(n) $$;
CREATE OR REPLACE FUNCTION hkt.n_revisiones() RETURNS integer LANGUAGE sql SECURITY DEFINER AS
  $$ SELECT count(*)::int FROM public.rentas_inventario_revisiones $$;
GRANT EXECUTE ON ALL FUNCTIONS IN SCHEMA hkt TO anon, authenticated, service_role;

-- ── Escenario ───────────────────────────────────────────────────────────────
-- Empresa A: Casa Lago (independiente), Apto 1A (PA1), Casa 3 (PA2). Empresa B: Loft B.
--   artículos 1-4 en Casa Lago · 5-6 en Apto 1A · 7 en Casa 3 · 9 en Loft B
DO $$
BEGIN
  PERFORM hkt.root();
  UPDATE public.companies SET servicio_rentas = true;
  PERFORM hkt.como(hkt.uid(1));
  INSERT INTO public.rentas_propiedades (id, company_id, nombre) VALUES (hkt.pr(1), hkt.ca(), 'Casa Lago');
  INSERT INTO public.rentas_propiedades (id, company_id, project_id, unidad_id, nombre)
    VALUES (hkt.pr(2), hkt.ca(), hkt.pa1(), hkt.un(1), 'Apto 1A'),
           (hkt.pr(4), hkt.ca(), hkt.pa2(), hkt.un(3), 'Casa 3');
  INSERT INTO public.rentas_inventario (id, company_id, propiedad_id, nombre, ambiente, cantidad, estado) VALUES
    (hkt.ar(1), hkt.ca(), hkt.pr(1), 'Sofá',        'Sala',   1, 'bueno'),
    (hkt.ar(2), hkt.ca(), hkt.pr(1), 'Cafetera',    'Cocina', 1, 'bueno'),
    (hkt.ar(3), hkt.ca(), hkt.pr(1), 'Bancos',      'Cocina', 2, 'regular'),
    (hkt.ar(4), hkt.ca(), hkt.pr(1), 'Alfombra',    'Sala',   1, 'bueno'),
    (hkt.ar(5), hkt.ca(), hkt.pr(2), 'Cama',        'Cuarto', 1, 'bueno'),
    (hkt.ar(6), hkt.ca(), hkt.pr(2), 'Televisor',   'Sala',   1, 'bueno'),
    (hkt.ar(7), hkt.ca(), hkt.pr(4), 'Refrigerador','Cocina', 1, 'bueno');
  PERFORM hkt.como(hkt.uid(7));
  INSERT INTO public.rentas_propiedades (id, company_id, nombre) VALUES (hkt.pr(9), hkt.cb(), 'Loft B');
  INSERT INTO public.rentas_inventario (id, company_id, propiedad_id, nombre, estado) VALUES (hkt.ar(9), hkt.cb(), hkt.pr(9), 'Mesa', 'bueno');
  PERFORM hkt.root();
END $$;

-- ── A · catálogo ────────────────────────────────────────────────────────────
DO $$
BEGIN
  PERFORM hkt.ok('A1 rentas_inventario.requiere_reemplazo: boolean NOT NULL, false por defecto; ningún artículo existente quedó marcado',
    (SELECT data_type = 'boolean' AND is_nullable = 'NO' AND column_default = 'false'
       FROM information_schema.columns WHERE table_name = 'rentas_inventario' AND column_name = 'requiere_reemplazo')
    AND NOT EXISTS (SELECT 1 FROM public.rentas_inventario WHERE requiere_reemplazo OR nota_revision IS NOT NULL));
  PERFORM hkt.ok('A2 las dos tablas del historial tienen RLS y UNA política cada una, de SELECT',
    (SELECT bool_and(relrowsecurity) FROM pg_class WHERE relname IN ('rentas_inventario_revisiones', 'rentas_inventario_revision_items'))
    AND (SELECT array_agg(tablename || ':' || cmd ORDER BY tablename) = ARRAY['rentas_inventario_revision_items:SELECT', 'rentas_inventario_revisiones:SELECT']
           FROM pg_policies WHERE tablename IN ('rentas_inventario_revisiones', 'rentas_inventario_revision_items')));
  PERFORM hkt.ok('A3 authenticated sólo puede leer el historial; anon, nada',
    has_table_privilege('authenticated', 'public.rentas_inventario_revisiones', 'SELECT')
    AND NOT has_table_privilege('authenticated', 'public.rentas_inventario_revisiones', 'INSERT')
    AND NOT has_table_privilege('authenticated', 'public.rentas_inventario_revisiones', 'UPDATE')
    AND NOT has_table_privilege('authenticated', 'public.rentas_inventario_revisiones', 'DELETE')
    AND NOT has_table_privilege('authenticated', 'public.rentas_inventario_revision_items', 'INSERT')
    AND NOT has_table_privilege('authenticated', 'public.rentas_inventario_revision_items', 'UPDATE')
    AND NOT has_table_privilege('authenticated', 'public.rentas_inventario_revision_items', 'DELETE')
    AND NOT has_table_privilege('anon', 'public.rentas_inventario_revisiones', 'SELECT')
    AND NOT has_table_privilege('anon', 'public.rentas_inventario_revision_items', 'SELECT'));
  PERFORM hkt.ok('A4 la función: authenticated sí, anon no; DEFINER con search_path vacío',
    has_function_privilege('authenticated', 'public.rentas_inventario_registrar_revision(uuid, text, jsonb)', 'EXECUTE')
    AND NOT has_function_privilege('anon', 'public.rentas_inventario_registrar_revision(uuid, text, jsonb)', 'EXECUTE')
    AND (SELECT prosecdef AND proconfig = ARRAY['search_path=""'] FROM pg_proc
          WHERE oid = 'public.rentas_inventario_registrar_revision(uuid, text, jsonb)'::regprocedure));
END $$;

-- ── R · registrar una revisión ──────────────────────────────────────────────
DO $$
DECLARE
  v_rev uuid; r public.rentas_inventario_revisiones;
BEGIN
  -- Casa Lago es independiente (sin proyecto): la alcanza toda persona de la empresa con el permiso.
  PERFORM hkt.como(hkt.uid(1));
  v_rev := public.rentas_inventario_registrar_revision(hkt.pr(1), '  Tras la estancia de noviembre  ', jsonb_build_array(
    hkt.it(1, 'bueno'),
    hkt.it(2, 'danado', true, '  No calienta  '),
    hkt.it(3, 'regular', true, NULL)));
  PERFORM hkt.root();
  SELECT * INTO r FROM public.rentas_inventario_revisiones WHERE id = v_rev;

  PERFORM hkt.ok('R1 la revisión guarda quién (id y nombre copiado), la propiedad, la empresa y las notas sin espacios de más',
    r.realizada_por = hkt.uid(1) AND r.realizada_por_nombre = 'Owner A' AND r.propiedad_id = hkt.pr(1)
    AND r.company_id = hkt.ca() AND r.notas = 'Tras la estancia de noviembre');
  PERFORM hkt.ok('R2 la fecha es el día de hoy en la zona de la empresa',
    r.fecha = (now() AT TIME ZONE 'America/Guatemala')::date);
  PERFORM hkt.ok('R3 totales: 3 artículos · 1 bueno · 1 regular · 1 dañado · 0 faltantes · 2 por reemplazar · 2 cambios',
    (r.articulos, r.buenos, r.regulares, r.danados, r.faltantes, r.por_reemplazar, r.cambios) = (3, 1, 1, 1, 0, 2, 2));
  PERFORM hkt.ok('R4 el historial copia nombre, ambiente, cantidad, estado ANTERIOR y nuevo, reemplazo y nota',
    (SELECT (nombre, ambiente, cantidad, estado_anterior, estado, requiere_reemplazo, nota) = ('Cafetera', 'Cocina', 1, 'bueno', 'danado', true, 'No calienta')
       FROM public.rentas_inventario_revision_items WHERE revision_id = v_rev AND articulo_id = hkt.ar(2))
    AND (SELECT (cantidad, estado_anterior, estado, requiere_reemplazo, nota IS NULL) = (2, 'regular', 'regular', true, true)
           FROM public.rentas_inventario_revision_items WHERE revision_id = v_rev AND articulo_id = hkt.ar(3)));
  PERFORM hkt.ok('R5 el inventario queda como lo dejó la revisión: estado, reemplazo, nota y fecha',
    ((hkt.art(2)).estado, (hkt.art(2)).requiere_reemplazo, (hkt.art(2)).nota_revision, (hkt.art(2)).fecha_revision) = ('danado', true, 'No calienta', r.fecha)
    AND ((hkt.art(1)).estado, (hkt.art(1)).requiere_reemplazo, (hkt.art(1)).fecha_revision) = ('bueno', false, r.fecha)
    AND (hkt.art(3)).requiere_reemplazo);
  PERFORM hkt.ok('R6 lo que NO se revisó no se toca: la alfombra sigue sin fecha de revisión',
    (hkt.art(4)).fecha_revision IS NULL AND (hkt.art(4)).estado = 'bueno'
    AND NOT EXISTS (SELECT 1 FROM public.rentas_inventario_revision_items WHERE articulo_id = hkt.ar(4)));

  -- Segunda revisión: la cafetera ya se repuso.
  PERFORM hkt.como(hkt.uid(12));
  v_rev := public.rentas_inventario_registrar_revision(hkt.pr(1), NULL, jsonb_build_array(hkt.it(2, 'bueno', false, NULL)));
  PERFORM hkt.root();
  PERFORM hkt.ok('R7 una revisión posterior limpia la marca de reemplazo y la nota, y recuerda cómo estaba',
    ((hkt.art(2)).estado, (hkt.art(2)).requiere_reemplazo, (hkt.art(2)).nota_revision IS NULL) = ('bueno', false, true)
    AND (SELECT (estado_anterior, estado) = ('danado', 'bueno') FROM public.rentas_inventario_revision_items WHERE revision_id = v_rev)
    AND (SELECT (cambios, realizada_por_nombre) = (1, 'Admin A exento') FROM public.rentas_inventario_revisiones WHERE id = v_rev)
    AND (SELECT count(*) = 2 FROM public.rentas_inventario_revision_items WHERE articulo_id = hkt.ar(2)));
END $$;

-- ── P · quién puede registrar ───────────────────────────────────────────────
DO $$
DECLARE
  antes integer := hkt.n_revisiones();
  uno jsonb := jsonb_build_array(hkt.it(5, 'regular'));
BEGIN
  PERFORM hkt.como(hkt.uid(13));
  PERFORM hkt.ok('P1 la inventarista (ver/crear/editar inventario, asignada a PA1) registra en una propiedad de PA1',
    hkt.estado_de(hkt.rev_sql(hkt.pr(2), uno)) = 'SIN_ERROR');
  PERFORM hkt.ok('P2 …y en una independiente (sin proyecto), pero NO en una de PA2: ese proyecto no lo alcanza',
    hkt.estado_de(hkt.rev_sql(hkt.pr(1), jsonb_build_array(hkt.it(1, 'regular')))) = 'SIN_ERROR'
    AND hkt.estado_de(hkt.rev_sql(hkt.pr(4), jsonb_build_array(hkt.it(7, 'regular')))) = '42501');
  PERFORM hkt.como(hkt.uid(6));
  PERFORM hkt.ok('P3 quien sólo puede VER el inventario no registra revisiones',
    hkt.estado_de(hkt.rev_sql(hkt.pr(2), uno)) = '42501'
    AND hkt.mensaje_de(hkt.rev_sql(hkt.pr(2), uno)) LIKE 'RENTAS_REVISION_SIN_PERMISO%');
  PERFORM hkt.como(hkt.uid(5));
  PERFORM hkt.ok('P4 sin ningún permiso de Rentas, tampoco', hkt.estado_de(hkt.rev_sql(hkt.pr(2), uno)) = '42501');
  PERFORM hkt.como(hkt.uid(7));
  PERFORM hkt.ok('P5 el administrador de OTRA empresa no registra en una propiedad ajena',
    hkt.estado_de(hkt.rev_sql(hkt.pr(2), uno)) = '42501');
  PERFORM hkt.como(hkt.uid(14));
  PERFORM hkt.ok('P6 la plataforma lee, pero no registra revisiones de una empresa',
    hkt.estado_de(hkt.rev_sql(hkt.pr(2), uno)) = '42501');
  PERFORM hkt.como_anon();
  PERFORM hkt.ok('P7 anon no puede ni llamar a la función', hkt.estado_de(hkt.rev_sql(hkt.pr(2), uno)) = '42501');
  PERFORM hkt.root();
  PERFORM hkt.ok('P8 ningún intento rechazado dejó revisión ni tocó el inventario',
    hkt.n_revisiones() = antes AND (hkt.art(5)).estado = 'bueno' AND (hkt.art(5)).fecha_revision IS NULL);

  UPDATE public.companies SET servicio_rentas = false WHERE id = hkt.ca();
  PERFORM hkt.como(hkt.uid(1));
  PERFORM hkt.ok('P9 con el servicio de Rentas apagado ni la dueña registra',
    hkt.estado_de(hkt.rev_sql(hkt.pr(2), uno)) = '42501');
  PERFORM hkt.root();
  UPDATE public.companies SET servicio_rentas = true WHERE id = hkt.ca();
END $$;

-- ── V · validaciones ────────────────────────────────────────────────────────
DO $$
BEGIN
  PERFORM hkt.como(hkt.uid(1));
  PERFORM hkt.ok('V1 un artículo de OTRA propiedad de la misma empresa se rechaza',
    hkt.mensaje_de(hkt.rev_sql(hkt.pr(2), jsonb_build_array(hkt.it(5, 'bueno'), hkt.it(1, 'faltante')))) LIKE 'RENTAS_REVISION_ARTICULO_AJENO%');
  PERFORM hkt.ok('V2 un artículo de OTRA empresa se rechaza',
    hkt.mensaje_de(hkt.rev_sql(hkt.pr(2), jsonb_build_array(hkt.it(9, 'faltante')))) LIKE 'RENTAS_REVISION_ARTICULO_AJENO%');
  PERFORM hkt.ok('V3 un artículo repetido se rechaza',
    hkt.mensaje_de(hkt.rev_sql(hkt.pr(2), jsonb_build_array(hkt.it(5, 'bueno'), hkt.it(5, 'danado')))) LIKE 'RENTAS_REVISION_REPETIDO%');
  PERFORM hkt.ok('V4 un estado desconocido, un id que no es uuid o un «reemplazo» que no es booleano se rechazan',
    hkt.mensaje_de(hkt.rev_sql(hkt.pr(2), jsonb_build_array(hkt.it(5, 'perfecto')))) LIKE 'RENTAS_REVISION_INVALIDA%'
    AND hkt.mensaje_de(hkt.rev_sql(hkt.pr(2), '[{"articulo_id":"abc","estado":"bueno"}]')) LIKE 'RENTAS_REVISION_INVALIDA%'
    AND hkt.mensaje_de(hkt.rev_sql(hkt.pr(2), jsonb_build_array(hkt.it(5, 'bueno') || '{"requiere_reemplazo":"si"}'))) LIKE 'RENTAS_REVISION_INVALIDA%'
    AND hkt.mensaje_de(hkt.rev_sql(hkt.pr(2), '["x"]')) LIKE 'RENTAS_REVISION_INVALIDA%');
  PERFORM hkt.ok('V5 una revisión sin artículos, o que no es una lista, se rechaza',
    hkt.mensaje_de(hkt.rev_sql(hkt.pr(2), '[]')) LIKE 'RENTAS_REVISION_VACIA%'
    AND hkt.mensaje_de(hkt.rev_sql(hkt.pr(2), '{}')) LIKE 'RENTAS_REVISION_VACIA%'
    AND hkt.mensaje_de('SELECT public.rentas_inventario_registrar_revision(' || quote_literal(hkt.pr(2)) || ', NULL, NULL)') LIKE 'RENTAS_REVISION_VACIA%');
  PERFORM hkt.root();
  PERFORM hkt.ok('V6 nada de lo rechazado cambió el inventario (la revisión es todo o nada)',
    (hkt.art(5)).estado = 'bueno' AND (hkt.art(1)).estado = 'bueno' AND (hkt.art(9)).estado = 'bueno');
END $$;

-- ── L · quién lee el historial; nadie lo escribe por la API ─────────────────
DO $$
DECLARE
  v_rev uuid; n integer;
BEGIN
  -- Hasta aquí: 2 revisiones de Casa Lago (independiente). Se suman una de PA2 y una de PA1.
  PERFORM hkt.como(hkt.uid(4));
  PERFORM public.rentas_inventario_registrar_revision(hkt.pr(4), NULL, jsonb_build_array(hkt.it(7, 'regular')));
  PERFORM hkt.como(hkt.uid(13));
  v_rev := public.rentas_inventario_registrar_revision(hkt.pr(2), NULL, jsonb_build_array(hkt.it(5, 'bueno'), hkt.it(6, 'faltante', true, 'No está')));
  SELECT count(*) INTO n FROM public.rentas_inventario_revisiones;
  PERFORM hkt.ok('L1 la inventarista ve la de su proyecto y las de la propiedad independiente, NO la de PA2',
    n = 3 AND NOT EXISTS (SELECT 1 FROM public.rentas_inventario_revisiones WHERE propiedad_id = hkt.pr(4))
    AND NOT EXISTS (SELECT 1 FROM public.rentas_inventario_revision_items WHERE propiedad_id = hkt.pr(4)));
  PERFORM hkt.ok('L2 no puede corregir ni borrar una revisión, ni fabricar una por la API',
    hkt.estado_de(format('UPDATE public.rentas_inventario_revisiones SET realizada_por_nombre = %L WHERE id = %L', 'Otra persona', v_rev)) = '42501'
    AND hkt.estado_de(format('DELETE FROM public.rentas_inventario_revisiones WHERE id = %L', v_rev)) = '42501'
    AND hkt.estado_de(format('UPDATE public.rentas_inventario_revision_items SET estado = %L WHERE revision_id = %L', 'bueno', v_rev)) = '42501'
    AND hkt.estado_de(format('INSERT INTO public.rentas_inventario_revisiones (company_id, propiedad_id, fecha, realizada_por_nombre) VALUES (%L, %L, current_date, %L)',
                             hkt.ca(), hkt.pr(2), 'Fantasma')) = '42501');
  PERFORM hkt.como(hkt.uid(6));
  PERFORM hkt.ok('L3 quien sólo ve el inventario SÍ lee el historial que alcanza (PA1 e independiente)',
    (SELECT count(*) = 3 FROM public.rentas_inventario_revisiones)
    AND (SELECT count(*) = 2 FROM public.rentas_inventario_revision_items WHERE propiedad_id = hkt.pr(2)));
  PERFORM hkt.como(hkt.uid(4));
  PERFORM hkt.ok('L4 el operador de PA2 ve la de PA2 y las independientes, NO la de PA1',
    (SELECT count(*) = 3 FROM public.rentas_inventario_revisiones)
    AND NOT EXISTS (SELECT 1 FROM public.rentas_inventario_revisiones WHERE propiedad_id = hkt.pr(2))
    AND NOT EXISTS (SELECT 1 FROM public.rentas_inventario_revision_items WHERE propiedad_id = hkt.pr(2)));
  PERFORM hkt.como(hkt.uid(5));
  PERFORM hkt.ok('L5 sin permiso de inventario no se lee nada',
    (SELECT count(*) = 0 FROM public.rentas_inventario_revisiones) AND (SELECT count(*) = 0 FROM public.rentas_inventario_revision_items));
  PERFORM hkt.como(hkt.uid(7));
  PERFORM hkt.ok('L6 otra empresa no ve nada',
    (SELECT count(*) = 0 FROM public.rentas_inventario_revisiones) AND (SELECT count(*) = 0 FROM public.rentas_inventario_revision_items));
  PERFORM hkt.como(hkt.uid(1));
  PERFORM hkt.ok('L7 la dueña ve las cuatro revisiones de su empresa',
    (SELECT count(*) = 4 FROM public.rentas_inventario_revisiones));
  PERFORM hkt.como(hkt.uid(14));
  PERFORM hkt.ok('L8 la plataforma las ve todas',
    (SELECT count(*) = 4 FROM public.rentas_inventario_revisiones));
  PERFORM hkt.como_anon();
  PERFORM hkt.ok('L9 anon no lee el historial',
    hkt.estado_de('SELECT 1 FROM public.rentas_inventario_revisiones') = '42501'
    AND hkt.estado_de('SELECT 1 FROM public.rentas_inventario_revision_items') = '42501');
  PERFORM hkt.root();
END $$;

-- ── H · el acta sobrevive al artículo; la propiedad se lleva su historial ───
DO $$
DECLARE
  v_rev uuid;
BEGIN
  PERFORM hkt.como(hkt.uid(7));
  v_rev := public.rentas_inventario_registrar_revision(hkt.pr(9), NULL, jsonb_build_array(hkt.it(9, 'regular')));
  PERFORM hkt.root();
  PERFORM hkt.ok('H1 una zona horaria mal escrita en la empresa no impide registrar (cae a Guatemala)',
    (SELECT fecha = (now() AT TIME ZONE 'America/Guatemala')::date FROM public.rentas_inventario_revisiones WHERE id = v_rev));

  PERFORM hkt.como(hkt.uid(1));
  DELETE FROM public.rentas_inventario WHERE id = hkt.ar(6);
  PERFORM hkt.root();
  PERFORM hkt.ok('H2 al eliminar un artículo su línea del acta se conserva, con el nombre y sin enlace',
    (SELECT (nombre, estado, nota, articulo_id IS NULL) = ('Televisor', 'faltante', 'No está', true)
       FROM public.rentas_inventario_revision_items WHERE nombre = 'Televisor'));

  DELETE FROM public.rentas_propiedades WHERE id = hkt.pr(9);
  PERFORM hkt.ok('H3 al eliminar la propiedad se van sus revisiones y las líneas de esas revisiones',
    NOT EXISTS (SELECT 1 FROM public.rentas_inventario_revisiones WHERE propiedad_id = hkt.pr(9))
    AND NOT EXISTS (SELECT 1 FROM public.rentas_inventario_revision_items WHERE propiedad_id = hkt.pr(9)));
END $$;

-- ── D · periodicidad de revisión ────────────────────────────────────────────
DO $$
BEGIN
  PERFORM hkt.como(hkt.uid(1));
  PERFORM hkt.ok('D1 la dueña programa la revisión cada 90 días',
    hkt.afectadas(format('UPDATE public.rentas_propiedades SET inventario_revision_dias = 90 WHERE id = %L', hkt.pr(1))) = 1);
  PERFORM hkt.ok('D2 0, negativos o más de dos años se rechazan; NULL la deja sin programar',
    hkt.estado_de(format('UPDATE public.rentas_propiedades SET inventario_revision_dias = 0 WHERE id = %L', hkt.pr(1))) = '23514'
    AND hkt.estado_de(format('UPDATE public.rentas_propiedades SET inventario_revision_dias = 731 WHERE id = %L', hkt.pr(1))) = '23514'
    AND hkt.estado_de(format('UPDATE public.rentas_propiedades SET inventario_revision_dias = NULL WHERE id = %L', hkt.pr(1))) = 'SIN_ERROR');
  PERFORM hkt.como(hkt.uid(13));
  PERFORM hkt.ok('D3 la inventarista (sin permiso de editar propiedades) no cambia la periodicidad',
    hkt.afectadas(format('UPDATE public.rentas_propiedades SET inventario_revision_dias = 30 WHERE id = %L', hkt.pr(2))) = 0);
  PERFORM hkt.ok('D4 …pero sí marca a mano un artículo para reemplazo, con la política de siempre',
    hkt.afectadas(format('UPDATE public.rentas_inventario SET requiere_reemplazo = true, nota_revision = %L WHERE id = %L', 'Colchón vencido', hkt.ar(5))) = 1);
  PERFORM hkt.root();
END $$;
