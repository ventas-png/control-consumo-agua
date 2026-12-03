-- ════════════════════════════════════════════════════════════════════════════
-- Manejo de Rentas · NOTAS DE COBRO al propietario (comisión + limpiezas +
-- servicios), y precio de limpieza por propiedad.
--
-- POR QUÉ. En el corto plazo el dinero de las plataformas llega a la cuenta del
-- propietario («Acreditación a recibir en cuenta»). La administradora le cobra
-- APARTE su comisión —calculada con el contrato de administración, por tramos—
-- más las limpiezas efectuadas (una por salida de huésped), las limpiezas extra
-- y otros servicios. Hasta ahora eso se calculaba fuera del sistema.
--
-- QUÉ AGREGA
--   1. `rentas_propiedades.tarifa_limpieza`: precio de una limpieza de salida;
--      la app propone una línea por cada salida del mes con ese precio.
--   2. `rentas_notas_cobro`: una nota por propiedad y mes (periodo AAAA-MM),
--      con sus líneas en `lineas` (jsonb) y su `total`, en una moneda.
--        lineas = [{"tipo": "comision"|"limpieza"|"limpieza_extra"|"servicio",
--                   "descripcion": "…", "fecha": "AAAA-MM-DD"|null,
--                   "cantidad": n>0, "precio": n>=0, "monto": n}, …]
--      `rentas_nota_lineas_validas` valida la forma y que monto = cantidad ×
--      precio (redondeado a centavos); el CHECK del total exige que sea la suma.
--   3. El flujo de la nota (trigger `rentas_nota_cobro_flujo`):
--        borrador → emitida  (recibe número correlativo por empresa y fecha)
--        emitida  → pagada   (con fecha de pago) · pagada → emitida (deshacer)
--        emitida | pagada → anulada (final)
--      Una nota emitida ya no cambia de líneas, total, moneda, periodo ni
--      propiedad. Se crea siempre en borrador. Sólo se borra en borrador.
--      Una nota viva (no anulada) por propiedad y periodo.
--   4. RLS con las claves de `rentas.finanzas.*` (las mismas de los gastos):
--      ver → view; crear → create; editar, emitir, pagar, anular → edit;
--      borrar (sólo borrador) → delete.
--
-- LO QUE **NO** HACE: no toca el estado mensual ni la «Acreditación a recibir
-- en cuenta» de Finanzas (la nota es un cobro aparte), ni registra el pago en
-- Contabilidad.
--
-- Idempotente: se puede aplicar dos veces.
--
-- REVERSA
--   DROP TABLE IF EXISTS public.rentas_notas_cobro;
--   DROP FUNCTION IF EXISTS public.rentas_nota_cobro_flujo();
--   DROP FUNCTION IF EXISTS public.rentas_nota_lineas_validas(jsonb);
--   DROP FUNCTION IF EXISTS public.rentas_nota_total(jsonb);
--   ALTER TABLE public.rentas_propiedades DROP CONSTRAINT IF EXISTS rentas_propiedades_tarifa_limpieza_check,
--     DROP COLUMN IF EXISTS tarifa_limpieza;
-- ════════════════════════════════════════════════════════════════════════════

-- ────────────────────────────────────────────────────────────────────────────
-- 1. Precio de limpieza por propiedad
-- ────────────────────────────────────────────────────────────────────────────
ALTER TABLE public.rentas_propiedades ADD COLUMN IF NOT EXISTS tarifa_limpieza numeric(12,2);
ALTER TABLE public.rentas_propiedades DROP CONSTRAINT IF EXISTS rentas_propiedades_tarifa_limpieza_check;
ALTER TABLE public.rentas_propiedades
  ADD CONSTRAINT rentas_propiedades_tarifa_limpieza_check CHECK (tarifa_limpieza IS NULL OR tarifa_limpieza >= 0);
COMMENT ON COLUMN public.rentas_propiedades.tarifa_limpieza IS
  'Precio de una limpieza de salida que la administradora cobra al propietario; la nota de cobro propone una por cada salida del mes.';

