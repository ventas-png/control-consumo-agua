-- ════════════════════════════════════════════════════════════════════════════
-- Manejo de Rentas · revisiones periódicas del inventario y artículos por reemplazar
-- ════════════════════════════════════════════════════════════════════════════
--
-- POR QUÉ
-- El inventario guarda de cada artículo su estado y UNA fecha de revisión. Con
-- eso no se puede responder lo que el administrador pregunta después de una
-- estancia o al cabo de unos meses: ¿quién revisó la propiedad y cuándo?, ¿cómo
-- estaba esto la vez anterior?, ¿qué hay que reponer?, ¿a qué propiedad le toca
-- ya revisión? Cambiar el estado desde la tabla pisa el anterior y no deja rastro.
--
-- LO QUE HACE
--   1. `rentas_inventario.requiere_reemplazo` + `nota_revision`: la persona que
--      revisa marca lo que hay que reponer y por qué. Es independiente del
--      estado: una cafetera «regular» puede pedir reemplazo y una silla «dañada»
--      puede sólo necesitar arreglo.
--   2. `rentas_propiedades.inventario_revision_dias`: cada cuántos días toca
--      revisar esa propiedad (NULL = sin programar). La pantalla avisa cuando
--      está vencida; no envía correos.
--   3. `rentas_inventario_revisiones` + `rentas_inventario_revision_items`: el
--      HISTORIAL. Cada revisión guarda quién, cuándo, sus totales y una foto de
--      cada artículo revisado (nombre, ambiente, cantidad, estado anterior y
--      nuevo, si pide reemplazo, la nota). Es una copia a propósito: el acta de
--      una revisión tiene que poder imprimirse igual aunque después el artículo
--      se renombre o se elimine (`articulo_id` queda en NULL).
--   4. `rentas_inventario_registrar_revision(propiedad, notas, artículos)`: lo
--      ÚNICO que escribe el historial. En una sola transacción crea la revisión,
--      copia los artículos y actualiza el inventario (estado, fecha de revisión,
--      reemplazo, nota). Así el historial y el inventario nunca se contradicen.
--
-- QUIÉN PUEDE QUÉ
--   · Registrar una revisión: lo mismo que hoy exige cambiar el estado de un
--     artículo — empresa propia, servicio de Rentas activo, propiedad accesible
--     por proyecto, `rentas.inventario.view` y `rentas.inventario.edit`.
--   · Leer el historial: lo mismo que leer el inventario.
--   · Las dos tablas del historial NO tienen política de escritura para
--     clientes: una revisión no se edita ni se borra, y nadie puede fabricar una
--     por la API con otro nombre o con artículos de otra propiedad. Por eso la
--     función es SECURITY DEFINER y repite ella las comprobaciones.
--
-- LO QUE **NO** HACE
--   · No cambia las políticas de `rentas_inventario` ni de `rentas_propiedades`:
--     las columnas nuevas quedan cubiertas por las que ya existen.
--   · No toca ningún artículo existente: `requiere_reemplazo` nace en false.
--   · No crea revisiones retroactivas a partir de `fecha_revision`.
--
-- IDEMPOTENTE: se puede aplicar dos veces (IF NOT EXISTS, DROP … IF EXISTS antes
-- de cada política, CREATE OR REPLACE).
--
-- REVERSA: scripts/reversion-rentas-inventario-revisiones.sql
-- ════════════════════════════════════════════════════════════════════════════

-- ─── 1. Columnas nuevas ─────────────────────────────────────────────────────

ALTER TABLE public.rentas_inventario
  ADD COLUMN IF NOT EXISTS requiere_reemplazo boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS nota_revision      text;

COMMENT ON COLUMN public.rentas_inventario.requiere_reemplazo IS
  'La última revisión (o quien edita el artículo) marcó que hay que reponerlo. Independiente del estado.';
