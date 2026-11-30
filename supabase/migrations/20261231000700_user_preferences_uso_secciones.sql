-- ============================================================================
-- Frecuencia de uso de pantallas por usuario (accesos rápidos de Condominios)
-- ============================================================================
-- El panel de Condominios ordena sus accesos directos según las pantallas que
-- cada usuario usa más. Ese conteo vivía solo en el localStorage del navegador,
-- así que el teléfono y la computadora de una misma persona aprendían órdenes
-- distintos. Esta columna lo guarda en la fila propia del usuario para que el
-- orden lo siga entre dispositivos.
--
-- Forma: { "<tab>": { "p": <puntaje decaído>, "t": <ms de la última visita> } }
-- (src/lib/usoSecciones.ts). Es una preferencia de comodidad, no un dato del
-- negocio: el cliente fusiona local + remoto y gana la visita más reciente.
--
-- Sin policies nuevas: user_preferences ya acota SELECT/INSERT/UPDATE a
-- auth.uid() (20260604280000). El CHECK de tamaño evita que la fila crezca sin
-- tope si un cliente escribe basura (el módulo tiene ~190 pantallas, ~8 KB).
--
-- Impacto: ADD COLUMN con DEFAULT constante, sin reescritura de la tabla.
-- Reversa: ALTER TABLE public.user_preferences DROP COLUMN uso_secciones;
-- ============================================================================

ALTER TABLE public.user_preferences
  ADD COLUMN IF NOT EXISTS uso_secciones jsonb NOT NULL DEFAULT '{}'::jsonb;

ALTER TABLE public.user_preferences
  DROP CONSTRAINT IF EXISTS user_preferences_uso_secciones_check;
ALTER TABLE public.user_preferences
  ADD CONSTRAINT user_preferences_uso_secciones_check
  CHECK (jsonb_typeof(uso_secciones) = 'object' AND pg_column_size(uso_secciones) <= 32768);

COMMENT ON COLUMN public.user_preferences.uso_secciones IS
  'Frecuencia de uso de pantallas del usuario ({tab: {p, t}}); ordena los accesos rápidos del panel de Condominios entre dispositivos.';