-- ────────────────────────────────────────────────────────────────────────────
-- 2. Líneas: forma y total
-- ────────────────────────────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION public.rentas_nota_lineas_validas(p_lineas jsonb)
RETURNS boolean
LANGUAGE plpgsql
IMMUTABLE
SET search_path = ''
AS $$
DECLARE
  v jsonb;
  v_fecha text;
  v_cant numeric;
  v_precio numeric;
BEGIN
  IF p_lineas IS NULL OR jsonb_typeof(p_lineas) <> 'array' OR jsonb_array_length(p_lineas) > 200 THEN
    RETURN false;
  END IF;
  FOR v IN SELECT e FROM jsonb_array_elements(p_lineas) AS e LOOP
    IF jsonb_typeof(v) <> 'object'
       OR EXISTS (SELECT 1 FROM jsonb_object_keys(v) k
                   WHERE k NOT IN ('tipo', 'descripcion', 'fecha', 'cantidad', 'precio', 'monto'))
       OR (v ->> 'tipo') IS NULL OR (v ->> 'tipo') NOT IN ('comision', 'limpieza', 'limpieza_extra', 'servicio')
       OR jsonb_typeof(v -> 'descripcion') IS DISTINCT FROM 'string' OR btrim(v ->> 'descripcion') = ''
       OR length(v ->> 'descripcion') > 300
       OR jsonb_typeof(v -> 'cantidad') IS DISTINCT FROM 'number'
       OR jsonb_typeof(v -> 'precio') IS DISTINCT FROM 'number'
       OR jsonb_typeof(v -> 'monto') IS DISTINCT FROM 'number' THEN
      RETURN false;
    END IF;
    IF v ? 'fecha' AND jsonb_typeof(v -> 'fecha') <> 'null' THEN
      v_fecha := v ->> 'fecha';
      IF jsonb_typeof(v -> 'fecha') <> 'string' OR v_fecha !~ '^\d{4}-\d{2}-\d{2}$' THEN
        RETURN false;
      END IF;
      BEGIN
        IF v_fecha::date::text <> v_fecha THEN RETURN false; END IF;
      EXCEPTION WHEN others THEN
        RETURN false;
      END;
    END IF;
    v_cant := (v ->> 'cantidad')::numeric;
    v_precio := (v ->> 'precio')::numeric;
    IF v_cant <= 0 OR v_precio < 0 OR (v ->> 'monto')::numeric <> round(v_cant * v_precio, 2) THEN
      RETURN false;
    END IF;
  END LOOP;
  RETURN true;
END;
$$;
COMMENT ON FUNCTION public.rentas_nota_lineas_validas(jsonb) IS
  'true si p_lineas es un arreglo (≤ 200) de líneas {tipo, descripcion, fecha?, cantidad > 0, precio ≥ 0, monto = round(cantidad × precio, 2)}. Para el CHECK de rentas_notas_cobro.lineas.';
REVOKE EXECUTE ON FUNCTION public.rentas_nota_lineas_validas(jsonb) FROM PUBLIC, anon;
GRANT  EXECUTE ON FUNCTION public.rentas_nota_lineas_validas(jsonb) TO authenticated;

-- Suma de los montos (las líneas ya validadas). NULL si la forma no es válida.
CREATE OR REPLACE FUNCTION public.rentas_nota_total(p_lineas jsonb)
RETURNS numeric
LANGUAGE sql
IMMUTABLE
SET search_path = ''
AS $$
  SELECT CASE WHEN public.rentas_nota_lineas_validas(p_lineas)
              THEN COALESCE((SELECT sum((e ->> 'monto')::numeric) FROM jsonb_array_elements(p_lineas) AS e), 0)
         END
$$;
REVOKE EXECUTE ON FUNCTION public.rentas_nota_total(jsonb) FROM PUBLIC, anon;
GRANT  EXECUTE ON FUNCTION public.rentas_nota_total(jsonb) TO authenticated;

