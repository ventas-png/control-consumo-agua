-- ════════════════════════════════════════════════════════════════════════════
-- Manejo de Rentas · contratos de ADMINISTRACIÓN (comisión por rango de fechas)
-- y PDF del contrato.
--
-- POR QUÉ. `rentas_contratos` sólo modelaba el arrendamiento tradicional (un
-- inquilino paga una renta mensual). La administradora también firma con cada
-- propietario un contrato de SERVICIOS DE ADMINISTRACIÓN —sobre todo de las
-- propiedades de corto plazo— que fija la comisión que cobra. Esa comisión
-- puede cambiar durante la vigencia (p. ej. 20 % hasta marzo y 18 % desde
-- abril), y hasta ahora sólo existía un porcentaje fijo por propiedad
-- (`rentas_propiedades.comision_pct`) que no guardaba la historia: cambiarlo
-- recalculaba también los meses ya liquidados.
--
-- QUÉ AGREGA
--   1. `rentas_contratos.tipo`: 'arrendamiento' (lo de siempre, por defecto) o
--      'administracion'. En uno de administración la contraparte es el
--      PROPIETARIO (columnas inquilino_*), no hay renta, depósito ni día de pago
--      (renta_mensual = 0, los otros NULL) y se admite cualquier tipo de
--      propiedad, también las de corto plazo.
--   2. `rentas_contratos.comision_tarifas` (jsonb): los tramos de la comisión,
--      `[{"desde": "AAAA-MM-DD", "pct": 20}, …]`. Cada tramo rige desde su fecha
--      hasta la del siguiente (el último, hasta el fin del contrato). El primero
--      empieza el día de inicio del contrato; las fechas van en orden estricto y
--      dentro de la vigencia; 0 ≤ pct ≤ 100. Obligatorio en administración,
--      NULL en arrendamiento. La app aplica a cada reserva el tramo vigente en su
--      fecha de entrada; sin contrato que la cubra, el % de la propiedad.
--   3. `rentas_contratos.documento_url`: RUTA del PDF del contrato (cualquier
--      tipo) en el bucket PRIVADO nuevo `rentas-contratos`, bajo
--      `<company_id>/<propiedad_id>/`. Policies con la MISMA regla que la RLS de
--      `rentas_contratos` (empresa + servicio + propiedad accesible +
--      `rentas.contratos.view`) más la de cada acción:
--        ver     → nada más
--        subir   → `.create` o `.edit` (se sube antes de guardar la fila)
--        borrar  → `.create`, `.edit` o `.delete`, y SÓLO si ningún contrato lo
--                  nombra todavía (el cliente guarda y luego retira).
--      Sin policy de UPDATE: un archivo no se sustituye. Sólo PDF, 20 MiB.
--   4. Un contrato VIGENTE por propiedad Y TIPO: una propiedad de largo plazo
--      puede tener a la vez su arrendamiento y su contrato de administración.
--   5. `rentas_hija_coherente`: la regla «una propiedad de corto plazo no lleva
--      contrato» pasa a valer sólo para el arrendamiento, y se revisa también
--      cuando cambia el tipo del contrato.
--
-- LO QUE **NO** HACE: no toca `rentas_propiedades.comision_pct` (queda como
-- tarifa de respaldo cuando ningún contrato de administración cubre la fecha),
-- ni la RLS de la tabla, ni borra archivos al borrar un contrato (quedan
-- huérfanos en el bucket, sin fila que los nombre).
--
-- Idempotente: se puede aplicar dos veces.
--
-- REVERSA
--   DROP POLICY IF EXISTS rentas_contratos_docs_select ON storage.objects;
--   DROP POLICY IF EXISTS rentas_contratos_docs_insert ON storage.objects;
--   DROP POLICY IF EXISTS rentas_contratos_docs_delete ON storage.objects;
--   DROP FUNCTION IF EXISTS public.rentas_contrato_doc_permitido(text, text);
--   -- (antes, borrar o convertir los contratos de administración)
--   DROP INDEX IF EXISTS public.rentas_contratos_vigente_uq;
--   CREATE UNIQUE INDEX rentas_contratos_vigente_uq ON public.rentas_contratos (propiedad_id) WHERE estado = 'vigente';
--   ALTER TABLE public.rentas_contratos DROP CONSTRAINT IF EXISTS rentas_contratos_tipo_check,
--     DROP CONSTRAINT IF EXISTS rentas_contratos_administracion_check,
--     DROP CONSTRAINT IF EXISTS rentas_contratos_documento_check,
--     DROP COLUMN IF EXISTS tipo, DROP COLUMN IF EXISTS comision_tarifas, DROP COLUMN IF EXISTS documento_url;
--   DROP FUNCTION IF EXISTS public.rentas_tarifas_validas(jsonb, date, date);
--   -- y rentas_hija_coherente() vuelve a la versión de 20261125000000_rentas_modulo.
--   -- El bucket se vacía desde el dashboard o la API de Storage y después:
--   -- DELETE FROM storage.buckets WHERE id = 'rentas-contratos';
-- ════════════════════════════════════════════════════════════════════════════

