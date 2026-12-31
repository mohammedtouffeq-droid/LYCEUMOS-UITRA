<#
.SYNOPSIS
  Stage 0.1 — Strictly READ-ONLY check confirming permanent target PostgreSQL (Supabase lyceum-db)
  is empty before ANY restore. If ANY table exists in public schema, STOPS immediately and deletes NOTHING.
#>
param(
  [string]$PgBin = "C:\Users\hp\tools\pgsql-17\pgsql\bin"
)
$ErrorActionPreference = "Stop"

$dst = $env:TARGET_DATABASE_URL
if ([string]::IsNullOrWhiteSpace($dst)) {
  throw "Set `$env:TARGET_DATABASE_URL privately in your shell before running."
}
$psql = Join-Path $PgBin "psql.exe"
if (!(Test-Path $psql)) { $psql = "C:\Users\hp\tools\pgsql-18\pgsql\bin\psql.exe" }
if (!(Test-Path $psql)) { throw "psql.exe not found." }

Write-Host "[Stage 0.1] Checking target PostgreSQL version & public schema (READ-ONLY)..." -ForegroundColor Cyan
& $psql -X -v ON_ERROR_STOP=1 -d $dst -f (Join-Path $PSScriptRoot "stage0_empty_target.sql")
if ($LASTEXITCODE -ne 0) { throw "Target preflight failed. Stop." }
Write-Host "TARGET_EMPTY_CONFIRMED=TRUE" -ForegroundColor Green
