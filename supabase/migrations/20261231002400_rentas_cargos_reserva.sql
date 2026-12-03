-- ════════════════════════════════════════════════════════════════════════════
-- Manejo de Rentas · CARGOS DE UNA RESERVA: adicionales por cobrar y reclamos.
--
-- POR QUÉ. Los huéspedes piden adicionales (limpiezas, early check-in, late
-- check-out, compras…) que no siempre pagan en el momento, y a veces hay que
-- reclamar (a la plataforma o al huésped) por un faltante o algo que se
-- rompió. Eso se llevaba de memoria: no había registro de lo que estaba en
-- proceso de cobro ni de lo ya cobrado.
--
-- QUÉ AGREGA: `rentas_cargos_reserva`, un cargo ligado a UNA reserva (de
-- `rentas_reservas` o de `reservas_str`, como el desglose):
--   tipo         adicional | reclamo, con su categoría
--                  adicional: limpieza, early_checkin, late_checkout, compra,
--                             mascota, otro
--                  reclamo:   danio, faltante, otro
--   fecha        del adicional o del incidente
--   monto        lo que se cobra / se reclama (> 0), en `moneda`
--   estado       pendiente → en_proceso → cobrado | descartado (en cualquier
--                orden; se puede volver a pendiente)
--   cobrado_en / monto_cobrado   obligatorios si y sólo si está cobrado (un
--                reclamo puede cobrarse por menos de lo reclamado)
--   comisionable si lo cobrado lleva comisión de administración (la app propone
--                sí para adicionales y no para reclamos)
--   referencia   número de caso de la plataforma, recibo…
--
-- Lo COBRADO entra al estado mensual del propietario en el mes de `cobrado_en`
-- (lo calcula la app: `resumenMes`); lo pendiente no suma nada.
--
-- Coherencia (trigger `rentas_cargo_reserva_coherente`, SECURITY DEFINER): la
-- propiedad es de la empresa y la reserva es de esa propiedad.
--
-- RLS: ver → rentas.reservas.view o rentas.finanzas.view; crear →
-- rentas.reservas.create; editar (y marcar cobrado) → rentas.reservas.edit o
-- rentas.finanzas.edit; borrar → rentas.reservas.delete y NO cobrado (lo
-- cobrado ya está en un reporte: primero se regresa a pendiente).
--
-- Idempotente: se puede aplicar dos veces.
--
-- REVERSA
--   DROP TABLE IF EXISTS public.rentas_cargos_reserva;
--   DROP FUNCTION IF EXISTS public.rentas_cargo_reserva_coherente();
-- ════════════════════════════════════════════════════════════════════════════

CREATE TABLE IF NOT EXISTS public.rentas_cargos_reserva (
  id             uuid          PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id     uuid          NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
  propiedad_id   uuid          NOT NULL,
  -- Exactamente una de las dos, como en rentas_liquidaciones.
  reserva_id     uuid          REFERENCES public.rentas_reservas(id) ON DELETE CASCADE,
  reserva_str_id uuid          REFERENCES public.reservas_str(id) ON DELETE CASCADE,
  tipo           text          NOT NULL,
  categoria      text          NOT NULL DEFAULT 'otro',
  descripcion    text          NOT NULL,
  fecha          date          NOT NULL,
  monto          numeric(12,2) NOT NULL,
  moneda         text          NOT NULL DEFAULT 'USD',
  estado         text          NOT NULL DEFAULT 'pendiente',
  cobrado_en     date,
  monto_cobrado  numeric(12,2),
  comisionable   boolean       NOT NULL DEFAULT true,
  referencia     text,
  notas          text,
  creado_por     uuid          REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at     timestamptz   NOT NULL DEFAULT now(),
  updated_at     timestamptz   NOT NULL DEFAULT now(),
  CONSTRAINT rentas_cargos_reserva_propiedad_fk
    FOREIGN KEY (propiedad_id, company_id)
    REFERENCES public.rentas_propiedades (id, company_id) ON DELETE CASCADE,
  CONSTRAINT rentas_cargos_reserva_una_reserva_check CHECK (num_nonnulls(reserva_id, reserva_str_id) = 1),
  CONSTRAINT rentas_cargos_reserva_tipo_check CHECK ((
    (tipo = 'adicional' AND categoria IN ('limpieza', 'early_checkin', 'late_checkout', 'compra', 'mascota', 'otro'))
    OR (tipo = 'reclamo' AND categoria IN ('danio', 'faltante', 'otro'))
  ) IS TRUE),
  CONSTRAINT rentas_cargos_reserva_descripcion_check CHECK (btrim(descripcion) <> '' AND length(descripcion) <= 300),
  CONSTRAINT rentas_cargos_reserva_monto_check CHECK (monto > 0 AND monto <= 9999999999.99),
  CONSTRAINT rentas_cargos_reserva_moneda_check CHECK (moneda ~ '^[A-Z]{3}$'),
  CONSTRAINT rentas_cargos_reserva_estado_check CHECK ((
    (estado IN ('pendiente', 'en_proceso', 'descartado') AND cobrado_en IS NULL AND monto_cobrado IS NULL)
    OR (estado = 'cobrado' AND cobrado_en IS NOT NULL AND monto_cobrado IS NOT NULL AND monto_cobrado > 0)
  ) IS TRUE),
  CONSTRAINT rentas_cargos_reserva_referencia_check CHECK (referencia IS NULL OR length(referencia) <= 100),
  CONSTRAINT rentas_cargos_reserva_notas_check CHECK (notas IS NULL OR length(notas) <= 2000)
);
CREATE INDEX IF NOT EXISTS idx_rentas_cargos_reserva_company
  ON public.rentas_cargos_reserva (company_id, estado, fecha DESC);
