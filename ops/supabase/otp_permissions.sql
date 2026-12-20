-- Apply in the Lyceum Supabase project before enabling email login.
-- Limit all existing overloads to the server. No account data is changed.
begin;
do $$
declare
  auth_function regprocedure;
  function_name text;
  found_fn boolean;
begin
  foreach function_name in array array['rpc_issue_email_otp', 'rpc_verify_email_or_oauth'] loop
    found_fn := false;
    for auth_function in
      select p.oid::regprocedure
      from pg_proc p join pg_namespace n on n.oid = p.pronamespace
      where n.nspname = 'public' and p.proname = function_name and p.prokind = 'f'
    loop
      found_fn := true;
      execute format('revoke execute on function %s from public, anon, authenticated', auth_function);
      execute format('grant execute on function %s to service_role', auth_function);
    end loop;
    if not found_fn then
      raise exception 'Missing auth function %', function_name;
    end if;
  end loop;
end
$$;
commit;
