-- ════════════════════════════════════════════════════════════════════════════
-- PORTAL: QUÉ VE CADA PERSONA A LA QUE EL PROPIETARIO DA ACCESO, Y EL ESTADO
-- MENSUAL STR DE SU UNIDAD
--
-- POR QUÉ
--   · El propietario daba acceso a su familia (20260825000000) y a su inquilino
--     (20260822000000), y los dos veían SIEMPRE las mismas pestañas operativas.
--     Ahora elige, persona por persona, qué pestañas de la unidad ve.
--   · El inquilino de una renta aprobada entraba igual que la familia. Ahora el
--     propietario le da lo que le corresponde: la pantalla propone las pestañas
--     según quién paga cada servicio en la solicitud aprobada (p. ej. «Mi
--     cuenta» sólo si el mantenimiento lo paga el inquilino) y el propietario
--     confirma o ajusta.
--   · Con la unidad en renta de corto plazo (STR) el propietario no cede nada:
--     conserva su acceso y además ve el ESTADO MENSUAL de su unidad (ocupación,
--     estadías, ingresos, comisión, gastos a su cargo y lo que se le acredita),
--     el mismo que la administradora genera en Manejo de Rentas › Finanzas.
--
-- QUÉ AGREGA
--   1. `unidad_residentes.accesos text[]`: lo que ve esa persona en el portal
--      de esa unidad. NULL = lo de siempre para su rol (las pestañas operativas;
--      el estado STR no). Sólo cuenta para familiar e inquilino: el propietario
--      lo ve todo. CHECK contra el catálogo; al cambiar el tipo de la fila se
--      vuelve a NULL (la familia que pasa a inquilina no arrastra su selección).
--   2. Catálogo en `portal_accesos_operativos()` + 'str'. Espejo en el front:
--      `src/lib/portalAccesos.ts` (una prueba los compara).
--   3. `portal_registrar_familiar(…, p_accesos)` y `portal_registrar_inquilino(…,
--      p_accesos)`: misma alta de siempre (la función de 6 argumentos, intacta y
--      todavía usada por el front desplegado) y la selección en la MISMA
--      transacción. `portal_actualizar_accesos()` la cambia después.
--   4. Reglas del servidor, no sólo de la pantalla:
--        · el inquilino nunca recibe 'str' (es dinero del propietario);
--        · la familia del inquilino no ve más que el inquilino; si al inquilino
--          se le quita algo, también a su núcleo;
--        · sólo el propietario de la unidad da, cambia o lee estos accesos.
--   5. `portal_mis_unidades()` agrega `accesos` y `servicio_str` a cada unidad.
--   6. `portal_str_estado_mes(unidad, 'AAAA-MM')`: los datos del estado mensual
--      de la unidad para el propietario (o el familiar al que le dio 'str').
--      Las tablas de Rentas son sólo del personal (RLS por empresa y permiso);
--      esto entrega UNA unidad, UN mes, sin teléfonos, correos, notas ni fotos
--      de los huéspedes, y sólo los gastos a cargo del propietario.
--
-- CUÁNDO HAY STR EN UNA UNIDAD (`portal_unidad_tiene_str`)
--   · su solicitud de renta está aprobada como STR o «Arrendamiento + STR», o
--   · la administradora la lleva en Manejo de Rentas como propiedad de corto
--     plazo enlazada a la unidad (con Rentas contratado y encendido en el
--     proyecto).
--   Con la propiedad en Rentas el estado trae el desglose, la comisión y los
--   gastos; sin ella, la ocupación y lo registrado en cada reserva.
--
-- LO QUE **NO** HACE
--   · La selección decide qué pestañas muestra el portal. Las políticas de cada
--     tabla siguen abriendo los datos de la unidad a toda membresía activa
--     (mis_unidades_ids), como antes: quitar una pestaña no las reescribe.
--   · No toca a las personas ya registradas: quedan en NULL (lo de siempre).
--   · No cambia el portal de Agua.
--
-- Idempotente. REVERSA: scripts/reversion-portal-accesos-str.sql
-- ════════════════════════════════════════════════════════════════════════════