-- ────────────────────────────────────────────────────────────────────────────
-- 1. Columnas
-- ────────────────────────────────────────────────────────────────────────────
ALTER TABLE public.rentas_contratos
  ADD COLUMN IF NOT EXISTS tipo             text  NOT NULL DEFAULT 'arrendamiento',
  ADD COLUMN IF NOT EXISTS comision_tarifas jsonb,
  ADD COLUMN IF NOT EXISTS documento_url    text;

-- ¿Son válidos los tramos de la comisión para un contrato [inicio, fin]?
-- IMMUTABLE: sólo mira sus argumentos. Las fechas se validan con regex y se
-- comparan como texto ISO (orden de calendario); el cast a date va protegido.
CREATE OR REPLACE FUNCTION public.rentas_tarifas_validas(p_tarifas jsonb, p_inicio date, p_fin date)
RETURNS boolean
LANGUAGE plpgsql
IMMUTABLE
SET search_path = ''
AS $$
DECLARE
  v_tramo jsonb;
  v_desde text;
  v_anterior text := NULL;
  v_pct numeric;
  v_i integer := 0;
BEGIN
  IF p_tarifas IS NULL OR jsonb_typeof(p_tarifas) <> 'array'
     OR jsonb_array_length(p_tarifas) = 0 OR jsonb_array_length(p_tarifas) > 60 THEN
    RETURN false;
  END IF;
  FOR v_tramo IN SELECT e FROM jsonb_array_elements(p_tarifas) AS e LOOP
    v_i := v_i + 1;
    IF jsonb_typeof(v_tramo) <> 'object'
       OR (SELECT count(*) FROM jsonb_object_keys(v_tramo)) <> 2
       OR jsonb_typeof(v_tramo -> 'desde') IS DISTINCT FROM 'string'
       OR jsonb_typeof(v_tramo -> 'pct') IS DISTINCT FROM 'number' THEN
      RETURN false;
    END IF;
    v_desde := v_tramo ->> 'desde';
    IF v_desde !~ '^\d{4}-\d{2}-\d{2}$' THEN
      RETURN false;
    END IF;
    BEGIN
      IF v_desde::date::text <> v_desde THEN
        RETURN false;
      END IF;
    EXCEPTION WHEN others THEN
      RETURN false;
    END;
    v_pct := (v_tramo ->> 'pct')::numeric;
    IF v_pct < 0 OR v_pct > 100 THEN
      RETURN false;
    END IF;
    -- El primero empieza con el contrato; los demás, en orden y dentro de la vigencia.
    IF v_i = 1 AND v_desde <> p_inicio::text THEN
      RETURN false;
    END IF;
    IF v_anterior IS NOT NULL AND v_desde <= v_anterior THEN
      RETURN false;
    END IF;
    IF p_fin IS NOT NULL AND v_desde > p_fin::text THEN
      RETURN false;
    END IF;
    v_anterior := v_desde;
  END LOOP;
  RETURN true;
