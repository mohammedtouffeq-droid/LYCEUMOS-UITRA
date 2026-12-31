# Apply only to an empty target. Post-restore verification never changes privileges.
param(
  [string]$PgBin = "C:\Users\hp\tools\pgsql-17\pgsql\bin",
  [switch]$VerifyOnly,
  [string]$SupabaseRestUrl
)
$ErrorActionPreference = "Stop"

$dst = $env:TARGET_DATABASE_URL
if ([string]::IsNullOrWhiteSpace($dst)) {
  throw "Set `$env:TARGET_DATABASE_URL privately before running."
}
$psql = Join-Path $PgBin "psql.exe"
if (!(Test-Path $psql)) { $psql = "C:\Users\hp\tools\pgsql-18\pgsql\bin\psql.exe" }
$sqlFile = Join-Path $PSScriptRoot "stage0_2_lockdown_supabase.sql"

$guard = Join-Path $PSScriptRoot "stage0_empty_target.sql"
$verify = Join-Path $PSScriptRoot "stage0_verify_roles.sql"
if ($VerifyOnly) {
  & $psql -X -v ON_ERROR_STOP=1 -d $dst -f $verify
} else {
  & $psql -X -v ON_ERROR_STOP=1 --single-transaction -d $dst -f $guard -f $sqlFile -f $verify
}
if ($LASTEXITCODE -ne 0) { throw "Database lockdown check failed." }
Write-Host "DATABASE_ROLE_CHECK_PASSED=TRUE"

# This optional check observes GET responses only. No writes or row downloads.
if ($VerifyOnly -and $SupabaseRestUrl -and $env:SUPABASE_ANON_KEY) {
  if ($SupabaseRestUrl -notmatch '^https://[a-z0-9]+\.supabase\.co/?$') { throw "Invalid Supabase URL." }
  foreach ($tbl in @("users", "school_work", "user_learning_sync")) {
    $uri = "$($SupabaseRestUrl.TrimEnd('/'))/rest/v1/${tbl}?limit=0"
    try {
      $resp = Invoke-WebRequest -Uri $uri -Method Get -Headers @{ apikey = $env:SUPABASE_ANON_KEY; Authorization = "Bearer $($env:SUPABASE_ANON_KEY)" } -UseBasicParsing -MaximumRedirection 0 -TimeoutSec 10
      $code = [int]$resp.StatusCode
    } catch {
      if (!$_.Exception.Response) { throw }
      $code = [int]$_.Exception.Response.StatusCode
    }
    if ($code -notin @(401,403)) { throw "Unexpected or inconclusive HTTP response for $tbl ($code)." }
    Write-Host "GET $tbl returned $code. Confirm project and key separately."
  }
} else {
  Write-Host "REST_READ_CHECK_SKIPPED"
}
