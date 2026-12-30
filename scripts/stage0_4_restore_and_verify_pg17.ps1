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

# 1. Verify target is strictly empty BEFORE restore
Write-Host "[Stage 0.4] 1/4 Re-confirming target public schema is empty..." -ForegroundColor Cyan
$existingTables = @((& $psql $dst "-tAc" "SELECT tablename FROM pg_tables WHERE schemaname = 'public';") | Where-Object { -not [string]::IsNullOrWhiteSpace($_) })
if ($existingTables.Count -gt 0) {
  throw "TARGET_NOT_EMPTY_STOPPED: Target already contains $($existingTables.Count) table(s). Refusing to overwrite or drop anything."
}

# 2. Restore SQL cleanly with ON_ERROR_STOP=1
Write-Host "[Stage 0.4] 2/4 Restoring verified PG17 SQL backup into target..." -ForegroundColor Cyan
& $psql $dst "-v" "ON_ERROR_STOP=1" "-f" $SqlFile
if ($LASTEXITCODE -ne 0) { throw "psql restore failed with exit code $LASTEXITCODE" }

# 3. Re-apply anon + RLS lockdown across all restored tables
Write-Host "[Stage 0.4] 3/4 Applying anon + RLS lockdown to all restored tables..." -ForegroundColor Cyan
$lockSql = Join-Path $PSScriptRoot "stage0_2_lockdown_supabase.sql"
& $psql $dst "-v" "ON_ERROR_STOP=1" "-f" $lockSql
if ($LASTEXITCODE -ne 0) { throw "Post-restore lockdown failed." }

# 4. Exact table-by-table row-count parity verification (zero PII)
Write-Host "[Stage 0.4] 4/4 Comparing exact row counts across EVERY table..." -ForegroundColor Cyan
$srcObj = Get-Content $SourceRowCountsJson -Raw | ConvertFrom-Json
$mismatches = @()
$checked = 0
$totalRows = 0
foreach ($prop in $srcObj.PSObject.Properties) {
  $tbl = $prop.Name
  $expected = [int]$prop.Value
  $actualRaw = (& $psql $dst "-tAc" "SELECT count(*) FROM public.`"$tbl`";").Trim()
  if ($LASTEXITCODE -ne 0) {
    $mismatches += "$tbl (missing on target!)"
    continue
  }
  $actual = [int]$actualRaw
  $checked += 1
  $totalRows += $actual
  if ($actual -ne $expected) {
    $mismatches += "$tbl (source=$expected vs target=$actual)"
  }
}

Write-Host "  Tables checked: $checked | Total rows verified: $totalRows | Mismatches: $($mismatches.Count)"
if ($mismatches.Count -gt 0) {
  Write-Host "  MISMATCHES FOUND: $($mismatches -join '; ')" -ForegroundColor Red
  exit 1
}

Write-Host "STAGE0_PG17_RESTORE_PARITY_VERIFIED=TRUE" -ForegroundColor Green
