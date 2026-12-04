-- Invariantes de 20261231002600_rentas_gastos_comision, sobre el estado que deja assert.sql
-- (que al final borra la propiedad pr(1): se usa pr(2), del alcance de Finanzas).
\set ON_ERROR_STOP on
\i ../housekeeping_evidencias/lib.sql
DO $$
DECLARE v_e text;
BEGIN
  PERFORM hkt.como(hkt.uid(13));
  v_e := hkt.estado_de(format('INSERT INTO public.rentas_gastos (company_id, propiedad_id, fecha, categoria, descripcion, monto) VALUES (%L, %L, %L, %L, %L, 79.24)',
    hkt.ca(), hkt.pr(2), '2026-02-28', 'comision', 'Comisión de administración (5%)'));
  IF v_e <> 'SIN_ERROR' THEN
    v_e := v_e || ': ' || hkt.mensaje_de(format('INSERT INTO public.rentas_gastos (company_id, propiedad_id, fecha, categoria, descripcion, monto) VALUES (%L, %L, %L, %L, %L, 79.24)',
      hkt.ca(), hkt.pr(2), '2026-02-28', 'comision', 'Comisión de administración (5%)'));
  END IF;
  PERFORM hkt.ok(format('K1 Finanzas registra la comisión de administración como gasto, categoría comision (%s)', v_e), v_e = 'SIN_ERROR');
  PERFORM hkt.ok('K2 una categoría fuera de catálogo se sigue rechazando → 23514',
    hkt.estado_de(format('INSERT INTO public.rentas_gastos (company_id, propiedad_id, fecha, categoria, descripcion, monto) VALUES (%L, %L, %L, %L, %L, 5)',
      hkt.ca(), hkt.pr(2), '2026-02-28', 'viaje', 'x')) = '23514');
  PERFORM hkt.ok('K3 las categorías de antes siguen valiendo',
    hkt.estado_de(format('INSERT INTO public.rentas_gastos (company_id, propiedad_id, fecha, categoria, descripcion, monto) VALUES (%L, %L, %L, %L, %L, 5)',
      hkt.ca(), hkt.pr(2), '2026-02-28', 'limpieza', 'x')) = 'SIN_ERROR'
    AND hkt.estado_de(format('INSERT INTO public.rentas_gastos (company_id, propiedad_id, fecha, categoria, descripcion, monto) VALUES (%L, %L, %L, %L, %L, 5)',
      hkt.ca(), hkt.pr(2), '2026-02-28', 'otro', 'x')) = 'SIN_ERROR');
  PERFORM hkt.ok('K4 la RLS de gastos no cambia: una propiedad fuera de su alcance → 42501',
    hkt.estado_de(format('INSERT INTO public.rentas_gastos (company_id, propiedad_id, fecha, categoria, descripcion, monto) VALUES (%L, %L, %L, %L, %L, 5)',
      hkt.ca(), hkt.pr(4), '2026-02-28', 'comision', 'x')) = '42501');
  PERFORM hkt.root();
END $$;
