-- Huella del catálogo que deja 20261231002700: si re-aplicarla cambia algo, cambia el hash.
SELECT md5(string_agg(x, E'\n' ORDER BY x)) FROM (
  SELECT 'fn|' || p.oid::regprocedure || '|' || md5(pg_get_functiondef(p.oid)) || '|' || coalesce(p.proacl::text, '')
    FROM pg_proc p JOIN pg_namespace n ON n.oid = p.pronamespace
   WHERE n.nspname = 'public' AND (p.proname LIKE 'rentas\_%' OR p.proname LIKE 'enqueue\_avisos%')
  UNION ALL
  SELECT 'col|' || table_name || '.' || column_name || '|' || data_type || '|' || is_nullable || '|' || coalesce(column_default, '')
    FROM information_schema.columns
   WHERE table_schema = 'public' AND table_name IN ('rentas_inventario_avisos_correo', 'rentas_inventario_avisos_log')
  UNION ALL
  SELECT 'con|' || conname || '|' || pg_get_constraintdef(c.oid)
    FROM pg_constraint c WHERE c.conrelid IN ('public.rentas_inventario_avisos_correo'::regclass, 'public.rentas_inventario_avisos_log'::regclass)
  UNION ALL
  SELECT 'pol|' || policyname || '|' || cmd || '|' || array_to_string(roles, ',') || '|' || coalesce(qual, '') || '|' || coalesce(with_check, '')
    FROM pg_policies WHERE schemaname = 'public' AND tablename LIKE 'rentas\_inventario%'
  UNION ALL
  SELECT 'acl|' || c.relname || '|' || coalesce(c.relacl::text, '') || '|' || c.relrowsecurity
    FROM pg_class c WHERE c.oid IN ('public.rentas_inventario_avisos_correo'::regclass, 'public.rentas_inventario_avisos_log'::regclass)
  UNION ALL
  SELECT 'cron|' || jobname || '|' || schedule || '|' || command FROM cron.job
) t(x);
