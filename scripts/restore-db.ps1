<#
.SYNOPSIS
  Encrypted PostgreSQL Restoration & Verification Script for SVH 360
.DESCRIPTION
  Decrypts an AES-256 backup and restores it into a target staging/test database,
  then verifies RLS enforcement.
#>
param(
  [Parameter(Mandatory = $true)]
  [string]$EncryptedBackupPath,

  [Parameter(Mandatory = $true)]
  [string]$TargetDatabaseUrl,

  [string]$PassphraseEnvVar = "SVH_BACKUP_PASSPHRASE"
)

$ErrorActionPreference = "Stop"

if (-not (Test-Path $EncryptedBackupPath)) {
  throw "Backup file not found: $EncryptedBackupPath"
}

$passphrase = [Environment]::GetEnvironmentVariable($PassphraseEnvVar)
if ([string]::IsNullOrWhiteSpace($passphrase)) {
  throw "Environment variable '$PassphraseEnvVar' must be set."
}

$tempSql = [System.IO.Path]::GetTempFileName() + ".sql"

try {
  openssl enc -d -aes-256-cbc -pbkdf2 -in $EncryptedBackupPath -out $tempSql -pass "env:$PassphraseEnvVar"
  psql "$TargetDatabaseUrl" -v ON_ERROR_STOP=1 -f $tempSql
  psql "$TargetDatabaseUrl" -v ON_ERROR_STOP=1 -f ".\supabase\tests\01_rls_tenant_isolation.sql"
  Write-Host "Backup restored and RLS verification passed."
} finally {
  if (Test-Path $tempSql) {
    Remove-Item $tempSql -Force
  }
}
