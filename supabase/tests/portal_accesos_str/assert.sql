-- ════════════════════════════════════════════════════════════════════════════
-- Invariantes de 20261231001900_portal_accesos_por_miembro_y_str, como cada persona.
--   A · catálogo: el CHECK y la función dicen lo mismo; se normaliza y se rechaza lo raro
--   B · familia: el propietario elige qué ve cada familiar; sólo él la cambia o la lee
--   C · inquilino: lo que le corresponde, nunca el estado STR; su familia no ve más que él
--   D · estado STR: quién lo ve, qué mes, sin datos del huésped, sólo lo del propietario
--   E · funciones internas fuera de la API
--   F · cambiar el tipo de la fila suelta la selección
-- Personas: ver datos.sql (20 P, 21 F, 22 G, 23 T, 24 H, 25 Q, 26 X, 1 dueña de la empresa).
-- ════════════════════════════════════════════════════════════════════════════
\set ON_ERROR_STOP on
\i ../housekeeping_evidencias/lib.sql

CREATE OR REPLACE FUNCTION hkt.accesos_de(p_unidad uuid, p_cliente uuid) RETURNS text[] LANGUAGE sql SECURITY DEFINER AS
  $$ SELECT accesos FROM public.unidad_residentes WHERE unidad_id = p_unidad AND cliente_id = p_cliente $$;
CREATE OR REPLACE FUNCTION hkt.nucleo_de(p_unidad uuid, p_cliente uuid) RETURNS uuid LANGUAGE sql SECURITY DEFINER AS
  $$ SELECT nucleo_cliente_id FROM public.unidad_residentes WHERE unidad_id = p_unidad AND cliente_id = p_cliente $$;
CREATE OR REPLACE FUNCTION hkt.portal(p_unidad uuid) RETURNS jsonb LANGUAGE sql AS
  $$ SELECT x FROM public.portal_mis_unidades() x WHERE (x ->> 'id')::uuid = p_unidad $$;
CREATE OR REPLACE FUNCTION hkt.arr(p jsonb) RETURNS text[] LANGUAGE sql IMMUTABLE AS
  $$ SELECT CASE WHEN p IS NULL OR jsonb_typeof(p) = 'null' THEN NULL
                 ELSE ARRAY(SELECT jsonb_array_elements_text(p)) END $$;
GRANT EXECUTE ON ALL FUNCTIONS IN SCHEMA hkt TO anon, authenticated, service_role;

-- ── A · catálogo ────────────────────────────────────────────────────────────
DO $$
DECLARE
  v_def text := (SELECT pg_get_constraintdef(oid) FROM pg_constraint WHERE conname = 'unidad_residentes_accesos_check');
  v_cat text[] := public.portal_accesos_operativos() || ARRAY['str'];
  v_a text;
  v_todos boolean := true;
