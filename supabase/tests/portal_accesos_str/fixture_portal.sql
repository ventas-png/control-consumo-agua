-- Fixture de portal_accesos_str: lo del portal de residentes que los fixtures
-- compartidos (padrón + RBAC + STR + Rentas) no traen.
--
-- · Flags de servicio de la empresa (companies.servicio_*) y del proyecto
--   (projects.modulo_*, 20261127000000), encendidos por defecto.
-- · `unidades.cliente_id`: el propietario «legacy» (20260324000003).
-- · `clientes` y `company_clientes` con las columnas que tocan las altas del portal.
-- · `unidad_residentes` (20260712020000) con una lectura para el residente y SIN
--   políticas de escritura para él (como en producción: la escritura del portal
--   pasa por las RPC; la del personal no es asunto de esta suite).
-- · `mis_unidad_roles()` (20260713070000), copia literal.
ALTER TABLE public.companies
  ADD COLUMN IF NOT EXISTS servicio_agua        boolean NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS servicio_condominios boolean NOT NULL DEFAULT true;
ALTER TABLE public.projects
  ADD COLUMN IF NOT EXISTS modulo_agua        boolean NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS modulo_condominios boolean NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS modulo_rentas      boolean NOT NULL DEFAULT true;
ALTER TABLE public.unidades ADD COLUMN IF NOT EXISTS cliente_id uuid;

CREATE TABLE public.clientes (
  id                 uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  nombre             text NOT NULL,
  codigo             text NOT NULL UNIQUE,
  email              text,
  telefono           text,
  cui_dui            text UNIQUE,
  fecha_nacimiento   date,
  puede_crear_cuenta boolean NOT NULL DEFAULT false,
  project_id         uuid REFERENCES public.projects(id) ON DELETE SET NULL,
  updated_at         timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.clientes ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.company_clientes (
  company_id uuid NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
  cliente_id uuid NOT NULL REFERENCES public.clientes(id) ON DELETE CASCADE,
  activo     boolean NOT NULL DEFAULT true,
  added_by   uuid,
  PRIMARY KEY (company_id, cliente_id)
);
ALTER TABLE public.company_clientes ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.unidad_residentes (
  id         uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  unidad_id  uuid NOT NULL REFERENCES public.unidades(id) ON DELETE CASCADE,
  cliente_id uuid NOT NULL REFERENCES public.clientes(id) ON DELETE CASCADE,
  company_id uuid NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
  project_id uuid NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  tipo       text NOT NULL DEFAULT 'propietario' CHECK (tipo IN ('propietario','arrendatario','familiar','otro')),
  activo     boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT unidad_residentes_unico UNIQUE (unidad_id, cliente_id)
);
ALTER TABLE public.unidad_residentes ENABLE ROW LEVEL SECURITY;
CREATE POLICY unidad_residentes_select ON public.unidad_residentes FOR SELECT TO authenticated
  USING ((current_user_role() = 'cliente') AND (cliente_id = get_my_cliente_id()));
GRANT SELECT, INSERT, UPDATE, DELETE ON public.unidad_residentes TO authenticated;
GRANT SELECT ON public.clientes, public.company_clientes TO authenticated;

CREATE OR REPLACE FUNCTION public.mis_unidad_roles()
RETURNS TABLE(unidad uuid, rol text)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $fn$
  SELECT u.id, 'propietario'::text
  FROM public.unidades u
  WHERE u.activo = true AND u.cliente_id = public.get_my_cliente_id()
  UNION
  SELECT ur.unidad_id, ur.tipo
  FROM public.unidad_residentes ur
    JOIN public.unidades u2 ON u2.id = ur.unidad_id
  WHERE ur.activo = true AND u2.activo = true AND ur.cliente_id = public.get_my_cliente_id()
$fn$;
REVOKE ALL ON FUNCTION public.mis_unidad_roles() FROM public, anon;
GRANT EXECUTE ON FUNCTION public.mis_unidad_roles() TO authenticated;