-- ─── 1. Catálogo ────────────────────────────────────────────────────────────
-- Las pestañas operativas del portal de Condominios, en el orden en que se
-- muestran. 'mi_unidad' no está: es la de aterrizaje y siempre se ve. Las que
-- son sólo del propietario (rentas, asambleas, transparencia) tampoco: no se
-- delegan.
CREATE OR REPLACE FUNCTION public.portal_accesos_operativos()
RETURNS text[]
LANGUAGE sql IMMUTABLE
SET search_path = ''
AS $fn$
  SELECT ARRAY['reservas', 'cuenta', 'tickets', 'visitantes', 'paquetes',
               'correspondencia', 'anuncios', 'mudanza', 'mascotas', 'vehiculos']::text[]
$fn$;
COMMENT ON FUNCTION public.portal_accesos_operativos() IS
  'Pestañas del portal de Condominios que el propietario puede dar a su familia o a su inquilino (20261231001900). Espejo: src/lib/portalAccesos.ts.';

-- Valida y ordena una selección: sin repetidos, en el orden del catálogo, y
-- rechaza lo que no es un acceso del portal. NULL sigue siendo NULL.
CREATE OR REPLACE FUNCTION public.portal_accesos_normalizar(p_accesos text[])
RETURNS text[]
LANGUAGE plpgsql IMMUTABLE
SET search_path = ''
AS $fn$
DECLARE
  v_catalogo text[] := public.portal_accesos_operativos() || ARRAY['str']::text[];
  v_raro     text;
BEGIN
  IF p_accesos IS NULL THEN
    RETURN NULL;
  END IF;
  SELECT a INTO v_raro FROM unnest(p_accesos) a WHERE a IS NULL OR NOT (a = ANY (v_catalogo)) LIMIT 1;
  IF FOUND THEN
    RAISE EXCEPTION 'PORTAL_ACCESO_DESCONOCIDO: «%» no es un acceso del portal.', COALESCE(v_raro, '(vacío)')
      USING ERRCODE = '22023';
  END IF;
  RETURN ARRAY(
    SELECT t.c FROM unnest(v_catalogo) WITH ORDINALITY AS t(c, i)
     WHERE t.c = ANY (p_accesos)
     ORDER BY t.i
  );
END;
$fn$;

-- ─── 2. La columna ──────────────────────────────────────────────────────────
ALTER TABLE public.unidad_residentes
  ADD COLUMN IF NOT EXISTS accesos text[];

COMMENT ON COLUMN public.unidad_residentes.accesos IS
  'Lo que ve esta persona en el portal de la unidad (familiar o inquilino): pestañas de portal_accesos_operativos() y ''str'' (estado mensual STR, sólo familia del propietario). NULL = lo de siempre para su rol. El propietario lo ve todo (20261231001900).';

-- El catálogo, literal (un CHECK no debe depender de una función que se puede
-- reemplazar). La prueba de la migración compara las dos listas.
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
     WHERE conname = 'unidad_residentes_accesos_check'
       AND conrelid = 'public.unidad_residentes'::regclass
  ) THEN
    ALTER TABLE public.unidad_residentes
      ADD CONSTRAINT unidad_residentes_accesos_check CHECK (
        accesos IS NULL
        OR accesos <@ ARRAY['reservas', 'cuenta', 'tickets', 'visitantes', 'paquetes',
                            'correspondencia', 'anuncios', 'mudanza', 'mascotas', 'vehiculos',
                            'str']::text[]
      );
  END IF;
END $$;

-- Al cambiar el tipo de la fila (familiar → inquilino, p. ej.), la selección
-- anterior no aplica: vuelve a lo de siempre para el rol nuevo, salvo que la
-- misma sentencia ponga una.
CREATE OR REPLACE FUNCTION public.unidad_residentes_accesos_por_tipo()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $fn$
BEGIN
  IF NEW.tipo IS DISTINCT FROM OLD.tipo AND NEW.accesos IS NOT DISTINCT FROM OLD.accesos THEN
    NEW.accesos := NULL;
  END IF;
  RETURN NEW;
END;
$fn$;

DROP TRIGGER IF EXISTS trg_unidad_residentes_accesos_por_tipo ON public.unidad_residentes;
CREATE TRIGGER trg_unidad_residentes_accesos_por_tipo
  BEFORE UPDATE OF tipo ON public.unidad_residentes
  FOR EACH ROW EXECUTE FUNCTION public.unidad_residentes_accesos_por_tipo();

