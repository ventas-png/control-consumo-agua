-- ════════════════════════════════════════════════════════════════════════════
-- Portal del residente · ENLACE DE INVITACIÓN de un solo uso por unidad.
--
-- POR QUÉ. En Condominios › Portal Resid. › Mi unidad el staff «generaba» un
-- enlace `https://…/portal/<token>` que se guardaba en `unidades.token_portal`
-- (20260424000061), pero NADA lo leía: no había ruta, RPC ni edge function que
-- resolviera el token. El propietario que lo abría caía en la landing. Además el
-- token no vencía, no era de un solo uso y `portal_mis_unidades()` (que devuelve
-- `to_jsonb(u.*)`) se lo entregaba a cualquier residente de la unidad, también a
-- inquilinos y familiares.
--
-- QUÉ AGREGA
--   1. `portal_invitaciones_unidad`: una fila por enlace emitido. Estados
--      pendiente → usada | revocada | vencida. Vence a los 7 días. Como mucho
--      UNA pendiente por unidad (índice único parcial). Lectura sólo para el
--      staff que puede emitirla (owner/admin/operador del proyecto, super
--      admin); sin policies de escritura: todo pasa por las funciones de abajo.
--   2. `generar_invitacion_portal_unidad(unidad)` (authenticated, staff):
--      revoca la pendiente anterior y emite una nueva (token de 64 hex).
--   3. `preview_invitacion_portal_unidad(token)` (SÓLO service_role): lo que la
--      página pública necesita para pintar el formulario. No expone DPI, NIT ni
--      fecha de nacimiento, sólo si ya están registrados.
--   4. `reclamar_invitacion_portal_unidad(token, user_id, datos…)` (SÓLO
--      service_role): en UNA transacción actualiza/crea la ficha del cliente,
--      lo vincula como PROPIETARIO de la unidad, crea su perfil `app_users`
--      (role 'cliente') y marca el enlace como usado. La llama la edge function
--      `portal-invitacion-unidad` después de crear el login en Auth.
--   5. Migra los `unidades.token_portal` existentes a invitaciones pendientes
--      (7 días desde hoy) para que los enlaces ya compartidos empiecen a
--      funcionar, y deja `token_portal` en NULL (cierra la fuga por
--      `portal_mis_unidades`). Las columnas viejas quedan deprecadas.
--
-- Los errores de NEGOCIO del reclamo (enlace usado, vencido, DPI en uso…) se
-- devuelven como `{ok:false, codigo}` en lugar de RAISE: así el marcado
-- 'vencida' sí se confirma y la edge function puede deshacer el login de Auth.
--
-- REVERSA
--   DROP FUNCTION IF EXISTS public.reclamar_invitacion_portal_unidad(text, uuid, text, text, text, text, text, date);
--   DROP FUNCTION IF EXISTS public.preview_invitacion_portal_unidad(text);
--   DROP FUNCTION IF EXISTS public.generar_invitacion_portal_unidad(uuid);
--   DROP FUNCTION IF EXISTS public.invitacion_portal_propietario(uuid);
--   UPDATE public.unidades u SET token_portal = i.token
--     FROM public.portal_invitaciones_unidad i
--    WHERE i.unidad_id = u.id AND i.estado = 'pendiente' AND length(i.token) = 32;
--   DROP TABLE IF EXISTS public.portal_invitaciones_unidad;
-- ════════════════════════════════════════════════════════════════════════════

-- ── 1) Tabla ─────────────────────────────────────────────────────────────────
-- IDEMPOTENTE: re-aplicarla no cambia nada (IF NOT EXISTS en la tabla y los
-- índices, DROP POLICY IF EXISTS, CREATE OR REPLACE en las funciones; la
-- migración de token_portal no repite porque la columna ya quedó en NULL). Lo
-- comprueba supabase/tests/portal_invitaciones_unidad/run.sh aplicándola dos veces.
CREATE TABLE IF NOT EXISTS public.portal_invitaciones_unidad (
  id              uuid        NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  company_id      uuid        NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
  project_id      uuid        NOT NULL REFERENCES public.projects(id)  ON DELETE CASCADE,
  unidad_id       uuid        NOT NULL REFERENCES public.unidades(id)  ON DELETE CASCADE,
  token           text        NOT NULL UNIQUE CHECK (length(token) >= 32),
  estado          text        NOT NULL DEFAULT 'pendiente'
                              CHECK (estado IN ('pendiente', 'usada', 'revocada', 'vencida')),
  expires_at      timestamptz NOT NULL DEFAULT (now() + interval '7 days'),
  created_by      uuid        REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at      timestamptz NOT NULL DEFAULT now(),
  used_at         timestamptz,
  used_cliente_id uuid        REFERENCES public.clientes(id) ON DELETE SET NULL,
  used_user_id    uuid        REFERENCES auth.users(id) ON DELETE SET NULL,
  -- Nombre con el que se registró (la tarjeta del staff muestra «Usado por …»).
  used_nombre     text
);

