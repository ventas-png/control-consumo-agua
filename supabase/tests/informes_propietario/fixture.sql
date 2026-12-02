-- Lo mínimo que 20261231001500_informes_propietario da por dado: el padrón
-- multi-tenant, los helpers de identidad y el andamiaje de plataforma que usa
-- (storage.buckets, vault, pg_net, pg_cron). `auth.uid()` se emula con el GUC
-- de sesión `app.uid`, como en el resto de suites de supabase/tests.
--
-- `net.http_post` NO sale a la red: anota cada llamada en `net.llamadas`, que es
-- lo que las comprobaciones leen para saber a quién se le pidió informe.

CREATE SCHEMA auth;  CREATE SCHEMA storage;  CREATE SCHEMA vault;  CREATE SCHEMA net;  CREATE SCHEMA cron;
GRANT USAGE ON SCHEMA auth TO PUBLIC;

CREATE TABLE auth.users (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), email text);
CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql STABLE AS $$
  SELECT NULLIF(current_setting('app.uid', true), '')::uuid
$$;

CREATE TABLE public.companies (
  id           uuid PRIMARY KEY,
  nombre       text NOT NULL,
  activa       boolean NOT NULL DEFAULT true,
  suspended_at timestamptz,
  timezone     text NOT NULL DEFAULT 'America/Guatemala'
);
CREATE TABLE public.app_users (
  id         uuid PRIMARY KEY REFERENCES auth.users(id),
  company_id uuid REFERENCES public.companies(id) ON DELETE CASCADE,
  role       text NOT NULL,
  activo     boolean NOT NULL DEFAULT true
);

CREATE FUNCTION public.current_user_role() RETURNS text
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT role FROM public.app_users WHERE id = auth.uid()
$$;
CREATE FUNCTION public.get_my_company_id() RETURNS uuid
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT company_id FROM public.app_users WHERE id = auth.uid()
$$;
CREATE FUNCTION public.is_super_admin() RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT COALESCE(public.current_user_role() IN ('super_admin', 'superadmin'), false)
$$;
CREATE FUNCTION public.is_company_owner() RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT COALESCE(public.current_user_role() = 'company_owner', false)
$$;

CREATE TABLE storage.buckets (
  id text PRIMARY KEY, name text NOT NULL, public boolean DEFAULT false,
  file_size_limit bigint, allowed_mime_types text[]
);

CREATE TABLE vault.decrypted_secrets (name text PRIMARY KEY, decrypted_secret text);

CREATE TABLE net.llamadas (id bigserial PRIMARY KEY, url text, headers jsonb, body jsonb, timeout_milliseconds integer);
CREATE FUNCTION net.http_post(url text, body jsonb DEFAULT '{}'::jsonb, params jsonb DEFAULT '{}'::jsonb,
  headers jsonb DEFAULT '{}'::jsonb, timeout_milliseconds integer DEFAULT 5000) RETURNS bigint
LANGUAGE sql AS $$
  INSERT INTO net.llamadas (url, headers, body, timeout_milliseconds) VALUES (url, headers, body, timeout_milliseconds) RETURNING id
$$;

CREATE TABLE cron.job (jobid bigserial PRIMARY KEY, jobname text UNIQUE, schedule text, command text);
CREATE FUNCTION cron.schedule(job_name text, schedule text, command text) RETURNS bigint LANGUAGE sql AS $$
  INSERT INTO cron.job (jobname, schedule, command) VALUES (job_name, schedule, command)
  ON CONFLICT (jobname) DO UPDATE SET schedule = EXCLUDED.schedule, command = EXCLUDED.command RETURNING jobid
$$;
CREATE FUNCTION cron.unschedule(job_id bigint) RETURNS boolean LANGUAGE sql AS $$
  DELETE FROM cron.job WHERE jobid = job_id RETURNING true
$$;

-- ── Padrón: tres empresas ───────────────────────────────────────────────────
--   c1  Las Flores   propietaria a1, administrador a2, operador a3
--   c2  Mirador      propietario b1
--   c3  Suspendida   propietario d1 (suspendida: nunca recibe informe)
--   p1  plataforma (super_admin, sin empresa)
INSERT INTO public.companies (id, nombre, suspended_at, timezone) VALUES
  ('c1000000-0000-0000-0000-000000000001', 'Las Flores', NULL, 'America/Guatemala'),
  ('c2000000-0000-0000-0000-000000000002', 'Mirador',    NULL, 'Marte/Olimpo'),      -- zona mal escrita a propósito
  ('c3000000-0000-0000-0000-000000000003', 'Suspendida', now(), 'America/Guatemala');

INSERT INTO auth.users (id, email) VALUES
  ('a1000000-0000-0000-0000-000000000001', 'duena@flores.test'),
  ('a2000000-0000-0000-0000-000000000002', 'admin@flores.test'),
  ('a3000000-0000-0000-0000-000000000003', 'operador@flores.test'),
  ('b1000000-0000-0000-0000-000000000001', 'dueno@mirador.test'),
  ('d1000000-0000-0000-0000-000000000001', 'dueno@suspendida.test'),
  ('e1000000-0000-0000-0000-000000000001', 'plataforma@saas.test');

INSERT INTO public.app_users (id, company_id, role) VALUES
  ('a1000000-0000-0000-0000-000000000001', 'c1000000-0000-0000-0000-000000000001', 'company_owner'),
  ('a2000000-0000-0000-0000-000000000002', 'c1000000-0000-0000-0000-000000000001', 'admin'),
  ('a3000000-0000-0000-0000-000000000003', 'c1000000-0000-0000-0000-000000000001', 'operador'),
  ('b1000000-0000-0000-0000-000000000001', 'c2000000-0000-0000-0000-000000000002', 'company_owner'),
  ('d1000000-0000-0000-0000-000000000001', 'c3000000-0000-0000-0000-000000000003', 'company_owner'),
  ('e1000000-0000-0000-0000-000000000001', NULL,                                   'super_admin');
