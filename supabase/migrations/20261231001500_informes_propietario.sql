-- ════════════════════════════════════════════════════════════════════════════
-- INFORME PERIÓDICO DE PROYECTOS PARA EL PROPIETARIO DE LA EMPRESA
--
-- POR QUÉ. El propietario quiere recibir solo, sin entrar a la aplicación, un
-- PDF con el comportamiento de cada proyecto (Agua, Condominios, Rentas y la
-- actividad del equipo). Él decide la frecuencia —semanal, mensual o apagado— y
-- a qué correos extra llega además del suyo.
--
-- QUÉ AGREGA
--   1. `informes_propietario_config`  una fila por empresa: frecuencia y correos
--      extra. SIN fila = apagado: ninguna empresa empieza a recibir correos por
--      el hecho de desplegar esto; cada propietario lo enciende.
--   2. `informes_propietario_envios`  el registro de cada informe generado
--      (periodo, destinatarios, archivo, resultado). Es también el candado de
--      idempotencia del cron: un periodo ya enviado no se repite.
--   3. Bucket privado `informes-propietario`. SIN políticas para clientes a
--      propósito: el informe trae cobranza y morosidad de toda la empresa, y el
--      bucket `report-attachments` lo puede leer cualquier persona de la
--      empresa. Aquí sólo entra service_role; el propietario descarga con un
--      enlace firmado que le entrega la función `informe-proyectos`.
--   4. `dispatch_informes_propietario()` + cron diario. Cada día mira qué
--      empresas tienen un periodo recién cerrado sin informe y llama a la
--      función de borde (pg_net). Los secretos son los MISMOS del vault que ya
--      usan dispatch_scheduled_reports y la conciliación de pagos
--      (`edge_function_url`, `service_role_key`); sin ellos devuelve 0 con
--      NOTICE y no rompe el cron.
--
-- CUÁNDO SE ENVÍA. El cron corre a diario (12:10 UTC = 06:10 en Guatemala). Un
-- informe mensual se intenta los días 1 al 5 del mes siguiente; uno semanal, de
-- lunes a miércoles. La ventana existe para REINTENTAR si un día falla (la
-- función registra 'fallido' y el día siguiente se vuelve a pedir), sin
-- perseguir indefinidamente un periodo viejo. «Hoy» se mide en la zona horaria
-- de cada empresa (companies.timezone, con caída a America/Guatemala).
--
-- QUIÉN PUEDE QUÉ
--   · Configurar y ver envíos: sólo el PRINCIPAL de la empresa (company_owner de
--     su propia empresa) o la plataforma. Un administrador NO: el informe es del
--     propietario y trae la actividad de los propios administradores.
--   · Escribir en `informes_propietario_envios`: nadie por la API (sin política
--     de escritura); lo hace la función de borde con service_role.
--
-- NO TOCA ninguna tabla ni fila existente.
--
-- REVERSA: scripts/reversion-informes-propietario.sql (quita el cron, la
-- función, las dos tablas y el bucket con sus archivos).
-- ════════════════════════════════════════════════════════════════════════════

-- ─── 1. Configuración por empresa ───────────────────────────────────────────

-- En las políticas los helpers van como (SELECT helper()): así el planificador
-- los evalúa UNA vez por consulta (initplan) y no una por fila.
CREATE TABLE public.informes_propietario_config (
  company_id    uuid PRIMARY KEY REFERENCES public.companies(id) ON DELETE CASCADE,
  frecuencia    text NOT NULL DEFAULT 'apagado'
                CHECK (frecuencia IN ('apagado', 'semanal', 'mensual')),
  -- Correos adicionales al del propietario. Tope de 10 y forma de correo
  -- comprobada aquí, no sólo en la pantalla: la lista termina en la cabecera
  -- `To` de un mensaje. (send-email vuelve a validar cada dirección al enviar.)
  correos_extra text[] NOT NULL DEFAULT '{}'
                CHECK (
                  cardinality(correos_extra) <= 10
                  AND (
                    cardinality(correos_extra) = 0
                    OR array_to_string(correos_extra, ',') ~
                       '^[^[:space:]@,;<>"'']+@[^[:space:]@,;<>"'']+\.[^[:space:]@,;<>"'']+(,[^[:space:]@,;<>"'']+@[^[:space:]@,;<>"'']+\.[^[:space:]@,;<>"'']+)*$'
                  )
                ),
  updated_at    timestamptz NOT NULL DEFAULT now(),
  updated_by    uuid REFERENCES auth.users(id) ON DELETE SET NULL
);

