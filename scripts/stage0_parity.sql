-- Raise before COMMIT so even a late mismatch rolls back this restore.
DO $parity$
DECLARE
  expected jsonb := current_setting('lyceum.expected_counts')::jsonb;
  actual bigint;
  t text;
BEGIN
  IF jsonb_typeof(expected) <> 'object' OR expected = '{}'::jsonb THEN
    RAISE EXCEPTION 'Missing source inventory';
  END IF;
  IF EXISTS (
    SELECT FROM pg_tables WHERE schemaname = 'public'
    AND (NOT (expected ? tablename::text) OR NOT rowsecurity)
  ) THEN
    RAISE EXCEPTION 'Unexpected table or missing RLS';
  END IF;
  FOR t IN SELECT jsonb_object_keys(expected) LOOP
    IF NOT EXISTS (SELECT FROM pg_tables WHERE schemaname='public' AND tablename=t)
       OR jsonb_typeof(expected->t) <> 'number' OR (expected->>t) !~ '^[0-9]+$' THEN
      RAISE EXCEPTION 'Missing table or invalid expected count for %', t;
    END IF;
    EXECUTE format('SELECT count(*) FROM public.%I', t) INTO actual;
    IF actual IS DISTINCT FROM (expected->>t)::bigint THEN
      RAISE EXCEPTION 'Row count mismatch for %', t;
    END IF;
  END LOOP;
END
$parity$;