-- ─── 3. Dar acceso con la selección ─────────────────────────────────────────
-- Sobrecargas de 7 argumentos. Las de 6 (20260822000000 / 20260825000000) no
-- se tocan: hacen el alta y el front ya publicado las sigue llamando. Éstas
-- validan la selección ANTES de crear nada, llaman a la de 6 y la guardan en la
-- misma transacción: si algo falla, no queda una persona con más de lo elegido.

CREATE OR REPLACE FUNCTION public.portal_registrar_familiar(
  p_unidad_id uuid,
  p_nombre text,
  p_email text,
  p_cui_dui text,
  p_fecha_nacimiento date,
  p_telefono text,
  p_accesos text[]
)
RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER
SET search_path = ''
AS $fn$
DECLARE
  v_accesos   text[];
  v_inquilino record;
  v_r         jsonb;
BEGIN
  IF public.current_user_role() IS DISTINCT FROM 'cliente' THEN
    RAISE EXCEPTION 'Solo el propietario puede registrar accesos desde el portal.';
  END IF;
  IF p_unidad_id IS NULL
     OR NOT EXISTS (SELECT 1 FROM public.mis_unidades_propietario_ids() x WHERE x = p_unidad_id) THEN
    RAISE EXCEPTION 'No autorizado: la unidad no le pertenece.';
  END IF;

  v_accesos := public.portal_accesos_normalizar(p_accesos);

  -- Con inquilino activo el familiar entra a SU núcleo (lo decide la función
  -- base): no ve más que el inquilino, y nunca el estado STR.
  SELECT ur.cliente_id, ur.accesos INTO v_inquilino
    FROM public.unidad_residentes ur
   WHERE ur.unidad_id = p_unidad_id AND ur.tipo = 'arrendatario' AND ur.activo = true
   LIMIT 1;
  IF FOUND THEN
    IF v_accesos IS NULL THEN
      v_accesos := v_inquilino.accesos;
    ELSIF NOT (v_accesos <@ COALESCE(v_inquilino.accesos, public.portal_accesos_operativos())) THEN
      RAISE EXCEPTION 'PORTAL_ACCESO_FUERA_DEL_INQUILINO: la familia del inquilino sólo puede ver lo que ve el inquilino.'
        USING ERRCODE = '22023';
    END IF;
  END IF;

  v_r := public.portal_registrar_familiar(p_unidad_id, p_nombre, p_email, p_cui_dui, p_fecha_nacimiento, p_telefono);

  UPDATE public.unidad_residentes
     SET accesos = v_accesos, updated_at = now()
   WHERE unidad_id = p_unidad_id
     AND cliente_id = (v_r ->> 'cliente_id')::uuid
     AND tipo = 'familiar';

  RETURN v_r || jsonb_build_object('accesos', to_jsonb(v_accesos));
END;
$fn$;

REVOKE ALL ON FUNCTION public.portal_registrar_familiar(uuid, text, text, text, date, text, text[]) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.portal_registrar_familiar(uuid, text, text, text, date, text, text[]) TO authenticated;
COMMENT ON FUNCTION public.portal_registrar_familiar(uuid, text, text, text, date, text, text[]) IS
  'Como la de 6 argumentos (alta del familiar, máx. 3 por núcleo) y además guarda qué ve en el portal (p_accesos; NULL = lo de siempre). La familia del inquilino no ve más que él (20261231001900).';

CREATE OR REPLACE FUNCTION public.portal_registrar_inquilino(
  p_unidad_id uuid,
  p_nombre text,
  p_email text,
  p_cui_dui text,
  p_fecha_nacimiento date,
  p_telefono text,
  p_accesos text[]
)
RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER
SET search_path = ''
AS $fn$
DECLARE
  v_accesos text[];
  v_r       jsonb;
