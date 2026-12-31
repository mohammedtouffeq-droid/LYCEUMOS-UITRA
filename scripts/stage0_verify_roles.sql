DO $roles$
DECLARE r text;
BEGIN
  FOREACH r IN ARRAY ARRAY['anon','authenticated'] LOOP
    IF EXISTS (SELECT FROM pg_roles WHERE rolname=r) THEN
      IF has_schema_privilege(r, 'public', 'USAGE, CREATE') OR EXISTS (
        SELECT FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace
        WHERE n.nspname='public' AND c.relkind IN ('r','p','v','m','f')
        AND has_table_privilege(r, c.oid, 'SELECT, INSERT, UPDATE, DELETE, TRUNCATE, REFERENCES, TRIGGER')
      ) THEN
        RAISE EXCEPTION 'Unexpected public access for %', r;
      END IF;
    END IF;
  END LOOP;
  IF EXISTS (SELECT FROM pg_tables WHERE schemaname='public' AND NOT rowsecurity) THEN
    RAISE EXCEPTION 'Missing RLS in public schema';
  END IF;
END
$roles$;
