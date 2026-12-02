-- ════════════════════════════════════════════════════════════════════════════
-- Recuperación de 20261231001700_rentas_inventario_revisiones
--
-- NO es una migración: se ejecuta a mano, por bloques, sólo si hace falta.
-- Regla general: preferir AVANZAR con una migración nueva.
--   A · inventario (solo lectura)
--   B · dejar de registrar revisiones (reversible, conserva el historial)
--   C · reversión completa (BORRA el historial de revisiones)
-- ════════════════════════════════════════════════════════════════════════════

-- ── A · Inventario (solo lectura) ───────────────────────────────────────────
SELECT c.nombre AS empresa, count(*) AS revisiones, min(r.fecha) AS primera, max(r.fecha) AS ultima
  FROM public.rentas_inventario_revisiones r JOIN public.companies c ON c.id = r.company_id
 GROUP BY c.nombre ORDER BY c.nombre;

SELECT count(*) FILTER (WHERE requiere_reemplazo) AS por_reemplazar,
       count(*) FILTER (WHERE nota_revision IS NOT NULL) AS con_nota
  FROM public.rentas_inventario;

SELECT count(*) AS propiedades_programadas FROM public.rentas_propiedades WHERE inventario_revision_dias IS NOT NULL;

-- ── B · Dejar de registrar revisiones ───────────────────────────────────────
-- La pantalla mostrará «no tienes permiso» al terminar una revisión; el
-- historial y las marcas de reemplazo se conservan y se siguen leyendo.
-- REVOKE EXECUTE ON FUNCTION public.rentas_inventario_registrar_revision(uuid, text, jsonb) FROM authenticated;
-- Para reanudar:
-- GRANT EXECUTE ON FUNCTION public.rentas_inventario_registrar_revision(uuid, text, jsonb) TO authenticated;

-- ── C · Reversión completa ──────────────────────────────────────────────────
-- Antes, retirar del frontend el panel de revisiones de Rentas › Inventario: la
-- pestaña tolera que falte el historial, pero «Ya se repuso» y la periodicidad
-- escriben columnas que este bloque elimina.
-- BEGIN;
--   DROP FUNCTION IF EXISTS public.rentas_inventario_registrar_revision(uuid, text, jsonb);
--   DROP TABLE IF EXISTS public.rentas_inventario_revision_items;
--   DROP TABLE IF EXISTS public.rentas_inventario_revisiones;
--   ALTER TABLE public.rentas_propiedades DROP CONSTRAINT IF EXISTS rentas_propiedades_revision_dias_check;
--   ALTER TABLE public.rentas_propiedades DROP COLUMN IF EXISTS inventario_revision_dias;
--   DROP INDEX IF EXISTS public.idx_rentas_inventario_reemplazo;
--   ALTER TABLE public.rentas_inventario DROP COLUMN IF EXISTS requiere_reemplazo, DROP COLUMN IF EXISTS nota_revision;
-- COMMIT;