CREATE INDEX IF NOT EXISTS idx_rentas_cargos_reserva_propiedad
  ON public.rentas_cargos_reserva (propiedad_id);
CREATE INDEX IF NOT EXISTS idx_rentas_cargos_reserva_reserva
  ON public.rentas_cargos_reserva (reserva_id) WHERE reserva_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_rentas_cargos_reserva_reserva_str
  ON public.rentas_cargos_reserva (reserva_str_id) WHERE reserva_str_id IS NOT NULL;

COMMENT ON TABLE public.rentas_cargos_reserva IS
  'Manejo de Rentas: adicionales por cobrar y reclamos (daños, faltantes) de una reserva. Lo cobrado entra al estado mensual del propietario en el mes de cobrado_en.';

-- ────────────────────────────────────────────────────────────────────────────
-- Coherencia: la reserva es de la propiedad, la propiedad de la empresa
-- ────────────────────────────────────────────────────────────────────────────
-- SECURITY DEFINER: lee reservas_str y rentas_reservas, que quien escribe puede
-- no tener a la vista por su propia RLS (p. ej. sin la pestaña STR de Condominios).
CREATE OR REPLACE FUNCTION public.rentas_cargo_reserva_coherente()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_prop public.rentas_propiedades;
BEGIN
  IF TG_OP = 'UPDATE'
     AND NEW.company_id     IS NOT DISTINCT FROM OLD.company_id
     AND NEW.propiedad_id   IS NOT DISTINCT FROM OLD.propiedad_id
     AND NEW.reserva_id     IS NOT DISTINCT FROM OLD.reserva_id
     AND NEW.reserva_str_id IS NOT DISTINCT FROM OLD.reserva_str_id THEN
    RETURN NEW;
  END IF;
  SELECT * INTO v_prop FROM public.rentas_propiedades p WHERE p.id = NEW.propiedad_id;
  IF NOT FOUND OR v_prop.company_id IS DISTINCT FROM NEW.company_id THEN
    RAISE EXCEPTION 'RENTAS_PROPIEDAD_AJENA: la propiedad no es de esta empresa'
      USING ERRCODE = 'check_violation';
  END IF;
  IF NEW.reserva_id IS NOT NULL THEN
    IF NOT EXISTS (SELECT 1 FROM public.rentas_reservas r
                    WHERE r.id = NEW.reserva_id AND r.propiedad_id = NEW.propiedad_id) THEN
      RAISE EXCEPTION 'RENTAS_CARGO_RESERVA: la reserva no es de esa propiedad'
        USING ERRCODE = 'check_violation';
    END IF;
  ELSIF NEW.reserva_str_id IS NOT NULL THEN
    IF v_prop.unidad_id IS NULL
       OR NOT EXISTS (SELECT 1 FROM public.reservas_str s
                       WHERE s.id = NEW.reserva_str_id AND s.company_id = NEW.company_id
                         AND s.unidad_id = v_prop.unidad_id) THEN
      RAISE EXCEPTION 'RENTAS_CARGO_RESERVA: la reserva no es de esa propiedad'
        USING ERRCODE = 'check_violation';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.rentas_cargo_reserva_coherente() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS trg_rentas_cargos_reserva_coherente ON public.rentas_cargos_reserva;
CREATE TRIGGER trg_rentas_cargos_reserva_coherente
  BEFORE INSERT OR UPDATE ON public.rentas_cargos_reserva
  FOR EACH ROW EXECUTE FUNCTION public.rentas_cargo_reserva_coherente();