COMMENT ON TABLE public.portal_invitaciones_unidad IS
  'Enlaces de un solo uso (/portal/<token>) con los que el propietario de una unidad actualiza sus datos y crea su cuenta del portal. Escrituras sólo vía generar_/reclamar_invitacion_portal_unidad.';

CREATE INDEX IF NOT EXISTS idx_portal_invitaciones_unidad_unidad
  ON public.portal_invitaciones_unidad (unidad_id, created_at DESC);
-- Una sola invitación PENDIENTE por unidad: emitir otra revoca la anterior.
CREATE UNIQUE INDEX IF NOT EXISTS uq_portal_invitaciones_unidad_pendiente
  ON public.portal_invitaciones_unidad (unidad_id) WHERE estado = 'pendiente';

ALTER TABLE public.portal_invitaciones_unidad ENABLE ROW LEVEL SECURITY;

-- El token es una credencial al portador (quien lo tenga crea la cuenta del
-- propietario): sólo lo ve quien también puede emitirlo. Sin rama de viewer.
DROP POLICY IF EXISTS portal_invitaciones_unidad_select ON public.portal_invitaciones_unidad;
CREATE POLICY portal_invitaciones_unidad_select ON public.portal_invitaciones_unidad
  FOR SELECT TO authenticated
  USING (
    public.has_super_admin_access()
    OR public.has_company_owner_company_access(company_id)
    OR public.has_admin_project_access(project_id)
    OR public.has_operator_project_access(project_id)
  );

REVOKE ALL ON public.portal_invitaciones_unidad FROM anon;
REVOKE INSERT, UPDATE, DELETE, TRUNCATE ON public.portal_invitaciones_unidad FROM authenticated;

-- ── 2) Helper: cliente PROPIETARIO de la unidad ──────────────────────────────
-- Misma fuente que mis_unidad_roles(): unidades.cliente_id (legacy) primero,
-- luego la membresía 'propietario' activa más antigua de unidad_residentes.
CREATE OR REPLACE FUNCTION public.invitacion_portal_propietario(p_unidad_id uuid)
RETURNS uuid
LANGUAGE sql
STABLE
SET search_path = ''
AS $$
  SELECT x.cliente_id
  FROM (
    SELECT u.cliente_id, 0 AS prio, NULL::timestamptz AS desde
      FROM public.unidades u
     WHERE u.id = p_unidad_id AND u.cliente_id IS NOT NULL
    UNION ALL
    SELECT ur.cliente_id, 1, ur.created_at
      FROM public.unidad_residentes ur
     WHERE ur.unidad_id = p_unidad_id AND ur.tipo = 'propietario' AND ur.activo
  ) x
  ORDER BY x.prio, x.desde
  LIMIT 1
$$;
REVOKE ALL ON FUNCTION public.invitacion_portal_propietario(uuid) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.invitacion_portal_propietario(uuid) FROM anon;
REVOKE ALL ON FUNCTION public.invitacion_portal_propietario(uuid) FROM authenticated;
GRANT EXECUTE ON FUNCTION public.invitacion_portal_propietario(uuid) TO service_role;