BEGIN
  IF public.current_user_role() IS DISTINCT FROM 'cliente' THEN
    RAISE EXCEPTION 'Solo el propietario puede registrar a su inquilino desde el portal.';
  END IF;
  IF p_unidad_id IS NULL
     OR NOT EXISTS (SELECT 1 FROM public.mis_unidades_propietario_ids() x WHERE x = p_unidad_id) THEN
    RAISE EXCEPTION 'No autorizado: la unidad no le pertenece.';
  END IF;

  v_accesos := public.portal_accesos_normalizar(p_accesos);
  IF 'str' = ANY (COALESCE(v_accesos, '{}'::text[])) THEN
    RAISE EXCEPTION 'PORTAL_ACCESO_STR_SOLO_FAMILIA: el estado mensual STR es del propietario; no se da al inquilino.'
      USING ERRCODE = '22023';
  END IF;

  -- La de 6 exige la solicitud de renta aprobada para arrendamiento.
  v_r := public.portal_registrar_inquilino(p_unidad_id, p_nombre, p_email, p_cui_dui, p_fecha_nacimiento, p_telefono);

  UPDATE public.unidad_residentes
     SET accesos = v_accesos, updated_at = now()
   WHERE unidad_id = p_unidad_id
     AND cliente_id = (v_r ->> 'cliente_id')::uuid
     AND tipo = 'arrendatario';

  RETURN v_r || jsonb_build_object('accesos', to_jsonb(v_accesos));
END;
$fn$;

REVOKE ALL ON FUNCTION public.portal_registrar_inquilino(uuid, text, text, text, date, text, text[]) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.portal_registrar_inquilino(uuid, text, text, text, date, text, text[]) TO authenticated;
COMMENT ON FUNCTION public.portal_registrar_inquilino(uuid, text, text, text, date, text, text[]) IS
  'Como la de 6 argumentos (alta del inquilino con renta aprobada) y además guarda qué ve en el portal (p_accesos; NULL = lo de siempre; nunca ''str'') (20261231001900).';

-- ─── 4. Cambiar lo que ve una persona ───────────────────────────────────────
CREATE OR REPLACE FUNCTION public.portal_actualizar_accesos(
  p_unidad_id uuid,
  p_cliente_id uuid,
  p_accesos text[]
)
RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER
SET search_path = ''
AS $fn$
DECLARE
  v_accesos   text[];
  v_m         public.unidad_residentes%ROWTYPE;
  v_tope      text[];
  v_ajustados int := 0;
BEGIN
  IF public.current_user_role() IS DISTINCT FROM 'cliente' THEN
    RAISE EXCEPTION 'Solo el propietario puede cambiar accesos desde el portal.';
  END IF;
  IF p_unidad_id IS NULL
     OR NOT EXISTS (SELECT 1 FROM public.mis_unidades_propietario_ids() x WHERE x = p_unidad_id) THEN
    RAISE EXCEPTION 'No autorizado: la unidad no le pertenece.';
  END IF;
  IF p_accesos IS NULL THEN
    RAISE EXCEPTION 'PORTAL_ACCESOS_REQUERIDOS: indique qué verá esta persona (una lista vacía deja sólo «Mi unidad»).'
      USING ERRCODE = '22023';
  END IF;
  v_accesos := public.portal_accesos_normalizar(p_accesos);

  SELECT * INTO v_m
    FROM public.unidad_residentes ur
   WHERE ur.unidad_id = p_unidad_id AND ur.cliente_id = p_cliente_id AND ur.activo = true
   FOR UPDATE;
  IF NOT FOUND OR v_m.tipo NOT IN ('familiar', 'arrendatario') THEN
    RAISE EXCEPTION 'No se encontró un acceso de familiar o inquilino con esos datos en la unidad.';
  END IF;

  IF v_m.tipo = 'arrendatario' THEN
    IF 'str' = ANY (v_accesos) THEN
      RAISE EXCEPTION 'PORTAL_ACCESO_STR_SOLO_FAMILIA: el estado mensual STR es del propietario; no se da al inquilino.'
        USING ERRCODE = '22023';
    END IF;
    UPDATE public.unidad_residentes SET accesos = v_accesos, updated_at = now() WHERE id = v_m.id;
    -- Su núcleo familiar no ve más que él: se le quita lo que él ya no tiene.
    UPDATE public.unidad_residentes f
       SET accesos = ARRAY(
             SELECT a FROM unnest(COALESCE(f.accesos, public.portal_accesos_operativos())) a
              WHERE a = ANY (v_accesos)),
           updated_at = now()
     WHERE f.unidad_id = p_unidad_id
       AND f.tipo = 'familiar'
       AND f.nucleo_cliente_id = p_cliente_id
       AND NOT (COALESCE(f.accesos, public.portal_accesos_operativos()) <@ v_accesos);
    GET DIAGNOSTICS v_ajustados = ROW_COUNT;
  ELSE
    -- Familiar del núcleo del inquilino activo: su tope es lo del inquilino.
    SELECT COALESCE(ur.accesos, public.portal_accesos_operativos()) INTO v_tope
      FROM public.unidad_residentes ur
     WHERE ur.unidad_id = p_unidad_id
       AND ur.cliente_id = v_m.nucleo_cliente_id
       AND ur.tipo = 'arrendatario'
       AND ur.activo = true;
    IF FOUND AND NOT (v_accesos <@ v_tope) THEN
      RAISE EXCEPTION 'PORTAL_ACCESO_FUERA_DEL_INQUILINO: la familia del inquilino sólo puede ver lo que ve el inquilino.'
        USING ERRCODE = '22023';
    END IF;
    UPDATE public.unidad_residentes SET accesos = v_accesos, updated_at = now() WHERE id = v_m.id;
  END IF;

  RETURN jsonb_build_object('accesos', to_jsonb(v_accesos), 'familiares_ajustados', v_ajustados);