END;
$$;
COMMENT ON FUNCTION public.rentas_tarifas_validas(jsonb, date, date) IS
  'true si p_tarifas es [{"desde": "AAAA-MM-DD", "pct": n}, …]: no vacío, el primero desde p_inicio, fechas estrictamente crecientes y no posteriores a p_fin, 0 ≤ pct ≤ 100. Para el CHECK de rentas_contratos.comision_tarifas.';
REVOKE EXECUTE ON FUNCTION public.rentas_tarifas_validas(jsonb, date, date) FROM PUBLIC, anon;
GRANT  EXECUTE ON FUNCTION public.rentas_tarifas_validas(jsonb, date, date) TO authenticated;

ALTER TABLE public.rentas_contratos DROP CONSTRAINT IF EXISTS rentas_contratos_tipo_check;
ALTER TABLE public.rentas_contratos
  ADD CONSTRAINT rentas_contratos_tipo_check CHECK (tipo IN ('arrendamiento', 'administracion'));

-- `( … ) IS TRUE`: un NULL dentro de la expresión no debe dejar pasar la fila.
ALTER TABLE public.rentas_contratos DROP CONSTRAINT IF EXISTS rentas_contratos_administracion_check;
ALTER TABLE public.rentas_contratos
  ADD CONSTRAINT rentas_contratos_administracion_check CHECK ((
    (tipo = 'arrendamiento' AND comision_tarifas IS NULL)
    OR (tipo = 'administracion'
        AND renta_mensual = 0 AND deposito IS NULL AND dia_pago IS NULL
        AND public.rentas_tarifas_validas(comision_tarifas, fecha_inicio, fecha_fin))
  ) IS TRUE);

ALTER TABLE public.rentas_contratos DROP CONSTRAINT IF EXISTS rentas_contratos_documento_check;
ALTER TABLE public.rentas_contratos
  ADD CONSTRAINT rentas_contratos_documento_check
  CHECK (public.rentas_fotos_en_carpeta(array_remove(ARRAY[documento_url], NULL), company_id, propiedad_id));

COMMENT ON COLUMN public.rentas_contratos.tipo IS
  'arrendamiento: un inquilino paga renta mensual. administracion: contrato de servicios de administración con el PROPIETARIO (columnas inquilino_*); fija la comisión por tramos en comision_tarifas; sin renta, depósito ni día de pago.';
COMMENT ON COLUMN public.rentas_contratos.comision_tarifas IS
  'Sólo administración: [{"desde": "AAAA-MM-DD", "pct": n}, …]. Cada tramo rige desde su fecha hasta la del siguiente; el primero desde fecha_inicio. Ver rentas_tarifas_validas.';
COMMENT ON COLUMN public.rentas_contratos.documento_url IS
  'Ruta del PDF del contrato en el bucket privado rentas-contratos, bajo <company_id>/<propiedad_id>/.';

-- ────────────────────────────────────────────────────────────────────────────
-- 2. Un contrato vigente por propiedad y tipo
-- ────────────────────────────────────────────────────────────────────────────
DROP INDEX IF EXISTS public.rentas_contratos_vigente_uq;
CREATE UNIQUE INDEX IF NOT EXISTS rentas_contratos_vigente_uq
  ON public.rentas_contratos (propiedad_id, tipo) WHERE estado = 'vigente';

COMMENT ON TABLE public.rentas_contratos IS
  'Manejo de Rentas: contratos de arrendamiento (renta mensual: largo plazo, locales, otros) y de administración (comisión por tramos, cualquier tipo de propiedad). Un contrato vigente por propiedad y tipo.';

