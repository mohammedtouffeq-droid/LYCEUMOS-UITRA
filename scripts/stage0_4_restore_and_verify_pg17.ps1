<#
.SYNOPSIS
  Stage 0.4 — Non-destructive restore of PG17-compatible SQL backup into target PostgreSQL 17,
  re-applies anon/RLS lockdown, and verifies 100% table-by-table row-count parity.
  HARD-STOPS if target public schema is NOT empty (never drops or deletes existing data).
#>
param(
  [Parameter(Mandatory=$true)][string]$SqlFile,
  [Parameter(Mandatory=$true)][string]$SourceRowCountsJson,
  [string]$Pg17Bin = "C:\Users\hp\tools\pgsql-17\pgsql\bin"
)
$ErrorActionPreference = "Stop"

$dst = $env:TARGET_DATABASE_URL
if ([string]::IsNullOrWhiteSpace($dst)) { throw "Set `$env:TARGET_DATABASE_URL privately before running." }
if (!(Test-Path $SqlFile)) { throw "Backup SQL file not found: $SqlFile" }
if (!(Test-Path $SourceRowCountsJson)) { throw "Source rowcounts JSON not found: $SourceRowCountsJson" }

$psql = Join-Path $Pg17Bin "psql.exe"
if (!(Test-Path $psql)) { throw "PostgreSQL 17 psql.exe not found at $psql" }

# Require matching artifact names and integrity sidecars before opening a connection.
$expectedCountsPath = $SqlFile -replace '\.pg17\.sql$', '.rowcounts.json'
if ($SqlFile -eq $expectedCountsPath -or
    (Resolve-Path -LiteralPath $SourceRowCountsJson).Path -ne (Resolve-Path -LiteralPath $expectedCountsPath).Path) {
  throw "Select SQL and counts from the same Stage 0 backup."
}
foreach ($file in @($SqlFile, $SourceRowCountsJson)) {
  $hash = (Get-Content -LiteralPath "$file.sha256" -Raw).Trim().Split(' ')[0]
  if ($hash -ne (Get-FileHash -LiteralPath $file -Algorithm SHA256).Hash) { throw "Checksum mismatch." }
}
$counts = (Get-Content -LiteralPath $SourceRowCountsJson -Raw).Trim()
# Only the metadata format emitted by stage0_3 is allowed into the SQL literal.
if ($counts -cnotmatch '^\{\s*"[a-z_][a-z0-9_]*"\s*:\s*[0-9]+(\s*,\s*"[a-z_][a-z0-9_]*"\s*:\s*[0-9]+)*\s*\}$') {
  throw "Empty or invalid row count inventory."
}
$counts64 = [Convert]::ToBase64String([Text.Encoding]::UTF8.GetBytes($counts))
$loadCounts = "DO `$`$ BEGIN PERFORM set_config('lyceum.expected_counts', convert_from(decode('$counts64','base64'),'UTF8'), true); END `$`$;"
$guard = Join-Path $PSScriptRoot "stage0_empty_target.sql"
$lock = Join-Path $PSScriptRoot "stage0_2_lockdown_supabase.sql"
$verify = Join-Path $PSScriptRoot "stage0_verify_roles.sql"
$parity = Join-Path $PSScriptRoot "stage0_parity.sql"
& $psql -X -v ON_ERROR_STOP=1 --single-transaction -d $dst -f $guard -f $SqlFile -f $lock -f $verify -c $loadCounts -f $parity
if ($LASTEXITCODE -ne 0) { throw "Restore did not verify. Stop and inspect the isolated target before retrying." }
Write-Host "STAGE0_PG17_RESTORE_PARITY_VERIFIED=TRUE" -ForegroundColor Green
