<#
.SYNOPSIS
  Stage 0.3 — Strictly READ-ONLY backup of Render lyceum-db (PostgreSQL 18).
  Produces BOTH a verified PG18 custom binary archive (.dump) AND a PG17 candidate plain SQL file (.pg17.sql)
  with SHA-256 checksums, plus exact aggregate row counts per table (zero PII printed).
#>
param(
  [string]$Pg18Bin = "C:\Users\hp\tools\pgsql-18\pgsql\bin",
  [string]$BackupDir = "C:\Users\hp\lyceum-backups\stage0-render-backup"
)
$ErrorActionPreference = "Stop"

$src = $env:SOURCE_DATABASE_URL
if ([string]::IsNullOrWhiteSpace($src)) {
  throw "Set `$env:SOURCE_DATABASE_URL privately before running."
}
$pgDump    = Join-Path $Pg18Bin "pg_dump.exe"
$pgRestore = Join-Path $Pg18Bin "pg_restore.exe"
$psql      = Join-Path $Pg18Bin "psql.exe"
foreach ($t in @($pgDump, $pgRestore, $psql)) {
  if (!(Test-Path $t)) { throw "Missing PG18 utility: $t" }
}

New-Item -ItemType Directory -Force -Path $BackupDir | Out-Null
$stamp   = Get-Date -Format "yyyyMMdd-HHmmss-fff"
$dmpFile = Join-Path $BackupDir "render-lyceum-$stamp.dump"
$sqlPg17 = Join-Path $BackupDir "render-lyceum-$stamp.pg17.sql"
$cntFile = Join-Path $BackupDir "render-lyceum-$stamp.rowcounts.json"

Write-Host "[Stage 0.3] 1/4 Creating PG18 custom binary backup (READ-ONLY)..." -ForegroundColor Cyan
& $pgDump "--encoding=UTF8" "--format=custom" "--no-owner" "--no-privileges" "--file=$dmpFile" $src
if ($LASTEXITCODE -ne 0) { throw "pg_dump (custom) failed." }
$dmpHash = (Get-FileHash $dmpFile -Algorithm SHA256).Hash
"$dmpHash  $(Split-Path $dmpFile -Leaf)" | Set-Content "$dmpFile.sha256" -Encoding UTF8
$toc = & $pgRestore "--list" $dmpFile
if ($LASTEXITCODE -ne 0 -or $toc.Count -lt 3) { throw "pg_restore --list verification failed." }
Write-Host "  Custom dump verified: $((Get-Item $dmpFile).Length) bytes | $($toc.Count) TOC entries | SHA-256: $dmpHash" -ForegroundColor Green

Write-Host "[Stage 0.3] 2/4 Creating PG17 candidate plain SQL backup..." -ForegroundColor Cyan
# Extract the same snapshot without rewriting COPY rows or stripping psql protections.
& $pgRestore "--schema=public" "--no-owner" "--no-privileges" "--file=$sqlPg17" $dmpFile
if ($LASTEXITCODE -ne 0) { throw "SQL extraction failed." }
$sqlHash = (Get-FileHash $sqlPg17 -Algorithm SHA256).Hash
"$sqlHash  $(Split-Path $sqlPg17 -Leaf)" | Set-Content "$sqlPg17.sha256" -Encoding UTF8
Write-Host "  PG17 SQL ready: $((Get-Item $sqlPg17).Length) bytes | SHA-256: $sqlHash" -ForegroundColor Green

Write-Host "[Stage 0.3] 3/4 Capturing exact aggregate row counts across all public tables..." -ForegroundColor Cyan
$rawTables = & $psql -X -v ON_ERROR_STOP=1 $src "-tAc" "SELECT tablename FROM pg_tables WHERE schemaname = 'public' ORDER BY tablename;"
if ($LASTEXITCODE -ne 0) { throw "Inventory query failed." }
$tables = @($rawTables | Where-Object { -not [string]::IsNullOrWhiteSpace($_) })
if (!$tables.Count) { throw "Source has no public tables." }
$counts = [ordered]@{}
$nonEmpty = 0
foreach ($tbl in $tables) {
  if ($tbl -cnotmatch '^[a-z_][a-z0-9_]*$') { throw "Unsupported table identifier." }
  $raw = & $psql -X -v ON_ERROR_STOP=1 $src "-tAc" "SELECT count(*) FROM public.$tbl;"
  if ($LASTEXITCODE -ne 0 -or "$raw" -notmatch '^[0-9]+$') { throw "Source count failed." }
  $c = [long]$raw
  $counts[$tbl] = $c
  if ($c -gt 0) { $nonEmpty += 1 }
}
$counts | ConvertTo-Json -Depth 3 | Set-Content $cntFile -Encoding UTF8

(Get-FileHash $cntFile -Algorithm SHA256).Hash | Set-Content "$cntFile.sha256" -Encoding UTF8
Write-Host "[Stage 0.3] 4/4 Source Summary (zero PII):" -ForegroundColor Green
Write-Host "  Total public tables: $($tables.Count) | Non-empty tables: $nonEmpty"
foreach ($kv in $counts.GetEnumerator()) {
  if ($kv.Value -gt 0) { Write-Host "    $($kv.Key): $($kv.Value) rows" }
}
Write-Host "PG17_SQL_PATH=$sqlPg17"
Write-Host "ROWCOUNTS_JSON_PATH=$cntFile"
Write-Host "ARCHIVE_AND_COUNTS_CAPTURED=TRUE" -ForegroundColor Green
