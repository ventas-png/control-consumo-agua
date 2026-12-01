-- ════════════════════════════════════════════════════════════════════════════
-- Manejo de Rentas · qué pasó con el dinero de una reserva CANCELADA.
--
-- POR QUÉ. Al cancelar una reserva el operario debe registrar si al huésped se
-- le cobró una penalización (lo que queda a favor), si hubo una devolución
-- parcial (por cuánto) o una devolución total (no se acredita nada). Finanzas
-- lo reporta como «Ingresos por cancelación» y cuenta las cancelaciones.
--
-- QUÉ AGREGA a `rentas_liquidaciones` (la ficha de cobro de cada reserva, de
-- las dos fuentes: `rentas_reservas` y `reservas_str`):
--   · cancelacion_tipo      'penalizacion' | 'reembolso_parcial' | 'reembolso_total'
--   · cancelacion_ingreso   lo que queda a favor del anfitrión (≥ 0)
--   · cancelacion_devuelto  lo devuelto al huésped (sólo en reembolso parcial, > 0)
-- con un CHECK que exige que el trío sea coherente: todo NULL (no se registró),
-- reembolso total con ingreso 0, parcial con lo devuelto, penalización con lo
-- que queda a favor. La moneda es la de la ficha (`moneda`).
--
-- LO QUE **NO** HACE: no toca policies (las de la ficha ya exigen
-- rentas.reservas.create/edit), ni el estado de la reserva, ni `reservas_str`.
-- La aplicación borra estos datos si la reserva deja de estar cancelada;
-- Finanzas sólo los lee de reservas canceladas.
--
-- Idempotente: se puede aplicar dos veces.
--
-- REVERSA: ALTER TABLE public.rentas_liquidaciones
--   DROP CONSTRAINT IF EXISTS rentas_liquidaciones_cancelacion_check,
--   DROP COLUMN IF EXISTS cancelacion_tipo, DROP COLUMN IF EXISTS cancelacion_ingreso,
--   DROP COLUMN IF EXISTS cancelacion_devuelto;
-- ════════════════════════════════════════════════════════════════════════════

ALTER TABLE public.rentas_liquidaciones
  ADD COLUMN IF NOT EXISTS cancelacion_tipo     text,
  ADD COLUMN IF NOT EXISTS cancelacion_ingreso  numeric(12, 2),
  ADD COLUMN IF NOT EXISTS cancelacion_devuelto numeric(12, 2);

ALTER TABLE public.rentas_liquidaciones DROP CONSTRAINT IF EXISTS rentas_liquidaciones_cancelacion_check;
ALTER TABLE public.rentas_liquidaciones
  -- «IS TRUE» y los IS NOT NULL explícitos: un CHECK que da NULL se acepta, y así un
  -- reembolso parcial sin monto o una penalización sin lo que queda a favor pasarían.
  ADD CONSTRAINT rentas_liquidaciones_cancelacion_check CHECK ((
       (cancelacion_tipo IS NULL AND cancelacion_ingreso IS NULL AND cancelacion_devuelto IS NULL)
    OR (cancelacion_tipo = 'reembolso_total' AND cancelacion_ingreso IS NOT NULL AND cancelacion_ingreso = 0
        AND cancelacion_devuelto IS NULL)
    OR (cancelacion_tipo = 'reembolso_parcial' AND cancelacion_ingreso IS NOT NULL AND cancelacion_ingreso >= 0
        AND cancelacion_devuelto IS NOT NULL AND cancelacion_devuelto > 0)
    OR (cancelacion_tipo = 'penalizacion' AND cancelacion_ingreso IS NOT NULL AND cancelacion_ingreso >= 0
        AND cancelacion_devuelto IS NULL)
  ) IS TRUE);

COMMENT ON COLUMN public.rentas_liquidaciones.cancelacion_tipo IS
  'Si la reserva se canceló: penalizacion (se cobró algo al huésped), reembolso_parcial o reembolso_total. NULL = no registrado.';
COMMENT ON COLUMN public.rentas_liquidaciones.cancelacion_ingreso IS
  'Lo que queda a favor del anfitrión tras la cancelación (ingreso por cancelación), en la moneda de la ficha. 0 en un reembolso total.';
COMMENT ON COLUMN public.rentas_liquidaciones.cancelacion_devuelto IS
  'Lo devuelto al huésped en un reembolso parcial, en la moneda de la ficha.';
