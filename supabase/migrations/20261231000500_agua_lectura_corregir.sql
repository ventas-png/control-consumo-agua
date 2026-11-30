-- ============================================================================
-- Corregir una lectura capturada con error, dejando documentado quién y por qué
-- ============================================================================
-- POR QUÉ. Quien recorre la ruta a veces anota mal la lectura (la foto dice
-- 1 154 y se guardó 1 145). Desde 20260910235732 la lectura y su cálculo son
-- inmutables por `UPDATE`: la única salida era eliminar la lectura y volver a
-- capturarla, que (a) no deja dicho por qué, (b) pierde quién la capturó y su
-- foto, y (c) no se puede hacer si el contador ya tiene una lectura posterior
-- (`registrar_lectura` rechaza la retroactiva).
--
-- QUÉ AGREGA.
--   1. `agua_lecturas_correcciones`: una fila por corrección, con lo que había
--      y lo que quedó (lectura, consumo, importe), el motivo, quién y cuándo, y
--      lo que cambió en la lectura siguiente si la hubo. Sólo se escribe desde
--      la RPC; nadie la edita ni la borra.
--   2. El permiso `agua.tabla.correct` («Corregir lecturas», módulo Historial).
--      NO se concede a ningún rol: lo tienen el dueño y el admin de la empresa
--      por su rol (como todo permiso) y a quien se le asigne desde Roles.
--   3. `agua_lectura_corregir(registro, lectura_correcta, motivo)`.
--
-- LAS REGLAS DE LA CORRECCIÓN.
--   · Motivo obligatorio (10 caracteres o más).
--   · Sólo lecturas PENDIENTES y sin cobro en marcha: estado `pendiente`,
--     factura sin emitir, nada abonado, sin pagos, sin documento fiscal y sin
--     una solicitud de pago en curso. Lo ya facturado o pagado se anula por su
--     camino (`agua_factura_anular`), no se corrige por aquí.
--   · La lectura corregida no puede ser menor que su lectura anterior (salvo en
--     un cambio de medidor, donde manda la lectura final del medidor retirado).
--   · Se recalculan consumo e importe con el MISMO motor de la captura
--     (`agua_costo_tarifa`) y la tarifa vigente del contador: corregir equivale
--     a haberla capturado bien. Por eso exige tarifa vigente.
--   · Si el contador tiene una lectura POSTERIOR, su «lectura anterior» pasa a
--     ser el valor corregido y se recalculan su consumo e importe, siempre que
--     también esté pendiente; si ya está facturada o pagada, o quedaría con
--     consumo negativo, la corrección se rechaza entera.
--   · Fecha, contador, cliente, proyecto, foto y quién la capturó NO cambian.
--
-- LA LLAVE. El guard de `registros` (20260911031701) sólo deja tocar las
-- columnas de la lectura con `agua.lectura_correccion_autorizada`, que hasta
-- hoy no encendía ninguna función. Esta RPC es la primera y la única: la
-- enciende después de autorizar, bloquear y validar, y la apaga al terminar. Es
-- un GUC local a la transacción; un cliente no puede encenderlo (la Data API no
-- expone `set_config`).
--
-- SECURITY DEFINER, como `agua_registro_cambiar_estado`: la autorización es la
-- de la función (empresa + alcance por proyecto + permiso), no la de la policy
-- `registros_update`, que deja pasar a todo operador y por eso no sirve para
-- esto. Fail-closed sin sesión.
--
-- IMPACTO EN DATOS: ninguno al aplicarla. CÓMO REVERTIR:
--   DROP FUNCTION public.agua_lectura_corregir(uuid, numeric, text);
--   DELETE FROM public.permissions WHERE key = 'agua.tabla.correct';
--   (la tabla `agua_lecturas_correcciones` es el registro de lo hecho: no se borra)
-- Idempotente.

-- ── 1. El registro de correcciones ──────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.agua_lecturas_correcciones (
  id                          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  registro_id                 uuid NOT NULL REFERENCES public.registros(id),
  contador_id                 uuid NOT NULL REFERENCES public.contadores(id),
  project_id                  uuid NOT NULL REFERENCES public.projects(id),
  company_id                  uuid NOT NULL REFERENCES public.companies(id),
  motivo                      text NOT NULL,
  lectura_antes               numeric NOT NULL,
  lectura_despues             numeric NOT NULL,
  consumo_antes               numeric,
  consumo_despues             numeric NOT NULL,
  monto_antes                 numeric,
  monto_despues               numeric NOT NULL,
  -- La lectura posterior del mismo contador, si la corrección la movió.
  siguiente_registro_id       uuid REFERENCES public.registros(id),
  siguiente_consumo_antes     numeric,
  siguiente_consumo_despues   numeric,
  siguiente_monto_antes       numeric,
  siguiente_monto_despues     numeric,
  corregido_por               uuid NOT NULL,
  corregido_por_nombre        text,
  corregido_at                timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT agua_lecturas_correcciones_motivo_check CHECK (length(btrim(motivo)) >= 10),
  CONSTRAINT agua_lecturas_correcciones_cambia_check CHECK (lectura_despues <> lectura_antes)
);

