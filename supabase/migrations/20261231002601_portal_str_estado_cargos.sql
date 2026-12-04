-- ════════════════════════════════════════════════════════════════════════════
-- Portal del propietario · el ESTADO MENSUAL STR incluye los ADICIONALES y
-- RECLAMOS cobrados.
--
-- POR QUÉ. Desde 20261231002400 lo cobrado de una reserva fuera de la tarifa
-- (limpieza extra, early check-in, daños, faltantes…) entra al estado mensual
-- que Finanzas le manda al propietario en PDF. El portal recalcula ese mismo
-- estado con resumenMes a partir de portal_str_estado_mes, que no los traía:
-- el propietario veía un «a recibir» menor que el del PDF.
--
-- QUÉ CAMBIA. Se re-crea public.portal_str_estado_mes(uuid, text) igual que en
-- 20261231001900 (mismas compuertas: propietario o familiar con 'str', mes
-- AAAA-MM, unidad STR) y con una clave más, `cargos`: los cargos de la
-- propiedad en estado 'cobrado' cuyo cobrado_en cae en el mes, con monto
-- reclamado, reconocido y su justificación (20261231002500), y la reserva a la
-- que pertenecen (huésped, código, fechas). Sin referencia, notas ni autor.
-- Sin propiedad en Manejo de Rentas, `cargos` es [].
--
-- Idempotente: se puede aplicar dos veces.
--
-- REVERSA
--   Volver a aplicar la sección 8 de 20261231001900_portal_accesos_por_miembro_y_str.sql
--   (CREATE OR REPLACE de portal_str_estado_mes, REVOKE, GRANT y COMMENT): el
--   front tolera que falte `cargos` (lo toma como lista vacía).
-- ════════════════════════════════════════════════════════════════════════════

CREATE OR REPLACE FUNCTION public.portal_str_estado_mes(p_unidad_id uuid, p_mes text)
RETURNS jsonb
LANGUAGE plpgsql STABLE SECURITY DEFINER
SET search_path = ''
AS $fn$
DECLARE
  v_cliente   uuid := public.get_my_cliente_id();
  v_desde     date;
  v_hasta     date;
  v_unidad    record;
  v_prop      public.rentas_propiedades%ROWTYPE;
  v_hay_prop  boolean := false;
  v_reservas  jsonb;
  v_liq       jsonb := '[]'::jsonb;
  v_conceptos jsonb := '[]'::jsonb;
  v_gastos    jsonb := '[]'::jsonb;
  v_contratos jsonb := '[]'::jsonb;
  v_cargos    jsonb := '[]'::jsonb;
  v_primer    text;
