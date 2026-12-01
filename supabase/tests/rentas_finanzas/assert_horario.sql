-- Invariantes de 20261231001200_rentas_propiedades_horario, sobre el estado que deja assert.sql.
\set ON_ERROR_STOP on
\i ../housekeeping_evidencias/lib.sql
DO $$
DECLARE v_id uuid;
BEGIN
  PERFORM hkt.como(hkt.uid(1));
  PERFORM hkt.ok('H1 las propiedades existentes quedan sin horario',
    (SELECT bool_and(hora_check_in IS NULL AND hora_check_out IS NULL) FROM public.rentas_propiedades));
  SELECT id INTO v_id FROM public.rentas_propiedades WHERE company_id = hkt.ca() ORDER BY id LIMIT 1;
  UPDATE public.rentas_propiedades SET hora_check_in = '15:00', hora_check_out = '11:00' WHERE id = v_id;
  PERFORM hkt.ok('H2 quien edita propiedades guarda el horario de la suya',
    (SELECT hora_check_in = time '15:00' AND hora_check_out = time '11:00' FROM public.rentas_propiedades WHERE id = v_id));
  PERFORM hkt.ok('H3 una hora imposible se rechaza (22008 / 22007)',
    hkt.estado_de(format('UPDATE public.rentas_propiedades SET hora_check_in = %L WHERE id = %L', '25:00', v_id)) IN ('22008', '22007'));
END $$;