CREATE INDEX IF NOT EXISTS idx_agua_lecturas_correcciones_registro
  ON public.agua_lecturas_correcciones (registro_id, corregido_at DESC);
CREATE INDEX IF NOT EXISTS idx_agua_lecturas_correcciones_project
  ON public.agua_lecturas_correcciones (project_id, corregido_at DESC);

COMMENT ON TABLE public.agua_lecturas_correcciones IS
  'Registro de cada corrección de una lectura de agua: valor anterior y corregido, consumo e importe antes y después, motivo, quién y cuándo. Sólo la escribe agua_lectura_corregir(); no se edita ni se borra.';

ALTER TABLE public.agua_lecturas_correcciones ENABLE ROW LEVEL SECURITY;

-- `authenticated` sólo lee. Se le quita lo demás por nombre (y no con REVOKE
-- ALL + GRANT) para que re-aplicar no reordene la ACL.
REVOKE ALL ON public.agua_lecturas_correcciones FROM PUBLIC, anon;
REVOKE INSERT, UPDATE, DELETE, TRUNCATE, REFERENCES, TRIGGER
  ON public.agua_lecturas_correcciones FROM authenticated;
GRANT SELECT ON public.agua_lecturas_correcciones TO authenticated;
GRANT ALL ON public.agua_lecturas_correcciones TO service_role;

-- La ve quien ve las lecturas de ese proyecto. Sin policies de escritura: la
-- única vía es la RPC.
DROP POLICY IF EXISTS agua_lecturas_correcciones_select ON public.agua_lecturas_correcciones;
CREATE POLICY agua_lecturas_correcciones_select ON public.agua_lecturas_correcciones
  FOR SELECT TO authenticated
  USING (
    (SELECT public.is_super_admin())
    OR (
      agua_lecturas_correcciones.company_id = (SELECT public.get_my_company_id())
      AND agua_lecturas_correcciones.project_id IN (
        SELECT p.id FROM public.projects p WHERE public.can_access_project(p.id)
      )
      AND (
        (SELECT public.user_has_permission('agua.tabla.view'))
        OR (SELECT public.user_has_permission('agua.lecturas.view'))
        OR (SELECT public.user_has_permission('agua.cobros.view'))
      )
    )
  );

-- ── 2. El permiso ───────────────────────────────────────────────────────────
INSERT INTO public.permissions (key, category, label, description)
VALUES (
  'agua.tabla.correct',
  'agua_tabla',
  'Historial — Corregir lecturas',
  'Corregir el valor de una lectura pendiente capturada con error, con motivo obligatorio. Recalcula consumo e importe y queda registrado quién, cuándo y por qué.'
)
ON CONFLICT (key) DO NOTHING;

