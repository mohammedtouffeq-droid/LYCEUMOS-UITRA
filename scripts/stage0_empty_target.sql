-- PostgreSQL 17 only. Run in the same transaction as the restore.
-- The default still rejects every existing routine. An operator may explicitly
-- allow just the previously audited no-argument health function.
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
    WHERE n.nspname = 'public' AND NOT (
      coalesce(current_setting('lyceum.allow_verified_ping',true),'off') = 'on'
      AND p.proname = 'lyceum_ping' AND p.pronargs = 0 AND p.prokind = 'f'
      AND pg_get_userbyid(p.proowner) = 'postgres'
      AND p.prorettype = 'jsonb'::regtype AND p.prosecdef
      AND CASE WHEN p.prokind='f' THEN
        encode(sha256(convert_to(pg_get_functiondef(p.oid),'UTF8')),'hex') =
          '6a2f61a9ab73bd526b85a135fd422a2073be92d1ad085d61302035d9acd16a3a'
        ELSE false END
      AND (SELECT count(*) FROM pg_roles WHERE rolname IN ('anon','authenticated')) = 2
      AND NOT EXISTS (
        SELECT FROM pg_roles r WHERE r.rolname IN ('anon','authenticated')
        AND (has_schema_privilege(r.oid,n.oid,'USAGE,CREATE')
          OR has_function_privilege(r.oid,p.oid,'EXECUTE'))
      )
    )
  ) OR EXISTS (
    SELECT FROM pg_type t JOIN pg_namespace n ON n.oid = t.typnamespace
    WHERE n.nspname = 'public'
  ) THEN
    RAISE EXCEPTION 'Target public schema missing or occupied. Nothing will be restored.';
  END IF;
END
$guard$;
