-- ════════════════════════════════════════════════════════════════════════════
-- Recuperación de 20261231001900_portal_accesos_por_miembro_y_str
--
-- NO es una migración: se ejecuta a mano, por bloques, sólo si hace falta.
-- Regla general: preferir AVANZAR con una migración nueva.
--   A · inventario (solo lectura)
--   B · devolver a todos «lo de siempre» (reversible, sin tocar el esquema)
--   C · apagar el estado STR del portal
--   D · quitar las altas con selección y el cambio de accesos
--   E · portal_mis_unidades y portal_accesos_de_unidad como antes
--   F · quitar la columna (sólo con el front anterior ya publicado)
-- ════════════════════════════════════════════════════════════════════════════

-- ── A · Inventario (solo lectura) ───────────────────────────────────────────
-- Personas con una selección propia, por unidad.
SELECT u.nombre AS unidad, ur.tipo, cl.nombre, ur.accesos
  FROM public.unidad_residentes ur
  JOIN public.unidades u ON u.id = ur.unidad_id
  JOIN public.clientes cl ON cl.id = ur.cliente_id
 WHERE ur.accesos IS NOT NULL
 ORDER BY u.nombre, ur.tipo, cl.nombre;

-- ── B · Todos a «lo de siempre» ─────────────────────────────────────────────
-- UPDATE public.unidad_residentes SET accesos = NULL WHERE accesos IS NOT NULL;

-- ── C · Apagar el estado STR del portal ─────────────────────────────────────
-- DROP FUNCTION IF EXISTS public.portal_str_estado_mes(uuid, text);

-- ── D · Altas con selección y cambio de accesos ─────────────────────────────
-- Las de 6 argumentos quedan: el alta sigue funcionando (sin selección).
-- DROP FUNCTION IF EXISTS public.portal_registrar_familiar(uuid, text, text, text, date, text, text[]);
-- DROP FUNCTION IF EXISTS public.portal_registrar_inquilino(uuid, text, text, text, date, text, text[]);
-- DROP FUNCTION IF EXISTS public.portal_actualizar_accesos(uuid, uuid, text[]);

-- ── E · Funciones del portal como antes ─────────────────────────────────────
-- Re-ejecutar, con su REVOKE/GRANT:
--   · portal_mis_unidades() de supabase/migrations/20261127000000_modulos_por_proyecto.sql
--   · portal_accesos_de_unidad(uuid) de supabase/migrations/20260825000000_portal_familiares_selfservice.sql
--     (cambia la forma: DROP FUNCTION IF EXISTS public.portal_accesos_de_unidad(uuid) antes del CREATE).
-- Después:
-- DROP FUNCTION IF EXISTS public.portal_unidad_tiene_str(uuid);

-- ── F · Quitar la columna ───────────────────────────────────────────────────
-- Sólo después de C, D y E, y con el front anterior publicado.
-- DROP TRIGGER IF EXISTS trg_unidad_residentes_accesos_por_tipo ON public.unidad_residentes;
-- DROP FUNCTION IF EXISTS public.unidad_residentes_accesos_por_tipo();
-- ALTER TABLE public.unidad_residentes DROP CONSTRAINT IF EXISTS unidad_residentes_accesos_check;
-- ALTER TABLE public.unidad_residentes DROP COLUMN IF EXISTS accesos;
-- DROP FUNCTION IF EXISTS public.portal_accesos_normalizar(text[]);
-- DROP FUNCTION IF EXISTS public.portal_accesos_operativos();
