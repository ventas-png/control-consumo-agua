-- ════════════════════════════════════════════════════════════════════════════
-- Manejo de Rentas · la COMISIÓN DE ADMINISTRACIÓN como categoría de gasto.
--
-- POR QUÉ. En el corto plazo el dinero de las plataformas llega a la cuenta del
-- propietario y la administradora le cobra APARTE su comisión (la nota de cobro,
-- 20261231002200). El estado mensual de Finanzas, en cambio, la restaba sola,
-- calculada, de la «Acreditación a recibir en cuenta». Ahora la comisión es un
-- gasto más, como las limpiezas: se registra cuando corresponde y el estado
-- queda en «ingresos del mes − gastos registrados». La app propone el monto
-- calculado (con el contrato de administración, por tramos) para registrarlo.
--
-- QUÉ CAMBIA: `rentas_gastos.categoria` acepta 'comision'. Nada más: ni datos,
-- ni RLS, ni la RPC del portal del propietario (ya devuelve la categoría tal cual).
--
-- Idempotente: se puede aplicar dos veces.
--
-- REVERSA (falla si ya hay gastos con categoría 'comision': reclasificarlos antes)
--   ALTER TABLE public.rentas_gastos DROP CONSTRAINT IF EXISTS rentas_gastos_categoria_check;
--   ALTER TABLE public.rentas_gastos ADD CONSTRAINT rentas_gastos_categoria_check
--     CHECK (categoria IN ('limpieza', 'mantenimiento', 'servicios', 'suministros', 'impuestos', 'otro'));
-- ════════════════════════════════════════════════════════════════════════════

ALTER TABLE public.rentas_gastos DROP CONSTRAINT IF EXISTS rentas_gastos_categoria_check;
ALTER TABLE public.rentas_gastos
  ADD CONSTRAINT rentas_gastos_categoria_check
  CHECK (categoria IN ('limpieza', 'mantenimiento', 'servicios', 'suministros', 'impuestos', 'comision', 'otro'));

COMMENT ON COLUMN public.rentas_gastos.categoria IS
  'limpieza, mantenimiento, servicios, suministros, impuestos, comision (comisión de administración, se registra como gasto del propietario) u otro.';