-- ── 3. La corrección ────────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION public.agua_lectura_corregir(
  p_registro_id      uuid,
  p_lectura_correcta numeric,
  p_motivo           text
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_uid       uuid := (SELECT auth.uid());
  v_reg       public.registros;
  v_sig       public.registros;
  v_despues   public.registros;
  v_sig_desp  public.registros;
  v_company   uuid;
  v_tarifa    record;
  v_costo     record;
  v_monto_sig numeric;
  v_tipo_sig  text;
  v_consumo   numeric;
  v_cons_sig  numeric;
  v_motivo    text := btrim(COALESCE(p_motivo, ''));
  v_nombre    text;
  v_corr_id   uuid;
BEGIN
  IF p_registro_id IS NULL THEN
    RAISE EXCEPTION 'falta la lectura a corregir' USING ERRCODE = '22023';
  END IF;
  IF p_lectura_correcta IS NULL OR p_lectura_correcta < 0 THEN
    RAISE EXCEPTION 'la lectura corregida debe ser un número ≥ 0' USING ERRCODE = '22023';
  END IF;
  IF length(v_motivo) < 10 THEN
    RAISE EXCEPTION 'la corrección exige un motivo (mínimo 10 caracteres)' USING ERRCODE = '22023';
  END IF;

  -- ── Autorización ──────────────────────────────────────────────────────────
  SELECT * INTO v_reg FROM public.registros r
   WHERE r.id = p_registro_id AND r.deleted_at IS NULL;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'registro no encontrado' USING ERRCODE = 'P0002';
  END IF;

  SELECT p.company_id INTO v_company FROM public.projects p WHERE p.id = v_reg.project_id;

  -- `IS NOT TRUE`: sin sesión los helpers devuelven NULL y no debe pasar.
  IF (
    v_uid IS NOT NULL
    AND (
      public.is_super_admin()
      OR (
        v_company IS NOT NULL
        AND v_company = public.get_my_company_id()
        AND public.can_access_project(v_reg.project_id)
        AND public.user_has_permission('agua.tabla.correct')
      )
    )
  ) IS NOT TRUE THEN
    RAISE EXCEPTION 'no autorizado para corregir lecturas' USING ERRCODE = '42501';
  END IF;

  IF v_reg.contador_id IS NULL THEN
    RAISE EXCEPTION 'esta lectura no tiene contador: no se puede recalcular' USING ERRCODE = '22023';
  END IF;

  -- ── Bloqueo: el mismo candado que la captura, y la fila ───────────────────
  -- Con el candado por contador nadie captura una lectura nueva encima
  -- mientras se corrige; con FOR UPDATE nadie cobra la fila a la vez.
  PERFORM pg_advisory_xact_lock(
    hashtext('agua.registrar_lectura'),
    hashtext(v_reg.contador_id::text)
  );
  SELECT * INTO v_reg FROM public.registros r
   WHERE r.id = p_registro_id AND r.deleted_at IS NULL
   FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'registro no encontrado' USING ERRCODE = 'P0002';
  END IF;

  -- ── Sólo pendientes, sin cobro en marcha ──────────────────────────────────
  IF v_reg.estado IS DISTINCT FROM 'pendiente'
     OR COALESCE(v_reg.factura_estado, 'pendiente') <> 'pendiente'
     OR COALESCE(v_reg.monto_pagado, 0) <> 0
     OR EXISTS (SELECT 1 FROM public.pagos pg WHERE pg.registro_id = v_reg.id)
     OR EXISTS (SELECT 1 FROM public.documentos_fiscales df WHERE df.registro_id = v_reg.id)
     OR EXISTS (SELECT 1 FROM public.payment_requests pr
                 WHERE pr.registro_id = v_reg.id AND pr.estado <> 'failed') THEN
    RAISE EXCEPTION 'sólo se corrigen lecturas pendientes: ésta ya está facturada, pagada o tiene un cobro en curso; anulá el cobro antes de corregirla'
      USING ERRCODE = '22023';
  END IF;

  IF p_lectura_correcta = v_reg.lectura_actual THEN
    RAISE EXCEPTION 'la lectura ya tiene ese valor (%): no hay nada que corregir', v_reg.lectura_actual
      USING ERRCODE = '22023';
  END IF;

  -- ── Consumo de la lectura corregida ───────────────────────────────────────
  IF COALESCE(v_reg.es_reset, false) THEN
    v_consumo := (v_reg.lectura_final_retirada - v_reg.lectura_anterior) + p_lectura_correcta;
  ELSE
    IF p_lectura_correcta < COALESCE(v_reg.lectura_anterior, 0) THEN
      RAISE EXCEPTION 'la lectura corregida (%) es menor que su lectura anterior (%)',
        p_lectura_correcta, COALESCE(v_reg.lectura_anterior, 0) USING ERRCODE = '22023';
    END IF;
    v_consumo := p_lectura_correcta - COALESCE(v_reg.lectura_anterior, 0);
  END IF;

  -- ── Tarifa vigente del contador (la misma fuente que la captura) ──────────
  SELECT t.id, COALESCE(t.activa, false) AS activa,
         COALESCE(t.precio_m3, 0)::numeric        AS precio_m3,
         COALESCE(t.precio_m3_exceso, 0)::numeric AS precio_m3_exceso,
         COALESCE(t.canon_fijo, 0)::numeric       AS canon_fijo,
         COALESCE(t.consumo_minimo, 0)::numeric   AS consumo_minimo,
         CASE WHEN jsonb_typeof(t.tramos) = 'array' THEN t.tramos ELSE NULL END AS tramos,
         c.cantidad_derecho_servicio_m3           AS derecho_m3
    INTO v_tarifa
    FROM public.contadores c
    LEFT JOIN public.tarifas t ON t.id = c.tarifa_id
   WHERE c.id = v_reg.contador_id;
  IF v_tarifa.id IS NULL THEN
    RAISE EXCEPTION 'el contador no tiene tarifa asignada' USING ERRCODE = '22023';
  END IF;
  IF v_tarifa.activa IS NOT TRUE THEN
    RAISE EXCEPTION 'la tarifa del contador no está vigente' USING ERRCODE = '22023';
  END IF;

  SELECT c.total, c.tipo_cobro INTO v_costo
    FROM public.agua_costo_tarifa(
      v_consumo, v_tarifa.precio_m3, v_tarifa.precio_m3_exceso, v_tarifa.canon_fijo,
      v_tarifa.consumo_minimo, v_tarifa.tramos, v_tarifa.derecho_m3
    ) c;

  -- ── La lectura posterior del mismo contador, si existe ────────────────────
  -- El MISMO orden total de agua_lectura_contexto, en ascendente: la primera
  -- fila que queda después de la corregida.
  SELECT * INTO v_sig FROM public.registros r
   WHERE r.contador_id = v_reg.contador_id
     AND r.deleted_at IS NULL
     AND r.id <> v_reg.id
     AND (COALESCE(r.secuencia, 0), r.fecha, COALESCE(r.created_at, '-infinity'::timestamptz), r.id)
       > (COALESCE(v_reg.secuencia, 0), v_reg.fecha, COALESCE(v_reg.created_at, '-infinity'::timestamptz), v_reg.id)
   ORDER BY COALESCE(r.secuencia, 0), r.fecha, COALESCE(r.created_at, '-infinity'::timestamptz), r.id
   LIMIT 1
   FOR UPDATE;

  IF v_sig.id IS NOT NULL THEN
    IF v_sig.estado IS DISTINCT FROM 'pendiente'
       OR COALESCE(v_sig.factura_estado, 'pendiente') <> 'pendiente'
       OR COALESCE(v_sig.monto_pagado, 0) <> 0
       OR EXISTS (SELECT 1 FROM public.pagos pg WHERE pg.registro_id = v_sig.id)
       OR EXISTS (SELECT 1 FROM public.documentos_fiscales df WHERE df.registro_id = v_sig.id)
       OR EXISTS (SELECT 1 FROM public.payment_requests pr
                   WHERE pr.registro_id = v_sig.id AND pr.estado <> 'failed') THEN
      RAISE EXCEPTION 'la lectura siguiente de este contador (%) ya está facturada, pagada o tiene un cobro en curso, y depende de ésta; anulá ese cobro antes de corregir',
        to_char(v_sig.fecha, 'YYYY-MM-DD') USING ERRCODE = '22023';
    END IF;

    IF COALESCE(v_sig.es_reset, false) THEN
      IF v_sig.lectura_final_retirada < p_lectura_correcta THEN
        RAISE EXCEPTION 'la lectura corregida (%) es mayor que la lectura final del medidor retirado en la lectura siguiente (%)',
          p_lectura_correcta, v_sig.lectura_final_retirada USING ERRCODE = '22023';
      END IF;
      v_cons_sig := (v_sig.lectura_final_retirada - p_lectura_correcta) + v_sig.lectura_actual;
    ELSE
      IF v_sig.lectura_actual < p_lectura_correcta THEN
        RAISE EXCEPTION 'la lectura corregida (%) es mayor que la lectura siguiente de este contador (% del %)',
          p_lectura_correcta, v_sig.lectura_actual, to_char(v_sig.fecha, 'YYYY-MM-DD')
          USING ERRCODE = '22023';
      END IF;
      v_cons_sig := v_sig.lectura_actual - p_lectura_correcta;
    END IF;

    SELECT c.total, c.tipo_cobro INTO v_monto_sig, v_tipo_sig
      FROM public.agua_costo_tarifa(
        v_cons_sig, v_tarifa.precio_m3, v_tarifa.precio_m3_exceso, v_tarifa.canon_fijo,
        v_tarifa.consumo_minimo, v_tarifa.tramos, v_tarifa.derecho_m3
      ) c;
  END IF;

  -- ── Escritura, con la llave de corrección ─────────────────────────────────
  PERFORM set_config('agua.lectura_correccion_autorizada', 'on', true);

  UPDATE public.registros r
     SET lectura_actual         = p_lectura_correcta,
         consumo                = v_consumo,
         tarifa_aplicada        = v_tarifa.precio_m3,
         tarifa_exceso_aplicada = v_tarifa.precio_m3_exceso,
         canon_aplicado         = v_tarifa.canon_fijo,
         monto_calculado        = v_costo.total,
         tipo_cobro             = v_costo.tipo_cobro
   WHERE r.id = v_reg.id
   RETURNING * INTO v_despues;

  IF v_sig.id IS NOT NULL THEN
    UPDATE public.registros r
       SET lectura_anterior       = p_lectura_correcta,
           consumo                = v_cons_sig,
           tarifa_aplicada        = v_tarifa.precio_m3,
           tarifa_exceso_aplicada = v_tarifa.precio_m3_exceso,
           canon_aplicado         = v_tarifa.canon_fijo,
           monto_calculado        = v_monto_sig,
           tipo_cobro             = v_tipo_sig
     WHERE r.id = v_sig.id
     RETURNING * INTO v_sig_desp;
  END IF;

  PERFORM set_config('agua.lectura_correccion_autorizada', 'off', true);

  -- ── El rastro ─────────────────────────────────────────────────────────────
  SELECT u.full_name INTO v_nombre FROM public.app_users u WHERE u.id = v_uid;

  INSERT INTO public.agua_lecturas_correcciones (
    registro_id, contador_id, project_id, company_id, motivo,
    lectura_antes, lectura_despues, consumo_antes, consumo_despues, monto_antes, monto_despues,
    siguiente_registro_id, siguiente_consumo_antes, siguiente_consumo_despues,
    siguiente_monto_antes, siguiente_monto_despues,
    corregido_por, corregido_por_nombre
  ) VALUES (
    v_reg.id, v_reg.contador_id, v_reg.project_id, v_company, v_motivo,
    v_reg.lectura_actual, p_lectura_correcta, v_reg.consumo, v_consumo, v_reg.monto_calculado, v_costo.total,
    v_sig.id, v_sig.consumo, v_cons_sig,
    v_sig.monto_calculado, v_monto_sig,
    v_uid, v_nombre
  )
  RETURNING id INTO v_corr_id;

  INSERT INTO public.security_logs (user_id, event_type, details)
  VALUES (v_uid, 'agua_lectura.corregir', jsonb_build_object(
    'registro_id', v_reg.id, 'correccion_id', v_corr_id, 'project_id', v_reg.project_id,
    'lectura_antes', v_reg.lectura_actual, 'lectura_despues', p_lectura_correcta,
    'monto_antes', v_reg.monto_calculado, 'monto_despues', v_costo.total,
    'siguiente_registro_id', v_sig.id, 'motivo', v_motivo));

  RETURN jsonb_build_object(
    'correccion_id', v_corr_id,
    'registro', to_jsonb(v_despues) - 'foto',
    'siguiente', CASE WHEN v_sig.id IS NULL THEN NULL ELSE to_jsonb(v_sig_desp) - 'foto' END
  );
END;
$$;

COMMENT ON FUNCTION public.agua_lectura_corregir(uuid, numeric, text) IS
  'Corrige el valor de una lectura PENDIENTE capturada con error. Exige agua.tabla.correct (dueño/admin por rol), motivo de 10+ caracteres, y que ni la lectura ni la siguiente del contador estén facturadas o pagadas. Recalcula consumo e importe con agua_costo_tarifa y la tarifa vigente; si hay una lectura posterior, le cambia la lectura anterior y la recalcula. Serializa con el candado de registrar_lectura y FOR UPDATE. Deja una fila en agua_lecturas_correcciones y en security_logs. Es la única función que enciende agua.lectura_correccion_autorizada.';

REVOKE EXECUTE ON FUNCTION public.agua_lectura_corregir(uuid, numeric, text) FROM PUBLIC, anon;
GRANT  EXECUTE ON FUNCTION public.agua_lectura_corregir(uuid, numeric, text) TO authenticated;

-- El guard de `registros` documenta quién enciende su llave: ya no es «nadie».
COMMENT ON FUNCTION public.agua_tg_registros_proteger_update() IS
  'BEFORE UPDATE en registros. Las columnas de la LECTURA son inmutables salvo con agua.lectura_correccion_autorizada, que sólo enciende agua_lectura_corregir() (20261231000500) tras autorizar, bloquear y validar, o una migración revisada; las de COBRO sólo cambian con agua.cobro_autoritativo, que encienden las RPC de cobro y los dos caminos de sistema enumerados. La ÚNICA exención por rol es service_role: postgres y supabase_admin se quitaron en 20260911031701 porque toda función SECURITY DEFINER corre como el dueño y los llevaba puestos.';
