#!/usr/bin/env bash
# Encrypted PostgreSQL Restoration & RLS Verification Script for SVH 360
set -euo pipefail

ENCRYPTED_BACKUP_PATH="${1:-}"
TARGET_DATABASE_URL="${2:-}"
PASSPHRASE_ENV_VAR="${3:-SVH_BACKUP_PASSPHRASE}"

if [[ -z "$ENCRYPTED_BACKUP_PATH" || -z "$TARGET_DATABASE_URL" ]]; then
  echo "Usage: $0 <ENCRYPTED_BACKUP_PATH> <TARGET_DATABASE_URL> [PASSPHRASE_ENV_VAR]" >&2
  exit 1
fi

if [[ ! -f "$ENCRYPTED_BACKUP_PATH" ]]; then
  echo "Backup file not found: $ENCRYPTED_BACKUP_PATH" >&2
  exit 1
fi

if [[ -z "${!PASSPHRASE_ENV_VAR:-}" ]]; then
  echo "Environment variable '$PASSPHRASE_ENV_VAR' must be set." >&2
  exit 1
fi

TEMP_SQL="$(mktemp --suffix=.sql)"
trap 'rm -f "$TEMP_SQL"' EXIT

openssl enc -d -aes-256-cbc -pbkdf2 -in "$ENCRYPTED_BACKUP_PATH" -out "$TEMP_SQL" -pass "env:${PASSPHRASE_ENV_VAR}"
psql "$TARGET_DATABASE_URL" -v ON_ERROR_STOP=1 -f "$TEMP_SQL"
psql "$TARGET_DATABASE_URL" -v ON_ERROR_STOP=1 -f "./supabase/tests/01_rls_tenant_isolation.sql"
echo "Backup restored and RLS verification passed."
