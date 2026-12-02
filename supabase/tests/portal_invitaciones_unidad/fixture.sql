-- Lo mínimo que 20261231002000_portal_invitaciones_unidad da por dado: el padrón
-- multi-tenant de condominios (empresas, proyectos, unidades, clientes,
-- membresías), los helpers de acceso de staff y los privilegios POR DEFECTO de
-- Supabase (anon / authenticated / service_role reciben ALL sobre lo nuevo de
-- public: por eso los REVOKE de la migración son los que cierran).
-- `auth.uid()` se emula con el GUC de sesión `app.uid`, como en el resto de
-- suites de supabase/tests.

ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON TABLES    TO anon, authenticated, service_role;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON FUNCTIONS TO anon, authenticated, service_role;
GRANT USAGE ON SCHEMA public TO anon, authenticated, service_role;

CREATE SCHEMA auth;
GRANT USAGE ON SCHEMA auth TO PUBLIC;
CREATE TABLE auth.users (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), email text);
CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql STABLE AS $$
  SELECT NULLIF(current_setting('app.uid', true), '')::uuid
$$;

CREATE TABLE public.companies (id uuid PRIMARY KEY, nombre text NOT NULL);
CREATE TABLE public.projects (
  id uuid PRIMARY KEY, company_id uuid NOT NULL REFERENCES public.companies(id), nombre text NOT NULL
);

CREATE TABLE public.clientes (
  id                 uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  codigo             text NOT NULL UNIQUE,
  nombre             text NOT NULL,
  email              text,
  telefono           text,
  cui_dui            text,
  nit                text,
  fecha_nacimiento   date,
  puede_crear_cuenta boolean NOT NULL DEFAULT false,
  project_id         uuid REFERENCES public.projects(id),
  updated_at         timestamptz
);
CREATE UNIQUE INDEX clientes_cui_dui_unique ON public.clientes (cui_dui) WHERE cui_dui IS NOT NULL;

CREATE TABLE public.app_users (
  id         uuid PRIMARY KEY REFERENCES auth.users(id),
  company_id uuid REFERENCES public.companies(id),
  project_id uuid REFERENCES public.projects(id),
  cliente_id uuid REFERENCES public.clientes(id),
  role       text NOT NULL,
  full_name  text,
  activo     boolean NOT NULL DEFAULT true
);
-- Copia de trg_cliente_sin_company_id (20260801000400).
CREATE FUNCTION public.fn_cliente_sin_company_id() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF NEW.role = 'cliente' AND NEW.company_id IS NOT NULL THEN NEW.company_id := NULL; END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER trg_cliente_sin_company_id BEFORE INSERT OR UPDATE ON public.app_users
  FOR EACH ROW EXECUTE FUNCTION public.fn_cliente_sin_company_id();

CREATE TABLE public.company_clientes (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid NOT NULL REFERENCES public.companies(id),
  cliente_id uuid NOT NULL REFERENCES public.clientes(id),
  added_by   uuid REFERENCES auth.users(id),
  activo     boolean NOT NULL DEFAULT true,
  created_at timestamptz DEFAULT now(),
  UNIQUE (company_id, cliente_id)
);

CREATE TABLE public.unidades (
  id                   uuid PRIMARY KEY,
  company_id           uuid NOT NULL REFERENCES public.companies(id),
  project_id           uuid NOT NULL REFERENCES public.projects(id),
  nombre               text NOT NULL,
  tipo                 text NOT NULL DEFAULT 'apartamento',
  piso                 integer,
  activo               boolean NOT NULL DEFAULT true,
  cliente_id           uuid REFERENCES public.clientes(id),
  propietario_nombre   text,
  propietario_email    text,
  propietario_telefono text,
  token_portal         text UNIQUE,
  portal_activo        boolean NOT NULL DEFAULT false
);