DROP TRIGGER IF EXISTS trg_rentas_cargos_reserva_sello ON public.rentas_cargos_reserva;
CREATE TRIGGER trg_rentas_cargos_reserva_sello
  BEFORE INSERT OR UPDATE ON public.rentas_cargos_reserva
  FOR EACH ROW EXECUTE FUNCTION public.sellar_actor('creado_por', 'forzar');
DROP TRIGGER IF EXISTS trg_rentas_cargos_reserva_updated_at ON public.rentas_cargos_reserva;
CREATE TRIGGER trg_rentas_cargos_reserva_updated_at
  BEFORE UPDATE ON public.rentas_cargos_reserva
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

-- ────────────────────────────────────────────────────────────────────────────
-- RLS: Reservas registra; Finanzas también ve y marca cobrado
-- ────────────────────────────────────────────────────────────────────────────
ALTER TABLE public.rentas_cargos_reserva ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.rentas_cargos_reserva FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.rentas_cargos_reserva TO authenticated;

DROP POLICY IF EXISTS rentas_cargos_reserva_select ON public.rentas_cargos_reserva;
CREATE POLICY rentas_cargos_reserva_select ON public.rentas_cargos_reserva FOR SELECT TO authenticated
  USING ((SELECT public.is_super_admin())
         OR (company_id = (SELECT public.get_my_company_id())
             AND (SELECT public.rentas_servicio_activo())
             AND public.rentas_propiedad_accesible(propiedad_id)
             AND ((SELECT COALESCE(public.user_has_permission('rentas.reservas.view'), false))
               OR (SELECT COALESCE(public.user_has_permission('rentas.finanzas.view'), false)))));
DROP POLICY IF EXISTS rentas_cargos_reserva_insert ON public.rentas_cargos_reserva;
CREATE POLICY rentas_cargos_reserva_insert ON public.rentas_cargos_reserva FOR INSERT TO authenticated
  WITH CHECK (company_id = (SELECT public.get_my_company_id())
              AND (SELECT public.rentas_servicio_activo())
              AND public.rentas_propiedad_accesible(propiedad_id)
              AND (SELECT COALESCE(public.user_has_permission('rentas.reservas.view'), false))
              AND (SELECT COALESCE(public.user_has_permission('rentas.reservas.create'), false)));
DROP POLICY IF EXISTS rentas_cargos_reserva_update ON public.rentas_cargos_reserva;
CREATE POLICY rentas_cargos_reserva_update ON public.rentas_cargos_reserva FOR UPDATE TO authenticated
  USING (company_id = (SELECT public.get_my_company_id())
         AND (SELECT public.rentas_servicio_activo())
         AND public.rentas_propiedad_accesible(propiedad_id)
         AND (((SELECT COALESCE(public.user_has_permission('rentas.reservas.view'), false))
               AND (SELECT COALESCE(public.user_has_permission('rentas.reservas.edit'), false)))
           OR ((SELECT COALESCE(public.user_has_permission('rentas.finanzas.view'), false))
               AND (SELECT COALESCE(public.user_has_permission('rentas.finanzas.edit'), false)))))
  WITH CHECK (company_id = (SELECT public.get_my_company_id())
              AND public.rentas_propiedad_accesible(propiedad_id));
DROP POLICY IF EXISTS rentas_cargos_reserva_delete ON public.rentas_cargos_reserva;
CREATE POLICY rentas_cargos_reserva_delete ON public.rentas_cargos_reserva FOR DELETE TO authenticated
  USING (estado <> 'cobrado'
         AND company_id = (SELECT public.get_my_company_id())
         AND (SELECT public.rentas_servicio_activo())
         AND public.rentas_propiedad_accesible(propiedad_id)
         AND (SELECT COALESCE(public.user_has_permission('rentas.reservas.view'), false))
         AND (SELECT COALESCE(public.user_has_permission('rentas.reservas.delete'), false)));

-- ────────────────────────────────────────────────────────────────────────────
-- Guarda: lo que tiene que existir al terminar
-- ────────────────────────────────────────────────────────────────────────────
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_class WHERE oid = 'public.rentas_cargos_reserva'::regclass AND relrowsecurity) THEN
    RAISE EXCEPTION 'rentas_cargos_reserva: sin RLS';
  END IF;
  IF (SELECT count(*) FROM pg_policies WHERE schemaname = 'public' AND tablename = 'rentas_cargos_reserva') <> 4 THEN
    RAISE EXCEPTION 'rentas_cargos_reserva: se esperaban 4 policies';
  END IF;
  IF (SELECT count(*) FROM pg_trigger WHERE tgrelid = 'public.rentas_cargos_reserva'::regclass AND NOT tgisinternal) <> 3 THEN
    RAISE EXCEPTION 'rentas_cargos_reserva: se esperaban 3 triggers';
  END IF;
END;
$$;