END;
$fn$;

REVOKE ALL ON FUNCTION public.portal_actualizar_accesos(uuid, uuid, text[]) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.portal_actualizar_accesos(uuid, uuid, text[]) TO authenticated;
COMMENT ON FUNCTION public.portal_actualizar_accesos(uuid, uuid, text[]) IS
  'El propietario cambia qué ve en el portal un familiar o su inquilino. Al inquilino nunca ''str''; a la familia del inquilino nada fuera de lo del inquilino, y al recortarle al inquilino se recorta a su núcleo (20261231001900).';

-- ─── 5. La lista de accesos de la unidad, con la selección ──────────────────
-- Cambia la forma de la tabla devuelta: hay que soltarla y volverla a crear. El
-- front publicado lee las columnas por nombre; una más no lo rompe.
DROP FUNCTION IF EXISTS public.portal_accesos_de_unidad(uuid);
CREATE FUNCTION public.portal_accesos_de_unidad(p_unidad_id uuid)
RETURNS TABLE (
  id uuid,
  cliente_id uuid,
  tipo text,
  nucleo_cliente_id uuid,
  activo boolean,
  created_at timestamptz,
  cliente_nombre text,
  cliente_email text,
  cliente_telefono text,
  tiene_cuenta boolean,
  accesos text[]
)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $fn$
  SELECT ur.id, ur.cliente_id, ur.tipo, ur.nucleo_cliente_id, ur.activo, ur.created_at,
         cl.nombre, cl.email, cl.telefono,
         EXISTS (SELECT 1 FROM public.app_users au WHERE au.cliente_id = ur.cliente_id),
         ur.accesos
  FROM public.unidad_residentes ur
  JOIN public.clientes cl ON cl.id = ur.cliente_id
  WHERE ur.unidad_id = p_unidad_id
    AND ur.tipo <> 'propietario'
    AND p_unidad_id IN (SELECT public.mis_unidades_propietario_ids())
  ORDER BY CASE ur.tipo WHEN 'arrendatario' THEN 0 ELSE 1 END, ur.created_at
$fn$;

