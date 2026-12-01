-- ─────────────────────────────────────────────────────────────────────────────
-- 20261231001000 · el corte del INSERT directo en registros exime a postgres
-- ─────────────────────────────────────────────────────────────────────────────
-- 20260910000200 cerró el INSERT directo en `registros` desde 2026-12-01: quien
-- no venga de registrar_lectura() ni de service_role recibe 42501. El corte es
-- para el NAVEGADOR (la app vieja que calculaba el cobro en el cliente), pero el
-- trigger tampoco dejaba pasar a las sesiones de `postgres`: las migraciones de
-- datos, los backfills por SQL y las suites de supabase/tests, que siembran
-- lecturas con INSERT directo, quedaron rechazadas el día del corte.
--
-- Qué cambia: una sola condición. El corte sólo aplica si la sesión NO es de
-- `postgres`. Se mira `session_user`, no `current_user`: la función es SECURITY
-- DEFINER, así que adentro `current_user` es siempre su dueño, sea quien sea el
-- que inserta. Por la API (PostgREST) `session_user` es `authenticator`, de modo
-- que el navegador sigue cerrado. Lo que entra por `postgres` NO se cree: pasa
-- por el mismo motor (agua_lectura_resolver) y se recalcula, igual que antes del
-- corte. service_role sigue igual (exento y sin recálculo).
--
-- Todo lo demás de la función es idéntico a 20260910000200. CREATE OR REPLACE
-- conserva dueño, ACL y el trigger trg_agua_lectura_autoritativa.
--
-- Reversión: volver a crear la función con el cuerpo de 20260910000200 (la
-- misma definición sin `AND session_user <> 'postgres'` en el corte). No hay
-- datos que deshacer.
-- ─────────────────────────────────────────────────────────────────────────────

CREATE OR REPLACE FUNCTION public.agua_tg_lectura_autoritativa()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  ctx   record;
  res   record;
  v_rol text;
BEGIN
  -- La fila viene de registrar_lectura: ya está resuelta por este mismo motor.
  IF COALESCE(current_setting('agua.lectura_autoritativa', true), 'off') = 'on' THEN
    NEW.origen := 'rpc';
    RETURN NEW;
  END IF;

  BEGIN
    v_rol := COALESCE(current_setting('request.jwt.claims', true)::jsonb ->> 'role', '');
  EXCEPTION WHEN OTHERS THEN
    v_rol := '';
  END;
  IF v_rol = 'service_role' OR current_user = 'service_role' THEN
    NEW.origen := 'directo';
    RETURN NEW;
  END IF;

  -- El corte es para el navegador. Una sesión de `postgres` (migraciones de
  -- datos, backfills, suites de supabase/tests) sigue entrando, y se recalcula
  -- abajo como cualquier fila directa. `session_user` y no `current_user`: en
  -- una función SECURITY DEFINER `current_user` es siempre el dueño.
  IF now() >= timestamptz '2026-12-01 00:00:00+00' AND session_user <> 'postgres' THEN
    RAISE EXCEPTION 'el INSERT directo en registros está cerrado desde 2026-12-01: usá registrar_lectura()'
      USING ERRCODE = '42501';
  END IF;

  IF NEW.contador_id IS NULL THEN
    RAISE EXCEPTION 'una lectura sin contador no tiene base contra la cual calcularse; usá registrar_lectura()'
      USING ERRCODE = '22023';
  END IF;

  SELECT * INTO ctx FROM public.agua_lectura_contexto(NEW.contador_id);
  SELECT * INTO res FROM public.agua_lectura_resolver(
    NEW.contador_id,
    NEW.lectura_actual,
    (COALESCE(NEW.fecha, now()) AT TIME ZONE ctx.zona_horaria)::date,
    NEW.notas,
    -- El cliente viejo no sabe expresar un reset con la lectura final del
    -- medidor retirado (mandaba consumo 0 y ya). Por eso el camino viejo NO
    -- puede registrar resets: una lectura que baja se rechaza y hay que
    -- capturarla por la vía nueva. Es el único caso en que el cliente viejo
    -- pierde una capacidad, y es justo el caso en que su número estaba mal.
    false, NULL, NULL
  );

  NEW.project_id             := res.project_id;
  NEW.cliente_id             := res.cliente_id;
  NEW.cliente_nombre         := COALESCE(res.cliente_nombre, NEW.cliente_nombre);
  NEW.fecha                  := res.fecha;
  NEW.lectura_anterior       := res.lectura_anterior;
  NEW.consumo                := res.consumo;
  NEW.tarifa_aplicada        := res.tarifa_aplicada;
  NEW.tarifa_exceso_aplicada := res.tarifa_exceso_aplicada;
  NEW.canon_aplicado         := res.canon_aplicado;
  NEW.monto_calculado        := res.monto_calculado;
  NEW.tipo_cobro             := res.tipo_cobro;
  NEW.fecha_lectura_anterior := res.fecha_lectura_anterior;
  NEW.dias_servicio          := res.dias_servicio;
  NEW.es_reset               := false;
  NEW.lectura_final_retirada := NULL;
  NEW.secuencia              := res.secuencia;
  NEW.origen                 := 'directo';

  -- Una lectura NACE como cargo pendiente. El estado de cobro y todo el
  -- desglose de la factura (IVA, mora, totales, sellos de emisión/pago) son
  -- actos posteriores con su propio permiso; que vengan en el INSERT es
  -- exactamente la forma de fabricarse un recibo pagado.
  NEW.estado           := 'pendiente';
  NEW.monto_pagado     := NULL;  NEW.fecha_pago       := NULL;
  NEW.factura_estado   := NULL;  NEW.fecha_vencimiento := NULL;
  NEW.iva_tasa         := NULL;  NEW.iva_monto        := NULL;
  NEW.monto_con_iva    := NULL;  NEW.total_a_pagar    := NULL;
  NEW.mora_monto       := NULL;  NEW.mora_aplicada_at := NULL;
  NEW.regla_mora_id    := NULL;
  NEW.emitida_at       := NULL;  NEW.pagada_at        := NULL;
  NEW.vencida_at       := NULL;  NEW.anulada_at       := NULL;
  NEW.deleted_at       := NULL;  NEW.deleted_by       := NULL;

  -- La foto es evidencia: o cuelga de la carpeta del cliente que resolvió el
  -- servidor, o no cuelga de ninguna. Se descarta la ruta en vez de rechazar la
  -- fila: perder la lectura del lecturista sería peor que perder la foto.
  IF NEW.foto IS NOT NULL
     AND (res.cliente_id IS NULL OR NEW.foto NOT LIKE res.cliente_id::text || '/%') THEN
    NEW.foto := NULL;
  END IF;

  RETURN NEW;
END;
$$;

COMMENT ON FUNCTION public.agua_tg_lectura_autoritativa() IS
  'BEFORE INSERT en registros: la fila que NO viene de registrar_lectura se RECALCULA con el mismo motor (agua_lectura_resolver) en vez de creerse. Desde 2026-12-01 el INSERT directo lanza 42501, salvo en sesiones de postgres (migraciones, backfills, suites), que siguen entrando y se recalculan. service_role queda fuera (sembrado, backfills, edge functions).';

-- CREATE OR REPLACE conserva la ACL; se repite para que quede escrito aquí.
REVOKE EXECUTE ON FUNCTION public.agua_tg_lectura_autoritativa() FROM PUBLIC, anon, authenticated;
