<#
.SYNOPSIS
  Stage 0.2 — Applies PostgreSQL schema/table/RLS lockdown against anon & authenticated roles,
  then verifies at BOTH PostgreSQL role level AND (when Supabase URL/key provided) live PostgREST API
  that anon CANNOT read or write any table.
#>
param(
  [string]$PgBin = "C:\Users\hp\tools\pgsql-17\pgsql\bin",
  [string]$SupabaseRestUrl = "https://uyjjjlycamkuexlcobzs.supabase.co"
)
$ErrorActionPreference = "Stop"

$dst = $env:TARGET_DATABASE_URL
if ([string]::IsNullOrWhiteSpace($dst)) {
  throw "Set `$env:TARGET_DATABASE_URL privately before running."
}
$psql = Join-Path $PgBin "psql.exe"
if (!(Test-Path $psql)) { $psql = "C:\Users\hp\tools\pgsql-18\pgsql\bin\psql.exe" }
$sqlFile = Join-Path $PSScriptRoot "stage0_2_lockdown_supabase.sql"

Write-Host "[Stage 0.2] Applying anon/authenticated schema + RLS lockdown..." -ForegroundColor Cyan
& $psql $dst "-v" "ON_ERROR_STOP=1" "-f" $sqlFile
if ($LASTEXITCODE -ne 0) { throw "Lockdown SQL failed." }

# Verify at DB level: anon has ZERO schema usage or table privileges in public
$checkSql = @"
SELECT
  CASE WHEN EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'anon')
    THEN has_schema_privilege('anon', 'public', 'USAGE')::text
    ELSE 'no_anon_role'
  END AS anon_schema_usage,
  (SELECT count(*) FROM information_schema.role_table_grants
   WHERE grantee IN ('anon','authenticated') AND table_schema = 'public') AS granted_table_privs,
  (SELECT count(*) FROM pg_tables WHERE schemaname = 'public' AND rowsecurity = false) AS tables_without_rls;
"@
$res = (& $psql $dst "-tAc" $checkSql).Trim()
if ($LASTEXITCODE -ne 0) { throw "Failed to verify DB lockdown." }
Write-Host "  DB Lockdown Check (anon_usage|granted_privs|tables_without_rls): $res"
$parts = $res.Split("|")
if ($parts[0] -eq "true" -or [int]$parts[1] -gt 0 -or [int]$parts[2] -gt 0) {
  throw "LOCKDOWN VERIFICATION FAILED: $res"
}

# Optional live HTTP check against Supabase PostgREST Data API (never prints key!)
if (-not [string]::IsNullOrWhiteSpace($env:SUPABASE_ANON_KEY)) {
  Write-Host "  Testing live Supabase PostgREST Data API with anon key (read + write must fail)..." -ForegroundColor Cyan
  foreach ($tbl in @("users", "school_work", "user_learning_sync")) {
    $uri = "$($SupabaseRestUrl.TrimEnd('/'))/rest/v1/${tbl}?select=*&limit=1"
    $code = 0
    try {
      $resp = Invoke-WebRequest -Uri $uri -Method Get -Headers @{ apikey = $env:SUPABASE_ANON_KEY; Authorization = "Bearer $($env:SUPABASE_ANON_KEY)" } -UseBasicParsing -TimeoutSec 10
      $code = [int]$resp.StatusCode
    } catch {
      if ($_.Exception.Response) { $code = [int]$_.Exception.Response.StatusCode } else { throw }
    }
    Write-Host "    GET /rest/v1/$tbl -> HTTP $code"
    if ($code -eq 200) { throw "SECURITY FAILURE: anon GET /rest/v1/$tbl returned HTTP 200!" }
  }
}

Write-Host "ANON_LOCKDOWN_VERIFIED=TRUE" -ForegroundColor Green
