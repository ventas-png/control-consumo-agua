-- ════════════════════════════════════════════════════════════════════════════
-- Manejo de Rentas · horario de entrada y salida de cada propiedad.
--
-- POR QUÉ. Cada propiedad tiene su hora de check-in y de check-out. Al
-- registrar una reserva nueva el formulario las preselecciona como hora
-- estimada de llegada y de salida, en vez de dejarlas vacías.
--
-- QUÉ AGREGA a `rentas_propiedades`: `hora_check_in` y `hora_check_out`
-- (time, NULL = sin horario definido). Las policies de la tabla ya cubren las
-- columnas nuevas.
--
-- LO QUE **NO** HACE: no cambia ninguna reserva existente ni la pestaña STR.
--
-- Idempotente: se puede aplicar dos veces.
--
-- REVERSA: ALTER TABLE public.rentas_propiedades
--   DROP COLUMN IF EXISTS hora_check_in, DROP COLUMN IF EXISTS hora_check_out;
-- ════════════════════════════════════════════════════════════════════════════

ALTER TABLE public.rentas_propiedades
  ADD COLUMN IF NOT EXISTS hora_check_in  time,
  ADD COLUMN IF NOT EXISTS hora_check_out time;

COMMENT ON COLUMN public.rentas_propiedades.hora_check_in IS
  'Hora de entrada (check-in) de la propiedad. Se preselecciona como hora estimada de llegada en una reserva nueva.';
COMMENT ON COLUMN public.rentas_propiedades.hora_check_out IS
  'Hora de salida (check-out) de la propiedad. Se preselecciona como hora estimada de salida en una reserva nueva.';
