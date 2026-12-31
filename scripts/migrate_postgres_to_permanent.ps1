# Legacy PG18 rehearsal only, on a fresh isolated PG18 target.
# For the PG17 cutover follow docs/STAGE0_CUTOVER_PLAN.md instead.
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
$preflight = "SELECT current_setting('server_version_num')::int / 10000 = 18 AND to_regnamespace('public') IS NOT NULL AND NOT EXISTS (SELECT FROM pg_class WHERE relnamespace = 'public'::regnamespace) AND NOT EXISTS (SELECT FROM pg_proc WHERE pronamespace = 'public'::regnamespace) AND NOT EXISTS (SELECT FROM pg_type WHERE typnamespace = 'public'::regnamespace);"
$empty = & $psql -X -v ON_ERROR_STOP=1 -d $dst -tAc $preflight
if ($LASTEXITCODE -ne 0 -or "$empty" -ne "t") { throw "Expected empty PG18 target. For PG17 use Stage 0." }
& $pgRestore "--no-owner" "--no-privileges" "--single-transaction" "--exit-on-error" "--dbname=$dst" $dumpFile
if ($LASTEXITCODE -ne 0) { throw "Restore failed. Do not run migrations or switch traffic." }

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
$inventory = "SELECT tablename FROM pg_tables WHERE schemaname='public' ORDER BY tablename"
$tables = @(& $psql -X -v ON_ERROR_STOP=1 -d $src -tAc $inventory)
if ($LASTEXITCODE -ne 0 -or !$tables.Count) { throw "Source inventory unavailable." }
foreach ($tbl in $tables) {
  if ($tbl -cnotmatch '^[a-z_][a-z0-9_]*$') { throw "Unsupported table identifier." }
  $query = "SELECT count(*) FROM public.$tbl"
  $before = & $psql -X -v ON_ERROR_STOP=1 -d $src -tAc $query
  if ($LASTEXITCODE -ne 0 -or "$before" -notmatch '^[0-9]+$') { throw "Source count failed." }
  $after = & $psql -X -v ON_ERROR_STOP=1 -d $dst -tAc $query
  if ($LASTEXITCODE -ne 0 -or "$after" -ne "$before") { throw "Count failed or mismatched for $tbl." }
}
Write-Host "SOURCE_TABLE_COUNTS_MATCH=TRUE"
