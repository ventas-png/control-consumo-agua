-- Datos de portal_accesos_str, sobre el padrón de housekeeping_responsable/datos.sql
-- (empresas A/B, proyectos PA1/PA2/PB1) y las unidades de str_importacion/datos.sql.
-- Se cargan con Rentas ya migrado (20261125 … 20261231001800) y ANTES de la migración
-- bajo prueba: la gente, sus unidades, la propiedad STR y el mes de noviembre de 2026.
--
-- Personas (todas «cliente», sin empresa propia):
--   20 P  propietaria de Apto 1A (unidad_residentes) y de Apto 2B (unidades.cliente_id, legacy)
--   21 F  familia de P con quien se compartirá el estado STR
--   22 G  familia de P sin el estado STR
--   23 T  inquilino de Apto 2B (renta aprobada como arrendamiento)
--   24 H  familia de T
--   25 Q  propietario de Casa 3 (renta aprobada como STR, sin propiedad en Rentas)
--   26 X  cliente sin ninguna unidad
--   1  dueña de la empresa A (personal, no cliente)
CREATE OR REPLACE FUNCTION hkt.cl(n int) RETURNS uuid LANGUAGE sql IMMUTABLE AS
  $$ SELECT ('c1000000-0000-0000-0000-' || lpad(n::text, 12, '0'))::uuid $$;
CREATE OR REPLACE FUNCTION hkt.prop() RETURNS uuid LANGUAGE sql IMMUTABLE AS
  $$ SELECT 'f2000000-0000-0000-0000-000000000001'::uuid $$;
CREATE OR REPLACE FUNCTION hkt.concepto(p_bloque text, p_codigo text) RETURNS uuid LANGUAGE sql STABLE SECURITY DEFINER AS
  $$ SELECT id FROM public.rentas_conceptos WHERE company_id = hkt.ca() AND bloque = p_bloque AND codigo = p_codigo $$;
GRANT EXECUTE ON ALL FUNCTIONS IN SCHEMA hkt TO anon, authenticated, service_role;

-- La empresa A lleva Rentas (siembra los 13 conceptos); la B no.
UPDATE public.companies SET servicio_rentas = true WHERE id = hkt.ca();

INSERT INTO auth.users (id, email) SELECT hkt.uid(n), 'u' || n || '@prueba.test' FROM generate_series(20, 26) n;
INSERT INTO public.clientes (id, nombre, codigo, email, cui_dui, fecha_nacimiento, puede_crear_cuenta)
SELECT hkt.cl(n), v.nombre, 'CL-' || n, 'c' || n || '@prueba.test', 'DPI-' || n, make_date(1980, 1, n - 19), true
  FROM (VALUES (20, 'Propietaria P'), (21, 'Familiar F'), (22, 'Familiar G'), (23, 'Inquilino T'),
               (24, 'Familiar H'), (25, 'Propietario Q'), (26, 'Cliente X')) AS v(n, nombre);
INSERT INTO public.app_users (id, full_name, role, company_id, cliente_id)
SELECT hkt.uid(n), 'Cliente ' || n, 'cliente', NULL, hkt.cl(n) FROM generate_series(20, 26) n;

-- Propiedad de las unidades.
INSERT INTO public.unidad_residentes (unidad_id, cliente_id, company_id, project_id, tipo) VALUES
  (hkt.un(1), hkt.cl(20), hkt.ca(), hkt.pa1(), 'propietario'),
  (hkt.un(3), hkt.cl(25), hkt.ca(), hkt.pa2(), 'propietario');
UPDATE public.unidades SET cliente_id = hkt.cl(20) WHERE id = hkt.un(2);

-- Solicitudes de renta aprobadas: Apto 2B en arrendamiento, Casa 3 en STR.
INSERT INTO public.solicitud_renta_unidad (company_id, cliente_id, unidad_id, estado, tipo_renta, tipo_aprobado) VALUES
  (hkt.ca(), hkt.cl(20), hkt.un(2), 'aprobada', 'arrendamiento', 'arrendamiento'),
  (hkt.ca(), hkt.cl(25), hkt.un(3), 'aprobada', 'str', NULL);