COMMENT ON TABLE public.informes_propietario_config IS
  'Informe periódico de proyectos para el propietario: frecuencia y correos extra por empresa. Sin fila = apagado.';

ALTER TABLE public.informes_propietario_config ENABLE ROW LEVEL SECURITY;

CREATE POLICY informes_propietario_config_select ON public.informes_propietario_config
  FOR SELECT TO authenticated
  USING (
    (SELECT public.is_super_admin())
    OR (company_id = (SELECT public.get_my_company_id()) AND (SELECT public.is_company_owner()))
  );

CREATE POLICY informes_propietario_config_insert ON public.informes_propietario_config
  FOR INSERT TO authenticated
  WITH CHECK (
    (SELECT public.is_super_admin())
    OR (company_id = (SELECT public.get_my_company_id()) AND (SELECT public.is_company_owner()))
  );

CREATE POLICY informes_propietario_config_update ON public.informes_propietario_config
  FOR UPDATE TO authenticated
  USING (
    (SELECT public.is_super_admin())
    OR (company_id = (SELECT public.get_my_company_id()) AND (SELECT public.is_company_owner()))
  )
  WITH CHECK (
    (SELECT public.is_super_admin())
    OR (company_id = (SELECT public.get_my_company_id()) AND (SELECT public.is_company_owner()))
  );

REVOKE ALL ON public.informes_propietario_config FROM anon;
GRANT SELECT, INSERT, UPDATE ON public.informes_propietario_config TO authenticated;
GRANT ALL ON public.informes_propietario_config TO service_role;

-- ─── 2. Registro de envíos ──────────────────────────────────────────────────

CREATE TABLE public.informes_propietario_envios (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id    uuid NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
  periodo_tipo  text NOT NULL CHECK (periodo_tipo IN ('semanal', 'mensual')),
  periodo_desde date NOT NULL,
  -- Primer día EXCLUIDO del periodo.
  periodo_hasta date NOT NULL,
  origen        text NOT NULL CHECK (origen IN ('programado', 'manual')),
  -- enviado     PDF generado y correos encolados
  -- sin_correo  PDF generado, pero no había a quién o desde dónde enviarlo
  --             (sin cuenta de Gmail conectada, o sin destinatarios válidos)
  -- fallido     no se pudo generar; `error` dice por qué
  estado        text NOT NULL CHECK (estado IN ('enviado', 'sin_correo', 'fallido')),
  error         text,
  archivo_path  text,
  destinatarios text[] NOT NULL DEFAULT '{}',
  proyectos     integer NOT NULL DEFAULT 0,
  created_at    timestamptz NOT NULL DEFAULT now(),
  created_by    uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  CHECK (periodo_hasta > periodo_desde)
);

COMMENT ON TABLE public.informes_propietario_envios IS
  'Cada informe de proyectos generado para el propietario. La escribe sólo la función de borde informe-proyectos (service_role).';

-- La pantalla lista los últimos envíos de la empresa; el cron pregunta por
-- (empresa, tipo, periodo) para no repetir.
CREATE INDEX informes_propietario_envios_empresa_idx
  ON public.informes_propietario_envios (company_id, created_at DESC);
CREATE INDEX informes_propietario_envios_periodo_idx
  ON public.informes_propietario_envios (company_id, periodo_tipo, periodo_desde);

ALTER TABLE public.informes_propietario_envios ENABLE ROW LEVEL SECURITY;

CREATE POLICY informes_propietario_envios_select ON public.informes_propietario_envios
  FOR SELECT TO authenticated
  USING (
    (SELECT public.is_super_admin())
    OR (company_id = (SELECT public.get_my_company_id()) AND (SELECT public.is_company_owner()))
  );

REVOKE ALL ON public.informes_propietario_envios FROM anon, authenticated;
GRANT SELECT ON public.informes_propietario_envios TO authenticated;
GRANT ALL ON public.informes_propietario_envios TO service_role;

-- ─── 3. Bucket privado (sólo service_role) ──────────────────────────────────

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES ('informes-propietario', 'informes-propietario', false, 10485760, ARRAY['application/pdf'])
ON CONFLICT (id) DO NOTHING;

-- ─── 4. Despacho diario ─────────────────────────────────────────────────────