-- ── 3) Emitir (staff) ────────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION public.generar_invitacion_portal_unidad(p_unidad_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_u   record;
  v_inv public.portal_invitaciones_unidad;
BEGIN
  SELECT u.id, u.company_id, u.project_id, u.activo
    INTO v_u
    FROM public.unidades u
   WHERE u.id = p_unidad_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Unidad no encontrada.' USING ERRCODE = 'no_data_found';
  END IF;

  -- `IS NOT TRUE` y no `NOT (...)`: para una sesión sin perfil (o sin JWT) los
  -- helpers devuelven NULL, y `IF NOT NULL` no entra: sería fail-open
  -- (lo vigila supabase/tests/fail_open_sin_perfil).
  IF (
    auth.uid() IS NOT NULL
    AND (
      public.has_super_admin_access()
      OR public.has_company_owner_company_access(v_u.company_id)
      OR public.has_admin_project_access(v_u.project_id)
      OR public.has_operator_project_access(v_u.project_id)
    )
  ) IS NOT TRUE THEN
    RAISE EXCEPTION 'No autorizado para generar el enlace de esta unidad.' USING ERRCODE = '42501';
  END IF;

  IF v_u.activo IS FALSE THEN
    RAISE EXCEPTION 'La unidad está inactiva.' USING ERRCODE = 'check_violation';
  END IF;
  IF v_u.company_id IS NULL OR v_u.project_id IS NULL THEN
    RAISE EXCEPTION 'La unidad no tiene empresa o proyecto asignado.' USING ERRCODE = 'check_violation';
  END IF;

  -- Serializa dos «Regenerar» simultáneos de la misma unidad (el índice único
  -- parcial haría fallar al segundo; con el lock simplemente espera su turno).
  PERFORM pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('portal_inv:' || p_unidad_id::text, 0));

  UPDATE public.portal_invitaciones_unidad
     SET estado = 'revocada'
   WHERE unidad_id = p_unidad_id AND estado = 'pendiente';

  INSERT INTO public.portal_invitaciones_unidad (company_id, project_id, unidad_id, token, created_by)
  VALUES (
    v_u.company_id, v_u.project_id, v_u.id,
    replace(gen_random_uuid()::text, '-', '') || replace(gen_random_uuid()::text, '-', ''),
    auth.uid()
  )
  RETURNING * INTO v_inv;

  RETURN jsonb_build_object(
    'id',         v_inv.id,
    'token',      v_inv.token,
    'estado',     v_inv.estado,
    'expires_at', v_inv.expires_at,
    'created_at', v_inv.created_at
  );
END;
$$;
REVOKE ALL ON FUNCTION public.generar_invitacion_portal_unidad(uuid) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.generar_invitacion_portal_unidad(uuid) FROM anon;
GRANT EXECUTE ON FUNCTION public.generar_invitacion_portal_unidad(uuid) TO authenticated;

-- ── 4) Preview (sólo service_role: la llama la edge function pública) ───────
CREATE OR REPLACE FUNCTION public.preview_invitacion_portal_unidad(p_token text)
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_inv        public.portal_invitaciones_unidad;
  v_u          public.unidades;
  v_cli        public.clientes;
  v_cliente_id uuid;
  v_empresa    text;
  v_proyecto   text;
BEGIN
  IF p_token IS NULL OR length(btrim(p_token)) < 32 THEN
    RETURN jsonb_build_object('estado', 'no_encontrada');
  END IF;

  SELECT * INTO v_inv FROM public.portal_invitaciones_unidad WHERE token = btrim(p_token);
  IF NOT FOUND THEN
    RETURN jsonb_build_object('estado', 'no_encontrada');
  END IF;

  SELECT c.nombre INTO v_empresa  FROM public.companies c WHERE c.id = v_inv.company_id;
  SELECT p.nombre INTO v_proyecto FROM public.projects  p WHERE p.id = v_inv.project_id;

  IF v_inv.estado <> 'pendiente' THEN
    RETURN jsonb_build_object('estado', v_inv.estado, 'company_nombre', v_empresa);
  END IF;
  IF v_inv.expires_at <= now() THEN
    RETURN jsonb_build_object('estado', 'vencida', 'company_nombre', v_empresa);
  END IF;

  SELECT * INTO v_u FROM public.unidades WHERE id = v_inv.unidad_id;
  IF NOT FOUND OR v_u.activo IS FALSE THEN
    RETURN jsonb_build_object('estado', 'revocada', 'company_nombre', v_empresa);
  END IF;

  v_cliente_id := public.invitacion_portal_propietario(v_u.id);
  IF v_cliente_id IS NOT NULL
     AND EXISTS (SELECT 1 FROM public.app_users au WHERE au.cliente_id = v_cliente_id) THEN
    RETURN jsonb_build_object('estado', 'ya_tiene_cuenta', 'company_nombre', v_empresa);
  END IF;

  IF v_cliente_id IS NOT NULL THEN
    SELECT * INTO v_cli FROM public.clientes WHERE id = v_cliente_id;
  END IF;

  RETURN jsonb_build_object(
    'estado',          'valida',
    'company_nombre',  v_empresa,
    'project_nombre',  v_proyecto,
    'expires_at',      v_inv.expires_at,
    'unidad', jsonb_build_object(
      'nombre', v_u.nombre,
      'tipo',   v_u.tipo,
      'piso',   v_u.piso
    ),
    'datos', jsonb_build_object(
      'nombre',   COALESCE(v_cli.nombre,   v_u.propietario_nombre),
      'email',    COALESCE(v_cli.email,    v_u.propietario_email),
      'telefono', COALESCE(v_cli.telefono, v_u.propietario_telefono)
    ),
    'tiene_dpi',              v_cli.cui_dui IS NOT NULL,
    'tiene_nit',              v_cli.nit IS NOT NULL,
    'tiene_fecha_nacimiento', v_cli.fecha_nacimiento IS NOT NULL
  );
