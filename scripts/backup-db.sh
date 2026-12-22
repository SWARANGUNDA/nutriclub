#!/usr/bin/env bash
# Encrypted PostgreSQL Backup Script for SVH 360 (Zero-Cost Local/CLI)
set -euo pipefail

DATABASE_URL="${1:-}"
OUTPUT_DIR="${2:-./backups}"
PASSPHRASE_ENV_VAR="${3:-SVH_BACKUP_PASSPHRASE}"

if [[ -z "$DATABASE_URL" ]]; then
  echo "Usage: $0 <DATABASE_URL> [OUTPUT_DIR] [PASSPHRASE_ENV_VAR]" >&2
  exit 1
fi

if [[ -z "${!PASSPHRASE_ENV_VAR:-}" ]]; then
  echo "Environment variable '$PASSPHRASE_ENV_VAR' must be set before creating an encrypted backup." >&2
  exit 1
fi

mkdir -p "$OUTPUT_DIR"
TIMESTAMP="$(date +%Y%m%d_%H%M%S)"
RAW_FILE="$OUTPUT_DIR/svh360_${TIMESTAMP}.sql"
ENC_FILE="${RAW_FILE}.enc"

trap 'rm -f "$RAW_FILE"' EXIT

pg_dump "$DATABASE_URL" --no-owner --no-acl --clean --if-exists -f "$RAW_FILE"

if ! command -v openssl >/dev/null 2>&1; then
  echo "OpenSSL is required to encrypt backups. Plaintext backup deleted." >&2
  exit 1
fi

openssl enc -aes-256-cbc -salt -pbkdf2 -in "$RAW_FILE" -out "$ENC_FILE" -pass "env:${PASSPHRASE_ENV_VAR}"
rm -f "$RAW_FILE"

sha256sum "$ENC_FILE"
echo "Encrypted backup created: $ENC_FILE"
