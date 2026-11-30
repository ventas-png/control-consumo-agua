-- ════════════════════════════════════════════════════════════════════════════
-- STR · país de procedencia del huésped en la CARGA MASIVA de reservas.
--
-- POR QUÉ. `reservas_str.huesped_pais` (20261211000000) ya se captura en el
-- formulario de STR y en Manejo de Rentas, pero la carga masiva
-- (20261031000100) rechazaba cualquier columna que no conociera, así que el
-- país no se podía traer de un archivo.
--
-- QUÉ CAMBIA. Sólo dos funciones, copiadas de 20261031000100 con el país
-- agregado; todo lo demás queda igual (mismas reglas, firmas, SECURITY INVOKER,
-- search_path, REVOKE/GRANT):
--   · `str_import_evaluar` admite la columna `huesped_pais`: vacía = sin país;
--     si no, el código ISO alfa-2 (sin distinguir mayúsculas). Otro valor es un
--     error de la fila (y la carga es todo o nada). La pantalla convierte antes
--     el nombre en español o los alias habituales al código.
--   · `str_reservas_importar_aplicar` lo escribe en `reservas_str.huesped_pais`,
--     cuyo CHECK (`^[A-Z]{2}$`) sigue siendo la última barrera.
--
-- LO QUE **NO** HACE: no toca tablas, policies ni la vista previa/descartar.
-- Un archivo sin la columna se comporta exactamente como antes.
--
-- Idempotente: CREATE OR REPLACE.
--
-- REVERSA: volver a ejecutar las definiciones de `str_import_evaluar` y
-- `str_reservas_importar_aplicar` de 20261031000100_str_reservas_importar.sql.
-- ════════════════════════════════════════════════════════════════════════════

DO $guard$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns
                  WHERE table_schema = 'public' AND table_name = 'reservas_str' AND column_name = 'huesped_pais') THEN
    RAISE EXCEPTION 'Falta reservas_str.huesped_pais: aplica antes 20261211000000_reservas_huesped_pais.';
  END IF;
END
$guard$;

-- ── Evaluación de UNA fila (la misma en la vista previa y al aplicar) ───────
CREATE OR REPLACE FUNCTION public.str_import_evaluar(p_company uuid, p_project uuid, p_fila jsonb, p_n int)
RETURNS jsonb
LANGUAGE plpgsql STABLE SECURITY INVOKER SET search_path = '' AS $$
DECLARE
  v_ok_cols  constant text[] := ARRAY['unidad', 'huesped_nombre', 'huesped_email', 'huesped_telefono', 'huesped_pais',
                                      'fecha_entrada', 'fecha_salida', 'hora_llegada_estimada', 'hora_salida_estimada',
                                      'num_adultos', 'num_ninos', 'num_bebes', 'plataforma', 'codigo_confirmacion',
                                      'fecha_reservacion', 'monto_noche', 'monto_total', 'politica_cancelacion',
                                      'mascotas', 'notas'];
  v_plats    constant text[] := ARRAY['airbnb', 'booking', 'vrbo', 'directo', 'otro'];
  v_pols     constant text[] := ARRAY['flexible', 'moderada', 'estricta', 'no_reembolsable', 'na', 'otra'];
  v_err      jsonb := '[]'::jsonb;
  v_adv      jsonb := '[]'::jsonb;
  k          text;
  v_unidad   text;
  v_nombre   text;
  v_email    text;
  v_tel      text;
  v_pais     text;
  v_fe_t     text;  v_fe date;
  v_fs_t     text;  v_fs date;
  v_fr_t     text;  v_fr date;
  v_hl_t     text;  v_hl time;
  v_hs_t     text;  v_hs time;
  v_ad_t     text;  v_ad int;
  v_ni_t     text;  v_ni int := 0;
  v_be_t     text;  v_be int := 0;
  v_plat     text;
  v_cod      text;
  v_mn_t     text;  v_mn numeric;
  v_mt_t     text;  v_mt numeric;
  v_pol      text;
  v_masc_t   text;  v_masc boolean := false;
  v_notas    text;
  v_n_uni    int;
  v_uni_id   uuid;
  v_noches   int;