COMMENT ON COLUMN public.rentas_inventario.nota_revision IS
  'Observación de la última revisión sobre este artículo (por qué se repone, qué le pasa).';

-- La pantalla lista «por reemplazar» de toda la empresa.
CREATE INDEX IF NOT EXISTS idx_rentas_inventario_reemplazo
  ON public.rentas_inventario (company_id) WHERE requiere_reemplazo;

ALTER TABLE public.rentas_propiedades
  ADD COLUMN IF NOT EXISTS inventario_revision_dias integer;

ALTER TABLE public.rentas_propiedades DROP CONSTRAINT IF EXISTS rentas_propiedades_revision_dias_check;
ALTER TABLE public.rentas_propiedades ADD CONSTRAINT rentas_propiedades_revision_dias_check
  CHECK (inventario_revision_dias IS NULL OR inventario_revision_dias BETWEEN 1 AND 730);

COMMENT ON COLUMN public.rentas_propiedades.inventario_revision_dias IS
  'Cada cuántos días toca revisar el inventario de la propiedad. NULL = sin programar.';

-- ─── 2. Historial de revisiones ─────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS public.rentas_inventario_revisiones (
  id                   uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id           uuid        NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
  propiedad_id         uuid        NOT NULL,
  -- Fecha de calendario en la zona de la empresa.
  fecha                date        NOT NULL,
  realizada_por        uuid        REFERENCES auth.users(id) ON DELETE SET NULL,
  -- Copia del nombre: el acta sigue diciendo quién revisó aunque la cuenta se elimine.
  realizada_por_nombre text        NOT NULL,
  notas                text,
  articulos            integer     NOT NULL DEFAULT 0,
  buenos               integer     NOT NULL DEFAULT 0,
  regulares            integer     NOT NULL DEFAULT 0,
  danados              integer     NOT NULL DEFAULT 0,
  faltantes            integer     NOT NULL DEFAULT 0,
  por_reemplazar       integer     NOT NULL DEFAULT 0,
  -- Artículos cuyo estado o marca de reemplazo cambió respecto de como estaban.
  cambios              integer     NOT NULL DEFAULT 0,
  created_at           timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT rentas_inventario_revisiones_propiedad_fk
    FOREIGN KEY (propiedad_id, company_id)
    REFERENCES public.rentas_propiedades (id, company_id) ON DELETE CASCADE,
  -- Para que los artículos de la revisión hereden empresa y propiedad por FK.
  CONSTRAINT rentas_inventario_revisiones_id_alcance_key UNIQUE (id, company_id, propiedad_id)
);

COMMENT ON TABLE public.rentas_inventario_revisiones IS
  'Manejo de Rentas: cada revisión del inventario de una propiedad (quién, cuándo, totales). La escribe sólo rentas_inventario_registrar_revision().';