-- ────────────────────────────────────────────────────────────────────────────
-- 3. La tabla
-- ────────────────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.rentas_notas_cobro (
  id           uuid          PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id   uuid          NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
  propiedad_id uuid          NOT NULL,
  periodo      text          NOT NULL,
  numero       integer,
  estado       text          NOT NULL DEFAULT 'borrador',
  moneda       text          NOT NULL DEFAULT 'USD',
  lineas       jsonb         NOT NULL DEFAULT '[]'::jsonb,
  total        numeric(12,2) NOT NULL DEFAULT 0,
  notas        text,
  emitida_en   timestamptz,
  pagada_en    date,
  creado_por   uuid          REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at   timestamptz   NOT NULL DEFAULT now(),
  updated_at   timestamptz   NOT NULL DEFAULT now(),
  CONSTRAINT rentas_notas_cobro_propiedad_fk
    FOREIGN KEY (propiedad_id, company_id)
    REFERENCES public.rentas_propiedades (id, company_id) ON DELETE CASCADE,
  CONSTRAINT rentas_notas_cobro_periodo_check CHECK (periodo ~ '^\d{4}-(0[1-9]|1[0-2])$'),
  CONSTRAINT rentas_notas_cobro_moneda_check CHECK (moneda ~ '^[A-Z]{3}$'),
  CONSTRAINT rentas_notas_cobro_lineas_check CHECK (public.rentas_nota_lineas_validas(lineas)),
  CONSTRAINT rentas_notas_cobro_total_check CHECK ((total = public.rentas_nota_total(lineas)) IS TRUE),
  CONSTRAINT rentas_notas_cobro_estado_check CHECK ((
    (estado = 'borrador' AND numero IS NULL AND emitida_en IS NULL AND pagada_en IS NULL)
    OR (estado = 'emitida' AND numero IS NOT NULL AND emitida_en IS NOT NULL AND pagada_en IS NULL)
    OR (estado = 'pagada'  AND numero IS NOT NULL AND emitida_en IS NOT NULL AND pagada_en IS NOT NULL)
    OR (estado = 'anulada' AND numero IS NOT NULL AND emitida_en IS NOT NULL)
  ) IS TRUE),
  CONSTRAINT rentas_notas_cobro_notas_check CHECK (notas IS NULL OR length(notas) <= 2000)
);
-- Una nota viva por propiedad y periodo; el número es único por empresa.
CREATE UNIQUE INDEX IF NOT EXISTS rentas_notas_cobro_viva_uq
  ON public.rentas_notas_cobro (propiedad_id, periodo) WHERE estado <> 'anulada';
CREATE UNIQUE INDEX IF NOT EXISTS rentas_notas_cobro_numero_uq
  ON public.rentas_notas_cobro (company_id, numero) WHERE numero IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_rentas_notas_cobro_company
  ON public.rentas_notas_cobro (company_id, periodo DESC);

COMMENT ON TABLE public.rentas_notas_cobro IS
  'Manejo de Rentas: nota de cobro de la administradora al propietario por propiedad y mes (comisión + limpiezas + servicios). Borrador → emitida (número) → pagada; anulada es final.';

