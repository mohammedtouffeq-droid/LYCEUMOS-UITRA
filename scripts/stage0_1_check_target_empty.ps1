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
$ver = (& $psql $dst "-tAc" "SELECT version();").Trim()
if ($LASTEXITCODE -ne 0) { throw "Could not connect to TARGET_DATABASE_URL." }
Write-Host "  Target version: $ver"

$tablesRaw = & $psql $dst "-tAc" "SELECT tablename FROM pg_tables WHERE schemaname = 'public' ORDER BY tablename;"
if ($LASTEXITCODE -ne 0) { throw "Failed to query public schema tables." }
$tables = @($tablesRaw | Where-Object { -not [string]::IsNullOrWhiteSpace($_) })

Write-Host "  Public tables found: $($tables.Count)"
if ($tables.Count -gt 0) {
  Write-Host "  STOPPING! Target database is NOT empty. Nothing was deleted or modified." -ForegroundColor Red
  Write-Host "  Existing tables (first 20): $(($tables | Select-Object -First 20) -join ', ')" -ForegroundColor Yellow
  Write-Host "TARGET_NOT_EMPTY_STOPPED=TRUE" -ForegroundColor Red
  exit 1
}

Write-Host "TARGET_EMPTY_CONFIRMED=TRUE" -ForegroundColor Green
