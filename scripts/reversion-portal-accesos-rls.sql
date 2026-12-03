-- ════════════════════════════════════════════════════════════════════════════
-- Recuperación de 20261231002000_portal_accesos_en_rls
--
-- NO es una migración: se ejecuta a mano, por bloques, sólo si hace falta.
-- Regla general: preferir AVANZAR con una migración nueva.
--   A · inventario (solo lectura)
--   B · que nadie quede restringido, sin tocar el esquema (reversible)
--   C · quitar las políticas RESTRICTIVE (la base vuelve a abrir la unidad a
--       toda membresía activa, como antes; la pantalla sigue ocultando)
--   D · las RPC del portal con la membresía de antes
--   E · quitar los helpers (sólo después de C y D)
-- C, D y E: cada línea comentada con «-- » es SQL; se descomenta el bloque.
-- Como un todo, C + D + E dejan el esquema exactamente como antes de la
-- migración (la prueba supabase/tests/portal_accesos_rls lo comprueba).
-- ════════════════════════════════════════════════════════════════════════════

-- ── A · Inventario (solo lectura) ───────────────────────────────────────────
-- Quién tiene hoy alguna unidad vedada, y para qué.
SELECT u.nombre AS unidad, ur.tipo, cl.nombre, ur.accesos
  FROM public.unidad_residentes ur
  JOIN public.unidades u ON u.id = ur.unidad_id
  JOIN public.clientes cl ON cl.id = ur.cliente_id
 WHERE ur.activo AND ur.tipo <> 'propietario' AND ur.accesos IS NOT NULL
 ORDER BY u.nombre, ur.tipo, cl.nombre;

-- Las políticas y las RPC de la migración.
SELECT polrelid::regclass AS tabla, polname FROM pg_policy WHERE polname LIKE '%\_accesos\_portal' ORDER BY 1;

-- ── B · Nadie restringido (sin tocar el esquema) ────────────────────────────
-- UPDATE public.unidad_residentes SET accesos = NULL WHERE accesos IS NOT NULL;

-- ── C · Quitar las políticas RESTRICTIVE ────────────────────────────────────
-- DO $$
-- DECLARE t text;
-- BEGIN
--   FOREACH t IN ARRAY ARRAY['reservas_amenidades', 'prestamos_equipo', 'cuotas_condominio', 'avisos_cobro',
--                            'recibos_digitales', 'historial_saldos_unidad', 'cargos_adicionales_unidad',
--                            'recargos_mora', 'convenios_cuota_cond', 'planes_pago_condominio',
--                            'cobranza_judicial', 'gestion_cobranza', 'tickets_mantenimiento', 'visitantes',
--                            'visitas_frecuentes', 'paquetes_recibidos', 'comunicados_condominio',
--                            'solicitud_mudanza_unidad', 'mascotas', 'vehiculos_residentes'] LOOP
--     EXECUTE format('DROP POLICY IF EXISTS %I ON public.%I', t || '_accesos_portal', t);
--   END LOOP;
-- END $$;

-- ── D · Las RPC con la membresía de antes (en sitio, una vez exacta) ────────
-- DO $$
-- DECLARE
--   r record;
--   v_def text;
--   v_nuevo text;
-- BEGIN
--   FOR r IN SELECT * FROM (VALUES
--     ('public.portal_reservar_amenidad(uuid, uuid, date, time without time zone, time without time zone, integer, text, text, boolean, jsonb)'::regprocedure, 'reservas'),
--     ('public.portal_cancelar_reserva(uuid)'::regprocedure, 'reservas'),
--     ('public.paquete_autorizar_salida(uuid, text, text, text, text, text, text[], text)'::regprocedure, 'paquetes'),
--     ('public.paquete_firmar_recepcion(uuid, text, text)'::regprocedure, 'paquetes'),
--     ('public.portal_reservar_mascota(uuid)'::regprocedure, 'mascotas'),
--     ('public.portal_enviar_mascota(uuid, jsonb, jsonb)'::regprocedure, 'mascotas'),
--     ('public.portal_reservar_vehiculo(uuid)'::regprocedure, 'vehiculos'),
--     ('public.portal_enviar_vehiculo(uuid, jsonb, jsonb)'::regprocedure, 'vehiculos')
--   ) AS t(firma, acceso) LOOP
--     v_def := pg_get_functiondef(r.firma);
--     v_nuevo := format('public.mis_unidades_ids_con(%L)', r.acceso);
--     CONTINUE WHEN position(v_nuevo IN v_def) = 0;
--     IF (length(v_def) - length(replace(v_def, v_nuevo, ''))) / length(v_nuevo) <> 1 THEN
--       RAISE EXCEPTION '% llama % más de una vez', r.firma, v_nuevo;
--     END IF;
--     EXECUTE replace(v_def, v_nuevo, 'public.mis_unidades_ids()');
--   END LOOP;
-- END $$;

-- ── E · Quitar los helpers ──────────────────────────────────────────────────
-- DROP FUNCTION IF EXISTS public.mis_unidades_ids_con(text);
-- DROP FUNCTION IF EXISTS public.mis_unidades_sin_acceso(text);
