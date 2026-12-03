-- ============================================================================
-- ESCENARIO de «portal_accesos_rls» (20261231002000), sobre la cadena REAL.
--
-- Se carga DESPUÉS de rls_acciones/fabricar.sql y rls_acciones/padron.sql:
-- empresa A, proyecto A1, unidad UA (dueño legado: cliente CLI, usuario RES) y
-- el admin ADM. Aquí se agregan las personas de la unidad, una fila FABRICADA
-- (desde el catálogo) en cada tabla de pestaña, y `pa.matriz()`: lo que cada
-- persona ve, da de alta, edita y obtiene de cada RPC, con su propia sesión.
-- ============================================================================
\set ON_ERROR_STOP on

CREATE SCHEMA pa;
GRANT USAGE ON SCHEMA pa TO PUBLIC;

-- ── Personas de la unidad UA ────────────────────────────────────────────────
-- tipo NULL = dueño legado (unidades.cliente_id) o personal: sin fila en
-- unidad_residentes.
CREATE TABLE pa.personas (alias text PRIMARY KEY, tipo text, accesos text[]);
INSERT INTO pa.personas VALUES
  ('RES',   NULL,           NULL),                                  -- dueño legado
  ('ADM',   NULL,           NULL),                                  -- personal
  ('PROPR', 'propietario',  ARRAY['tickets']),                      -- copropietario: la selección no le aplica
  ('FAMN',  'familiar',     NULL),                                  -- sin selección: lo de siempre
  ('FAMT',  'familiar',     ARRAY['tickets']),
  ('FAM0',  'familiar',     ARRAY[]::text[]),                       -- sólo «Mi unidad»
  ('FAMC',  'familiar',     ARRAY['correspondencia']),              -- la otra clase de paquetes_recibidos
  ('INQ',   'arrendatario', ARRAY['cuenta', 'visitantes', 'paquetes']);
GRANT SELECT ON pa.personas TO PUBLIC;

DO $$
DECLARE
  p record;
  i int := 0;
  v_usuario uuid;
  v_cliente uuid;
BEGIN
  FOR p IN SELECT * FROM pa.personas WHERE tipo IS NOT NULL ORDER BY alias LOOP
    i := i + 1;
    v_usuario := format('c7000000-0000-0000-0000-%s', lpad(i::text, 12, '0'))::uuid;
    v_cliente := format('c8000000-0000-0000-0000-%s', lpad(i::text, 12, '0'))::uuid;
    INSERT INTO ra.ids VALUES (p.alias, v_usuario), (p.alias || '_CLI', v_cliente);
    INSERT INTO public.clientes (id, nombre, codigo) VALUES (v_cliente, 'portal_accesos_rls ' || p.alias, 'PAR-' || p.alias);
    INSERT INTO auth.users (id) VALUES (v_usuario);
    INSERT INTO public.app_users (id, company_id, full_name, role, cliente_id)
      VALUES (v_usuario, ra.id('A'), 'portal_accesos_rls ' || p.alias, 'cliente', v_cliente);
    INSERT INTO public.unidad_residentes (unidad_id, cliente_id, company_id, project_id, tipo, activo, accesos)
      VALUES (ra.id('UA'), v_cliente, ra.id('A'), ra.id('A1'), p.tipo, true, p.accesos);
  END LOOP;
END $$;

-- ── Una fila por tabla de pestaña, de la unidad UA ──────────────────────────
INSERT INTO ra.recetas (tabla, variante, col, valor) VALUES
  ('public.reservas_amenidades', '', 'hora_inicio', '''08:00'''),
  ('public.reservas_amenidades', '', 'hora_fin',    '''09:00'''),
  ('public.reservas_amenidades', '', 'fecha',       'current_date + 7'),
  ('public.reservas_amenidades', '', 'estado',      '''confirmada'''),
  -- El residente sólo propone visitas frecuentes «pendiente» (las autoriza la
  -- administración): así la misma alta sirve para la fila y para el intento.
  ('public.visitas_frecuentes', '', 'estado', '''pendiente'''),
  ('public.paquetes_recibidos', '', 'clase',  '''paquete'''),
  ('public.paquetes_recibidos', '', 'tipo',   '''paquete'''),
  ('public.paquetes_recibidos', '', 'estado', '''pendiente'''),
  ('public.paquetes_recibidos', 'correspondencia', 'clase', '''correspondencia'''),
  ('public.paquetes_recibidos', 'correspondencia', 'tipo',  '''carta''');