CREATE TABLE public.unidad_residentes (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  unidad_id  uuid NOT NULL REFERENCES public.unidades(id) ON DELETE CASCADE,
  cliente_id uuid NOT NULL REFERENCES public.clientes(id) ON DELETE CASCADE,
  company_id uuid NOT NULL REFERENCES public.companies(id),
  project_id uuid NOT NULL REFERENCES public.projects(id),
  tipo       text NOT NULL DEFAULT 'propietario' CHECK (tipo IN ('propietario','arrendatario','familiar','otro')),
  activo     boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT unidad_residentes_unico UNIQUE (unidad_id, cliente_id)
);

-- Helpers de acceso de staff, reducidos a lo que distinguen en producción:
-- el rol de la persona y que el proyecto sea de SU empresa.
--
-- Y con la MISMA lógica de tres valores que producción: para una sesión sin
-- perfil (sólo auth.users) has_company_owner_company_access devuelve NULL
-- (NULL = 'company_owner' AND NULL = p), no false. Por eso estos helpers no
-- llevan COALESCE(…, false): uno «más prolijo» que el real esconde justo el
-- fail-open que vigila supabase/tests/fail_open_sin_perfil. has_super_admin_access
-- sí da false, como el real para una sesión de API (20261029000000).
CREATE FUNCTION public.mi_rol() RETURNS text LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT role FROM public.app_users WHERE id = auth.uid() AND activo
$$;
CREATE FUNCTION public.mi_empresa() RETURNS uuid LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT company_id FROM public.app_users WHERE id = auth.uid() AND activo
$$;
CREATE FUNCTION public.has_super_admin_access() RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT COALESCE(public.mi_rol() = 'super_admin', false)
$$;
CREATE FUNCTION public.has_company_owner_company_access(p_company_id uuid) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT public.mi_rol() = 'company_owner' AND public.mi_empresa() = p_company_id
$$;
CREATE FUNCTION public.has_admin_project_access(p_project_id uuid) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT public.mi_rol() = 'admin'
    AND EXISTS (SELECT 1 FROM public.projects p WHERE p.id = p_project_id AND p.company_id = public.mi_empresa())
$$;
CREATE FUNCTION public.has_operator_project_access(p_project_id uuid) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT public.mi_rol() = 'operator'
    AND EXISTS (SELECT 1 FROM public.projects p WHERE p.id = p_project_id AND p.company_id = public.mi_empresa())
$$;

-- ── Padrón ──────────────────────────────────────────────────────────────────
--   c1 Las Flores → p1 Edificio SQ       c2 Mirador → p2 Torre M
--   Personas: a1 dueña c1 · a2 admin c1 · a3 operador c1 · a4 visor c1
--             b1 dueño c2 · e1 super admin · r3 cliente (propietario de U3)
--             f9 SINAPP: sesión con login y SIN perfil (sólo auth.users)
--   Unidades de p1:
--     U1 Apto 1B   sin cliente; contacto «Adcare, S.A.»; enlace VIEJO en token_portal
--     U2 Apto 2A   propietario CLI2 (unidades.cliente_id) SIN cuenta
--     U3 Apto 3C   propietario CLI3 (unidad_residentes) CON cuenta (r3)
--     U4 Apto 4D   sin cliente
--   Unidad de p2: U5 Torre 1
--   CLIX: cliente de otra persona con DPI 9999
INSERT INTO public.companies VALUES
  ('c1000000-0000-0000-0000-000000000001', 'Las Flores'),
  ('c2000000-0000-0000-0000-000000000002', 'Mirador');
INSERT INTO public.projects VALUES
  ('f1000000-0000-0000-0000-000000000001', 'c1000000-0000-0000-0000-000000000001', 'Edificio SQ'),
  ('f2000000-0000-0000-0000-000000000002', 'c2000000-0000-0000-0000-000000000002', 'Torre M');

INSERT INTO auth.users (id, email) VALUES
  ('a1000000-0000-0000-0000-000000000001', 'duena@flores.test'),
  ('a2000000-0000-0000-0000-000000000002', 'admin@flores.test'),
  ('a3000000-0000-0000-0000-000000000003', 'operador@flores.test'),
  ('a4000000-0000-0000-0000-000000000004', 'visor@flores.test'),
  ('b1000000-0000-0000-0000-000000000001', 'dueno@mirador.test'),
  ('e1000000-0000-0000-0000-000000000001', 'plataforma@saas.test'),
  ('d3000000-0000-0000-0000-000000000003', 'tres@residente.test'),
  ('f9000000-0000-0000-0000-000000000009', 'sinperfil@x.test');   -- sin fila en app_users

