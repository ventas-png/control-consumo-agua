-- Invariantes de 20261231000900_rentas_cancelacion, sobre el estado que deja assert.sql.
\set ON_ERROR_STOP on
\i ../housekeeping_evidencias/lib.sql
DO $$
DECLARE v_id uuid; v_sql text;
BEGIN
  PERFORM hkt.como(hkt.uid(1));
  SELECT id INTO v_id FROM public.rentas_liquidaciones ORDER BY created_at, id LIMIT 1;
  PERFORM hkt.ok('X1 hay una ficha con la que probar y nace sin datos de cancelación',
    v_id IS NOT NULL AND (SELECT bool_and(cancelacion_tipo IS NULL AND cancelacion_ingreso IS NULL AND cancelacion_devuelto IS NULL)
                            FROM public.rentas_liquidaciones));
  v_sql := 'UPDATE public.rentas_liquidaciones SET cancelacion_tipo = %L, cancelacion_ingreso = %s, cancelacion_devuelto = %s WHERE id = ' || quote_literal(v_id);
  PERFORM hkt.ok('X2 los tres resultados válidos se guardan',
    hkt.estado_de(format(v_sql, 'penalizacion', '45.50', 'NULL')) = 'SIN_ERROR'
    AND hkt.estado_de(format(v_sql, 'reembolso_parcial', '30', '70')) = 'SIN_ERROR'
    AND hkt.estado_de(format(v_sql, 'reembolso_total', '0', 'NULL')) = 'SIN_ERROR'
    AND hkt.estado_de(format(v_sql, NULL, 'NULL', 'NULL')) = 'SIN_ERROR');
  PERFORM hkt.ok('X3 un reembolso total no puede dejar ingreso; uno parcial exige lo devuelto',
    hkt.estado_de(format(v_sql, 'reembolso_total', '10', 'NULL')) = '23514'
    AND hkt.estado_de(format(v_sql, 'reembolso_parcial', '30', 'NULL')) = '23514'
    AND hkt.estado_de(format(v_sql, 'reembolso_parcial', '30', '0')) = '23514');
  PERFORM hkt.ok('X4 montos negativos, tipo desconocido o datos sueltos sin tipo → 23514',
    hkt.estado_de(format(v_sql, 'penalizacion', '-1', 'NULL')) = '23514'
    AND hkt.estado_de(format(v_sql, 'penalizacion', 'NULL', 'NULL')) = '23514'
    AND hkt.estado_de(format(v_sql, 'otro', '5', 'NULL')) = '23514'
    AND hkt.estado_de(format(v_sql, NULL, '5', 'NULL')) = '23514'
    AND hkt.estado_de(format(v_sql, 'penalizacion', '5', '3')) = '23514');
  UPDATE public.rentas_liquidaciones SET cancelacion_tipo = 'penalizacion', cancelacion_ingreso = 45.5 WHERE id = v_id;
  PERFORM hkt.ok('X5 la ficha guarda lo que queda a favor',
    (SELECT cancelacion_tipo = 'penalizacion' AND cancelacion_ingreso = 45.50 FROM public.rentas_liquidaciones WHERE id = v_id));
END $$;