BEGIN
  IF jsonb_typeof(p_fila) IS DISTINCT FROM 'object' THEN
    RETURN jsonb_build_object('datos', NULL,
      'errores', jsonb_build_array(jsonb_build_object('campo', 'fila', 'mensaje', 'La fila no es un registro de columnas.')),
      'advertencias', '[]'::jsonb);
  END IF;

  FOR k IN SELECT jsonb_object_keys(p_fila) LOOP
    IF NOT (k = ANY (v_ok_cols)) THEN
      v_err := v_err || jsonb_build_object('campo', k,
        'mensaje', format('La columna «%s» no se admite: este archivo solo trae reservas (no decide estado, empresa ni identificadores).', k));
    END IF;
  END LOOP;

  -- Texto plano: nada que parezca fórmula. El teléfono puede empezar por «+» (prefijo
  -- internacional); ahí solo se rechazan «=» y «@».
  FOR k IN SELECT unnest(v_ok_cols) LOOP
    IF COALESCE(p_fila->>k, '') ~ (CASE WHEN k = 'huesped_telefono' THEN '^\s*[=@]' ELSE '^\s*[=+@-]' END) THEN
      v_err := v_err || jsonb_build_object('campo', k, 'mensaje', 'Un valor que empieza con =, +, - o @ se rechaza (posible fórmula): pega valores de texto.');
    END IF;
  END LOOP;

  v_unidad := NULLIF(btrim(COALESCE(p_fila->>'unidad', '')), '');
  v_nombre := NULLIF(btrim(COALESCE(p_fila->>'huesped_nombre', '')), '');
  v_email  := NULLIF(btrim(COALESCE(p_fila->>'huesped_email', '')), '');
  v_tel    := NULLIF(btrim(COALESCE(p_fila->>'huesped_telefono', '')), '');
  v_pais   := upper(NULLIF(btrim(COALESCE(p_fila->>'huesped_pais', '')), ''));
  v_fe_t   := btrim(COALESCE(p_fila->>'fecha_entrada', ''));
  v_fs_t   := btrim(COALESCE(p_fila->>'fecha_salida', ''));
  v_fr_t   := btrim(COALESCE(p_fila->>'fecha_reservacion', ''));
  v_hl_t   := btrim(COALESCE(p_fila->>'hora_llegada_estimada', ''));
  v_hs_t   := btrim(COALESCE(p_fila->>'hora_salida_estimada', ''));
  v_ad_t   := COALESCE(NULLIF(btrim(COALESCE(p_fila->>'num_adultos', '')), ''), '1');
  v_ni_t   := COALESCE(NULLIF(btrim(COALESCE(p_fila->>'num_ninos', '')), ''), '0');
  v_be_t   := COALESCE(NULLIF(btrim(COALESCE(p_fila->>'num_bebes', '')), ''), '0');
  v_plat   := lower(COALESCE(NULLIF(btrim(COALESCE(p_fila->>'plataforma', '')), ''), 'directo'));
  v_cod    := NULLIF(btrim(COALESCE(p_fila->>'codigo_confirmacion', '')), '');
  v_mn_t   := replace(btrim(COALESCE(p_fila->>'monto_noche', '')), ',', '.');
  v_mt_t   := replace(btrim(COALESCE(p_fila->>'monto_total', '')), ',', '.');
  v_pol    := lower(COALESCE(NULLIF(btrim(COALESCE(p_fila->>'politica_cancelacion', '')), ''), 'na'));
  v_masc_t := lower(btrim(COALESCE(p_fila->>'mascotas', '')));
  v_notas  := NULLIF(btrim(COALESCE(p_fila->>'notas', '')), '');

  -- Unidad: por nombre, entre las activas del proyecto; nunca se crea.
  IF v_unidad IS NULL THEN
    v_err := v_err || jsonb_build_object('campo', 'unidad', 'mensaje', 'La unidad es obligatoria (nombre exacto como aparece en Unidades).');
  ELSE
    SELECT count(*) INTO v_n_uni FROM public.unidades u
     WHERE u.company_id = p_company AND u.project_id = p_project AND u.activo
       AND lower(btrim(u.nombre)) = lower(v_unidad);
    IF v_n_uni = 0 THEN
      v_err := v_err || jsonb_build_object('campo', 'unidad', 'mensaje', format('La unidad «%s» no existe (o está inactiva) en este proyecto. La importación no crea unidades.', v_unidad));
    ELSIF v_n_uni > 1 THEN
      v_err := v_err || jsonb_build_object('campo', 'unidad', 'mensaje', format('Hay %s unidades llamadas «%s» en el proyecto: el nombre es ambiguo. Renombra una en Unidades.', v_n_uni, v_unidad));
    ELSE
      SELECT u.id INTO v_uni_id FROM public.unidades u
       WHERE u.company_id = p_company AND u.project_id = p_project AND u.activo
         AND lower(btrim(u.nombre)) = lower(v_unidad);
    END IF;
  END IF;

  IF v_nombre IS NULL OR length(v_nombre) < 2 THEN
    v_err := v_err || jsonb_build_object('campo', 'huesped_nombre', 'mensaje', 'El nombre del huésped es obligatorio (2–150 caracteres).');
  ELSIF length(v_nombre) > 150 THEN
    v_err := v_err || jsonb_build_object('campo', 'huesped_nombre', 'mensaje', 'El nombre del huésped excede 150 caracteres.');
  END IF;
  IF v_email IS NOT NULL AND v_email !~* '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$' THEN
    v_err := v_err || jsonb_build_object('campo', 'huesped_email', 'mensaje', 'El correo del huésped no es válido.');
  END IF;
  IF v_tel IS NOT NULL AND length(v_tel) > 30 THEN
    v_err := v_err || jsonb_build_object('campo', 'huesped_telefono', 'mensaje', 'El teléfono excede 30 caracteres.');
  END IF;
  -- País: el código ISO 3166-1 alfa-2. La pantalla ya convierte «Guatemala» o «EEUU» en «GT»
  -- o «US»; lo que llegue sin esa forma (otro cliente, un nombre que no reconoció) se rechaza.
  IF v_pais IS NOT NULL AND v_pais !~ '^[A-Z]{2}$' THEN
    v_err := v_err || jsonb_build_object('campo', 'huesped_pais', 'mensaje',
      format('País «%s» no reconocido: usa el nombre en español (Guatemala) o el código de dos letras (GT).', p_fila->>'huesped_pais'));
  END IF;

  -- Fechas AAAA-MM-DD reales.
  IF v_fe_t !~ '^\d{4}-\d{2}-\d{2}$' THEN
    v_err := v_err || jsonb_build_object('campo', 'fecha_entrada', 'mensaje', 'La fecha de entrada es obligatoria, en formato AAAA-MM-DD.');
  ELSE
    BEGIN v_fe := v_fe_t::date; EXCEPTION WHEN OTHERS THEN
      v_err := v_err || jsonb_build_object('campo', 'fecha_entrada', 'mensaje', format('La fecha de entrada «%s» no existe.', v_fe_t));
    END;
  END IF;
  IF v_fs_t !~ '^\d{4}-\d{2}-\d{2}$' THEN
    v_err := v_err || jsonb_build_object('campo', 'fecha_salida', 'mensaje', 'La fecha de salida es obligatoria, en formato AAAA-MM-DD.');
  ELSE
    BEGIN v_fs := v_fs_t::date; EXCEPTION WHEN OTHERS THEN
      v_err := v_err || jsonb_build_object('campo', 'fecha_salida', 'mensaje', format('La fecha de salida «%s» no existe.', v_fs_t));
    END;
  END IF;
  IF v_fe IS NOT NULL AND v_fs IS NOT NULL AND v_fs <= v_fe THEN
    v_err := v_err || jsonb_build_object('campo', 'fecha_salida', 'mensaje', 'La salida debe ser posterior a la entrada (al menos una noche).');
  END IF;
  IF v_fr_t <> '' THEN
    IF v_fr_t !~ '^\d{4}-\d{2}-\d{2}$' THEN
      v_err := v_err || jsonb_build_object('campo', 'fecha_reservacion', 'mensaje', 'La fecha de reservación va en formato AAAA-MM-DD (o vacía).');
    ELSE
      BEGIN v_fr := v_fr_t::date; EXCEPTION WHEN OTHERS THEN
        v_err := v_err || jsonb_build_object('campo', 'fecha_reservacion', 'mensaje', format('La fecha de reservación «%s» no existe.', v_fr_t));
      END;
    END IF;
  END IF;

  -- Horas HH:MM (o HH:MM:SS).
  IF v_hl_t <> '' THEN
    IF v_hl_t !~ '^\d{1,2}:\d{2}(:\d{2})?$' THEN
      v_err := v_err || jsonb_build_object('campo', 'hora_llegada_estimada', 'mensaje', 'La hora de llegada va en formato HH:MM (o vacía).');
    ELSE
      BEGIN v_hl := v_hl_t::time; EXCEPTION WHEN OTHERS THEN
        v_err := v_err || jsonb_build_object('campo', 'hora_llegada_estimada', 'mensaje', format('La hora de llegada «%s» no existe.', v_hl_t));
      END;
    END IF;
  END IF;
  IF v_hs_t <> '' THEN
    IF v_hs_t !~ '^\d{1,2}:\d{2}(:\d{2})?$' THEN
      v_err := v_err || jsonb_build_object('campo', 'hora_salida_estimada', 'mensaje', 'La hora de salida va en formato HH:MM (o vacía).');
    ELSE
      BEGIN v_hs := v_hs_t::time; EXCEPTION WHEN OTHERS THEN
        v_err := v_err || jsonb_build_object('campo', 'hora_salida_estimada', 'mensaje', format('La hora de salida «%s» no existe.', v_hs_t));
      END;
    END IF;
  END IF;

  -- Personas.
  IF v_ad_t !~ '^[0-9]{1,3}$' OR v_ad_t::int < 1 THEN
    v_err := v_err || jsonb_build_object('campo', 'num_adultos', 'mensaje', 'Los adultos deben ser un entero mayor o igual a 1 (vacío = 1).');
  ELSE
    v_ad := v_ad_t::int;
  END IF;
  IF v_ni_t !~ '^[0-9]{1,3}$' THEN
    v_err := v_err || jsonb_build_object('campo', 'num_ninos', 'mensaje', 'Los niños deben ser un entero mayor o igual a 0 (vacío = 0).');
  ELSE
    v_ni := v_ni_t::int;
  END IF;
  IF v_be_t !~ '^[0-9]{1,3}$' THEN
    v_err := v_err || jsonb_build_object('campo', 'num_bebes', 'mensaje', 'Los bebés deben ser un entero mayor o igual a 0 (vacío = 0).');
  ELSE
    v_be := v_be_t::int;
  END IF;

  -- Catálogos.
  IF NOT (v_plat = ANY (v_plats)) THEN
    v_err := v_err || jsonb_build_object('campo', 'plataforma', 'mensaje', format('Plataforma inválida «%s»: usa %s (vacío = directo).', v_plat, array_to_string(v_plats, ', ')));
  END IF;
  v_pol := replace(v_pol, ' ', '_');
  IF NOT (v_pol = ANY (v_pols)) THEN
    v_err := v_err || jsonb_build_object('campo', 'politica_cancelacion', 'mensaje', format('Política inválida «%s»: usa %s (vacío = na).', v_pol, array_to_string(v_pols, ', ')));
  END IF;
  IF v_masc_t IN ('', 'no', 'false', '0', 'n') THEN
    v_masc := false;
  ELSIF v_masc_t IN ('si', 'sí', 'true', '1', 's', 'yes') THEN
    v_masc := true;
  ELSE
    v_err := v_err || jsonb_build_object('campo', 'mascotas', 'mensaje', 'Mascotas: si o no (vacío = no).');
  END IF;

  -- Montos con punto decimal; el total vacío se calcula.
  IF v_mn_t <> '' THEN
    IF v_mn_t !~ '^[0-9]{1,10}(\.[0-9]{1,2})?$' THEN
      v_err := v_err || jsonb_build_object('campo', 'monto_noche', 'mensaje', 'El monto por noche debe ser un número mayor o igual a 0 con punto decimal (hasta 2 decimales).');
    ELSE
      v_mn := v_mn_t::numeric;
    END IF;
  END IF;
  IF v_mt_t <> '' THEN
    IF v_mt_t !~ '^[0-9]{1,12}(\.[0-9]{1,2})?$' THEN
      v_err := v_err || jsonb_build_object('campo', 'monto_total', 'mensaje', 'El monto total debe ser un número mayor o igual a 0 con punto decimal (hasta 2 decimales).');
    ELSE
      v_mt := v_mt_t::numeric;
    END IF;
  END IF;
  IF v_fe IS NOT NULL AND v_fs IS NOT NULL AND v_fs > v_fe THEN
    v_noches := v_fs - v_fe;
    IF v_mt IS NULL AND v_mn IS NOT NULL THEN
      v_mt := round(v_mn * v_noches, 2);
    END IF;
  END IF;

  IF v_cod IS NOT NULL AND length(v_cod) > 60 THEN
    v_err := v_err || jsonb_build_object('campo', 'codigo_confirmacion', 'mensaje', 'El código de confirmación excede 60 caracteres.');
  END IF;
  IF v_notas IS NOT NULL AND length(v_notas) > 1000 THEN
    v_err := v_err || jsonb_build_object('campo', 'notas', 'mensaje', 'Las notas exceden 1000 caracteres.');
  END IF;

  -- Código de confirmación repetido en una reserva NO cancelada del proyecto → ERROR.
  IF v_cod IS NOT NULL AND EXISTS (
    SELECT 1 FROM public.reservas_str r
     WHERE r.company_id = p_company AND r.project_id = p_project AND r.estado <> 'cancelada'
       AND lower(btrim(COALESCE(r.codigo_confirmacion, ''))) = lower(v_cod)) THEN
    v_err := v_err || jsonb_build_object('campo', 'codigo_confirmacion', 'mensaje', format('Ya hay una reserva con el código «%s» en este proyecto (no cancelada). La fila no se importa.', v_cod));
  END IF;

  -- Solape con otra reserva no cancelada de la misma unidad → ADVERTENCIA.
  IF v_uni_id IS NOT NULL AND v_fe IS NOT NULL AND v_fs IS NOT NULL AND v_fs > v_fe AND EXISTS (
    SELECT 1 FROM public.reservas_str r
     WHERE r.unidad_id = v_uni_id AND r.estado <> 'cancelada'
       AND r.fecha_entrada < v_fs AND r.fecha_salida > v_fe) THEN
    v_adv := v_adv || jsonb_build_object('campo', 'fecha_entrada', 'mensaje', 'Se solapa con otra reserva no cancelada de la misma unidad.');
  END IF;

  IF jsonb_array_length(v_err) > 0 THEN
    RETURN jsonb_build_object('datos', NULL, 'errores', v_err, 'advertencias', v_adv);
  END IF;

  RETURN jsonb_build_object(
    'datos', jsonb_build_object(
      'unidad_id', v_uni_id, 'unidad', v_unidad, 'huesped_nombre', v_nombre, 'huesped_email', v_email,
      'huesped_telefono', v_tel, 'huesped_pais', v_pais, 'fecha_entrada', v_fe, 'fecha_salida', v_fs, 'noches', v_noches,
      'hora_llegada_estimada', v_hl, 'hora_salida_estimada', v_hs,
      'num_adultos', v_ad, 'num_ninos', v_ni, 'num_bebes', v_be, 'plataforma', v_plat,
      'codigo_confirmacion', v_cod, 'fecha_reservacion', v_fr, 'monto_noche', v_mn, 'monto_total', v_mt,
      'politica_cancelacion', v_pol, 'mascotas', v_masc, 'notas', v_notas, 'estado', 'confirmada'),
    'errores', v_err, 'advertencias', v_adv);