CREATE INDEX IF NOT EXISTS idx_rentas_inv_revisiones_propiedad
  ON public.rentas_inventario_revisiones (propiedad_id, fecha DESC, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_rentas_inv_revisiones_company
  ON public.rentas_inventario_revisiones (company_id, created_at DESC);

CREATE TABLE IF NOT EXISTS public.rentas_inventario_revision_items (
  id                 uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
  revision_id        uuid        NOT NULL,
  company_id         uuid        NOT NULL,
  propiedad_id       uuid        NOT NULL,
  -- NULL cuando el artículo se eliminó después: la copia de abajo se conserva.
  articulo_id        uuid        REFERENCES public.rentas_inventario(id) ON DELETE SET NULL,
  nombre             text        NOT NULL,
  categoria          text        NOT NULL,
  ambiente           text,
  cantidad           integer     NOT NULL,
  estado_anterior    text        NOT NULL,
  estado             text        NOT NULL,
  requiere_reemplazo boolean     NOT NULL DEFAULT false,
  nota               text,
  CONSTRAINT rentas_inv_revision_items_revision_fk
    FOREIGN KEY (revision_id, company_id, propiedad_id)
    REFERENCES public.rentas_inventario_revisiones (id, company_id, propiedad_id) ON DELETE CASCADE,
  CONSTRAINT rentas_inv_revision_items_estado_check
    CHECK (estado IN ('bueno', 'regular', 'danado', 'faltante')
           AND estado_anterior IN ('bueno', 'regular', 'danado', 'faltante'))
);

-- Llave directa a la empresa, además de la compuesta hacia la revisión: toda
-- columna company_id de `public` lleva la suya (lo exige la purga de empresas,
-- supabase/tests/purgar_empresa). Va aparte del CREATE TABLE para que aplicar la
-- migración dos veces la deje igual.
ALTER TABLE public.rentas_inventario_revision_items DROP CONSTRAINT IF EXISTS rentas_inv_revision_items_company_fk;
ALTER TABLE public.rentas_inventario_revision_items ADD CONSTRAINT rentas_inv_revision_items_company_fk
  FOREIGN KEY (company_id) REFERENCES public.companies(id) ON DELETE CASCADE;

COMMENT ON TABLE public.rentas_inventario_revision_items IS
  'Manejo de Rentas: foto de cada artículo en una revisión (estado anterior y nuevo, reemplazo, nota). Copia inmutable para el acta.';

CREATE INDEX IF NOT EXISTS idx_rentas_inv_revision_items_revision
  ON public.rentas_inventario_revision_items (revision_id);
CREATE INDEX IF NOT EXISTS idx_rentas_inv_revision_items_articulo
  ON public.rentas_inventario_revision_items (articulo_id) WHERE articulo_id IS NOT NULL;

ALTER TABLE public.rentas_inventario_revisiones     ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.rentas_inventario_revision_items ENABLE ROW LEVEL SECURITY;

-- Sólo lectura para clientes: se escribe únicamente desde la función.
REVOKE ALL ON public.rentas_inventario_revisiones, public.rentas_inventario_revision_items FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.rentas_inventario_revisiones, public.rentas_inventario_revision_items TO authenticated;
GRANT ALL ON public.rentas_inventario_revisiones, public.rentas_inventario_revision_items TO service_role;

-- La MISMA regla de lectura que `rentas_inventario_select`.
DROP POLICY IF EXISTS rentas_inventario_revisiones_select ON public.rentas_inventario_revisiones;
CREATE POLICY rentas_inventario_revisiones_select ON public.rentas_inventario_revisiones FOR SELECT TO authenticated
  USING ((SELECT public.is_super_admin())
         OR (company_id = (SELECT public.get_my_company_id())
             AND (SELECT public.rentas_servicio_activo())
             AND public.rentas_propiedad_accesible(propiedad_id)
             AND (SELECT COALESCE(public.user_has_permission('rentas.inventario.view'), false))));

DROP POLICY IF EXISTS rentas_inventario_revision_items_select ON public.rentas_inventario_revision_items;
CREATE POLICY rentas_inventario_revision_items_select ON public.rentas_inventario_revision_items FOR SELECT TO authenticated
  USING ((SELECT public.is_super_admin())
         OR (company_id = (SELECT public.get_my_company_id())
             AND (SELECT public.rentas_servicio_activo())
             AND public.rentas_propiedad_accesible(propiedad_id)
             AND (SELECT COALESCE(public.user_has_permission('rentas.inventario.view'), false))));

-- ─── 3. Registrar una revisión ──────────────────────────────────────────────
-- p_items: [{ "articulo_id": uuid, "estado": text, "requiere_reemplazo": bool, "nota": text|null }, …]
-- Sólo los artículos que la persona revisó: los demás quedan como estaban y sin
-- fecha de revisión nueva.
CREATE OR REPLACE FUNCTION public.rentas_inventario_registrar_revision(
  p_propiedad uuid,
  p_notas     text,
  p_items     jsonb
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $fn$
DECLARE
  v_uid      uuid := (SELECT auth.uid());
  v_company  uuid;
  v_zona     text;
  v_fecha    date;
  v_nombre   text;
  v_revision uuid;
  v_total    integer;
BEGIN
  -- Las mismas compuertas que la política de UPDATE de rentas_inventario. Van
  -- aquí porque la función corre como dueña de las tablas, sin RLS.
  IF v_uid IS NULL
     OR NOT COALESCE(public.rentas_servicio_activo(), false)
     OR NOT COALESCE(public.rentas_propiedad_accesible(p_propiedad), false)
     OR NOT COALESCE(public.user_has_permission('rentas.inventario.view'), false)
     OR NOT COALESCE(public.user_has_permission('rentas.inventario.edit'), false) THEN
    RAISE EXCEPTION 'RENTAS_REVISION_SIN_PERMISO: no puedes registrar revisiones del inventario de esta propiedad'
      USING ERRCODE = 'insufficient_privilege';
  END IF;

  -- rentas_propiedad_accesible ya garantizó que la propiedad es de la empresa de quien llama.
  SELECT p.company_id, c.timezone INTO v_company, v_zona
    FROM public.rentas_propiedades p JOIN public.companies c ON c.id = p.company_id
   WHERE p.id = p_propiedad;

  IF p_items IS NULL OR pg_catalog.jsonb_typeof(p_items) <> 'array' THEN
    RAISE EXCEPTION 'RENTAS_REVISION_VACIA: la revisión no trae artículos' USING ERRCODE = 'check_violation';
  END IF;
  v_total := pg_catalog.jsonb_array_length(p_items);
  IF v_total = 0 THEN
    RAISE EXCEPTION 'RENTAS_REVISION_VACIA: la revisión no trae artículos' USING ERRCODE = 'check_violation';
  END IF;
  IF v_total > 2000 THEN
    RAISE EXCEPTION 'RENTAS_REVISION_DEMASIADOS: una revisión admite hasta 2000 artículos' USING ERRCODE = 'check_violation';
  END IF;

  IF EXISTS (
    SELECT 1 FROM pg_catalog.jsonb_array_elements(p_items) e
     WHERE pg_catalog.jsonb_typeof(e) <> 'object'
        OR COALESCE(e->>'estado', '') NOT IN ('bueno', 'regular', 'danado', 'faltante')
        OR COALESCE(e->>'articulo_id', '') !~ '^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$'
        OR (e ? 'requiere_reemplazo' AND pg_catalog.jsonb_typeof(e->'requiere_reemplazo') NOT IN ('boolean', 'null'))
  ) THEN
    RAISE EXCEPTION 'RENTAS_REVISION_INVALIDA: cada artículo lleva su id y un estado válido' USING ERRCODE = 'check_violation';
  END IF;

  IF (SELECT pg_catalog.count(DISTINCT e->>'articulo_id') FROM pg_catalog.jsonb_array_elements(p_items) e) <> v_total THEN
    RAISE EXCEPTION 'RENTAS_REVISION_REPETIDO: un artículo aparece más de una vez en la revisión' USING ERRCODE = 'check_violation';
  END IF;

  -- Todos los artículos son de ESTA propiedad (y por tanto de esta empresa).
  -- FOR UPDATE: dos revisiones simultáneas de la misma propiedad se ordenan.
  IF (SELECT pg_catalog.count(*) FROM (
        SELECT 1 FROM public.rentas_inventario i
         WHERE i.propiedad_id = p_propiedad AND i.company_id = v_company
           AND i.id IN (SELECT (e->>'articulo_id')::uuid FROM pg_catalog.jsonb_array_elements(p_items) e)
           FOR UPDATE) x) <> v_total THEN
    RAISE EXCEPTION 'RENTAS_REVISION_ARTICULO_AJENO: algún artículo ya no existe o no es de esta propiedad'
      USING ERRCODE = 'check_violation';
  END IF;

  BEGIN
    v_fecha := (pg_catalog.now() AT TIME ZONE v_zona)::date;
  EXCEPTION WHEN OTHERS THEN
    v_fecha := (pg_catalog.now() AT TIME ZONE 'America/Guatemala')::date;
  END;

  SELECT COALESCE(NULLIF(pg_catalog.btrim(u.full_name), ''), 'Usuario') INTO v_nombre
    FROM public.app_users u WHERE u.id = v_uid;

  INSERT INTO public.rentas_inventario_revisiones (company_id, propiedad_id, fecha, realizada_por, realizada_por_nombre, notas)
  VALUES (v_company, p_propiedad, v_fecha, v_uid, COALESCE(v_nombre, 'Usuario'), NULLIF(pg_catalog.btrim(p_notas), ''))
  RETURNING id INTO v_revision;

  INSERT INTO public.rentas_inventario_revision_items
    (revision_id, company_id, propiedad_id, articulo_id, nombre, categoria, ambiente, cantidad,
     estado_anterior, estado, requiere_reemplazo, nota)
  SELECT v_revision, v_company, p_propiedad, i.id, i.nombre, i.categoria, i.ambiente, i.cantidad,
         i.estado, e->>'estado', COALESCE((e->>'requiere_reemplazo')::boolean, false),
         NULLIF(pg_catalog.btrim(pg_catalog."left"(e->>'nota', 500)), '')
    FROM pg_catalog.jsonb_array_elements(p_items) e
    JOIN public.rentas_inventario i ON i.id = (e->>'articulo_id')::uuid;

  UPDATE public.rentas_inventario_revisiones r
     SET articulos      = t.articulos,
         buenos         = t.buenos,
         regulares      = t.regulares,
         danados        = t.danados,
         faltantes      = t.faltantes,
         por_reemplazar = t.por_reemplazar,
         cambios        = t.cambios
    FROM (
      SELECT pg_catalog.count(*)                                             AS articulos,
             pg_catalog.count(*) FILTER (WHERE it.estado = 'bueno')          AS buenos,
             pg_catalog.count(*) FILTER (WHERE it.estado = 'regular')        AS regulares,
             pg_catalog.count(*) FILTER (WHERE it.estado = 'danado')         AS danados,
             pg_catalog.count(*) FILTER (WHERE it.estado = 'faltante')       AS faltantes,
             pg_catalog.count(*) FILTER (WHERE it.requiere_reemplazo)        AS por_reemplazar,
             pg_catalog.count(*) FILTER (WHERE it.estado <> it.estado_anterior
                                            OR it.requiere_reemplazo <> i.requiere_reemplazo) AS cambios
        FROM public.rentas_inventario_revision_items it
        JOIN public.rentas_inventario i ON i.id = it.articulo_id
       WHERE it.revision_id = v_revision
    ) t
   WHERE r.id = v_revision;

  -- El inventario queda como lo dejó la revisión.
  UPDATE public.rentas_inventario i
     SET estado             = it.estado,
         requiere_reemplazo = it.requiere_reemplazo,
         nota_revision      = it.nota,
         fecha_revision     = v_fecha
    FROM public.rentas_inventario_revision_items it
   WHERE it.revision_id = v_revision AND it.articulo_id = i.id;

  RETURN v_revision;
END;
$fn$;

COMMENT ON FUNCTION public.rentas_inventario_registrar_revision(uuid, text, jsonb) IS
  'Registra una revisión del inventario de una propiedad: crea el historial y actualiza estado, reemplazo y fecha de cada artículo revisado, en una transacción. Exige rentas.inventario.edit sobre una propiedad accesible.';

REVOKE ALL ON FUNCTION public.rentas_inventario_registrar_revision(uuid, text, jsonb) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.rentas_inventario_registrar_revision(uuid, text, jsonb) TO authenticated;
