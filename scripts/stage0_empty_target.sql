-- Recheck inside the same transaction as the maintenance operation.
DO $guard$
BEGIN
  IF current_setting('server_version_num')::integer / 10000 <> 17 THEN
    RAISE EXCEPTION 'Expected a PostgreSQL 17 destination';
  END IF;
  IF to_regnamespace('public') IS NULL OR EXISTS (
    SELECT FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE n.nspname = 'public'
  ) OR EXISTS (
    SELECT FROM pg_proc p JOIN pg_namespace n ON n.oid = p.pronamespace
    WHERE n.nspname = 'public'
  ) OR EXISTS (
    SELECT FROM pg_type t JOIN pg_namespace n ON n.oid = t.typnamespace
    WHERE n.nspname = 'public'
  ) THEN
    RAISE EXCEPTION 'Target public schema missing or occupied. Nothing will be restored.';
  END IF;
END
$guard$;