BEGIN
  FOREACH v_a IN ARRAY v_cat LOOP
    v_todos := v_todos AND v_def LIKE '%''' || v_a || '''%';
  END LOOP;
  PERFORM hkt.ok('A1 el CHECK acepta exactamente el catálogo de la función (+ str)',
    v_todos AND cardinality(v_cat) = 11
    AND (SELECT count(*) FROM regexp_matches(v_def, '''[a-z_]+''', 'g')) = 11);
  PERFORM hkt.ok('A2 normalizar: sin repetidos y en el orden del catálogo',
    public.portal_accesos_normalizar(ARRAY['str', 'tickets', 'reservas', 'tickets']) = ARRAY['reservas', 'tickets', 'str']);
  PERFORM hkt.ok('A3 normalizar: lo que no es del catálogo → 22023 PORTAL_ACCESO_DESCONOCIDO',
    hkt.estado_de($q$SELECT public.portal_accesos_normalizar(ARRAY['reservas', 'rentas'])$q$) = '22023'
    AND hkt.mensaje_de($q$SELECT public.portal_accesos_normalizar(ARRAY['asambleas'])$q$) LIKE 'PORTAL_ACCESO_DESCONOCIDO%');
  PERFORM hkt.ok('A4 una fila con un acceso fuera del catálogo → 23514',
    hkt.estado_de(format($q$UPDATE public.unidad_residentes SET accesos = ARRAY['transparencia'] WHERE unidad_id = %L$q$, hkt.un(1))) = '23514');
  PERFORM hkt.ok('A5 lo existente queda en NULL (lo de siempre)',
    (SELECT bool_and(accesos IS NULL) FROM public.unidad_residentes));
END $$;

-- ── B · familia ─────────────────────────────────────────────────────────────
SELECT hkt.como(hkt.uid(20));
DO $$
DECLARE v jsonb;
BEGIN
  v := public.portal_registrar_familiar(hkt.un(1), 'Familiar F', 'c21@prueba.test', 'DPI-21', '1980-01-02', NULL,
                                        ARRAY['str', 'tickets', 'reservas']);
  PERFORM hkt.ok('B1 la propietaria da acceso con su selección: se guarda ordenada, en SU núcleo',
    hkt.accesos_de(hkt.un(1), hkt.cl(21)) = ARRAY['reservas', 'tickets', 'str']
    AND hkt.nucleo_de(hkt.un(1), hkt.cl(21)) = hkt.cl(20)
    AND hkt.arr(v -> 'accesos') = ARRAY['reservas', 'tickets', 'str']);
  v := public.portal_registrar_familiar(hkt.un(1), 'Familiar G', 'c22@prueba.test', 'DPI-22', '1980-01-03', NULL, NULL::text[]);
  PERFORM hkt.ok('B2 sin selección (NULL) queda lo de siempre',
    hkt.accesos_de(hkt.un(1), hkt.cl(22)) IS NULL
    AND (SELECT activo FROM public.portal_accesos_de_unidad(hkt.un(1)) WHERE cliente_id = hkt.cl(22)));
  PERFORM hkt.ok('B3 la lista de la unidad trae lo que ve cada quien',
    (SELECT accesos FROM public.portal_accesos_de_unidad(hkt.un(1)) WHERE cliente_id = hkt.cl(21)) = ARRAY['reservas', 'tickets', 'str']);
  PERFORM hkt.ok('B4 un acceso fuera del catálogo no da de alta a nadie',
    hkt.estado_de(format($q$SELECT public.portal_registrar_familiar(%L, 'Otro', 'otro@prueba.test', 'DPI-99', '1990-01-01', NULL, ARRAY['asambleas'])$q$, hkt.un(1))) = '22023');
  PERFORM public.portal_actualizar_accesos(hkt.un(1), hkt.cl(22), ARRAY['visitantes', 'cuenta']);
  PERFORM hkt.ok('B5 la propietaria cambia lo que ve un familiar',
    hkt.accesos_de(hkt.un(1), hkt.cl(22)) = ARRAY['cuenta', 'visitantes']);
  PERFORM hkt.ok('B6 cambiar exige una lista (NULL → 22023); una vacía deja sólo «Mi unidad»',
    hkt.estado_de(format('SELECT public.portal_actualizar_accesos(%L, %L, NULL)', hkt.un(1), hkt.cl(22))) = '22023'
    AND hkt.estado_de(format($q$SELECT public.portal_actualizar_accesos(%L, %L, '{}')$q$, hkt.un(1), hkt.cl(22))) = 'SIN_ERROR');
  PERFORM hkt.ok('B7 un cliente no escribe la columna por la tabla (sin política de escritura)',
    hkt.afectadas(format($q$UPDATE public.unidad_residentes SET accesos = ARRAY['reservas'] WHERE unidad_id = %L$q$, hkt.un(1))) = 0);
  PERFORM hkt.ok('B8 para la propietaria: accesos NULL y estado STR en Apto 1A (propiedad de corto plazo en Rentas)',
    (hkt.portal(hkt.un(1)) -> 'accesos') = 'null'::jsonb
    AND (hkt.portal(hkt.un(1)) ->> 'servicio_str')::boolean
    AND (hkt.portal(hkt.un(1)) ->> 'rol') = 'propietario');
  PERFORM hkt.ok('B9 Apto 2B (sólo arrendamiento) no tiene estado STR',
    NOT (hkt.portal(hkt.un(2)) ->> 'servicio_str')::boolean);
END $$;

SELECT hkt.como(hkt.uid(21));
DO $$
BEGIN
  PERFORM hkt.ok('B10 el familiar F ve su selección y el estado STR',
    (hkt.portal(hkt.un(1)) ->> 'rol') = 'familiar'
    AND hkt.arr(hkt.portal(hkt.un(1)) -> 'accesos') = ARRAY['reservas', 'tickets', 'str']
    AND (hkt.portal(hkt.un(1)) ->> 'servicio_str')::boolean);
  PERFORM hkt.ok('B11 un familiar no cambia accesos (no es propietario)',
    hkt.mensaje_de(format($q$SELECT public.portal_actualizar_accesos(%L, %L, '{str}')$q$, hkt.un(1), hkt.cl(22))) LIKE 'No autorizado%');
  PERFORM hkt.ok('B12 un familiar no lee la lista de accesos de la unidad',
    (SELECT count(*) FROM public.portal_accesos_de_unidad(hkt.un(1))) = 0);
END $$;

SELECT hkt.como(hkt.uid(22));
DO $$
BEGIN
  PERFORM hkt.ok('B13 el familiar G (sin str) no tiene estado STR',
    NOT (hkt.portal(hkt.un(1)) ->> 'servicio_str')::boolean);
END $$;

SELECT hkt.como(hkt.uid(26));
DO $$
BEGIN
  PERFORM hkt.ok('B14 quien no es propietario no da acceso con selección',
    hkt.mensaje_de(format($q$SELECT public.portal_registrar_familiar(%L, 'Intruso', 'i@prueba.test', 'DPI-98', '1990-01-01', NULL, '{reservas}')$q$, hkt.un(1))) LIKE 'No autorizado%');
END $$;

-- ── C · inquilino ───────────────────────────────────────────────────────────
SELECT hkt.como(hkt.uid(20));
DO $$
DECLARE v jsonb;
BEGIN
  PERFORM hkt.ok('C1 al inquilino no se le da el estado STR → PORTAL_ACCESO_STR_SOLO_FAMILIA',
    hkt.mensaje_de(format($q$SELECT public.portal_registrar_inquilino(%L, 'Inquilino T', 'c23@prueba.test', 'DPI-23', '1980-01-04', NULL, '{reservas,str}')$q$, hkt.un(2))) LIKE 'PORTAL_ACCESO_STR_SOLO_FAMILIA%');
  v := public.portal_registrar_inquilino(hkt.un(2), 'Inquilino T', 'c23@prueba.test', 'DPI-23', '1980-01-04', NULL, ARRAY['tickets', 'reservas']);
  PERFORM hkt.ok('C2 el inquilino entra con lo que le corresponde',
    hkt.accesos_de(hkt.un(2), hkt.cl(23)) = ARRAY['reservas', 'tickets']);
  PERFORM hkt.ok('C3 la familia del inquilino no recibe lo que él no tiene → PORTAL_ACCESO_FUERA_DEL_INQUILINO',
    hkt.mensaje_de(format($q$SELECT public.portal_registrar_familiar(%L, 'Familiar H', 'c24@prueba.test', 'DPI-24', '1980-01-05', NULL, '{reservas,cuenta}')$q$, hkt.un(2))) LIKE 'PORTAL_ACCESO_FUERA_DEL_INQUILINO%');
  v := public.portal_registrar_familiar(hkt.un(2), 'Familiar H', 'c24@prueba.test', 'DPI-24', '1980-01-05', NULL, NULL::text[]);
  PERFORM hkt.ok('C4 sin selección, la familia del inquilino hereda lo del inquilino (no «lo de siempre»)',
    hkt.accesos_de(hkt.un(2), hkt.cl(24)) = ARRAY['reservas', 'tickets']
    AND hkt.nucleo_de(hkt.un(2), hkt.cl(24)) = hkt.cl(23));
  v := public.portal_actualizar_accesos(hkt.un(2), hkt.cl(23), ARRAY['tickets']);
  PERFORM hkt.ok('C5 al recortarle al inquilino se recorta a su núcleo',
    hkt.accesos_de(hkt.un(2), hkt.cl(23)) = ARRAY['tickets']
    AND hkt.accesos_de(hkt.un(2), hkt.cl(24)) = ARRAY['tickets']
    AND (v ->> 'familiares_ajustados')::int = 1);
  PERFORM hkt.ok('C6 cambiar al inquilino a algo con str → rechazado',
    hkt.mensaje_de(format($q$SELECT public.portal_actualizar_accesos(%L, %L, '{tickets,str}')$q$, hkt.un(2), hkt.cl(23))) LIKE 'PORTAL_ACCESO_STR_SOLO_FAMILIA%');
  PERFORM hkt.ok('C7 al familiar del inquilino no se le da más que al inquilino',
    hkt.mensaje_de(format($q$SELECT public.portal_actualizar_accesos(%L, %L, '{tickets,cuenta}')$q$, hkt.un(2), hkt.cl(24))) LIKE 'PORTAL_ACCESO_FUERA_DEL_INQUILINO%'
    AND hkt.estado_de(format($q$SELECT public.portal_actualizar_accesos(%L, %L, '{}')$q$, hkt.un(2), hkt.cl(24))) = 'SIN_ERROR');
END $$;

SELECT hkt.como(hkt.uid(23));
DO $$
BEGIN
  PERFORM hkt.ok('C8 el inquilino ve su selección y no tiene estado STR',
    (hkt.portal(hkt.un(2)) ->> 'rol') = 'arrendatario'
    AND hkt.arr(hkt.portal(hkt.un(2)) -> 'accesos') = ARRAY['tickets']
    AND NOT (hkt.portal(hkt.un(2)) ->> 'servicio_str')::boolean);
END $$;

-- ── D · estado mensual STR ──────────────────────────────────────────────────
SELECT hkt.como(hkt.uid(20));
DO $$
DECLARE
  v jsonb := public.portal_str_estado_mes(hkt.un(1), '2026-11');
  v_codigos text[] := ARRAY(SELECT x ->> 'codigo_confirmacion' FROM jsonb_array_elements(v -> 'reservas') x ORDER BY 1);
BEGIN
  PERFORM hkt.ok('D1 la propietaria recibe su unidad, su propiedad y la empresa',
    v -> 'unidad' ->> 'nombre' = 'Apto 1A' AND v -> 'propiedad' ->> 'id' = hkt.prop()::text
    AND v ->> 'empresa' = 'Empresa A' AND (v -> 'propiedad' ->> 'comision_pct')::numeric = 10);
  PERFORM hkt.ok('D2 las reservas del mes: las que entran (aun canceladas) y la que viene de octubre; no las de diciembre ni de otra unidad',
    v_codigos = ARRAY['HM-001', 'HM-020', 'HM-021', 'HM-022']);
  PERFORM hkt.ok('D3 sin teléfono, correo, notas ni fotos del huésped',
    NOT EXISTS (SELECT 1 FROM jsonb_array_elements(v -> 'reservas') x
                 WHERE x ? 'huesped_email' OR x ? 'huesped_telefono' OR x ? 'notas' OR x ? 'foto_url' OR x ? 'foto_documento_url')
    AND v::text NOT LIKE '%secreto@huesped.test%' AND v::text NOT LIKE '%5555-5555%');
  PERFORM hkt.ok('D4 el desglose sólo de las reservas que entran en el mes',
    jsonb_array_length(v -> 'liquidaciones') = 1
    AND v -> 'liquidaciones' -> 0 ->> 'reserva_str_id' = hkt.rs(1)::text);
  PERFORM hkt.ok('D5 los gastos: sólo los del propietario y del mes',
    jsonb_array_length(v -> 'gastos') = 1
    AND (v -> 'gastos' -> 0 ->> 'monto')::numeric = 50
    AND NOT (v -> 'gastos' -> 0 ? 'proveedor'));
  PERFORM hkt.ok('D6 los contratos: el de administración que cubre el mes (ni el terminado ni el cancelado)',
    jsonb_array_length(v -> 'contratos') = 1
    AND v -> 'contratos' -> 0 -> 'comision_tarifas' -> 0 ->> 'pct' = '15'
    AND NOT (v -> 'contratos' -> 0 ? 'inquilino_nombre'));
  PERFORM hkt.ok('D7 los conceptos de la empresa y el primer mes con reservas',
    jsonb_array_length(v -> 'conceptos') = 13 AND v ->> 'primer_mes' = '2026-10');
  PERFORM hkt.ok('D8 la propiedad sin teléfono del propietario',
    NOT (v -> 'propiedad' ? 'propietario_telefono'));
  PERFORM hkt.ok('D9 un mes mal escrito → 22023 STR_MES_INVALIDO',
    hkt.estado_de(format($q$SELECT public.portal_str_estado_mes(%L, '2026-13')$q$, hkt.un(1))) = '22023'
    AND hkt.mensaje_de(format($q$SELECT public.portal_str_estado_mes(%L, 'noviembre')$q$, hkt.un(1))) LIKE 'STR_MES_INVALIDO%');
  PERFORM hkt.ok('D10 Apto 2B (arrendamiento) → P0002 STR_NO_DISPONIBLE',
    hkt.estado_de(format($q$SELECT public.portal_str_estado_mes(%L, '2026-11')$q$, hkt.un(2))) = 'P0002');
END $$;

SELECT hkt.como(hkt.uid(21));
DO $$
BEGIN
  PERFORM hkt.ok('D11 el familiar al que se le dio str lo ve',
    jsonb_array_length(public.portal_str_estado_mes(hkt.un(1), '2026-11') -> 'reservas') = 4);
END $$;

DO $$
DECLARE
  v_n int;
  v_sql text := format($q$SELECT public.portal_str_estado_mes(%L, '2026-11')$q$, hkt.un(1));
BEGIN
  PERFORM hkt.como(hkt.uid(22));
  PERFORM hkt.ok('D12 el familiar sin str → 42501', hkt.estado_de(v_sql) = '42501');
  PERFORM hkt.como(hkt.uid(23));
  PERFORM hkt.ok('D13 el inquilino de otra unidad → 42501', hkt.estado_de(v_sql) = '42501');
  PERFORM hkt.como(hkt.uid(25));
  PERFORM hkt.ok('D14 el propietario de otra unidad → 42501', hkt.estado_de(v_sql) = '42501');
  PERFORM hkt.como(hkt.uid(26));
  PERFORM hkt.ok('D15 un cliente sin unidades → 42501', hkt.estado_de(v_sql) = '42501');
  PERFORM hkt.como(hkt.uid(1));
  PERFORM hkt.ok('D16 el personal de la empresa no usa esta vía → 42501', hkt.estado_de(v_sql) = '42501');
  PERFORM hkt.como_anon();
  PERFORM hkt.ok('D17 anon no la ejecuta', hkt.estado_de(v_sql) = '42501');
  PERFORM hkt.como(hkt.uid(25));
  PERFORM hkt.ok('D18 Casa 3 (STR aprobado, sin propiedad en Rentas): ocupación sin desglose',
    (SELECT (v -> 'propiedad') = 'null'::jsonb
            AND jsonb_array_length(v -> 'reservas') = 1
            AND (v -> 'reservas' -> 0 ->> 'monto_total')::numeric = 300
            AND jsonb_array_length(v -> 'liquidaciones') = 0
            AND jsonb_array_length(v -> 'gastos') = 0
       FROM (SELECT public.portal_str_estado_mes(hkt.un(3), '2026-11') AS v) t)
    AND (hkt.portal(hkt.un(3)) ->> 'servicio_str')::boolean);
END $$;

-- Rentas apagado en la empresa: la propiedad deja de contar (la solicitud no la había).
SELECT hkt.root();
UPDATE public.companies SET servicio_rentas = false WHERE id = hkt.ca();
SELECT hkt.como(hkt.uid(20));
DO $$
BEGIN
  PERFORM hkt.ok('D19 con Rentas apagado, Apto 1A ya no tiene estado STR para nadie',
    NOT (hkt.portal(hkt.un(1)) ->> 'servicio_str')::boolean
    AND hkt.estado_de(format($q$SELECT public.portal_str_estado_mes(%L, '2026-11')$q$, hkt.un(1))) = 'P0002');
END $$;
SELECT hkt.root();
UPDATE public.companies SET servicio_rentas = true WHERE id = hkt.ca();

-- La propietaria le quita el estado STR a F.
SELECT hkt.como(hkt.uid(20));
SELECT public.portal_actualizar_accesos(hkt.un(1), hkt.cl(21), ARRAY['reservas']);
SELECT hkt.como(hkt.uid(21));
DO $$
BEGIN
  PERFORM hkt.ok('D20 sin str, el familiar deja de verlo de inmediato',
    hkt.estado_de(format($q$SELECT public.portal_str_estado_mes(%L, '2026-11')$q$, hkt.un(1))) = '42501'
    AND NOT (hkt.portal(hkt.un(1)) ->> 'servicio_str')::boolean);
END $$;

-- ── E · funciones internas ──────────────────────────────────────────────────
SELECT hkt.root();
DO $$
BEGIN
  PERFORM hkt.ok('E1 las internas no se ejecutan por la API',
    NOT has_function_privilege('authenticated', 'public.portal_unidad_tiene_str(uuid)', 'EXECUTE')
    AND NOT has_function_privilege('authenticated', 'public.portal_accesos_normalizar(text[])', 'EXECUTE')
    AND NOT has_function_privilege('authenticated', 'public.portal_accesos_operativos()', 'EXECUTE')
    AND NOT has_function_privilege('anon', 'public.portal_unidad_tiene_str(uuid)', 'EXECUTE'));
  PERFORM hkt.ok('E2 las RPC del portal: authenticated sí, anon no',
    has_function_privilege('authenticated', 'public.portal_str_estado_mes(uuid, text)', 'EXECUTE')
    AND has_function_privilege('authenticated', 'public.portal_actualizar_accesos(uuid, uuid, text[])', 'EXECUTE')
    AND has_function_privilege('authenticated', 'public.portal_registrar_familiar(uuid, text, text, text, date, text, text[])', 'EXECUTE')
    AND NOT has_function_privilege('anon', 'public.portal_registrar_inquilino(uuid, text, text, text, date, text, text[])', 'EXECUTE')
    AND NOT has_function_privilege('anon', 'public.portal_str_estado_mes(uuid, text)', 'EXECUTE'));
  PERFORM hkt.ok('E3 las altas de 6 argumentos siguen ahí para el front publicado',
    to_regprocedure('public.portal_registrar_familiar(uuid, text, text, text, date, text)') IS NOT NULL
    AND to_regprocedure('public.portal_registrar_inquilino(uuid, text, text, text, date, text)') IS NOT NULL);
END $$;

-- ── F · cambiar el tipo suelta la selección ─────────────────────────────────
UPDATE public.unidad_residentes SET tipo = 'otro' WHERE unidad_id = hkt.un(1) AND cliente_id = hkt.cl(21);
UPDATE public.unidad_residentes SET tipo = 'otro', accesos = ARRAY['cuenta'] WHERE unidad_id = hkt.un(2) AND cliente_id = hkt.cl(24);
DO $$
BEGIN
  PERFORM hkt.ok('F1 al cambiar el tipo, la selección vuelve a NULL; si la misma sentencia pone una, se respeta',
    hkt.accesos_de(hkt.un(1), hkt.cl(21)) IS NULL
    AND hkt.accesos_de(hkt.un(2), hkt.cl(24)) = ARRAY['cuenta']);
END $$;