-- objeto: «tabla» o «tabla:variante»; acceso: el que la ve.
CREATE TABLE pa.filas (objeto text PRIMARY KEY, tabla regclass NOT NULL, acceso text NOT NULL, id uuid NOT NULL);
GRANT SELECT ON pa.filas TO PUBLIC;

DO $$
DECLARE
  r record;
  v_sql text;
  v_fila jsonb;
BEGIN
  PERFORM ra.como('ADM');
  FOR r IN
    SELECT * FROM (VALUES
      ('reservas_amenidades',       '',                'reservas'),
      ('prestamos_equipo',          '',                'reservas'),
      ('cuotas_condominio',         '',                'cuenta'),
      ('avisos_cobro',              '',                'cuenta'),
      ('recibos_digitales',         '',                'cuenta'),
      ('historial_saldos_unidad',   '',                'cuenta'),
      ('cargos_adicionales_unidad', '',                'cuenta'),
      ('recargos_mora',             '',                'cuenta'),
      ('convenios_cuota_cond',      '',                'cuenta'),
      ('planes_pago_condominio',    '',                'cuenta'),
      ('cobranza_judicial',         '',                'cuenta'),
      ('gestion_cobranza',          '',                'cuenta'),
      ('tickets_mantenimiento',     '',                'tickets'),
      ('visitantes',                '',                'visitantes'),
      ('visitas_frecuentes',        '',                'visitantes'),
      ('paquetes_recibidos',        '',                'paquetes'),
      ('paquetes_recibidos',        'correspondencia', 'correspondencia'),
      ('comunicados_condominio',    '',                'anuncios'),
      ('solicitud_mudanza_unidad',  '',                'mudanza'),
      ('mascotas',                  '',                'mascotas'),
      ('vehiculos_residentes',      '',                'vehiculos')
    ) AS t(tabla, variante, acceso)
  LOOP
    v_sql := ra.sql_alta(('public.' || r.tabla)::regclass, ra.id('A'), 0, r.variante);
    IF v_sql IS NULL THEN
      RAISE EXCEPTION 'portal_accesos_rls: la fábrica no sabe dar de alta %', r.tabla;
    END IF;
    EXECUTE v_sql || format(' RETURNING to_jsonb(%s.*)', r.tabla) INTO v_fila;
    IF (v_fila ->> 'unidad_id')::uuid IS DISTINCT FROM ra.id('UA') THEN
      RAISE EXCEPTION 'portal_accesos_rls: la fila de % no es de la unidad UA', r.tabla;
    END IF;
    INSERT INTO pa.filas VALUES (r.tabla || CASE WHEN r.variante = '' THEN '' ELSE ':' || r.variante END,
                                 ('public.' || r.tabla)::regclass, r.acceso, (v_fila ->> 'id')::uuid);
  END LOOP;

  -- Un comentario sobre el ticket de UA: lo ve quien ve el ticket (la política
  -- del comentario lee el ticket con la RLS de quien entra).
  INSERT INTO public.comentarios_ticket (company_id, ticket_id, autor_id, autor_nombre, contenido)
    SELECT ra.id('A'), f.id, ra.id('ADM'), 'Admin A', 'Comentario (portal_accesos_rls)'
      FROM pa.filas f WHERE f.objeto = 'tickets_mantenimiento'
    RETURNING to_jsonb(comentarios_ticket.*) INTO v_fila;
  INSERT INTO pa.filas VALUES ('comentarios_ticket', 'public.comentarios_ticket', 'tickets', (v_fila ->> 'id')::uuid);
