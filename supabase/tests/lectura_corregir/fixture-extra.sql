-- Lo que 20261231000500_agua_lectura_corregir necesita además del fixture de
-- registrar_lectura, el delta de proteger_update_registros (policy real de
-- UPDATE, security_logs, pagos, payment_requests) y las migraciones del motor
-- de lectura y del cobro:
--   · `permissions` (catálogo RBAC, reducido) y `documentos_fiscales`
--   · `app_users.full_name` (el nombre de quien corrige queda en el registro)
--   · las cuentas que ejercen la corrección
--   · las lecturas, capturadas por el camino real (`registrar_lectura`)
-- Las fechas son relativas a hoy: el motor rechaza las del futuro.

CREATE TABLE public.permissions (
  key         text PRIMARY KEY,
  category    text NOT NULL,
  label       text NOT NULL,
  description text
);

CREATE TABLE public.documentos_fiscales (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  registro_id uuid REFERENCES public.registros(id)
);

ALTER TABLE public.app_users ADD COLUMN IF NOT EXISTS full_name text;
UPDATE public.app_users SET full_name = 'Ada Dueña' WHERE id = 'e0000000-0000-0000-0000-00000000000d';

-- Cora · de ACME, asignada a Condominio Uno, CON el permiso de corregir.
-- Dora · de ACME, con el permiso, pero asignada sólo a Condominio Dos.
-- (Lucía, del fixture, captura y cobra en Uno y NO tiene el permiso.)
INSERT INTO auth.users (id) VALUES
  ('e0000000-0000-0000-0000-0000000000f1'), ('e0000000-0000-0000-0000-0000000000f2');
INSERT INTO public.app_users (id, company_id, role, full_name) VALUES
  ('e0000000-0000-0000-0000-0000000000f1', 'aaaaaaaa-0000-0000-0000-00000000000a', 'viewer', 'Cora Supervisora'),
  ('e0000000-0000-0000-0000-0000000000f2', 'aaaaaaaa-0000-0000-0000-00000000000a', 'viewer', 'Dora de Dos');
INSERT INTO public.user_project_assignments (user_id, project_id) VALUES
  ('e0000000-0000-0000-0000-0000000000f1', '11111111-0000-0000-0000-000000000001'),
  ('e0000000-0000-0000-0000-0000000000f2', '11111111-0000-0000-0000-000000000002');
INSERT INTO public.test_permisos (user_id, permiso) VALUES
  ('e0000000-0000-0000-0000-0000000000f1', 'agua.tabla.correct'),
  ('e0000000-0000-0000-0000-0000000000f1', 'agua.tabla.view'),
  ('e0000000-0000-0000-0000-0000000000f2', 'agua.tabla.correct'),
  ('e0000000-0000-0000-0000-0000000000f2', 'agua.tabla.view');

-- ── Las lecturas, por el camino real, como Ada ──────────────────────────────
-- M-1 (plana, inicial 100): L1 = 110 hace 60 días · L2 = 125 hace 30.
-- M-2 (escalonada, inicial 0): K1 = 12 hace 30 días.
-- M-5 (plana, proyecto Dos, inicial 0): D1 = 8 hace 60 días · D2 = cambio de
--   medidor hace 30 (el retirado terminó en 20, el nuevo marca 3).
SELECT set_config('app.uid', 'e0000000-0000-0000-0000-00000000000d', false);
SELECT public.registrar_lectura('c0000000-0000-0000-0000-000000000001', 110, current_date - 60, 'lectura-corregir-L1');
SELECT public.registrar_lectura('c0000000-0000-0000-0000-000000000001', 125, current_date - 30, 'lectura-corregir-L2');
SELECT public.registrar_lectura('c0000000-0000-0000-0000-000000000002', 12,  current_date - 30, 'lectura-corregir-K1');
SELECT public.registrar_lectura('c0000000-0000-0000-0000-000000000005', 8,   current_date - 60, 'lectura-corregir-D1');
SELECT public.registrar_lectura('c0000000-0000-0000-0000-000000000005', 3,   current_date - 30, 'lectura-corregir-D2',
         p_notas => 'Cambio de medidor por daño', p_reset_medidor => true, p_lectura_final_retirada => 20);
SELECT set_config('app.uid', '', false);