-- Apto 1A en Manejo de Rentas: corto plazo, 10 % de comisión de la propiedad.
INSERT INTO public.rentas_propiedades (id, company_id, project_id, unidad_id, nombre, codigo, tipo_renta, propietario_nombre, propietario_telefono, comision_pct)
VALUES (hkt.prop(), hkt.ca(), hkt.pa1(), hkt.un(1), 'Apto 1A', 'A1A', 'corto_plazo', 'Propietaria P', '+502 0000-0000', 10);

-- Reservas del condominio para noviembre de 2026 (HM-001 ya existe: 08→12, y HM-003 es de diciembre).
INSERT INTO public.reservas_str (id, company_id, project_id, unidad_id, huesped_nombre, huesped_email, huesped_telefono, notas, foto_url, fecha_entrada, fecha_salida, estado, codigo_confirmacion, monto_total) VALUES
  (hkt.rs(20), hkt.ca(), hkt.pa1(), hkt.un(1), 'Viene de octubre', NULL, NULL, NULL, NULL, '2026-10-29', '2026-11-02', 'confirmada', 'HM-020', 200),
  (hkt.rs(21), hkt.ca(), hkt.pa1(), hkt.un(1), 'Huésped privado', 'secreto@huesped.test', '+502 5555-5555', 'nota interna', 'huespedes/foto.jpg', '2026-11-20', '2026-11-25', 'confirmada', 'HM-021', 500),
  (hkt.rs(22), hkt.ca(), hkt.pa1(), hkt.un(1), 'Canceló', NULL, NULL, NULL, NULL, '2026-11-15', '2026-11-17', 'cancelada', 'HM-022', 180),
  (hkt.rs(23), hkt.ca(), hkt.pa2(), hkt.un(3), 'Huésped de Casa 3', NULL, NULL, NULL, NULL, '2026-11-03', '2026-11-06', 'confirmada', 'HM-023', 300),
  (hkt.rs(24), hkt.ca(), hkt.pa1(), hkt.un(2), 'Huésped de 2B', NULL, NULL, NULL, NULL, '2026-11-01', '2026-11-02', 'confirmada', 'HM-024', 90);

-- Desglose: HM-001 (noviembre) y HM-020 (octubre: no es del mes).
INSERT INTO public.rentas_liquidaciones (company_id, propiedad_id, reserva_str_id, importes, moneda) VALUES
  (hkt.ca(), hkt.prop(), hkt.rs(1),  jsonb_build_object(hkt.concepto('anfitrion', 'tarifa_habitacion')::text, 400), 'USD'),
  (hkt.ca(), hkt.prop(), hkt.rs(20), jsonb_build_object(hkt.concepto('anfitrion', 'tarifa_habitacion')::text, 200), 'USD');

-- Gastos: uno del propietario en noviembre (va), uno de la administradora (no va) y uno de octubre (no va).
INSERT INTO public.rentas_gastos (company_id, propiedad_id, fecha, categoria, descripcion, proveedor, monto, moneda, a_cargo_de) VALUES
  (hkt.ca(), hkt.prop(), '2026-11-10', 'limpieza',      'Limpieza profunda',  'Proveedor interno', 50, 'USD', 'propietario'),
  (hkt.ca(), hkt.prop(), '2026-11-11', 'mantenimiento', 'Cambio de foco',     NULL,                30, 'USD', 'administradora'),
  (hkt.ca(), hkt.prop(), '2026-10-05', 'servicios',     'Internet de octubre', NULL,               25, 'USD', 'propietario');

-- Contratos de administración: el vigente desde noviembre (va), uno que terminó en
-- octubre (no va) y uno cancelado (no va).
INSERT INTO public.rentas_contratos (company_id, propiedad_id, tipo, inquilino_nombre, fecha_inicio, fecha_fin, renta_mensual, estado, comision_tarifas) VALUES
  (hkt.ca(), hkt.prop(), 'administracion', 'Propietaria P', '2026-11-01', NULL,         0, 'vigente',    '[{"desde": "2026-11-01", "pct": 15}]'),
  (hkt.ca(), hkt.prop(), 'administracion', 'Propietaria P', '2026-01-01', '2026-10-31', 0, 'finalizado', '[{"desde": "2026-01-01", "pct": 10}]'),
  (hkt.ca(), hkt.prop(), 'administracion', 'Propietaria P', '2026-11-05', '2026-12-31', 0, 'cancelado',  '[{"desde": "2026-11-05", "pct": 30}]');