-- ────────────────────────────────────────────────────────────────────────────
-- 3. Coherencia con el tipo de propiedad
-- ────────────────────────────────────────────────────────────────────────────
-- Igual que la versión de 20261125000000 salvo en rentas_contratos: sólo el
-- arrendamiento se niega a una propiedad de corto plazo, y la revisión corre
-- también cuando cambia el tipo del contrato. `to_jsonb(NEW)->>'tipo'`: la
-- función es de cuatro tablas y sólo una tiene esa columna.
CREATE OR REPLACE FUNCTION public.rentas_hija_coherente()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_prop public.rentas_propiedades;
BEGIN
  IF TG_OP = 'UPDATE'
     AND NEW.propiedad_id IS NOT DISTINCT FROM OLD.propiedad_id
     AND NEW.company_id   IS NOT DISTINCT FROM OLD.company_id
     AND (to_jsonb(NEW) ->> 'tipo') IS NOT DISTINCT FROM (to_jsonb(OLD) ->> 'tipo') THEN
    RETURN NEW;
  END IF;
  SELECT * INTO v_prop FROM public.rentas_propiedades p WHERE p.id = NEW.propiedad_id;
  IF NOT FOUND OR v_prop.company_id IS DISTINCT FROM NEW.company_id THEN
    RAISE EXCEPTION 'RENTAS_PROPIEDAD_AJENA: la propiedad no es de esta empresa'
      USING ERRCODE = 'check_violation';
  END IF;
  IF TG_TABLE_NAME = 'rentas_reservas' THEN
    IF v_prop.tipo_renta <> 'corto_plazo' THEN
      RAISE EXCEPTION 'RENTAS_RESERVA_TIPO: sólo las propiedades de corto plazo llevan reservas por noche'
        USING ERRCODE = 'check_violation';
    END IF;
    IF v_prop.unidad_id IS NOT NULL THEN
      RAISE EXCEPTION 'RENTAS_RESERVA_ENLAZADA: las reservas de una propiedad enlazada a un condominio se registran en su pestaña STR'
        USING ERRCODE = 'check_violation';
    END IF;
  ELSIF TG_TABLE_NAME = 'rentas_contratos' THEN
    IF v_prop.tipo_renta = 'corto_plazo' AND (to_jsonb(NEW) ->> 'tipo') IS DISTINCT FROM 'administracion' THEN
      RAISE EXCEPTION 'RENTAS_CONTRATO_TIPO: una propiedad de corto plazo lleva reservas, no contrato de arrendamiento'
        USING ERRCODE = 'check_violation';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.rentas_hija_coherente() FROM PUBLIC, anon, authenticated;

-- ────────────────────────────────────────────────────────────────────────────
-- 4. El bucket y quién ve, sube y borra
-- ────────────────────────────────────────────────────────────────────────────
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES ('rentas-contratos', 'rentas-contratos', false, 20971520, ARRAY['application/pdf']::text[])
ON CONFLICT (id) DO UPDATE
  SET public = false,
      file_size_limit = EXCLUDED.file_size_limit,
      allowed_mime_types = EXCLUDED.allowed_mime_types;

-- SECURITY DEFINER: mira rentas_propiedades y rentas_contratos enteras sin
-- depender de la RLS de quien llama; la identidad sigue siendo la del JWT. Las
-- carpetas se comparan como TEXTO: castear a uuid una ruta fabricada reventaría
-- la consulta en vez de negarla.
CREATE OR REPLACE FUNCTION public.rentas_contrato_doc_permitido(p_ruta text, p_accion text)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT p_ruta ~ '^[^/]+/[^/]+/[^/]+$'
     AND (SELECT public.rentas_servicio_activo())
     AND (SELECT COALESCE(public.user_has_permission('rentas.contratos.view'), false))
     AND EXISTS (
       SELECT 1 FROM public.rentas_propiedades p
        WHERE p.company_id::text = split_part(p_ruta, '/', 1)
          AND p.id::text = split_part(p_ruta, '/', 2)
          AND p.company_id = (SELECT public.get_my_company_id())
          AND public.can_access_project(p.project_id))
     AND CASE p_accion
           WHEN 'ver' THEN true
           WHEN 'subir' THEN
             (SELECT COALESCE(public.user_has_permission('rentas.contratos.create'), false))
             OR (SELECT COALESCE(public.user_has_permission('rentas.contratos.edit'), false))
           WHEN 'borrar' THEN
             ((SELECT COALESCE(public.user_has_permission('rentas.contratos.create'), false))
              OR (SELECT COALESCE(public.user_has_permission('rentas.contratos.edit'), false))
              OR (SELECT COALESCE(public.user_has_permission('rentas.contratos.delete'), false)))
             AND NOT EXISTS (
               SELECT 1 FROM public.rentas_contratos c
                WHERE c.company_id::text = split_part(p_ruta, '/', 1)
                  AND c.propiedad_id::text = split_part(p_ruta, '/', 2)
                  AND c.documento_url = p_ruta)
           ELSE false
         END
