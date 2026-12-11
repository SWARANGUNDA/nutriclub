<#
.SYNOPSIS
  Encrypted PostgreSQL Backup Script for SVH 360 (Zero-Cost Local/CLI)
.DESCRIPTION
  Creates a timestamped pg_dump backup and encrypts it using AES-256 via OpenSSL
  or GPG when available. Never stores unencrypted backups inside Git.
#>
param(
  [Parameter(Mandatory = $true)]
  [string]$DatabaseUrl,

  [string]$OutputDir = ".\backups",

  [string]$PassphraseEnvVar = "SVH_BACKUP_PASSPHRASE"
)

$ErrorActionPreference = "Stop"
New-Item -ItemType Directory -Force -Path $OutputDir | Out-Null

$timestamp = Get-Date -Format "yyyyMMdd_HHmmss"
$rawFile = Join-Path $OutputDir "svh360_$timestamp.sql"
$encFile = "$rawFile.enc"
$passphrase = [Environment]::GetEnvironmentVariable($PassphraseEnvVar)

if ([string]::IsNullOrWhiteSpace($passphrase)) {
  throw "Environment variable '$PassphraseEnvVar' must be set before creating an encrypted backup."
}

Write-Host "Running pg_dump to temporary file..."
pg_dump "$DatabaseUrl" --no-owner --no-acl --clean --if-exists -f $rawFile

if (Get-Command openssl -ErrorAction SilentlyContinue) {
  openssl enc -aes-256-cbc -salt -pbkdf2 -in $rawFile -out $encFile -pass "env:$PassphraseEnvVar"
  Remove-Item $rawFile -Force
  Get-FileHash $encFile -Algorithm SHA256 | Format-List
  Write-Host "Encrypted backup created: $encFile"
} else {
  Remove-Item $rawFile -Force
  throw "OpenSSL is required to encrypt backups. Plaintext backup deleted."
}