-- ────────────────────────────────────────────────────────────────────────────
-- 4. Flujo: número al emitir, inmutable una vez emitida
-- ────────────────────────────────────────────────────────────────────────────
-- SECURITY DEFINER: el correlativo mira todas las notas de la empresa, no sólo
-- las que la RLS deja ver a quien emite.
CREATE OR REPLACE FUNCTION public.rentas_nota_cobro_flujo()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    IF NEW.estado <> 'borrador' THEN
      RAISE EXCEPTION 'RENTAS_NOTA_ESTADO: una nota se crea en borrador'
        USING ERRCODE = 'check_violation';
    END IF;
    RETURN NEW;
  END IF;

  IF OLD.estado = 'borrador' THEN
    IF NEW.estado = 'borrador' THEN
      RETURN NEW;
    ELSIF NEW.estado = 'emitida' THEN
      IF NEW.propiedad_id IS DISTINCT FROM OLD.propiedad_id OR NEW.company_id IS DISTINCT FROM OLD.company_id THEN
        RAISE EXCEPTION 'RENTAS_NOTA_INMUTABLE: no se cambia la propiedad al emitir'
          USING ERRCODE = 'check_violation';
      END IF;
      IF jsonb_array_length(NEW.lineas) = 0 THEN
        RAISE EXCEPTION 'RENTAS_NOTA_VACIA: una nota sin líneas no se emite'
          USING ERRCODE = 'check_violation';
      END IF;
      -- Correlativo por empresa, serializado para que dos emisiones simultáneas no choquen.
      PERFORM pg_advisory_xact_lock(hashtext('rentas_notas_cobro:' || NEW.company_id::text));
      SELECT COALESCE(max(n.numero), 0) + 1 INTO NEW.numero
        FROM public.rentas_notas_cobro n WHERE n.company_id = NEW.company_id;
      NEW.emitida_en := now();
      NEW.pagada_en := NULL;
      RETURN NEW;
    ELSE
      RAISE EXCEPTION 'RENTAS_NOTA_ESTADO: un borrador sólo pasa a emitida'
        USING ERRCODE = 'check_violation';
    END IF;
  END IF;

  -- Ya emitida: el contenido no cambia.
  IF NEW.lineas IS DISTINCT FROM OLD.lineas OR NEW.total IS DISTINCT FROM OLD.total
     OR NEW.moneda IS DISTINCT FROM OLD.moneda OR NEW.periodo IS DISTINCT FROM OLD.periodo
     OR NEW.propiedad_id IS DISTINCT FROM OLD.propiedad_id OR NEW.company_id IS DISTINCT FROM OLD.company_id
     OR NEW.numero IS DISTINCT FROM OLD.numero OR NEW.emitida_en IS DISTINCT FROM OLD.emitida_en THEN
    RAISE EXCEPTION 'RENTAS_NOTA_INMUTABLE: una nota emitida no cambia de contenido; anúlala y haz otra'
      USING ERRCODE = 'check_violation';
  END IF;
  IF OLD.estado = 'anulada' THEN
    RAISE EXCEPTION 'RENTAS_NOTA_ESTADO: una nota anulada no cambia'
      USING ERRCODE = 'check_violation';
  END IF;
  IF NEW.estado = OLD.estado
     OR (OLD.estado = 'emitida' AND NEW.estado IN ('pagada', 'anulada'))
     OR (OLD.estado = 'pagada' AND NEW.estado IN ('emitida', 'anulada')) THEN
    RETURN NEW;
  END IF;
  RAISE EXCEPTION 'RENTAS_NOTA_ESTADO: cambio de estado no permitido (% → %)', OLD.estado, NEW.estado
    USING ERRCODE = 'check_violation';
END;
$$;
REVOKE EXECUTE ON FUNCTION public.rentas_nota_cobro_flujo() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS trg_rentas_notas_cobro_flujo ON public.rentas_notas_cobro;
CREATE TRIGGER trg_rentas_notas_cobro_flujo
  BEFORE INSERT OR UPDATE ON public.rentas_notas_cobro
  FOR EACH ROW EXECUTE FUNCTION public.rentas_nota_cobro_flujo();
DROP TRIGGER IF EXISTS trg_rentas_notas_cobro_coherente ON public.rentas_notas_cobro;
CREATE TRIGGER trg_rentas_notas_cobro_coherente
  BEFORE INSERT OR UPDATE ON public.rentas_notas_cobro
  FOR EACH ROW EXECUTE FUNCTION public.rentas_hija_coherente();
DROP TRIGGER IF EXISTS trg_rentas_notas_cobro_sello ON public.rentas_notas_cobro;
CREATE TRIGGER trg_rentas_notas_cobro_sello
  BEFORE INSERT OR UPDATE ON public.rentas_notas_cobro
  FOR EACH ROW EXECUTE FUNCTION public.sellar_actor('creado_por', 'forzar');
DROP TRIGGER IF EXISTS trg_rentas_notas_cobro_updated_at ON public.rentas_notas_cobro;
CREATE TRIGGER trg_rentas_notas_cobro_updated_at
  BEFORE UPDATE ON public.rentas_notas_cobro
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

