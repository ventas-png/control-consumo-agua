-- ════════════════════════════════════════════════════════════════════════════
-- Recuperación de 20261231001500_informes_propietario
--
-- NO es una migración: se ejecuta a mano, por bloques, sólo si hace falta.
-- Regla general: preferir AVANZAR con una migración nueva.
--   A · inventario (solo lectura)
--   B · detener los envíos automáticos (reversible, no borra nada)
--   C · apagar el informe de UNA empresa
--   D · reversión completa (borra configuración, registro y archivos)
-- ════════════════════════════════════════════════════════════════════════════

-- ── A · Inventario (solo lectura) ───────────────────────────────────────────
SELECT c.nombre, cfg.frecuencia, cardinality(cfg.correos_extra) AS correos_extra, cfg.updated_at
  FROM public.informes_propietario_config cfg JOIN public.companies c ON c.id = cfg.company_id
 ORDER BY c.nombre;

SELECT c.nombre, e.periodo_tipo, e.periodo_desde, e.origen, e.estado, e.error, e.created_at
  FROM public.informes_propietario_envios e JOIN public.companies c ON c.id = e.company_id
 ORDER BY e.created_at DESC LIMIT 50;

SELECT jobname, schedule, active FROM cron.job WHERE jobname = 'informes_propietario_diario';

-- ── B · Detener los envíos automáticos ──────────────────────────────────────
-- Las empresas conservan su configuración y «Enviar ahora» sigue funcionando.
-- SELECT cron.unschedule(jobid) FROM cron.job WHERE jobname = 'informes_propietario_diario';
-- Para reanudar:
-- SELECT cron.schedule('informes_propietario_diario', '10 12 * * *', $$SELECT public.dispatch_informes_propietario();$$);

-- ── C · Apagar el informe de una empresa ────────────────────────────────────
-- UPDATE public.informes_propietario_config SET frecuencia = 'apagado' WHERE company_id = '<empresa>';

-- ── D · Reversión completa ──────────────────────────────────────────────────
-- Antes, retirar o dejar de desplegar la función de borde `informe-proyectos`
-- y la tarjeta «Informe para el propietario» de la pantalla de Empresa: sin
-- las tablas, ambas responden con error.
-- BEGIN;
--   SELECT cron.unschedule(jobid) FROM cron.job WHERE jobname = 'informes_propietario_diario';
--   DROP FUNCTION IF EXISTS public.dispatch_informes_propietario(timestamptz);
--   DROP TABLE IF EXISTS public.informes_propietario_envios;
--   DROP TABLE IF EXISTS public.informes_propietario_config;
-- COMMIT;
-- Los PDF ya generados se borran desde el panel de Storage (bucket
-- `informes-propietario` › vaciar › eliminar): Supabase no permite
-- DELETE directo sobre storage.objects.
