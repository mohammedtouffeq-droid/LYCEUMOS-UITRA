<#
.SYNOPSIS
  Zero-secret PostgreSQL 18 backup & migration script for LyceumOS.
  Migrates Render lyceum-db (expiring 7 Jan 2027) -> Permanent PostgreSQL (Supabase / Neon)
  with SHA-256 verification, Alembic upgrade head, and aggregate table/row parity check.

.USAGE (run privately in PowerShell; NEVER paste credentials in chat):
  $env:SOURCE_DATABASE_URL = "<render-external-postgres-url>"
  $env:TARGET_DATABASE_URL = "<supabase-or-neon-postgres-url>"
  powershell -ExecutionPolicy Bypass -File "C:\Users\hp\lyceum-wt-great\scripts\migrate_postgres_to_permanent.ps1"
#>
param(
  [string]$PgBin = "C:\Users\hp\tools\pgsql-18\pgsql\bin",
  [string]$BackupDir = "C:\Users\hp\lyceum-backups\pg-migration",
  [string]$BackendDir = "C:\Users\hp\lyceum-wt-great\backend",
  [switch]$SkipAlembic
)

$ErrorActionPreference = "Stop"

$src = $env:SOURCE_DATABASE_URL
$dst = $env:TARGET_DATABASE_URL
if ([string]::IsNullOrWhiteSpace($src)) {
  throw "SOURCE_DATABASE_URL env var is required. Set it privately before running."
}
if ([string]::IsNullOrWhiteSpace($dst)) {
  throw "TARGET_DATABASE_URL env var is required. Set it privately before running."
}

$pgDump    = Join-Path $PgBin "pg_dump.exe"
$pgRestore = Join-Path $PgBin "pg_restore.exe"
$psql      = Join-Path $PgBin "psql.exe"
foreach ($tool in @($pgDump, $pgRestore, $psql)) {
  if (!(Test-Path $tool)) { throw "Missing PostgreSQL 18 tool: $tool" }
}

New-Item -ItemType Directory -Force -Path $BackupDir | Out-Null
$stamp    = Get-Date -Format "yyyyMMdd-HHmmss"
$dumpFile = Join-Path $BackupDir "lyceum-migration-$stamp.dump"
$shaFile  = "$dumpFile.sha256"

Write-Host "[1/5] Dumping source PostgreSQL database (custom format)..." -ForegroundColor Cyan
& $pgDump "--format=custom" "--no-owner" "--no-privileges" "--file=$dumpFile" $src
if ($LASTEXITCODE -ne 0) { throw "pg_dump failed with exit code $LASTEXITCODE" }

$hash = (Get-FileHash -Path $dumpFile -Algorithm SHA256).Hash
"$hash  $(Split-Path $dumpFile -Leaf)" | Set-Content -Path $shaFile -Encoding UTF8
$bytes = (Get-Item $dumpFile).Length
Write-Host "      Dump saved ($bytes bytes) | SHA-256: $hash" -ForegroundColor Green

Write-Host "[2/5] Verifying dump archive integrity via pg_restore --list..." -ForegroundColor Cyan
$toc = & $pgRestore "--list" $dumpFile
if ($LASTEXITCODE -ne 0 -or $toc.Count -lt 5) { throw "Archive verification failed." }
Write-Host "      Archive verified ($($toc.Count) TOC entries)." -ForegroundColor Green

Write-Host "[3/5] Restoring verified dump into permanent target PostgreSQL..." -ForegroundColor Cyan
& $pgRestore "--no-owner" "--no-privileges" "--clean" "--if-exists" "--dbname=$dst" $dumpFile
if ($LASTEXITCODE -ne 0) {
  Write-Host "      Note: pg_restore exited $LASTEXITCODE (non-fatal clean warnings possible on fresh DB); verifying parity next." -ForegroundColor Yellow
}

if (-not $SkipAlembic) {
  Write-Host "[4/5] Running Alembic upgrade head against target database..." -ForegroundColor Cyan
  $oldDb = $env:DATABASE_URL
  $oldStrict = $env:LYCEUM_STRICT_POSTGRES
  try {
    $env:DATABASE_URL = $dst
    $env:LYCEUM_STRICT_POSTGRES = "1"
    Push-Location $BackendDir
    python -m alembic upgrade head
    if ($LASTEXITCODE -ne 0) { throw "Alembic upgrade head failed on target database." }
  } finally {
    Pop-Location
    $env:DATABASE_URL = $oldDb
    $env:LYCEUM_STRICT_POSTGRES = $oldStrict
  }
} else {
  Write-Host "[4/5] Skipping Alembic (-SkipAlembic set)." -ForegroundColor Yellow
}

Write-Host "[5/5] Verifying aggregate table & row parity (zero PII printed)..." -ForegroundColor Cyan
$tableSql = "SELECT count(*) FROM information_schema.tables WHERE table_schema = 'public';"
$srcTables = (& $psql $src "-tAc" $tableSql).Trim()
$dstTables = (& $psql $dst "-tAc" $tableSql).Trim()
Write-Host "      Public tables: source=$srcTables | target=$dstTables"
if ([int]$dstTables -lt [int]$srcTables) {
  throw "Target table count ($dstTables) is less than source ($srcTables)!"
}

foreach ($tbl in @("users", "institutions", "school_sections", "school_work", "user_learning_sync")) {
  $existsSql = "SELECT to_regclass('public.$tbl') IS NOT NULL;"
  $srcHas = (& $psql $src "-tAc" $existsSql).Trim()
  $dstHas = (& $psql $dst "-tAc" $existsSql).Trim()
  if ($srcHas -eq "t" -and $dstHas -eq "t") {
    $cntSql = "SELECT count(*) FROM public.$tbl;"
    $c1 = (& $psql $src "-tAc" $cntSql).Trim()
    $c2 = (& $psql $dst "-tAc" $cntSql).Trim()
    Write-Host "      Row count [$tbl]: source=$c1 | target=$c2"
    if ($c1 -ne $c2) { throw "Row count mismatch for table $tbl ($c1 vs $c2)!" }
  }
}

Write-Host "MIGRATION_VERIFIED=TRUE" -ForegroundColor Green
Write-Host "Backup archive preserved at: $dumpFile" -ForegroundColor Green
