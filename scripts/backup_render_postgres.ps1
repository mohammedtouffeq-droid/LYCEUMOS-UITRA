<#
.SYNOPSIS
  Private local backup & isolated restore verification for Render PostgreSQL 18 (lyceum-db).
  NEVER paste credentials into chat or commit dumps to Git.
  Render lyceum-db expires 7 January 2027 at 21:06 IST.

.EXAMPLE
  $env:RENDER_DATABASE_URL = "postgresql://user:pass@host/dbname?sslmode=require"
  .\scripts\backup_render_postgres.ps1
#>
param(
  [string]$PgBinDir = "C:\Users\hp\tools\pgsql-18\pgsql\bin",
  [string]$BackupRoot = "C:\Users\hp\lyceum-backups\postgres-recovery"
)

$ErrorActionPreference = "Stop"

if (-not $env:RENDER_DATABASE_URL) {
  Write-Error "Set `$env:RENDER_DATABASE_URL privately in your local PowerShell session first. Never commit or paste credentials."
  exit 1
}

$pgDump = Join-Path $PgBinDir "pg_dump.exe"
$pgRestore = Join-Path $PgBinDir "pg_restore.exe"
if (-not (Test-Path $pgDump)) {
  Write-Error "PostgreSQL 18 pg_dump.exe not found at $pgDump"
  exit 1
}

$stamp = Get-Date -Format "yyyyMMdd-HHmmss"
$outDir = Join-Path $BackupRoot "render-lyceum-db-$stamp"
New-Item -ItemType Directory -Force -Path $outDir | Out-Null

$dumpFile = Join-Path $outDir "lyceum-db-$stamp.dump"
Write-Host "Running PostgreSQL 18 custom-format backup to $dumpFile ..."
& $pgDump "--format=custom" "--no-owner" "--no-acl" "--file=$dumpFile" $env:RENDER_DATABASE_URL
if ($LASTEXITCODE -ne 0) { throw "Backup failed. Do not use partial output." }

$hash = (Get-FileHash -Algorithm SHA256 -Path $dumpFile).Hash
$tocFile = Join-Path $outDir "lyceum-db-$stamp.toc.txt"
$toc = & $pgRestore "--list" $dumpFile
if ($LASTEXITCODE -ne 0 -or $toc.Count -lt 3) { throw "Backup archive inventory failed." }
$toc | Out-File -FilePath $tocFile -Encoding utf8

Write-Host "Archive inventory checked. Restore rehearsal still required."
Write-Host "  Dump File : $dumpFile"
Write-Host "  SHA-256   : $hash"
Write-Host "  TOC File  : $tocFile"
Write-Host "Keep this directory private outside Git repositories."