END $$;

-- ── Altas y ediciones que el residente hace por la API ──────────────────────
-- La sentencia se arma AQUÍ (como superusuario: la fábrica crea los padres) y
-- cada persona la intenta con su sesión; ra.intento la deshace siempre.
CREATE TABLE pa.escrituras (objeto text PRIMARY KEY, acceso text NOT NULL, sql text NOT NULL);
GRANT SELECT ON pa.escrituras TO PUBLIC;

DO $$
DECLARE
  r record;
  v_sql text;
BEGIN
  PERFORM ra.como('ADM');
  FOR r IN
    SELECT * FROM (VALUES
      ('tickets_mantenimiento',    'tickets'),
      ('visitantes',               'visitantes'),
      ('visitas_frecuentes',       'visitantes'),
      ('solicitud_mudanza_unidad', 'mudanza')
    ) AS t(tabla, acceso)
  LOOP
    v_sql := ra.sql_alta(('public.' || r.tabla)::regclass, ra.id('A'));
    IF v_sql IS NULL THEN
      RAISE EXCEPTION 'portal_accesos_rls: la fábrica no sabe dar de alta %', r.tabla;
    END IF;
    INSERT INTO pa.escrituras VALUES ('alta:' || r.tabla, r.acceso, v_sql);
  END LOOP;

  INSERT INTO pa.escrituras
    SELECT 'alta:comentarios_ticket', 'tickets',
           format('INSERT INTO public.comentarios_ticket (company_id, ticket_id, autor_nombre, contenido) VALUES (%L, %L, %L, %L)',
                  ra.id('A'), f.id, 'Residente', 'Hola')
      FROM pa.filas f WHERE f.objeto = 'tickets_mantenimiento';

  INSERT INTO pa.escrituras
    SELECT 'editar:visitas_frecuentes', 'visitantes',
           format('UPDATE public.visitas_frecuentes SET nombre = nombre WHERE id = %L', f.id)
      FROM pa.filas f WHERE f.objeto = 'visitas_frecuentes';
END $$;

-- ── RPC del portal de cada sección ──────────────────────────────────────────
-- {mascota} / {vehiculo}: el borrador de la persona que llama (enviar exige que
-- sea suyo). `negada`: lo que responde a quien no tiene el acceso.
CREATE TABLE pa.rpcs (objeto text PRIMARY KEY, acceso text NOT NULL, sql text NOT NULL, negada text NOT NULL);
GRANT SELECT ON pa.rpcs TO PUBLIC;
INSERT INTO pa.rpcs
  SELECT 'rpc:portal_reservar_amenidad', 'reservas',
         format('SELECT public.portal_reservar_amenidad(%L::uuid, %L::uuid, current_date + 7, %L::time, %L::time)',
                'c9000000-0000-0000-0000-0000000000ff', ra.id('UA'), '10:00', '11:00'),
         'No autorizado: la unidad no le pertenece.'
  UNION ALL
  SELECT 'rpc:portal_cancelar_reserva', 'reservas',
         format('SELECT public.portal_cancelar_reserva(%L)', f.id), 'Reserva no encontrada o no autorizada.'
    FROM pa.filas f WHERE f.objeto = 'reservas_amenidades'
  UNION ALL
  SELECT 'rpc:paquete_autorizar_salida', 'paquetes',
         format('SELECT public.paquete_autorizar_salida(%L, %L, %L, %L)', ra.id('UA'), 'paquete', 'Caja', 'Tercero'),
         'No autorizado para esta unidad'
  UNION ALL
  SELECT 'rpc:paquete_firmar_recepcion', 'paquetes',
         format('SELECT public.paquete_firmar_recepcion(%L, %L, %L)', f.id, 'x/y/firma.png', 'Quien recibe'),
         'No autorizado o paquete no disponible'
    FROM pa.filas f WHERE f.objeto = 'paquetes_recibidos'
  UNION ALL
  SELECT 'rpc:portal_reservar_mascota', 'mascotas',
         format('SELECT public.portal_reservar_mascota(%L)', ra.id('UA')), 'No autorizado: no es residente de la unidad.'
  UNION ALL
  SELECT 'rpc:portal_enviar_mascota', 'mascotas',
         'SELECT public.portal_enviar_mascota(''{mascota}'', ''{}''::jsonb)', 'No autorizado: la solicitud no es suya.'
  UNION ALL
  SELECT 'rpc:portal_reservar_vehiculo', 'vehiculos',
         format('SELECT public.portal_reservar_vehiculo(%L)', ra.id('UA')), 'No autorizado: no es residente de la unidad.'
  UNION ALL
  SELECT 'rpc:portal_enviar_vehiculo', 'vehiculos',
         'SELECT public.portal_enviar_vehiculo(''{vehiculo}'', ''{}''::jsonb)', 'No autorizado: la solicitud no es suya.';

