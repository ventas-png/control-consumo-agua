-- ════════════════════════════════════════════════════════════════════════════
-- Manejo de Rentas · el aviso de «toca revisar el inventario» también por correo
-- ════════════════════════════════════════════════════════════════════════════
--
-- POR QUÉ
-- 20261231001700 dejó la periodicidad de revisión por propiedad y un aviso EN
-- PANTALLA cuando toca o está vencida. Quien revisa no vive en esa pestaña: se
-- entera cuando entra. Ahora cada persona puede pedir que ese mismo aviso le
-- llegue a su correo.
--
-- LO QUE HACE
--   1. `rentas_inventario_avisos_correo`: una fila por persona que lo ACTIVÓ.
--      Sin fila = no recibe correos. Lo decide cada quien para sí mismo, desde
--      Rentas › Inventario; nadie se lo activa a otro.
--   2. `rentas_inventario_avisos_log`: qué aviso ya se le mandó a quién
--      (persona, propiedad, fecha en que tocaba). Es el candado para no repetir:
--      una revisión que tocaba el día 10 se avisa UNA vez, no cada mañana.
--   3. `enqueue_avisos_revision_inventario()` + cron diario. Por cada persona
--      que lo activó, junta las propiedades cuya revisión ya toca y que aún no
--      se le avisaron, y le encola UN correo con la lista (no uno por propiedad).
--
-- A QUIÉN LE LLEGA Y POR QUÉ PROPIEDADES
--   Sólo a quien lo activó y HOY puede revisar: cuenta activa, de la empresa,
--   no residente, con `rentas.inventario.view` y `.edit`, y con el servicio de
--   Rentas contratado y la empresa activa. Y sólo por las propiedades que esa
--   persona alcanza (las independientes, y las de los proyectos a los que tiene
--   acceso), que tengan periodicidad, artículos registrados y no estén inactivas.
--   Es la misma regla con la que la pantalla le deja registrar una revisión: no
--   se le avisa de algo que no podría atender. Si pierde el permiso deja de
--   recibirlos sin tener que desactivar nada.
--
-- CUÁNDO TOCA
--   · Con revisiones previas: última revisión + periodicidad ≤ hoy.
--   · Nunca revisada: toca desde ya (igual que el «Nunca revisada» de la
--     pantalla). Se avisa una sola vez.
--   «Hoy» se mide en la zona horaria de la empresa.
--
-- DESDE QUÉ CUENTA SALE
--   La de Gmail de la empresa si tiene una conectada; si no, la de la
--   plataforma. Si no hay ninguna, NO se registra el aviso como enviado: saldrá
--   el día que se conecte una cuenta. El correo se arma con la plantilla
--   `revision_inventario` de la función send-email (cola email_send_queue, con
--   sus reintentos).
--
-- LO QUE **NO** HACE
--   · No cambia el aviso en pantalla ni quién puede revisar.
--   · No insiste: si la revisión sigue sin hacerse, no manda recordatorios
--     diarios. Vuelve a avisar cuando toque la siguiente.
--   · No activa el correo a nadie: nace apagado para todas las personas.
--
-- IDEMPOTENTE: se puede aplicar dos veces.
--
-- REVERSA: scripts/reversion-rentas-inventario-avisos-correo.sql
-- ════════════════════════════════════════════════════════════════════════════

-- ─── 1. Quién pidió el correo ───────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS public.rentas_inventario_avisos_correo (
  user_id    uuid        PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  company_id uuid        NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now()
);

COMMENT ON TABLE public.rentas_inventario_avisos_correo IS
  'Manejo de Rentas: personas que pidieron recibir por correo el aviso de revisión de inventario. Sin fila = no recibe. Cada quien administra la suya.';

CREATE INDEX IF NOT EXISTS idx_rentas_inv_avisos_correo_company
  ON public.rentas_inventario_avisos_correo (company_id);

ALTER TABLE public.rentas_inventario_avisos_correo ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.rentas_inventario_avisos_correo FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, DELETE ON public.rentas_inventario_avisos_correo TO authenticated;
GRANT ALL ON public.rentas_inventario_avisos_correo TO service_role;

-- La fila es de quien la crea y de SU empresa. No hay UPDATE: se activa
-- (INSERT) o se desactiva (DELETE).
DROP POLICY IF EXISTS rentas_inventario_avisos_correo_select ON public.rentas_inventario_avisos_correo;
CREATE POLICY rentas_inventario_avisos_correo_select ON public.rentas_inventario_avisos_correo FOR SELECT TO authenticated
  USING (user_id = (SELECT auth.uid()));