END;
$$;
REVOKE EXECUTE ON FUNCTION public.str_import_evaluar(uuid, uuid, jsonb, int) FROM PUBLIC, anon;
GRANT  EXECUTE ON FUNCTION public.str_import_evaluar(uuid, uuid, jsonb, int) TO authenticated;

-- ── Aplicar ─────────────────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION public.str_reservas_importar_aplicar(p_lote_id uuid)
RETURNS jsonb
LANGUAGE plpgsql SECURITY INVOKER SET search_path = '' AS $$
DECLARE
  v_lote   public.str_importaciones%ROWTYPE;
  f        record;
  v_ev     jsonb;
  d        jsonb;
  v_ids    uuid[] := ARRAY[]::uuid[];
  v_id     uuid;
  v_k      int := 0;
  v_errs   int := 0;
  v_dup    int := 0;
  v_res    jsonb;
BEGIN
  IF NOT public.str_import_puede_crear() THEN
    RAISE EXCEPTION 'STR_IMPORT_PERMISO: no tienes permiso para crear reservas en este módulo.' USING ERRCODE = 'insufficient_privilege';
  END IF;
  SELECT * INTO v_lote FROM public.str_importaciones WHERE id = p_lote_id;
  IF NOT FOUND OR v_lote.company_id IS DISTINCT FROM public.get_my_company_id() THEN
    RAISE EXCEPTION 'STR_IMPORT_LOTE: el lote no existe.' USING ERRCODE = 'check_violation';
  END IF;

  -- Todo lo que importe a este proyecto se serializa: dos aplicaciones simultáneas del
  -- mismo lote (o del mismo contenido) se ejecutan de una en una.
  PERFORM pg_advisory_xact_lock(hashtextextended('str_reservas_import:' || v_lote.project_id::text, 0));
  SELECT * INTO v_lote FROM public.str_importaciones WHERE id = p_lote_id;

  IF v_lote.estado = 'aplicado' THEN
    RETURN COALESCE(v_lote.resultado, '{}'::jsonb) || jsonb_build_object('reutilizada', true);
  END IF;
  IF v_lote.estado <> 'previsualizado' THEN
    RAISE EXCEPTION 'STR_IMPORT_LOTE: el lote está "%" y ya no se puede aplicar.', v_lote.estado USING ERRCODE = 'check_violation';
  END IF;
  IF NOT COALESCE(public.can_access_project(v_lote.project_id), false) THEN
    RAISE EXCEPTION 'STR_IMPORT_PROYECTO: el proyecto no existe en tu empresa o no tienes acceso a él.' USING ERRCODE = 'check_violation';
  END IF;

  IF EXISTS (
    SELECT 1 FROM public.str_importaciones l
     WHERE l.project_id = v_lote.project_id AND l.contenido_sha256 = v_lote.contenido_sha256
       AND l.estado = 'aplicado' AND l.id <> v_lote.id
       AND EXISTS (SELECT 1 FROM public.reservas_str rs
                    WHERE rs.id::text IN (SELECT jsonb_array_elements_text(l.resultado->'reserva_ids')))) THEN
    RAISE EXCEPTION 'STR_IMPORT_DUPLICADO: este mismo contenido ya se importó a este proyecto y sus reservas siguen ahí. No se importa dos veces.'
      USING ERRCODE = 'unique_violation';
  END IF;

  PERFORM set_config('str.import_rpc', 'on', true);

  -- Se RE-EVALÚA cada fila contra el estado de HOY: si la unidad cambió o alguien ya cargó
  -- ese código desde la vista previa, esa fila no se aplica a ciegas. Una con error frena todo.
  FOR f IN SELECT fila, origen FROM public.str_importacion_filas WHERE lote_id = p_lote_id ORDER BY fila LOOP
    v_ev := public.str_import_evaluar(v_lote.company_id, v_lote.project_id, f.origen, f.fila);
    IF jsonb_array_length(v_ev->'errores') > 0 THEN
      v_errs := v_errs + 1;
    END IF;
  END LOOP;
  SELECT count(*) INTO v_dup FROM (
    SELECT lower(btrim(origen->>'codigo_confirmacion')) AS c FROM public.str_importacion_filas
     WHERE lote_id = p_lote_id AND NULLIF(btrim(COALESCE(origen->>'codigo_confirmacion', '')), '') IS NOT NULL
     GROUP BY 1 HAVING count(*) > 1) x;
  IF v_errs > 0 OR v_dup > 0 THEN
    RAISE EXCEPTION 'STR_IMPORT_CON_ERRORES: % fila(s) con error; la carga es todo o nada y no se escribió ninguna reserva. Corrige el archivo y vuelve a cargarlo.', v_errs + v_dup
      USING ERRCODE = 'check_violation';
  END IF;

  FOR f IN SELECT fila, origen FROM public.str_importacion_filas WHERE lote_id = p_lote_id ORDER BY fila LOOP
    d := (public.str_import_evaluar(v_lote.company_id, v_lote.project_id, f.origen, f.fila))->'datos';
    v_k := v_k + 1;
    INSERT INTO public.reservas_str
      (company_id, project_id, unidad_id, huesped_nombre, huesped_email, huesped_telefono, huesped_pais,
       fecha_entrada, fecha_salida, hora_llegada_estimada, hora_salida_estimada,
       num_adultos, num_ninos, num_bebes, plataforma, codigo_confirmacion, fecha_reservacion,
       monto_noche, monto_total, politica_cancelacion, mascotas, notas, estado)
    VALUES
      (v_lote.company_id, v_lote.project_id, (d->>'unidad_id')::uuid, d->>'huesped_nombre', d->>'huesped_email', d->>'huesped_telefono', d->>'huesped_pais',
       (d->>'fecha_entrada')::date, (d->>'fecha_salida')::date, (d->>'hora_llegada_estimada')::time, (d->>'hora_salida_estimada')::time,
       (d->>'num_adultos')::int, (d->>'num_ninos')::int, (d->>'num_bebes')::int, d->>'plataforma', d->>'codigo_confirmacion',
       (d->>'fecha_reservacion')::date, (d->>'monto_noche')::numeric, (d->>'monto_total')::numeric, d->>'politica_cancelacion',
       (d->>'mascotas')::boolean, d->>'notas', 'confirmada')
    RETURNING id INTO v_id;
    v_ids := v_ids || v_id;
  END LOOP;

  v_res := jsonb_build_object('lote_id', v_lote.id, 'project_id', v_lote.project_id, 'reservas_creadas', v_k,
                              'reserva_ids', to_jsonb(v_ids), 'reutilizada', false);
  UPDATE public.str_importaciones
     SET estado = 'aplicado', resultado = v_res, aplicado_por = auth.uid(), aplicado_at = now()
   WHERE id = v_lote.id;
  RETURN v_res;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.str_reservas_importar_aplicar(uuid) FROM PUBLIC, anon;
GRANT  EXECUTE ON FUNCTION public.str_reservas_importar_aplicar(uuid) TO authenticated;
