-- Invariantes de 20261231000800_str_importar_pais: la carga masiva de STR trae el país del
-- huésped (código ISO alfa-2), rechaza lo que no lo es y lo escribe al aplicar.
\set ON_ERROR_STOP on
\i ../housekeeping_evidencias/lib.sql

CREATE OR REPLACE FUNCTION hkt.pais_de(p_cod text) RETURNS text LANGUAGE sql SECURITY DEFINER AS
  $$ SELECT huesped_pais FROM public.reservas_str WHERE codigo_confirmacion = p_cod $$;
CREATE OR REPLACE FUNCTION hkt.fila_pais(p_vista jsonb, p_n int) RETURNS jsonb LANGUAGE sql IMMUTABLE AS
  $$ SELECT f FROM jsonb_array_elements(p_vista->'filas') f WHERE (f->>'fila')::int = p_n $$;
GRANT EXECUTE ON ALL FUNCTIONS IN SCHEMA hkt TO anon, authenticated, service_role;

DO $$
DECLARE v jsonb; r jsonb;
BEGIN
  PERFORM hkt.como(hkt.uid(3));
  v := public.str_reservas_importar_previsualizar(hkt.pa1(), $j$[
    {"unidad":"Apto 2B","huesped_nombre":"País Uno","fecha_entrada":"2027-03-01","fecha_salida":"2027-03-03","codigo_confirmacion":"PA-1","huesped_pais":" gt "},
    {"unidad":"Apto 2B","huesped_nombre":"País Dos","fecha_entrada":"2027-03-05","fecha_salida":"2027-03-07","codigo_confirmacion":"PA-2","huesped_pais":"Guatemala"},
    {"unidad":"Apto 2B","huesped_nombre":"País Tres","fecha_entrada":"2027-03-09","fecha_salida":"2027-03-11","codigo_confirmacion":"PA-3","huesped_pais":"USA"},
    {"unidad":"Apto 2B","huesped_nombre":"País Cuatro","fecha_entrada":"2027-03-13","fecha_salida":"2027-03-15","codigo_confirmacion":"PA-4","huesped_pais":""}
  ]$j$::jsonb, 'pais.csv');
  PERFORM hkt.ok('P1 la columna huesped_pais se admite y el código se normaliza a mayúsculas',
    hkt.fila_pais(v, 1)->'datos'->>'huesped_pais' = 'GT' AND jsonb_array_length(hkt.fila_pais(v, 1)->'errores') = 0);
  PERFORM hkt.ok('P2 un nombre o un código de tres letras es error de la fila, en el campo huesped_pais',
    hkt.fila_pais(v, 2)->'datos' = 'null'::jsonb AND hkt.fila_pais(v, 2)->'errores'->0->>'campo' = 'huesped_pais'
    AND hkt.fila_pais(v, 2)->'errores'->0->>'mensaje' LIKE 'País «Guatemala» no reconocido%'
    AND hkt.fila_pais(v, 3)->'errores'->0->>'campo' = 'huesped_pais');
  PERFORM hkt.ok('P3 vacío = sin país, sin error',
    hkt.fila_pais(v, 4)->'datos'->'huesped_pais' = 'null'::jsonb AND jsonb_array_length(hkt.fila_pais(v, 4)->'errores') = 0);
  PERFORM hkt.ok('P4 con filas de país inválido el lote no se aplica (todo o nada)',
    hkt.estado_de(format('SELECT public.str_reservas_importar_aplicar(%L)', v->>'lote_id')) = '23514' AND hkt.pais_de('PA-1') IS NULL);

  v := public.str_reservas_importar_previsualizar(hkt.pa1(), $j$[
    {"unidad":"Apto 2B","huesped_nombre":"País Uno","fecha_entrada":"2027-03-01","fecha_salida":"2027-03-03","codigo_confirmacion":"PA-1","huesped_pais":"gt"},
    {"unidad":"Apto 2B","huesped_nombre":"País Cuatro","fecha_entrada":"2027-03-13","fecha_salida":"2027-03-15","codigo_confirmacion":"PA-4"}
  ]$j$::jsonb, 'pais-limpio.csv');
  r := public.str_reservas_importar_aplicar((v->>'lote_id')::uuid);
  PERFORM hkt.ok('P5 aplicar escribe el país en reservas_str; sin la columna queda vacío',
    (r->>'reservas_creadas')::int = 2 AND hkt.pais_de('PA-1') = 'GT' AND hkt.pais_de('PA-4') IS NULL);
END $$;
