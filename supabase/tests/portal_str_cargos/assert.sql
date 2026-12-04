-- ════════════════════════════════════════════════════════════════════════════
-- Invariantes de 20261231002600_portal_str_estado_cargos, como cada persona.
--   G · los cargos del estado mensual: sólo los cobrados en el mes y de la unidad,
--       con lo reconocido y su reserva, sin datos internos
--   H · las compuertas de 20261231001900 siguen en pie
-- Personas: ver ../portal_accesos_str/datos.sql (20 P, 21 F con str, 22 G sin str, 25 Q).
-- ════════════════════════════════════════════════════════════════════════════
\set ON_ERROR_STOP on
\i ../housekeeping_evidencias/lib.sql

SELECT hkt.como(hkt.uid(20));
DO $$
DECLARE
  v jsonb := public.portal_str_estado_mes(hkt.un(1), '2026-11');
  v_desc text[] := ARRAY(SELECT x ->> 'descripcion' FROM jsonb_array_elements(v -> 'cargos') x);
  v_rec jsonb := (SELECT x FROM jsonb_array_elements(v -> 'cargos') x WHERE x ->> 'descripcion' = 'REC-NOV');
  v_rr  jsonb := (SELECT x FROM jsonb_array_elements(v -> 'cargos') x WHERE x ->> 'descripcion' = 'RR-NOV');
  v_adi jsonb := (SELECT x FROM jsonb_array_elements(v -> 'cargos') x WHERE x ->> 'descripcion' = 'ADI-NOV');
BEGIN
  PERFORM hkt.ok('G1 los cargos cobrados en noviembre, en orden de cobro: ni otro mes, ni pendientes, ni de otra propiedad',
    v_desc = ARRAY['RR-NOV', 'ADI-NOV', 'REC-NOV']);
  PERFORM hkt.ok('G2 el reclamo trae lo reclamado, lo reconocido, la justificación y lo cobrado',
    (v_rec ->> 'monto')::numeric = 100 AND (v_rec ->> 'monto_reconocido')::numeric = 60
    AND v_rec ->> 'justificacion' = 'La plataforma pagó el 60 %'
    AND (v_rec ->> 'monto_cobrado')::numeric = 60 AND v_rec ->> 'cobrado_en' = '2026-11-28'
    AND v_rec ->> 'tipo' = 'reclamo' AND (v_rec ->> 'comisionable')::boolean = false);
  PERFORM hkt.ok('G3 la reserva del condominio va con huésped, código y fechas',
    v_adi -> 'reserva' ->> 'codigo_confirmacion' = 'HM-021'
    AND v_adi -> 'reserva' ->> 'fecha_entrada' = '2026-11-20'
    AND v_adi ->> 'reserva_str_id' = hkt.rs(21)::text);
  PERFORM hkt.ok('G4 la reserva de Manejo de Rentas también',
    v_rr -> 'reserva' ->> 'huesped_nombre' = 'Huésped directo'
    AND v_rr -> 'reserva' ->> 'codigo_confirmacion' = 'RR-001'
    AND v_rr ->> 'reserva_id' = hkt.rr(1)::text);
  PERFORM hkt.ok('G5 sin referencia, notas, autor ni contacto del huésped',
    NOT EXISTS (SELECT 1 FROM jsonb_array_elements(v -> 'cargos') x
                 WHERE x ? 'referencia' OR x ? 'notas' OR x ? 'creado_por' OR x ? 'company_id'
                    OR x -> 'reserva' ? 'huesped_email' OR x -> 'reserva' ? 'huesped_telefono')
    AND v::text NOT LIKE '%REF-SECRETA%' AND v::text NOT LIKE '%nota interna del cargo%'
    AND v::text NOT LIKE '%directo@huesped.test%' AND v::text NOT LIKE '%secreto@huesped.test%');
  PERFORM hkt.ok('G6 el resto del estado no cambia',
    jsonb_array_length(v -> 'reservas') = 4 AND jsonb_array_length(v -> 'gastos') = 1
    AND jsonb_array_length(v -> 'contratos') = 1 AND jsonb_array_length(v -> 'liquidaciones') = 1);
  PERFORM hkt.ok('G7 en octubre, sólo el cobrado en octubre',
    ARRAY(SELECT x ->> 'descripcion' FROM jsonb_array_elements(public.portal_str_estado_mes(hkt.un(1), '2026-10') -> 'cargos') x)
      = ARRAY['ADI-OCT']);
END $$;

SELECT hkt.como(hkt.uid(21));
DO $$
BEGIN
  PERFORM hkt.ok('G8 el familiar con str ve los mismos cargos',
    jsonb_array_length(public.portal_str_estado_mes(hkt.un(1), '2026-11') -> 'cargos') = 3);
END $$;

SELECT hkt.como(hkt.uid(25));
DO $$
BEGIN
  PERFORM hkt.ok('G9 una unidad STR sin propiedad en Rentas: cargos vacío',
    public.portal_str_estado_mes(hkt.un(3), '2026-11') -> 'cargos' = '[]'::jsonb);
END $$;

-- ── H · las compuertas de antes ─────────────────────────────────────────────
DO $$
DECLARE
  v_sql text := format($q$SELECT public.portal_str_estado_mes(%L, '2026-11')$q$, hkt.un(1));
BEGIN
  PERFORM hkt.como(hkt.uid(22));
  PERFORM hkt.ok('H1 el familiar sin str → 42501', hkt.estado_de(v_sql) = '42501');
  PERFORM hkt.como(hkt.uid(25));
  PERFORM hkt.ok('H2 el propietario de otra unidad → 42501', hkt.estado_de(v_sql) = '42501');
  PERFORM hkt.como(hkt.uid(1));
  PERFORM hkt.ok('H3 el personal de la empresa no usa esta vía → 42501', hkt.estado_de(v_sql) = '42501');
  PERFORM hkt.como_anon();
  PERFORM hkt.ok('H4 anon no la ejecuta', hkt.estado_de(v_sql) = '42501');
  PERFORM hkt.como(hkt.uid(20));
  PERFORM hkt.ok('H5 un mes mal escrito → 22023',
    hkt.estado_de(format($q$SELECT public.portal_str_estado_mes(%L, '2026-13')$q$, hkt.un(1))) = '22023');
END $$;

SELECT hkt.root();
DO $$
BEGIN
  PERFORM hkt.ok('H6 authenticated la ejecuta; anon y PUBLIC no',
    has_function_privilege('authenticated', 'public.portal_str_estado_mes(uuid, text)', 'EXECUTE')
    AND NOT has_function_privilege('anon', 'public.portal_str_estado_mes(uuid, text)', 'EXECUTE')
    AND NOT EXISTS (SELECT 1 FROM pg_proc p, aclexplode(p.proacl) a
                     WHERE p.oid = 'public.portal_str_estado_mes(uuid, text)'::regprocedure AND a.grantee = 0));
  PERFORM hkt.ok('H7 sigue siendo SECURITY DEFINER con search_path vacío',
    (SELECT prosecdef AND proconfig = ARRAY['search_path=""'] FROM pg_proc
      WHERE oid = 'public.portal_str_estado_mes(uuid, text)'::regprocedure));
END $$;
