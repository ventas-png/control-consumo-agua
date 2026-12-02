-- Datos propios de rentas_inventario_revisiones, sobre el padrón de rentas_modulo
-- (empresas A/B, proyectos PA1/PA2/PB1, trece cuentas, roles de Rentas):
--   14: super_admin de la plataforma (sin empresa): lee el historial, no registra.
INSERT INTO auth.users (id, email) VALUES (hkt.uid(14), 'u14@prueba.test');
INSERT INTO public.app_users (id, full_name, role, company_id, project_id, activo) VALUES
  (hkt.uid(14), 'Plataforma', 'super_admin', NULL, NULL, true);

-- La función fecha la revisión en la zona de la empresa; el fixture compartido no trae la columna.
-- B lleva una zona mal escrita a propósito: debe caer a Guatemala, no fallar.
ALTER TABLE public.companies ADD COLUMN IF NOT EXISTS timezone text NOT NULL DEFAULT 'America/Guatemala';
UPDATE public.companies SET timezone = 'Marte/Olimpo' WHERE id = hkt.cb();