INSERT INTO public.clientes (id, codigo, nombre, email, telefono, cui_dui, fecha_nacimiento) VALUES
  ('0c200000-0000-0000-0000-000000000002', 'C-0002', 'Beatriz Dos', 'beatriz@viejo.test', '5555-0002', '2222', '1980-02-02'),
  ('0c300000-0000-0000-0000-000000000003', 'C-0003', 'Carlos Tres', 'tres@residente.test', '5555-0003', NULL, NULL),
  ('0c900000-0000-0000-0000-000000000009', 'C-0009', 'Otra Persona', 'otra@x.test', NULL, '9999', NULL);

INSERT INTO public.app_users (id, company_id, role, cliente_id) VALUES
  ('a1000000-0000-0000-0000-000000000001', 'c1000000-0000-0000-0000-000000000001', 'company_owner', NULL),
  ('a2000000-0000-0000-0000-000000000002', 'c1000000-0000-0000-0000-000000000001', 'admin',         NULL),
  ('a3000000-0000-0000-0000-000000000003', 'c1000000-0000-0000-0000-000000000001', 'operator',      NULL),
  ('a4000000-0000-0000-0000-000000000004', 'c1000000-0000-0000-0000-000000000001', 'viewer',        NULL),
  ('b1000000-0000-0000-0000-000000000001', 'c2000000-0000-0000-0000-000000000002', 'company_owner', NULL),
  ('e1000000-0000-0000-0000-000000000001', NULL,                                   'super_admin',   NULL),
  ('d3000000-0000-0000-0000-000000000003', NULL,                                   'cliente',       '0c300000-0000-0000-0000-000000000003');

INSERT INTO public.unidades (id, company_id, project_id, nombre, piso, cliente_id, propietario_nombre, propietario_email, propietario_telefono, token_portal) VALUES
  ('01000000-0000-0000-0000-000000000001', 'c1000000-0000-0000-0000-000000000001', 'f1000000-0000-0000-0000-000000000001', 'Apto 1B', 1, NULL,
   'Adcare, S.A.', 'contacto@adcare.test', '2222-1111', '0ece7f92c30b4345b8df93947f976464'),
  ('02000000-0000-0000-0000-000000000002', 'c1000000-0000-0000-0000-000000000001', 'f1000000-0000-0000-0000-000000000001', 'Apto 2A', 2,
   '0c200000-0000-0000-0000-000000000002', 'Beatriz Dos', 'beatriz@viejo.test', '5555-0002', NULL),
  ('03000000-0000-0000-0000-000000000003', 'c1000000-0000-0000-0000-000000000001', 'f1000000-0000-0000-0000-000000000001', 'Apto 3C', 3,
   NULL, NULL, NULL, NULL, NULL),
  ('04000000-0000-0000-0000-000000000004', 'c1000000-0000-0000-0000-000000000001', 'f1000000-0000-0000-0000-000000000001', 'Apto 4D', 4,
   NULL, NULL, NULL, NULL, NULL),
  ('05000000-0000-0000-0000-000000000005', 'c2000000-0000-0000-0000-000000000002', 'f2000000-0000-0000-0000-000000000002', 'Torre 1', 1,
   NULL, NULL, NULL, NULL, NULL);

-- U3: el propietario llega por la membresía (no por unidades.cliente_id) y YA tiene cuenta.
INSERT INTO public.unidad_residentes (unidad_id, cliente_id, company_id, project_id, tipo) VALUES
  ('03000000-0000-0000-0000-000000000003', '0c300000-0000-0000-0000-000000000003',
   'c1000000-0000-0000-0000-000000000001', 'f1000000-0000-0000-0000-000000000001', 'propietario');
