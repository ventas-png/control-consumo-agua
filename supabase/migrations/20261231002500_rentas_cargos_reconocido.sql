-- ════════════════════════════════════════════════════════════════════════════
-- Manejo de Rentas · CARGOS DE UNA RESERVA: monto RECONOCIDO y su justificación.
--
-- POR QUÉ. De lo que se reclama (a la plataforma o al huésped) no siempre se
-- reconoce el 100 %: Airbnb, p. ej., paga una parte del daño según su
-- evaluación. Hay que poder anotar cuánto se reconoció y por qué ese monto,
-- antes (y aparte) de registrar el cobro.
--
-- QUÉ AGREGA a `rentas_cargos_reserva` (20261231002400):
--   monto_reconocido  lo que la contraparte aceptó pagar: entre 0 y `monto`
--                     (lo reclamado); NULL = todavía sin respuesta
--   justificacion     por qué se reconoció ese monto; OBLIGATORIA cuando se
--                     reconoce menos de lo reclamado (≤ 1000 caracteres)
--
-- Lo que falta por cobrar de un cargo abierto pasa a ser el reconocido, si lo
-- hay (lo calcula la app). El estado mensual sigue sumando `monto_cobrado`.
--
-- Idempotente: se puede aplicar dos veces.
--
-- REVERSA
--   ALTER TABLE public.rentas_cargos_reserva
--     DROP CONSTRAINT IF EXISTS rentas_cargos_reserva_reconocido_check,
--     DROP CONSTRAINT IF EXISTS rentas_cargos_reserva_justificacion_check,
--     DROP COLUMN IF EXISTS justificacion,
--     DROP COLUMN IF EXISTS monto_reconocido;
-- ════════════════════════════════════════════════════════════════════════════

ALTER TABLE public.rentas_cargos_reserva
  ADD COLUMN IF NOT EXISTS monto_reconocido numeric(12,2),
  ADD COLUMN IF NOT EXISTS justificacion    text;

ALTER TABLE public.rentas_cargos_reserva
  DROP CONSTRAINT IF EXISTS rentas_cargos_reserva_reconocido_check,
  DROP CONSTRAINT IF EXISTS rentas_cargos_reserva_justificacion_check;
ALTER TABLE public.rentas_cargos_reserva
  ADD CONSTRAINT rentas_cargos_reserva_reconocido_check CHECK ((
    monto_reconocido IS NULL
    OR (monto_reconocido >= 0 AND monto_reconocido <= monto
        AND (monto_reconocido = monto OR btrim(coalesce(justificacion, '')) <> ''))
  ) IS TRUE),
  ADD CONSTRAINT rentas_cargos_reserva_justificacion_check CHECK (justificacion IS NULL OR length(justificacion) <= 1000);

COMMENT ON COLUMN public.rentas_cargos_reserva.monto_reconocido IS
  'Lo que la contraparte reconoció de lo reclamado (0..monto). NULL = sin respuesta todavía.';
COMMENT ON COLUMN public.rentas_cargos_reserva.justificacion IS
  'Por qué se reconoció ese monto; obligatoria si se reconoce menos de lo reclamado.';

-- ────────────────────────────────────────────────────────────────────────────
-- Guarda
-- ────────────────────────────────────────────────────────────────────────────
DO $$
BEGIN
  IF (SELECT count(*) FROM information_schema.columns
       WHERE table_schema = 'public' AND table_name = 'rentas_cargos_reserva'
         AND column_name IN ('monto_reconocido', 'justificacion')) <> 2 THEN
    RAISE EXCEPTION 'rentas_cargos_reserva: faltan monto_reconocido / justificacion';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'rentas_cargos_reserva_reconocido_check') THEN
    RAISE EXCEPTION 'rentas_cargos_reserva: falta rentas_cargos_reserva_reconocido_check';
  END IF;
END;
$$;