-- `p_ahora` existe para poder PROBAR las ventanas (supabase/tests/informes_propietario):
-- el cron la llama sin argumentos y rige el reloj de la base.
CREATE OR REPLACE FUNCTION public.dispatch_informes_propietario(p_ahora timestamptz DEFAULT now())
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $fn$
DECLARE
  v_url    text;
  v_key    text;
  v_n      integer := 0;
  v_hoy    date;
  v_desde  date;
  v_hasta  date;
  v_gracia integer;
  r        record;
BEGIN
  BEGIN
    SELECT decrypted_secret INTO v_url FROM vault.decrypted_secrets WHERE name = 'edge_function_url';
    SELECT decrypted_secret INTO v_key FROM vault.decrypted_secrets WHERE name = 'service_role_key';
  EXCEPTION WHEN OTHERS THEN
    RAISE NOTICE 'dispatch_informes_propietario: vault no disponible (%). Omitido.', SQLERRM;
    RETURN 0;
  END;
  IF v_url IS NULL OR v_key IS NULL THEN
    RAISE NOTICE 'dispatch_informes_propietario: faltan los secretos edge_function_url / service_role_key. Omitido.';
    RETURN 0;
  END IF;

  FOR r IN
    SELECT cfg.company_id, cfg.frecuencia, c.timezone
      FROM public.informes_propietario_config cfg
      JOIN public.companies c ON c.id = cfg.company_id
     WHERE cfg.frecuencia <> 'apagado'
       AND c.activa
       AND c.suspended_at IS NULL
  LOOP
    -- «Hoy» en la zona de la empresa. Una zona mal escrita no debe tumbar el
    -- despacho de las demás: cae a Guatemala, como el cierre de ciclo.
    BEGIN
      v_hoy := (p_ahora AT TIME ZONE r.timezone)::date;
    EXCEPTION WHEN OTHERS THEN
      v_hoy := (p_ahora AT TIME ZONE 'America/Guatemala')::date;
    END;

    IF r.frecuencia = 'mensual' THEN
      v_hasta  := pg_catalog.date_trunc('month', v_hoy::timestamp)::date;
      v_desde  := (v_hasta - interval '1 month')::date;
      v_gracia := 5;
    ELSE
      v_hasta  := pg_catalog.date_trunc('week', v_hoy::timestamp)::date; -- lunes
      v_desde  := v_hasta - 7;
      v_gracia := 3;
    END IF;

    CONTINUE WHEN v_hoy - v_hasta >= v_gracia;
    CONTINUE WHEN EXISTS (
      SELECT 1 FROM public.informes_propietario_envios e
       WHERE e.company_id = r.company_id
         AND e.periodo_tipo = r.frecuencia
         AND e.periodo_desde = v_desde
         AND e.origen = 'programado'
         AND e.estado <> 'fallido'
    );

    -- Asíncrono: pg_net encola la petición y devuelve de inmediato. El tiempo
    -- de espera amplio es para que la respuesta quede en net._http_response;
    -- armar el informe de una empresa grande tarda más que los 5 s por defecto.
    PERFORM net.http_post(
      url     := v_url || '/informe-proyectos',
      headers := pg_catalog.jsonb_build_object(
        'Content-Type',  'application/json',
        'Authorization', 'Bearer ' || v_key
      ),
      body    := pg_catalog.jsonb_build_object(
        'company_id', r.company_id,
        'frecuencia', r.frecuencia,
        'desde',      v_desde
      ),
      timeout_milliseconds := 120000
    );
    v_n := v_n + 1;
  END LOOP;

  RETURN v_n;
END;
$fn$;

COMMENT ON FUNCTION public.dispatch_informes_propietario(timestamptz) IS
  'Cron diario: pide a la función de borde informe-proyectos el informe del periodo recién cerrado de cada empresa que lo tiene encendido y aún no lo recibió.';

-- CREATE FUNCTION concede EXECUTE a PUBLIC por defecto: se cierra aquí.
REVOKE ALL ON FUNCTION public.dispatch_informes_propietario(timestamptz) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.dispatch_informes_propietario(timestamptz) TO service_role;

DO $$
BEGIN
  PERFORM cron.unschedule(jobid) FROM cron.job WHERE jobname = 'informes_propietario_diario';
EXCEPTION WHEN OTHERS THEN NULL;
END $$;

SELECT cron.schedule(
  'informes_propietario_diario',
  '10 12 * * *',
  $$SELECT public.dispatch_informes_propietario();$$
);