END;
$$;
REVOKE ALL ON FUNCTION public.preview_invitacion_portal_unidad(text) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.preview_invitacion_portal_unidad(text) FROM anon;
REVOKE ALL ON FUNCTION public.preview_invitacion_portal_unidad(text) FROM authenticated;
GRANT EXECUTE ON FUNCTION public.preview_invitacion_portal_unidad(text) TO service_role;

-- ── 5) Reclamar (sólo service_role) ─────────────────────────────────────────
-- p_user_id: el auth user que la edge function acaba de crear. Si esto devuelve
-- ok:false o lanza, la edge function borra ese auth user (rollback manual).
CREATE OR REPLACE FUNCTION public.reclamar_invitacion_portal_unidad(
  p_token            text,
  p_user_id          uuid,
  p_nombre           text,
  p_email            text,
  p_telefono         text,
  p_cui_dui          text DEFAULT NULL,
  p_nit              text DEFAULT NULL,
  p_fecha_nacimiento date DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_inv        public.portal_invitaciones_unidad;
  v_u          public.unidades;
  v_cliente_id uuid;
BEGIN
  p_nombre   := NULLIF(btrim(p_nombre), '');
  p_email    := NULLIF(lower(btrim(p_email)), '');
  p_telefono := NULLIF(btrim(p_telefono), '');
  p_cui_dui  := NULLIF(btrim(p_cui_dui), '');
  p_nit      := NULLIF(btrim(p_nit), '');
  IF p_user_id IS NULL OR p_nombre IS NULL OR p_email IS NULL OR p_telefono IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'codigo', 'datos_incompletos');
  END IF;

  -- FOR UPDATE: dos reclamos simultáneos del mismo enlace se serializan aquí;
  -- el segundo ve estado 'usada' y no crea nada.
  SELECT * INTO v_inv
    FROM public.portal_invitaciones_unidad
   WHERE token = btrim(p_token)
   FOR UPDATE;
  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'codigo', 'no_encontrada');
  END IF;
  IF v_inv.estado <> 'pendiente' THEN
    RETURN jsonb_build_object('ok', false, 'codigo', v_inv.estado);
  END IF;
  IF v_inv.expires_at <= now() THEN
    UPDATE public.portal_invitaciones_unidad SET estado = 'vencida' WHERE id = v_inv.id;
    RETURN jsonb_build_object('ok', false, 'codigo', 'vencida');
  END IF;

  SELECT * INTO v_u FROM public.unidades WHERE id = v_inv.unidad_id FOR UPDATE;
  IF NOT FOUND OR v_u.activo IS FALSE THEN
    RETURN jsonb_build_object('ok', false, 'codigo', 'revocada');
  END IF;

  v_cliente_id := public.invitacion_portal_propietario(v_u.id);
  IF v_cliente_id IS NOT NULL
     AND EXISTS (SELECT 1 FROM public.app_users au WHERE au.cliente_id = v_cliente_id) THEN
    RETURN jsonb_build_object('ok', false, 'codigo', 'ya_tiene_cuenta');
  END IF;

  -- El DPI es único global (clientes_cui_dui_unique). No se «adopta» la ficha
  -- de otra persona por teclear su DPI: se pide resolverlo con la administración.
  IF p_cui_dui IS NOT NULL AND EXISTS (
    SELECT 1 FROM public.clientes c
     WHERE c.cui_dui = p_cui_dui AND c.id IS DISTINCT FROM v_cliente_id
  ) THEN
    RETURN jsonb_build_object('ok', false, 'codigo', 'dpi_en_uso');
  END IF;

  IF v_cliente_id IS NOT NULL THEN
    UPDATE public.clientes
       SET nombre             = p_nombre,
           email              = p_email,
           telefono           = p_telefono,
           cui_dui            = COALESCE(p_cui_dui, cui_dui),
           nit                = COALESCE(p_nit, nit),
           fecha_nacimiento   = COALESCE(p_fecha_nacimiento, fecha_nacimiento),
           puede_crear_cuenta = true,
           updated_at         = now()
     WHERE id = v_cliente_id;
  ELSE
    INSERT INTO public.clientes
      (nombre, codigo, email, telefono, cui_dui, nit, fecha_nacimiento, puede_crear_cuenta, project_id)
    VALUES
      (p_nombre,
       -- clientes.codigo es NOT NULL UNIQUE; mismo patrón que 'INQ-' en
       -- portal_registrar_inquilino (20260822000000).
       'PROP-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 8)),
       p_email, p_telefono, p_cui_dui, p_nit, p_fecha_nacimiento, true, v_u.project_id)
    RETURNING id INTO v_cliente_id;
  END IF;

  -- Vínculo empresa ↔ cliente (el staff lo ve y administra como a cualquier cliente).
  INSERT INTO public.company_clientes (company_id, cliente_id, added_by)
  VALUES (v_u.company_id, v_cliente_id, p_user_id)
  ON CONFLICT (company_id, cliente_id) DO NOTHING;

  -- Membresía de PROPIETARIO (company/project derivados de la unidad).
  INSERT INTO public.unidad_residentes (unidad_id, cliente_id, company_id, project_id, tipo, activo)
  VALUES (v_u.id, v_cliente_id, v_u.company_id, v_u.project_id, 'propietario', true)
  ON CONFLICT (unidad_id, cliente_id)
  DO UPDATE SET tipo = 'propietario', activo = true, updated_at = now();

  -- Ficha de la unidad: contacto del propietario al día; el vínculo legacy
  -- (cliente_id) sólo se llena si estaba vacío.
  UPDATE public.unidades
     SET propietario_nombre   = p_nombre,
         propietario_email    = p_email,
         propietario_telefono = p_telefono,
         cliente_id           = COALESCE(cliente_id, v_cliente_id)
   WHERE id = v_u.id;

  -- Perfil del portal. company_id queda NULL (trg_cliente_sin_company_id).
  INSERT INTO public.app_users (id, full_name, role, cliente_id, activo)
  VALUES (p_user_id, p_nombre, 'cliente', v_cliente_id, true);

  UPDATE public.portal_invitaciones_unidad
     SET estado          = 'usada',
         used_at         = now(),
         used_cliente_id = v_cliente_id,
         used_user_id    = p_user_id,
         used_nombre     = p_nombre
   WHERE id = v_inv.id;

  RETURN jsonb_build_object('ok', true, 'cliente_id', v_cliente_id, 'unidad_id', v_u.id);