DROP POLICY IF EXISTS rentas_inventario_avisos_correo_insert ON public.rentas_inventario_avisos_correo;
CREATE POLICY rentas_inventario_avisos_correo_insert ON public.rentas_inventario_avisos_correo FOR INSERT TO authenticated
  WITH CHECK (user_id = (SELECT auth.uid())
              AND company_id = (SELECT public.get_my_company_id()));

DROP POLICY IF EXISTS rentas_inventario_avisos_correo_delete ON public.rentas_inventario_avisos_correo;
CREATE POLICY rentas_inventario_avisos_correo_delete ON public.rentas_inventario_avisos_correo FOR DELETE TO authenticated
  USING (user_id = (SELECT auth.uid()));

-- ─── 2. Qué ya se avisó ─────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS public.rentas_inventario_avisos_log (
  user_id      uuid        NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  propiedad_id uuid        NOT NULL REFERENCES public.rentas_propiedades(id) ON DELETE CASCADE,
  -- Fecha en que tocaba la revisión. Para una propiedad nunca revisada no hay
  -- fecha: se usa el centinela 1970-01-01, así se avisa una sola vez.
  tocaba       date        NOT NULL,
  company_id   uuid        NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
  created_at   timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, propiedad_id, tocaba)
);

COMMENT ON TABLE public.rentas_inventario_avisos_log IS
  'Manejo de Rentas: avisos de revisión de inventario ya enviados por correo (persona, propiedad, fecha en que tocaba). Candado de idempotencia del cron; la escribe sólo enqueue_avisos_revision_inventario().';

CREATE INDEX IF NOT EXISTS idx_rentas_inv_avisos_log_propiedad
  ON public.rentas_inventario_avisos_log (propiedad_id);
CREATE INDEX IF NOT EXISTS idx_rentas_inv_avisos_log_company
  ON public.rentas_inventario_avisos_log (company_id);

ALTER TABLE public.rentas_inventario_avisos_log ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.rentas_inventario_avisos_log FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.rentas_inventario_avisos_log TO authenticated;
GRANT ALL ON public.rentas_inventario_avisos_log TO service_role;

-- Interna: los clientes no la escriben. La lee sólo la plataforma (soporte).
DROP POLICY IF EXISTS rentas_inventario_avisos_log_select ON public.rentas_inventario_avisos_log;
CREATE POLICY rentas_inventario_avisos_log_select ON public.rentas_inventario_avisos_log FOR SELECT TO authenticated
  USING ((SELECT public.is_super_admin()));

-- ─── 3. Encolar los avisos del día ──────────────────────────────────────────
-- `p_ahora` existe para poder PROBAR las fechas (supabase/tests/rentas_inventario_avisos):
-- el cron la llama sin argumentos y rige el reloj de la base.
CREATE OR REPLACE FUNCTION public.enqueue_avisos_revision_inventario(p_ahora timestamptz DEFAULT now())
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $fn$
DECLARE
  v_n          integer := 0;
  v_hoy        date;
  v_plataforma boolean;
  v_lista      text;
  v_cuantas    integer;
  r            record;
