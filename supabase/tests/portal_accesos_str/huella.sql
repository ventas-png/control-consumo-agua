-- Huella del catálogo que deja 20261231001900: si re-aplicarla cambia algo, cambia el hash.
SELECT md5(string_agg(x, E'\n' ORDER BY x)) FROM (
  SELECT 'fn|' || p.oid::regprocedure || '|' || md5(pg_get_functiondef(p.oid)) || '|' || coalesce(p.proacl::text, '')
    FROM pg_proc p JOIN pg_namespace n ON n.oid = p.pronamespace
   WHERE n.nspname = 'public' AND (p.proname LIKE 'portal\_%' OR p.proname LIKE 'unidad\_residentes\_%')
  UNION ALL
  SELECT 'trg|' || tgname || '|' || pg_get_triggerdef(t.oid)
    FROM pg_trigger t WHERE NOT tgisinternal AND tgrelid = 'public.unidad_residentes'::regclass
  UNION ALL
  SELECT 'col|' || column_name || '|' || data_type || '|' || is_nullable || '|' || coalesce(column_default, '')
    FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'unidad_residentes'
  UNION ALL
  SELECT 'con|' || conname || '|' || pg_get_constraintdef(c.oid)
    FROM pg_constraint c WHERE conrelid = 'public.unidad_residentes'::regclass
) t(x);