END;
$$;
REVOKE ALL ON FUNCTION public.reclamar_invitacion_portal_unidad(text, uuid, text, text, text, text, text, date) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.reclamar_invitacion_portal_unidad(text, uuid, text, text, text, text, text, date) FROM anon;
REVOKE ALL ON FUNCTION public.reclamar_invitacion_portal_unidad(text, uuid, text, text, text, text, text, date) FROM authenticated;
GRANT EXECUTE ON FUNCTION public.reclamar_invitacion_portal_unidad(text, uuid, text, text, text, text, text, date) TO service_role;

-- ── 6) Migrar los enlaces ya emitidos y cerrar la columna vieja ─────────────
INSERT INTO public.portal_invitaciones_unidad (company_id, project_id, unidad_id, token, expires_at)
SELECT u.company_id, u.project_id, u.id, u.token_portal, now() + interval '7 days'
  FROM public.unidades u
 WHERE u.token_portal IS NOT NULL
   AND length(u.token_portal) >= 32
   AND u.company_id IS NOT NULL
   AND u.project_id IS NOT NULL
ON CONFLICT DO NOTHING;

UPDATE public.unidades SET token_portal = NULL WHERE token_portal IS NOT NULL;

COMMENT ON COLUMN public.unidades.token_portal IS
  'DEPRECADA (20261231002100): los enlaces del portal viven en portal_invitaciones_unidad. Siempre NULL; se elimina en una migración posterior.';
COMMENT ON COLUMN public.unidades.portal_activo IS
  'DEPRECADA (20261231002100): nunca se leyó. Se elimina en una migración posterior.';