-- ────────────────────────────────────────────────────────────────────────────
-- 5. RLS: las claves de Finanzas
-- ────────────────────────────────────────────────────────────────────────────
ALTER TABLE public.rentas_notas_cobro ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.rentas_notas_cobro FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.rentas_notas_cobro TO authenticated;

DROP POLICY IF EXISTS rentas_notas_cobro_select ON public.rentas_notas_cobro;
CREATE POLICY rentas_notas_cobro_select ON public.rentas_notas_cobro FOR SELECT TO authenticated
  USING ((SELECT public.is_super_admin())
         OR (company_id = (SELECT public.get_my_company_id())
             AND (SELECT public.rentas_servicio_activo())
             AND public.rentas_propiedad_accesible(propiedad_id)
             AND (SELECT COALESCE(public.user_has_permission('rentas.finanzas.view'), false))));
DROP POLICY IF EXISTS rentas_notas_cobro_insert ON public.rentas_notas_cobro;
CREATE POLICY rentas_notas_cobro_insert ON public.rentas_notas_cobro FOR INSERT TO authenticated
  WITH CHECK (company_id = (SELECT public.get_my_company_id())
              AND (SELECT public.rentas_servicio_activo())
              AND public.rentas_propiedad_accesible(propiedad_id)
              AND (SELECT COALESCE(public.user_has_permission('rentas.finanzas.view'), false))
              AND (SELECT COALESCE(public.user_has_permission('rentas.finanzas.create'), false)));
DROP POLICY IF EXISTS rentas_notas_cobro_update ON public.rentas_notas_cobro;
CREATE POLICY rentas_notas_cobro_update ON public.rentas_notas_cobro FOR UPDATE TO authenticated
  USING (company_id = (SELECT public.get_my_company_id())
         AND (SELECT public.rentas_servicio_activo())
         AND public.rentas_propiedad_accesible(propiedad_id)
         AND (SELECT COALESCE(public.user_has_permission('rentas.finanzas.view'), false))
         AND (SELECT COALESCE(public.user_has_permission('rentas.finanzas.edit'), false)))
  WITH CHECK (company_id = (SELECT public.get_my_company_id())
              AND public.rentas_propiedad_accesible(propiedad_id));
DROP POLICY IF EXISTS rentas_notas_cobro_delete ON public.rentas_notas_cobro;
CREATE POLICY rentas_notas_cobro_delete ON public.rentas_notas_cobro FOR DELETE TO authenticated
  USING (estado = 'borrador'
         AND company_id = (SELECT public.get_my_company_id())
         AND (SELECT public.rentas_servicio_activo())
         AND public.rentas_propiedad_accesible(propiedad_id)
         AND (SELECT COALESCE(public.user_has_permission('rentas.finanzas.view'), false))
         AND (SELECT COALESCE(public.user_has_permission('rentas.finanzas.delete'), false)));

-- ────────────────────────────────────────────────────────────────────────────
-- 6. Guarda: lo que tiene que existir al terminar
-- ────────────────────────────────────────────────────────────────────────────
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_class WHERE oid = 'public.rentas_notas_cobro'::regclass AND relrowsecurity) THEN
    RAISE EXCEPTION 'rentas_notas_cobro: sin RLS';
  END IF;
  IF (SELECT count(*) FROM pg_policies WHERE schemaname = 'public' AND tablename = 'rentas_notas_cobro') <> 4 THEN
    RAISE EXCEPTION 'rentas_notas_cobro: se esperaban 4 policies';
  END IF;
  IF (SELECT count(*) FROM pg_trigger WHERE tgrelid = 'public.rentas_notas_cobro'::regclass AND NOT tgisinternal) <> 4 THEN
    RAISE EXCEPTION 'rentas_notas_cobro: se esperaban 4 triggers';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns
                  WHERE table_schema = 'public' AND table_name = 'rentas_propiedades' AND column_name = 'tarifa_limpieza') THEN
    RAISE EXCEPTION 'rentas_propiedades.tarifa_limpieza: falta la columna';
  END IF;
END;
$$;
