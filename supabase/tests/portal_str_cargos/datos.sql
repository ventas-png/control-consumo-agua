-- Datos de portal_str_cargos, sobre los de portal_accesos_str/datos.sql (Apto 1A en
-- Manejo de Rentas = hkt.prop(), noviembre de 2026). Se cargan con
-- 20261231001900, 002400 y 002500 ya aplicadas y ANTES de la migración bajo prueba.
--
-- Cargos de Apto 1A:
--   ADI-NOV  adicional cobrado el 22/11 (HM-021), con referencia y notas internas → va, sin ellas
--   REC-NOV  reclamo de 100 reconocido en 60 y cobrado el 28/11 (HM-001)          → va, con su justificación
--   RR-NOV   adicional cobrado el 05/11 de una reserva de Manejo de Rentas          → va, con esa reserva
--   ADI-OCT  adicional cobrado el 30/10 (HM-020)                                    → no: otro mes
--   ADI-DIC  adicional cobrado el 01/12 (HM-021)                                    → no: otro mes
--   PEND     adicional pendiente de noviembre (HM-021)                              → no: no está cobrado
-- Y de otra propiedad de la empresa A (sin unidad):
--   AJENO    adicional cobrado el 10/11                                             → no: no es de Apto 1A
CREATE OR REPLACE FUNCTION hkt.prop2() RETURNS uuid LANGUAGE sql IMMUTABLE AS
  $$ SELECT 'f2000000-0000-0000-0000-000000000002'::uuid $$;
CREATE OR REPLACE FUNCTION hkt.rr(n int) RETURNS uuid LANGUAGE sql IMMUTABLE AS
  $$ SELECT ('f3000000-0000-0000-0000-' || lpad(n::text, 12, '0'))::uuid $$;
GRANT EXECUTE ON ALL FUNCTIONS IN SCHEMA hkt TO anon, authenticated, service_role;

INSERT INTO public.rentas_propiedades (id, company_id, project_id, unidad_id, nombre, codigo, tipo_renta, propietario_nombre)
VALUES (hkt.prop2(), hkt.ca(), NULL, NULL, 'Casa ajena', 'AJ', 'corto_plazo', 'Otro dueño');

-- Una propiedad enlazada a un condominio ya no admite reservas de Manejo de Rentas
-- (rentas_hija_coherente), pero puede tenerlas de antes de enlazarla: se siembra
-- sin triggers, como dato histórico.
SET session_replication_role = replica;
INSERT INTO public.rentas_reservas (id, company_id, propiedad_id, huesped_nombre, huesped_email, fecha_entrada, fecha_salida, codigo_confirmacion, monto_total) VALUES
  (hkt.rr(1), hkt.ca(), hkt.prop(),  'Huésped directo', 'directo@huesped.test', '2026-11-03', '2026-11-06', 'RR-001', 250),
  (hkt.rr(2), hkt.ca(), hkt.prop2(), 'Huésped ajeno',   NULL,                   '2026-11-08', '2026-11-10', 'RR-002', 150);
SET session_replication_role = origin;

INSERT INTO public.rentas_cargos_reserva
  (company_id, propiedad_id, reserva_id, reserva_str_id, tipo, categoria, descripcion, fecha, monto, moneda,
   estado, cobrado_en, monto_cobrado, monto_reconocido, justificacion, comisionable, referencia, notas) VALUES
  (hkt.ca(), hkt.prop(),  NULL,      hkt.rs(21), 'adicional', 'limpieza', 'ADI-NOV', '2026-11-21', 40,  'USD', 'cobrado',    '2026-11-22', 40,  NULL, NULL, true,  'REF-SECRETA', 'nota interna del cargo'),
  (hkt.ca(), hkt.prop(),  NULL,      hkt.rs(1),  'reclamo',   'danio',    'REC-NOV', '2026-11-12', 100, 'USD', 'cobrado',    '2026-11-28', 60,  60,   'La plataforma pagó el 60 %', false, NULL, NULL),
  (hkt.ca(), hkt.prop(),  hkt.rr(1), NULL,       'adicional', 'mascota',  'RR-NOV',  '2026-11-04', 25,  'USD', 'cobrado',    '2026-11-05', 25,  NULL, NULL, true,  NULL, NULL),
  (hkt.ca(), hkt.prop(),  NULL,      hkt.rs(20), 'adicional', 'otro',     'ADI-OCT', '2026-10-30', 15,  'USD', 'cobrado',    '2026-10-30', 15,  NULL, NULL, true,  NULL, NULL),
  (hkt.ca(), hkt.prop(),  NULL,      hkt.rs(21), 'adicional', 'otro',     'ADI-DIC', '2026-11-25', 12,  'USD', 'cobrado',    '2026-12-01', 12,  NULL, NULL, true,  NULL, NULL),
  (hkt.ca(), hkt.prop(),  NULL,      hkt.rs(21), 'adicional', 'otro',     'PEND',    '2026-11-23', 30,  'USD', 'pendiente',  NULL,         NULL, NULL, NULL, true,  NULL, NULL),
  (hkt.ca(), hkt.prop2(), hkt.rr(2), NULL,       'adicional', 'otro',     'AJENO',   '2026-11-09', 70,  'USD', 'cobrado',    '2026-11-10', 70,  NULL, NULL, true,  NULL, NULL);

-- F (familia de P) con el estado STR; G (familia de P) sin él.
INSERT INTO public.unidad_residentes (unidad_id, cliente_id, company_id, project_id, tipo, nucleo_cliente_id, accesos) VALUES
  (hkt.un(1), hkt.cl(21), hkt.ca(), hkt.pa1(), 'familiar', hkt.cl(20), ARRAY['reservas', 'str']),
  (hkt.un(1), hkt.cl(22), hkt.ca(), hkt.pa1(), 'familiar', hkt.cl(20), ARRAY['reservas']);