BEGIN
  IF public.current_user_role() IS DISTINCT FROM 'cliente' OR v_cliente IS NULL THEN
    RAISE EXCEPTION 'STR_NO_AUTORIZADO: sólo el propietario de la unidad consulta su estado mensual.'
      USING ERRCODE = '42501';
  END IF;

  -- Quién: el propietario, o un familiar al que el propietario le dio 'str'.
  IF NOT EXISTS (
       SELECT 1 FROM public.mis_unidad_roles() m
        WHERE m.unidad = p_unidad_id AND m.rol = 'propietario')
     AND NOT EXISTS (
       SELECT 1
         FROM public.unidad_residentes ur
         JOIN public.unidades u ON u.id = ur.unidad_id AND u.activo = true
        WHERE ur.unidad_id = p_unidad_id
          AND ur.cliente_id = v_cliente
          AND ur.activo = true
          AND ur.tipo = 'familiar'
          AND 'str' = ANY (COALESCE(ur.accesos, '{}'::text[])))
  THEN
    RAISE EXCEPTION 'STR_NO_AUTORIZADO: sólo el propietario de la unidad consulta su estado mensual.'
      USING ERRCODE = '42501';
  END IF;

  IF p_mes IS NULL OR p_mes !~ '^[0-9]{4}-(0[1-9]|1[0-2])$' THEN
    RAISE EXCEPTION 'STR_MES_INVALIDO: el mes va como AAAA-MM.' USING ERRCODE = '22023';
  END IF;
  IF NOT public.portal_unidad_tiene_str(p_unidad_id) THEN
    RAISE EXCEPTION 'STR_NO_DISPONIBLE: la unidad no está en renta de corto plazo.' USING ERRCODE = 'P0002';
  END IF;

  v_desde := (p_mes || '-01')::date;
  v_hasta := (v_desde + interval '1 month')::date;

  SELECT u.id, u.nombre, pr.nombre AS proyecto, co.nombre AS empresa
    INTO v_unidad
    FROM public.unidades u
    LEFT JOIN public.projects pr ON pr.id = u.project_id
    LEFT JOIN public.companies co ON co.id = u.company_id
   WHERE u.id = p_unidad_id;

  -- La propiedad de Manejo de Rentas, sólo si la empresa lleva Rentas y el
  -- proyecto lo tiene encendido (igual que la RLS del personal).
  SELECT rp.* INTO v_prop
    FROM public.rentas_propiedades rp
    JOIN public.companies c ON c.id = rp.company_id
    LEFT JOIN public.projects p ON p.id = rp.project_id
   WHERE rp.unidad_id = p_unidad_id
     AND rp.tipo_renta = 'corto_plazo'
     AND c.servicio_rentas = true
     AND COALESCE(p.modulo_rentas, true);
  v_hay_prop := FOUND;

  -- Reservas que ocupan alguna noche del mes o que ENTRAN en él (el dinero va
  -- al mes de entrada; las canceladas cuentan en el mes en que iban a entrar).
  -- Sin teléfono, correo, notas ni fotos del huésped.
  SELECT COALESCE(jsonb_agg(jsonb_build_object(
           'id', r.id,
           'unidad_id', r.unidad_id,
           'huesped_nombre', r.huesped_nombre,
           'huesped_pais', r.huesped_pais,
           'codigo_confirmacion', r.codigo_confirmacion,
           'fecha_entrada', r.fecha_entrada,
           'fecha_salida', r.fecha_salida,
           'num_adultos', r.num_adultos,
           'num_ninos', r.num_ninos,
           'num_bebes', r.num_bebes,
           'mascotas', r.mascotas,
           'plataforma', r.plataforma,
           'monto_noche', r.monto_noche,
           'monto_total', r.monto_total,
           'estado', r.estado
         ) ORDER BY r.fecha_entrada, r.id), '[]'::jsonb)
    INTO v_reservas
    FROM public.reservas_str r
   WHERE r.unidad_id = p_unidad_id
     AND r.fecha_entrada < v_hasta
     AND (r.fecha_salida > v_desde OR r.fecha_entrada >= v_desde);

  IF v_hay_prop THEN
    SELECT COALESCE(jsonb_agg(jsonb_build_object(
             'id', l.id,
             'propiedad_id', l.propiedad_id,
             'reserva_id', NULL,
             'reserva_str_id', l.reserva_str_id,
             'importes', l.importes,
             'moneda', l.moneda,
             'cancelacion_tipo', l.cancelacion_tipo,
             'cancelacion_ingreso', l.cancelacion_ingreso,
             'cancelacion_devuelto', l.cancelacion_devuelto
           )), '[]'::jsonb)
      INTO v_liq
      FROM public.rentas_liquidaciones l
     WHERE l.propiedad_id = v_prop.id
       AND l.reserva_str_id IN (
             SELECT r.id FROM public.reservas_str r
              WHERE r.unidad_id = p_unidad_id
                AND r.fecha_entrada >= v_desde
                AND r.fecha_entrada < v_hasta);

    SELECT COALESCE(jsonb_agg(jsonb_build_object(
             'id', c.id,
             'codigo', c.codigo,
             'nombre', c.nombre,
             'bloque', c.bloque,
             'signo', c.signo,
             'comisionable', c.comisionable,
             'orden', c.orden,
             'activo', c.activo
           ) ORDER BY c.bloque, c.orden), '[]'::jsonb)
      INTO v_conceptos
      FROM public.rentas_conceptos c
     WHERE c.company_id = v_prop.company_id;

    -- Sólo lo que se le descuenta a él; lo que absorbe la administradora es de ella.
    SELECT COALESCE(jsonb_agg(jsonb_build_object(
             'id', g.id,
             'propiedad_id', g.propiedad_id,
             'fecha', g.fecha,
             'categoria', g.categoria,
             'descripcion', g.descripcion,
             'monto', g.monto,
             'moneda', g.moneda,
             'a_cargo_de', g.a_cargo_de
           ) ORDER BY g.fecha, g.id), '[]'::jsonb)
      INTO v_gastos
      FROM public.rentas_gastos g
     WHERE g.propiedad_id = v_prop.id
       AND g.a_cargo_de = 'propietario'
       AND g.fecha >= v_desde
       AND g.fecha < v_hasta;

    -- Los contratos de administración que cubren el mes fijan la comisión.
    SELECT COALESCE(jsonb_agg(jsonb_build_object(
             'id', k.id,
             'propiedad_id', k.propiedad_id,
             'tipo', k.tipo,
             'estado', k.estado,
             'fecha_inicio', k.fecha_inicio,
             'fecha_fin', k.fecha_fin,
             'comision_tarifas', k.comision_tarifas,
             'renta_mensual', k.renta_mensual,
             'moneda', k.moneda
           ) ORDER BY k.fecha_inicio), '[]'::jsonb)
      INTO v_contratos
      FROM public.rentas_contratos k
     WHERE k.propiedad_id = v_prop.id
       AND k.tipo = 'administracion'
       AND k.estado <> 'cancelado'
       AND k.fecha_inicio < v_hasta
       AND (k.fecha_fin IS NULL OR k.fecha_fin >= v_desde);

    -- Adicionales y reclamos COBRADOS en el mes (entran al mes de cobrado_en,
    -- como en Finanzas). Sin referencia, notas ni quién lo registró. La reserva
    -- va con lo justo para reconocerla (huésped, código, fechas), sea del
    -- condominio (reservas_str) o de Manejo de Rentas (rentas_reservas).
    SELECT COALESCE(jsonb_agg(jsonb_build_object(
             'id', cg.id,
             'propiedad_id', cg.propiedad_id,
             'reserva_id', cg.reserva_id,
             'reserva_str_id', cg.reserva_str_id,
             'tipo', cg.tipo,
             'categoria', cg.categoria,
             'descripcion', cg.descripcion,
             'fecha', cg.fecha,
             'monto', cg.monto,
             'moneda', cg.moneda,
             'estado', cg.estado,
             'cobrado_en', cg.cobrado_en,
             'monto_cobrado', cg.monto_cobrado,
             'monto_reconocido', cg.monto_reconocido,
             'justificacion', cg.justificacion,
             'comisionable', cg.comisionable,
             'reserva', COALESCE(
               (SELECT jsonb_build_object(
                         'huesped_nombre', s.huesped_nombre,
                         'codigo_confirmacion', s.codigo_confirmacion,
                         'fecha_entrada', s.fecha_entrada,
                         'fecha_salida', s.fecha_salida)
                  FROM public.reservas_str s
                 WHERE s.id = cg.reserva_str_id AND s.unidad_id = p_unidad_id),
               (SELECT jsonb_build_object(
                         'huesped_nombre', rr.huesped_nombre,
                         'codigo_confirmacion', rr.codigo_confirmacion,
                         'fecha_entrada', rr.fecha_entrada,
                         'fecha_salida', rr.fecha_salida)
                  FROM public.rentas_reservas rr
                 WHERE rr.id = cg.reserva_id AND rr.propiedad_id = v_prop.id))
           ) ORDER BY cg.cobrado_en, cg.id), '[]'::jsonb)
      INTO v_cargos
      FROM public.rentas_cargos_reserva cg
     WHERE cg.propiedad_id = v_prop.id
       AND cg.estado = 'cobrado'
       AND cg.cobrado_en >= v_desde
       AND cg.cobrado_en < v_hasta;
  END IF;

  SELECT to_char(min(r.fecha_entrada), 'YYYY-MM') INTO v_primer
    FROM public.reservas_str r
   WHERE r.unidad_id = p_unidad_id;

  RETURN jsonb_build_object(
    'mes', p_mes,
    'unidad', jsonb_build_object('id', v_unidad.id, 'nombre', v_unidad.nombre),
    'proyecto', v_unidad.proyecto,
    'empresa', v_unidad.empresa,
    'propiedad', CASE WHEN v_hay_prop THEN jsonb_build_object(
                   'id', v_prop.id,
                   'company_id', v_prop.company_id,
                   'project_id', v_prop.project_id,
                   'unidad_id', v_prop.unidad_id,
                   'nombre', v_prop.nombre,
                   'codigo', v_prop.codigo,
                   'tipo_renta', v_prop.tipo_renta,
                   'estado', v_prop.estado,
                   'propietario_nombre', v_prop.propietario_nombre,
                   'comision_pct', v_prop.comision_pct)
                 END,
    'reservas', v_reservas,
    'liquidaciones', v_liq,
    'conceptos', v_conceptos,
    'gastos', v_gastos,
    'contratos', v_contratos,
    'cargos', v_cargos,
    'primer_mes', v_primer
  );
