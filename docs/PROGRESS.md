# SVH 360 — Authoritative Development Progress Tracker

**Repository**: `https://github.com/SWARANGUNDA/nutriclub.git`  
**Last Updated**: 2026-12-22  
**Current Stage**: Stage 6 Complete — Full P0–P4 Hardening, Supabase Wiring & UI Audit Done Locally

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
  - [x] Security scan (`src/` verified free of `service_role`, `GEMINI_API_KEY`, private keys)
  - [x] `npm run lint` (0 errors, 0 warnings)
  - [x] `npm run typecheck` (`tsc --noEmit` 0 errors)
  - [x] `npm test` (7 test files, 34/34 tests passed)
  - [x] `npm run build` (`tsc -b && vite build` + PWA `NetworkOnly` exclusions)
  - [ ] Live Playwright browser execution (blocked locally: `npx playwright install` browser binary not downloaded)
  - [ ] Live Supabase migration push, Edge Function deployment, & `scripts/restore-db.{ps1,sh}` execution (pending user's Supabase project credentials & PostgreSQL CLI)

## External Prerequisites Before Production Launch
1. Create a free-tier Supabase project (`ap-south-1` Mumbai recommended), copy `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` into `.env.local` (and Cloudflare Pages env vars with `VITE_ENABLE_DEMO_MODE=false`).
2. Apply migrations `supabase/migrations/0001_*.sql` through `0007_*.sql`, load `supabase/seed.sql`, deploy `supabase/functions/{signed-storage-url,export-user-data,ai-gateway}`, and execute `supabase/tests/01_rls_tenant_isolation.sql`.
3. Test `scripts/backup-db.{ps1,sh}` and `scripts/restore-db.{ps1,sh}` against a staging PostgreSQL instance before introducing any real customer PII/PHI.
4. Obtain professional legal/tax review for `docs/OPEN_DECISIONS.md` and the draft Privacy Notice, Terms & Conditions, and AI Disclaimers.
5. Run `npx playwright install` and `npm run test:e2e` for browser E2E verification.
6. Review `npm audit --omit=dev` (2 advisories: `i18next` moderate and `zod` high, both requiring breaking major-version upgrades `i18next@27.x` and `zod@4.x` — plan as a dedicated upgrade task).