BEGIN
  -- ¿Hay cuenta de la plataforma para las empresas sin Gmail propio?
  SELECT EXISTS (SELECT 1 FROM public.company_email_configs c WHERE c.is_active AND c.is_superadmin)
    INTO v_plataforma;

  FOR r IN
    SELECT a.user_id, a.company_id, u.email, au.full_name, c.nombre AS empresa, c.timezone,
           EXISTS (SELECT 1 FROM public.company_email_configs e
                    WHERE e.is_active AND e.company_id = a.company_id) AS gmail_propio
      FROM public.rentas_inventario_avisos_correo a
      JOIN public.app_users au ON au.id = a.user_id
      JOIN auth.users u        ON u.id = a.user_id
      JOIN public.companies c  ON c.id = a.company_id
     WHERE au.activo
       AND au.company_id = a.company_id          -- sigue siendo de esa empresa
       AND COALESCE(au.role, '') <> 'cliente'
       AND c.activa
       AND c.suspended_at IS NULL
       AND COALESCE(c.servicio_rentas, false)
       AND COALESCE(u.email, '') <> ''
       AND public.usuario_tiene_permiso(a.user_id, 'rentas.inventario.view')
       AND public.usuario_tiene_permiso(a.user_id, 'rentas.inventario.edit')
     ORDER BY a.user_id
  LOOP
    -- Sin cuenta desde la que enviar no se registra nada: saldrá cuando la haya.
    CONTINUE WHEN NOT r.gmail_propio AND NOT v_plataforma;

    -- Una zona mal escrita no debe tumbar los avisos de las demás empresas.
    BEGIN
      v_hoy := (p_ahora AT TIME ZONE r.timezone)::date;
    EXCEPTION WHEN OTHERS THEN
      v_hoy := (p_ahora AT TIME ZONE 'America/Guatemala')::date;
    END;

    WITH pendientes AS (
      SELECT p.id, p.nombre,
             (SELECT pg_catalog.max(rv.fecha) FROM public.rentas_inventario_revisiones rv WHERE rv.propiedad_id = p.id) AS ultima,
             p.inventario_revision_dias AS dias
        FROM public.rentas_propiedades p
       WHERE p.company_id = r.company_id
         AND p.inventario_revision_dias IS NOT NULL
         AND p.estado <> 'inactiva'
         AND EXISTS (SELECT 1 FROM public.rentas_inventario i WHERE i.propiedad_id = p.id)
         AND (p.project_id IS NULL OR public.usuario_acceso_a_proyecto(r.user_id, p.project_id))
    ),
    tocan AS (
      SELECT id, nombre, ultima,
             CASE WHEN ultima IS NULL THEN DATE '1970-01-01' ELSE ultima + dias END AS tocaba
        FROM pendientes
       WHERE ultima IS NULL OR ultima + dias <= v_hoy
    ),
    nuevos AS (
      INSERT INTO public.rentas_inventario_avisos_log (user_id, propiedad_id, tocaba, company_id)
      SELECT r.user_id, t.id, t.tocaba, r.company_id FROM tocan t
      ON CONFLICT (user_id, propiedad_id, tocaba) DO NOTHING
      RETURNING propiedad_id
    )
    -- Una línea por propiedad. El HTML lo arma (y escapa) send-email: aquí va texto.
    SELECT pg_catalog.string_agg(
             t.nombre || ' — ' ||
             CASE WHEN t.ultima IS NULL THEN 'nunca se ha revisado'
                  WHEN t.tocaba = v_hoy THEN 'toca hoy'
                  WHEN v_hoy - t.tocaba = 1 THEN 'venció ayer'
                  ELSE 'vencida hace ' || (v_hoy - t.tocaba) || ' días' END
             || CASE WHEN t.ultima IS NULL THEN ''
                     ELSE ' (última revisión: ' || pg_catalog.to_char(t.ultima, 'DD/MM/YYYY') || ')' END,
             E'\n' ORDER BY t.tocaba, t.nombre),
           pg_catalog.count(*)
      INTO v_lista, v_cuantas
      FROM tocan t JOIN nuevos n ON n.propiedad_id = t.id;

    CONTINUE WHEN COALESCE(v_cuantas, 0) = 0;

    INSERT INTO public.email_send_queue (payload, company_id, is_superadmin, triggered_by, status)
    VALUES (
      pg_catalog.jsonb_build_object(
        'company_id',    r.company_id,
        'is_superadmin', NOT r.gmail_propio,
        'template_key',  'revision_inventario',
        'to_email',      r.email,
        'to_name',       COALESCE(NULLIF(pg_catalog.btrim(r.full_name), ''), ''),
        'vars', pg_catalog.jsonb_build_object(
          'empresa_nombre', r.empresa,
          'cuantas',        v_cuantas::text,
          'lista',          v_lista)),
      r.company_id, NOT r.gmail_propio, r.user_id, 'pending');
    v_n := v_n + 1;
  END LOOP;

  RETURN v_n;
END;
$fn$;

COMMENT ON FUNCTION public.enqueue_avisos_revision_inventario(timestamptz) IS
  'Cron diario: a cada persona que activó el aviso por correo le encola UN correo con las propiedades cuya revisión de inventario ya toca y aún no se le avisaron. Devuelve cuántos correos encoló.';

-- CREATE FUNCTION concede EXECUTE a PUBLIC por defecto: se cierra aquí.
REVOKE ALL ON FUNCTION public.enqueue_avisos_revision_inventario(timestamptz) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.enqueue_avisos_revision_inventario(timestamptz) TO service_role;

DO $$
BEGIN
  PERFORM cron.unschedule(jobid) FROM cron.job WHERE jobname = 'rentas_avisos_revision_inventario';
EXCEPTION WHEN OTHERS THEN NULL;
END $$;

-- 13:20 UTC = 07:20 en Guatemala: llega al empezar la jornada.
SELECT cron.schedule(
  'rentas_avisos_revision_inventario',
  '20 13 * * *',
  $$SELECT public.enqueue_avisos_revision_inventario();$$
);