$$;
COMMENT ON FUNCTION public.rentas_contrato_doc_permitido(text, text) IS
  'Policy del bucket rentas-contratos. p_accion: ver | subir | borrar. Misma regla que la RLS de rentas_contratos; borrar exige además que ningún contrato nombre el archivo.';
REVOKE EXECUTE ON FUNCTION public.rentas_contrato_doc_permitido(text, text) FROM PUBLIC, anon;
GRANT  EXECUTE ON FUNCTION public.rentas_contrato_doc_permitido(text, text) TO authenticated;

DROP POLICY IF EXISTS rentas_contratos_docs_select ON storage.objects;
DROP POLICY IF EXISTS rentas_contratos_docs_insert ON storage.objects;
DROP POLICY IF EXISTS rentas_contratos_docs_update ON storage.objects;
DROP POLICY IF EXISTS rentas_contratos_docs_delete ON storage.objects;

CREATE POLICY rentas_contratos_docs_select
  ON storage.objects FOR SELECT TO authenticated
  USING (
    bucket_id = 'rentas-contratos'
    AND ((SELECT public.is_super_admin())
         OR public.rentas_contrato_doc_permitido(name, 'ver'))
  );

CREATE POLICY rentas_contratos_docs_insert
  ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id = 'rentas-contratos'
    AND public.rentas_contrato_doc_permitido(name, 'subir')
  );

-- UPDATE — sin policy: un archivo no se sustituye.

CREATE POLICY rentas_contratos_docs_delete
  ON storage.objects FOR DELETE TO authenticated
  USING (
    bucket_id = 'rentas-contratos'
    AND public.rentas_contrato_doc_permitido(name, 'borrar')
  );

-- ────────────────────────────────────────────────────────────────────────────
-- 5. Guarda: lo que tiene que existir al terminar
-- ────────────────────────────────────────────────────────────────────────────
DO $$
DECLARE
  v_pol text[];
BEGIN
  IF (SELECT count(*) FROM pg_constraint
       WHERE conrelid = 'public.rentas_contratos'::regclass
         AND conname IN ('rentas_contratos_tipo_check', 'rentas_contratos_administracion_check',
                         'rentas_contratos_documento_check')) <> 3 THEN
    RAISE EXCEPTION 'rentas_contratos: faltan constraints de tipo, administración o documento';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_indexes
                  WHERE schemaname = 'public' AND indexname = 'rentas_contratos_vigente_uq'
                    AND indexdef LIKE '%(propiedad_id, tipo)%') THEN
    RAISE EXCEPTION 'rentas_contratos_vigente_uq: debe ser por (propiedad_id, tipo)';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM storage.buckets
                  WHERE id = 'rentas-contratos' AND NOT public
                    AND allowed_mime_types = ARRAY['application/pdf']::text[]) THEN
    RAISE EXCEPTION 'rentas-contratos: el bucket no existe, es público o acepta otros tipos';
  END IF;
  SELECT array_agg(policyname::text ORDER BY policyname) INTO v_pol
    FROM pg_policies
   WHERE schemaname = 'storage' AND tablename = 'objects' AND policyname LIKE 'rentas\_contratos\_docs\_%';
  IF v_pol IS DISTINCT FROM ARRAY['rentas_contratos_docs_delete', 'rentas_contratos_docs_insert', 'rentas_contratos_docs_select'] THEN
    RAISE EXCEPTION 'rentas-contratos: policies de Storage inesperadas: %', v_pol;
  END IF;
END;
$$;
