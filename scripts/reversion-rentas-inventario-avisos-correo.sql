-- ════════════════════════════════════════════════════════════════════════════
-- Recuperación de 20261231002700_rentas_inventario_avisos_correo
--
-- NO es una migración: se ejecuta a mano, por bloques, sólo si hace falta.
-- Regla general: preferir AVANZAR con una migración nueva.
--   A · inventario (solo lectura)
--   B · detener los correos (reversible, conserva quién lo activó)
--   C · desactivárselo a una persona o a una empresa
--   D · reversión completa
-- ════════════════════════════════════════════════════════════════════════════

-- ── A · Inventario (solo lectura) ───────────────────────────────────────────
SELECT c.nombre AS empresa, count(*) AS personas_con_aviso
  FROM public.rentas_inventario_avisos_correo a JOIN public.companies c ON c.id = a.company_id
 GROUP BY c.nombre ORDER BY c.nombre;

SELECT c.nombre AS empresa, count(*) AS avisos_enviados, max(l.created_at) AS ultimo
  FROM public.rentas_inventario_avisos_log l JOIN public.companies c ON c.id = l.company_id
 GROUP BY c.nombre ORDER BY c.nombre;

SELECT jobname, schedule, active FROM cron.job WHERE jobname = 'rentas_avisos_revision_inventario';

-- Correos de este aviso todavía en cola o fallidos.
SELECT status, count(*) FROM public.email_send_queue
 WHERE payload->>'template_key' = 'revision_inventario' GROUP BY status;

-- ── B · Detener los correos ─────────────────────────────────────────────────
-- Las personas conservan su casilla; el aviso en pantalla sigue igual.
-- SELECT cron.unschedule(jobid) FROM cron.job WHERE jobname = 'rentas_avisos_revision_inventario';
-- Para reanudar (lo que tocó mientras estuvo detenido sale en la primera corrida):
-- SELECT cron.schedule('rentas_avisos_revision_inventario', '20 13 * * *', $$SELECT public.enqueue_avisos_revision_inventario();$$);

-- ── C · Desactivarlo a una persona o a una empresa ──────────────────────────
-- DELETE FROM public.rentas_inventario_avisos_correo WHERE user_id = '<persona>';
-- DELETE FROM public.rentas_inventario_avisos_correo WHERE company_id = '<empresa>';

-- ── D · Reversión completa ──────────────────────────────────────────────────
-- Antes, retirar del frontend la casilla «Avisarme por correo» (la pestaña
-- tolera que falte la tabla: la muestra apagada, pero activarla daría error).
-- BEGIN;
--   SELECT cron.unschedule(jobid) FROM cron.job WHERE jobname = 'rentas_avisos_revision_inventario';
--   DROP FUNCTION IF EXISTS public.enqueue_avisos_revision_inventario(timestamptz);
--   DROP TABLE IF EXISTS public.rentas_inventario_avisos_log;
--   DROP TABLE IF EXISTS public.rentas_inventario_avisos_correo;
-- COMMIT;