REVOKE ALL ON FUNCTION public.portal_accesos_de_unidad(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.portal_accesos_de_unidad(uuid) TO authenticated;
COMMENT ON FUNCTION public.portal_accesos_de_unidad(uuid) IS
  'Accesos no-propietario de una unidad propia (inquilino + familiares con su núcleo, si ya tienen cuenta y qué ven en el portal), para «Accesos de mi unidad». 0 filas si la unidad no es del llamante.';

-- ─── 6. ¿La unidad está en renta de corto plazo? ────────────────────────────
-- Interna: la llaman las funciones del portal (SECURITY DEFINER).
CREATE OR REPLACE FUNCTION public.portal_unidad_tiene_str(p_unidad_id uuid)
RETURNS boolean
LANGUAGE sql STABLE
SET search_path = ''
AS $fn$
  SELECT EXISTS (
           SELECT 1 FROM public.solicitud_renta_unidad s
            WHERE s.unidad_id = p_unidad_id
              AND s.estado = 'aprobada'
              AND COALESCE(s.tipo_aprobado, s.tipo_renta) IN ('str', 'ambas'))
      OR EXISTS (
           SELECT 1
             FROM public.rentas_propiedades rp
             JOIN public.companies c ON c.id = rp.company_id
             LEFT JOIN public.projects p ON p.id = rp.project_id
            WHERE rp.unidad_id = p_unidad_id
              AND rp.tipo_renta = 'corto_plazo'
              AND c.servicio_rentas IS TRUE
              AND COALESCE(p.modulo_rentas, true))
$fn$;

-- ─── 7. Las unidades del portal, con lo que ve cada quien ───────────────────
-- Mismo cuerpo que 20261127000000 más dos claves:
--   · `accesos`: la selección de la membresía (NULL para el propietario).
--   · `servicio_str`: hay estado mensual STR que ESTA persona puede ver.
CREATE OR REPLACE FUNCTION public.portal_mis_unidades()
RETURNS SETOF jsonb
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $fn$
  WITH roles AS (
    SELECT DISTINCT ON (m.unidad) m.unidad, m.rol
    FROM public.mis_unidad_roles() m
    ORDER BY m.unidad,
      CASE m.rol WHEN 'propietario' THEN 0 WHEN 'arrendatario' THEN 1 WHEN 'familiar' THEN 2 ELSE 3 END
  ),
  con_accesos AS (
    SELECT r.unidad, r.rol,
           CASE WHEN r.rol IN ('familiar', 'arrendatario') THEN (
             SELECT ur.accesos FROM public.unidad_residentes ur
              WHERE ur.unidad_id = r.unidad
                AND ur.cliente_id = public.get_my_cliente_id()
                AND ur.tipo = r.rol
                AND ur.activo = true
              LIMIT 1)
           END AS accesos
    FROM roles r
  )
  SELECT to_jsonb(u.*)
    || jsonb_build_object(
         'rol', r.rol,
         'accesos', to_jsonb(r.accesos),
         'servicio_agua', COALESCE(c.servicio_agua AND p.modulo_agua, false),
         'servicio_condominios', COALESCE(c.servicio_condominios AND p.modulo_condominios, false),
         'servicio_str', (r.rol = 'propietario'
                          OR (r.rol = 'familiar' AND 'str' = ANY (COALESCE(r.accesos, '{}'::text[]))))
                         AND public.portal_unidad_tiene_str(u.id))
    -- El contacto del propietario no es asunto del inquilino: se redacta
    -- server-side (la UI no tiene que acordarse de ocultarlo).
    || CASE WHEN r.rol = 'propietario' THEN '{}'::jsonb
       ELSE jsonb_build_object('propietario_telefono', NULL, 'propietario_email', NULL) END
  FROM con_accesos r
  JOIN public.unidades u ON u.id = r.unidad
  LEFT JOIN public.projects p ON p.id = u.project_id
  LEFT JOIN public.companies c ON c.id = p.company_id
  WHERE u.activo = true
  ORDER BY u.nombre
$fn$;
REVOKE ALL ON FUNCTION public.portal_mis_unidades() FROM public, anon;
GRANT EXECUTE ON FUNCTION public.portal_mis_unidades() TO authenticated;

-- ─── 8. El estado mensual STR de una unidad ─────────────────────────────────
-- Devuelve los datos crudos del mes; el cálculo (ocupación, acreditación,
-- comisión por tramos, a recibir) lo hace el mismo código puro que usa
-- Finanzas (src/domain/rentas/finanzas.ts → resumenMes), así el propietario ve
-- exactamente lo que la administradora le manda en PDF.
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
    'primer_mes', v_primer
  );
END;
$fn$;

REVOKE ALL ON FUNCTION public.portal_str_estado_mes(uuid, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.portal_str_estado_mes(uuid, text) TO authenticated;
COMMENT ON FUNCTION public.portal_str_estado_mes(uuid, text) IS
  'Datos del estado mensual STR de una unidad para su propietario (o el familiar al que le dio ''str''): reservas del mes sin contacto del huésped, desglose, conceptos, gastos a cargo del propietario y contratos de administración. El cálculo lo hace el front con resumenMes (20261231001900).';

-- ─── 9. Funciones internas: no se llaman por la API ─────────────────────────
REVOKE ALL ON FUNCTION public.portal_accesos_operativos() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.portal_accesos_normalizar(text[]) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.portal_unidad_tiene_str(uuid) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.unidad_residentes_accesos_por_tipo() FROM PUBLIC, anon, authenticated;
