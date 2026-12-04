-- Datos propios de rentas_inventario_avisos, sobre el padrón de rentas_modulo
-- (empresas A/B, proyectos PA1/PA2/PB1, trece cuentas con correo uN@prueba.test,
-- roles de Rentas):
--   14: super_admin de la plataforma (sin empresa).
INSERT INTO auth.users (id, email) VALUES (hkt.uid(14), 'u14@prueba.test');
INSERT INTO public.app_users (id, full_name, role, company_id, project_id, activo) VALUES
  (hkt.uid(14), 'Plataforma', 'super_admin', NULL, NULL, true);

-- Columnas de `companies` que el fixture compartido no trae.
ALTER TABLE public.companies
  ADD COLUMN IF NOT EXISTS timezone     text NOT NULL DEFAULT 'America/Guatemala',
  ADD COLUMN IF NOT EXISTS activa       boolean NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS suspended_at timestamptz;
UPDATE public.companies SET nombre = 'Empresa A' WHERE id = hkt.ca();
UPDATE public.companies SET nombre = 'Empresa B', timezone = 'Marte/Olimpo' WHERE id = hkt.cb();   -- zona mal escrita a propósito

-- ── Andamiaje de plataforma que la migración da por dado ────────────────────
-- Cuentas de Gmail (20260511000001): la de una empresa o la de la plataforma.
CREATE TABLE public.company_email_configs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid REFERENCES public.companies(id) ON DELETE CASCADE,
  is_superadmin boolean NOT NULL DEFAULT false,
  is_active boolean NOT NULL DEFAULT true
);
-- Cola de correo (20260601000000), con las columnas que se escriben.
CREATE TABLE public.email_send_queue (
  id bigserial PRIMARY KEY,
  payload jsonb NOT NULL,
  company_id uuid REFERENCES public.companies(id) ON DELETE CASCADE,
  is_superadmin boolean NOT NULL DEFAULT false,
  triggered_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  status text NOT NULL DEFAULT 'pending',
  created_at timestamptz NOT NULL DEFAULT now()
);
-- Permiso de una cuenta cualquiera: copia literal de 20261030000100.
CREATE OR REPLACE FUNCTION public.usuario_tiene_permiso(p_user_id uuid, p_permiso text)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  WITH cuenta AS (SELECT role FROM public.app_users WHERE id = p_user_id)
  SELECT CASE
    WHEN p_user_id IS NULL THEN false
    WHEN (SELECT role FROM cuenta) IN ('super_admin', 'superadmin', 'company_owner', 'admin') THEN true
    WHEN EXISTS (SELECT 1 FROM public.user_roles ur JOIN public.role_permissions rp ON rp.role_id = ur.role_id
                  WHERE ur.user_id = p_user_id AND rp.permission_key = p_permiso AND rp.effect = 'deny'
                    AND (ur.expires_at IS NULL OR ur.expires_at > now())) THEN false
    ELSE EXISTS (SELECT 1 FROM public.user_roles ur JOIN public.role_permissions rp ON rp.role_id = ur.role_id
                  WHERE ur.user_id = p_user_id AND rp.permission_key = p_permiso AND rp.effect = 'allow'
                    AND (ur.expires_at IS NULL OR ur.expires_at > now()))
  END
$$;
REVOKE EXECUTE ON FUNCTION public.usuario_tiene_permiso(uuid, text) FROM PUBLIC, anon, authenticated;
-- pg_cron.
CREATE SCHEMA IF NOT EXISTS cron;
CREATE TABLE IF NOT EXISTS cron.job (jobid bigserial PRIMARY KEY, jobname text UNIQUE, schedule text, command text);
CREATE OR REPLACE FUNCTION cron.schedule(job_name text, schedule text, command text) RETURNS bigint LANGUAGE sql AS $$
  INSERT INTO cron.job (jobname, schedule, command) VALUES (job_name, schedule, command)
  ON CONFLICT (jobname) DO UPDATE SET schedule = EXCLUDED.schedule, command = EXCLUDED.command RETURNING jobid $$;
CREATE OR REPLACE FUNCTION cron.unschedule(job_id bigint) RETURNS boolean LANGUAGE sql AS $$
  DELETE FROM cron.job WHERE jobid = job_id RETURNING true $$;
