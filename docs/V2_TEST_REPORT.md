# SVH 360 — V2 Test Report

**Baseline Verified at `1c70e33`**:
- `npm run lint`: 0 errors, 0 warnings.
- `npm run typecheck`: 0 errors.
- `npm test`: 7 test files, 34/34 tests passed.
- `npm run build`: Passed cleanly (48 PWA precached entries).
- Local Docker PostgreSQL 15 (`postgres:15-alpine`): Migrations `0001`–`0007`, double-run `seed.sql` (idempotent), `01_rls_tenant_isolation.sql`, `02_behavioral_rls_and_rpcs.sql` (10/10 assertions), and unencrypted `pg_dump` → `psql` restore roundtrip PASSED.

## V2 Verification Log
| Phase | Date | Lint | Typecheck | Unit Tests | SQL / Postgres 15 | Playwright E2E | Build | Notes |
|---|---|---|---|---|---|---|---|---|
| Baseline (`1c70e33`) | 2026-12-22 | Pass | Pass | 34/34 | `0001`–`0007` + 10/10 Pass | Pending binary | Pass | Starting point for V2 |
| **P4.5 + P5** | 2026-12-22 | Pass (0/0) | Pass (0) | **39/39** (8 files) | `0001`–`0008` + `01` + `02` (10/10) + `03` (7/7) + **OpenSSL 3.5.10 AES-256 backup/restore Pass** | **18/18 Pass** (Desktop, Tablet 768×1024, Mobile Pixel 5) | Pass (57 PWA precached) | Caught & fixed real `768px` header overflow + `anon` RLS `has_active_consent` permission error + `listWallets` mutable reference |
| **P6** | 2026-12-22 | Pass (0/0) | Pass (0) | **42/42** (9 files) | `0001`–`0009` + `04_p6_wellness_passport.sql` Pass | Inherited green | Pass (62 PWA precached) | Branded printable PDF (`en`/`te`/`hi`) with `SVH-VER-*` codes, CSV import validator, consent-gated photo vault, appointments & trial conversion |
