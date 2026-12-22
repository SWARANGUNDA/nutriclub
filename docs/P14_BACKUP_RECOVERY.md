# SVH 360 — P14.6 Backup, Recovery & Rollback Plan

## 1. Automated Encrypted Backup & Restore Verification
- **Scripts**: `scripts/backup-db.sh` / `scripts/backup-db.ps1` and `scripts/restore-db.sh` / `scripts/restore-db.ps1`.
- **Encryption**: OpenSSL AES-256-CBC with PBKDF2 key derivation (`SVH_BACKUP_PASSPHRASE` env var — never committed to git) + SHA-256 checksum sidecar.
- **P14 Isolated Restore Test Result (Docker PostgreSQL 15)**:
  - Created encrypted dump from `0001`–`0014` + `seed.sql` (`345K` `.sql.enc`, SHA-256 `60122fd556d3b40d...`).
  - Decrypted and restored cleanly into a fresh empty database (`svh360_p14_restore`) — all tables, RLS policies, functions, and seed rows restored cleanly.
  - *(Note: `restore-db.sh` expects to be invoked from repository root so its post-restore check locates `supabase/tests/01_rls_tenant_isolation.sql`.)*

## 2. Customer Data Export (DPDP Compliance)
- Self-serve export requests handled via `CompliancePages.tsx` + `supabase/functions/export-user-data/index.ts`.
- Exports user profile, consents, customers, memberships, attendance, body reports, payments/receipts, offers, challenges, and stories strictly scoped to `auth.uid()`.

## 3. Transaction Failure Recovery
- Balance deductions (`record_attendance_and_deduct_serving`, `advance_serving_order_status`), FEFO inventory deductions (`deduct_order_inventory_fefo`), report confirmations/revisions, sales/refunds, and habit point awards execute inside atomic PostgreSQL `SECURITY DEFINER` transactions with `FOR UPDATE` row locks and idempotency checks.
- Any runtime exception rolls back the entire transaction cleanly with zero partial balance/stock drift.

## 4. Migration & Deployment Rollback Strategy
- **Migrations**: `0001`–`0014` are additive/forward-only. Before applying a new migration in production:
  1. Take an encrypted backup (`scripts/backup-db.sh`).
  2. Test the migration on a staging clone.
  3. If rollback is needed, author a compensating forward migration or restore the pre-migration encrypted backup.
- **Cloudflare Pages Deployment Rollback**: Use Cloudflare Pages' instant immutable deployment history to roll back to the previous green build within seconds (zero database mutation).

## 5. Data Retention Configuration
- Retention periods are configurable per club/category in `public.retention_policies` (`0001`). Final statutory retention timelines require legal/tax review (`docs/P14_PENDING_DECISIONS.md`).
