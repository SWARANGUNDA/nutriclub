# SVH 360 — Authoritative Development Progress Tracker

**Repository**: `https://github.com/SWARANGUNDA/nutriclub.git`  
**Last Updated**: 2026-12-22  
**Current Stage**: Baseline P0–P4 & V2 Phases P4.5–P13 Complete & Verified Locally (See `docs/V2_PROGRESS.md` & `docs/V2_TEST_REPORT.md`)

## Stage Checklist
- [x] **Stage 0 — Planning & Documentation** (`AGENTS.md`, `.env.example`, `README.md`, 16 `docs/*.md` files)
- [x] **Stage 1 — P0: Foundation, Security & Compliance**
- [x] **Stage 2 — P1: Core Nutrition Club Operations**
- [x] **Stage 3 — P2: AI Wellness Intelligence** (includes cross-device on-device TensorFlow.js MobileNet Food Plate Scanner with zero rate limits)
- [x] **Stage 4 — P3: Growth & Community**
- [x] **Stage 5 — P4: SaaS Monetisation**
- [x] **Stage 6 — Validation, Hardening & Full Audit**
  - [x] Route-level code splitting (`React.lazy` + `Suspense`), `MfaChallengePage` extracted (zero static+dynamic import warnings), Vite `manualChunks` optimization
  - [x] SQL migrations `0001`–`0007` including `0007_hardening_rls_composite_fks_and_rpcs.sql` (consent-withdrawal & anon story RLS fixes, tenant-aware composite FKs, strict scoped storage policies, hardened RPCs, `correct_attendance_record`, `verify_club_upi_sale`, `get_club_ai_usage_month`)
  - [x] Expanded `supabase/seed.sql` (provisional SaaS plans/entitlements, default club membership plans, knowledge sources, sample offer/challenge/announcement)
  - [x] Hardened Edge Functions (`signed-storage-url`, `export-user-data`, `ai-gateway`)
  - [x] Complete live Supabase PostgREST/RPC/MFA wiring across `p0Service.ts`, `p1Service.ts` (35 methods), `p3Service.ts`, `p4Service.ts`, and `aiProvider.ts` (with synthetic demo fallback)
  - [x] Added `scripts/backup-db.sh` and `scripts/restore-db.sh` alongside `.ps1` equivalents
  - [x] Expanded `supabase/tests/01_rls_tenant_isolation.sql` (all 52 tables, 15 helper/RPC functions, composite FKs, anon isolation & consent check)
  - [x] Added & executed `supabase/tests/02_behavioral_rls_and_rpcs.sql` on local Docker PostgreSQL 15 (`0001`–`0007` migrations, idempotent double-seed, trigger, composite FK rejection, consent withdrawal revoking coach/storage/anon story access, atomic attendance/void restore, partial refund cap, Super Admin zero-health/sales access)
  - [x] Verified `pg_dump` → `psql` restore roundtrip + post-restore `01_rls_tenant_isolation.sql` on local Docker PostgreSQL 15
  - [x] Expanded `tests/e2e/svh360.spec.ts` & `playwright.config.ts` (`desktop`, `tablet`, `mobile`, 2 clubs, all 4 roles, MFA gates, route guards, accessibility landmarks)
  - [x] Security scan (`src/` verified free of `service_role`, `GEMINI_API_KEY`, private keys)
  - [x] `npm run lint` (0 errors, 0 warnings)
  - [x] `npm run typecheck` (`tsc --noEmit` 0 errors)
  - [x] `npm test` (15 test files, 56/56 tests passed; see `docs/V2_TEST_REPORT.md`)
  - [x] `npm run build` (`tsc -b && vite build`, 74 PWA precached entries)
  - [x] Local Playwright Chromium E2E (`18/18` passing across Desktop, Tablet 768×1024, Mobile Pixel 5)
  - [x] Docker PostgreSQL 15 (`0001`–`0014`, double-seed, SQL tests `01`–`07`, OpenSSL AES-256 backup/restore)
  - [ ] Live Supabase cloud migration push & Edge Function deployment (pending user's Supabase project credentials)

## External Prerequisites Before Production Launch
1. Create a free-tier Supabase project (`ap-south-1` Mumbai recommended), copy `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` into `.env.local` (and Cloudflare Pages env vars with `VITE_ENABLE_DEMO_MODE=false`).
2. Apply migrations `supabase/migrations/0001_*.sql` through `0007_*.sql`, load `supabase/seed.sql`, deploy `supabase/functions/{signed-storage-url,export-user-data,ai-gateway}`, and execute `supabase/tests/01_rls_tenant_isolation.sql` & `02_behavioral_rls_and_rpcs.sql`.
3. Install `openssl` and run `scripts/backup-db.{ps1,sh}` / `restore-db.{ps1,sh}` against a staging PostgreSQL instance (unencrypted `pg_dump` → `psql` restore already verified in local Docker PostgreSQL 15) before introducing any real customer PII/PHI.
4. Obtain professional legal/tax review for `docs/OPEN_DECISIONS.md` and the draft Privacy Notice, Terms & Conditions, and AI Disclaimers.
5. Run `npx playwright install` and `npm run test:e2e` for browser E2E verification across `desktop`, `tablet`, and `mobile`.
6. Review `npm audit --omit=dev` (2 advisories: `i18next` moderate and `zod` high, both requiring breaking major-version upgrades `i18next@27.x` and `zod@4.x` — plan as a dedicated upgrade task).
7. Note: `docs/V2_MASTER_PLAN.md`, `docs/V2_FEATURE_AUDIT.md`, and `docs/V2_PROGRESS.md` do not exist in this repository; provide them if a V2 scope beyond `plan.txt` is planned.