END;
$fn$;

REVOKE ALL ON FUNCTION public.portal_str_estado_mes(uuid, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.portal_str_estado_mes(uuid, text) TO authenticated;
COMMENT ON FUNCTION public.portal_str_estado_mes(uuid, text) IS
  'Datos del estado mensual STR de una unidad para su propietario (o el familiar al que le dio ''str''): reservas del mes sin contacto del huésped, desglose, conceptos, gastos a cargo del propietario, contratos de administración y adicionales/reclamos cobrados en el mes. El cálculo lo hace el front con resumenMes (20261231001900, 20261231002600).';

-- ────────────────────────────────────────────────────────────────────────────
-- Guarda
-- ────────────────────────────────────────────────────────────────────────────
DO $$
DECLARE
  v_def text := pg_get_functiondef('public.portal_str_estado_mes(uuid, text)'::regprocedure);
BEGIN
  IF position('''cargos'', v_cargos' IN v_def) = 0 THEN
    RAISE EXCEPTION 'portal_str_estado_mes: no devuelve los cargos';
  END IF;
  IF has_function_privilege('anon', 'public.portal_str_estado_mes(uuid, text)', 'EXECUTE')
     OR NOT has_function_privilege('authenticated', 'public.portal_str_estado_mes(uuid, text)', 'EXECUTE') THEN
    RAISE EXCEPTION 'portal_str_estado_mes: permisos inesperados';
  END IF;
END;
$$;