-- Cada residente abre su borrador de mascota y de vehículo ANTES de la
-- migración (todos podían): así «enviar» tiene uno suyo que intentar.
CREATE TABLE pa.borradores (alias text PRIMARY KEY, mascota uuid, vehiculo uuid);
GRANT SELECT ON pa.borradores TO PUBLIC;
DO $$
DECLARE
  p record;
BEGIN
  FOR p IN SELECT alias FROM pa.personas WHERE alias <> 'ADM' ORDER BY alias LOOP
    PERFORM ra.como(p.alias);
    INSERT INTO pa.borradores VALUES (p.alias, public.portal_reservar_mascota(ra.id('UA')), public.portal_reservar_vehiculo(ra.id('UA')));
  END LOOP;
END $$;

-- Una llamada, deshecha siempre: 'ok' o el mensaje del error.
CREATE FUNCTION pa.llamar(p_sql text) RETURNS text
LANGUAGE plpgsql AS $$
BEGIN
  BEGIN
    EXECUTE p_sql;
    RAISE EXCEPTION USING ERRCODE = 'PA000', MESSAGE = 'deshacer';
  EXCEPTION
    WHEN SQLSTATE 'PA000' THEN RETURN 'ok';
    WHEN OTHERS THEN RETURN SQLERRM;
  END;
END;
$$;
GRANT EXECUTE ON FUNCTION pa.llamar(text) TO PUBLIC;

-- ── La matriz: cada persona, con su sesión y el rol authenticated ───────────
CREATE FUNCTION pa.matriz() RETURNS TABLE (persona text, objeto text, valor text)
LANGUAGE plpgsql AS $$
DECLARE
  p record;
  f record;
  b record;
  n bigint;
  v_sql text;
BEGIN
  FOR p IN SELECT alias FROM pa.personas ORDER BY alias LOOP
    PERFORM set_config('request.jwt.claim.sub', ra.id(p.alias)::text, true);
    PERFORM set_config('request.jwt.claim.role', 'authenticated', true);
    SELECT * INTO b FROM pa.borradores WHERE alias = p.alias;
    SET LOCAL ROLE authenticated;

    FOR f IN SELECT * FROM pa.filas ORDER BY objeto LOOP
      EXECUTE format('SELECT count(*) FROM %s WHERE id = $1', f.tabla) INTO n USING f.id;
      persona := p.alias; objeto := 'ver:' || f.objeto; valor := n::text;
      RETURN NEXT;
    END LOOP;

    FOR f IN SELECT * FROM pa.escrituras ORDER BY objeto LOOP
      persona := p.alias; objeto := f.objeto; valor := ra.intento(f.sql);
      RETURN NEXT;
    END LOOP;

    FOR f IN SELECT * FROM pa.rpcs ORDER BY objeto LOOP
      v_sql := replace(replace(f.sql, '{mascota}', coalesce(b.mascota::text, '')), '{vehiculo}', coalesce(b.vehiculo::text, ''));
      persona := p.alias; objeto := f.objeto; valor := pa.llamar(v_sql);
      RETURN NEXT;
    END LOOP;

    RESET ROLE;
  END LOOP;
END;
$$;
