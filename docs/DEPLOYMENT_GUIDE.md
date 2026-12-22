# SVH 360 — Deployment Guide (₹0 Free-Tier Stack)

## 1. Prerequisites
1. **GitHub Repository**: `https://github.com/SWARANGUNDA/nutriclub.git` (private recommended before onboarding real data).
2. **Supabase Free Project**: Create a free-tier project in Supabase (`ap-south-1` Mumbai recommended for India latency).
3. **Cloudflare Pages Free Account**: Connect the GitHub repo for automatic builds (`npm run build`, output directory `dist`).

## 2. Supabase Database & Edge Function Setup
1. Create a new Supabase project and record:
   - `Project URL` → `VITE_SUPABASE_URL`
   - `anon public key` → `VITE_SUPABASE_ANON_KEY`
2. **Never** put `service_role`, DB passwords, or `GEMINI_API_KEY` in frontend env vars or git.
3. Apply SQL migrations in `supabase/migrations/` **strictly in numeric order** (`supabase db push` or SQL Editor):
   - Baseline P0–P4:
     - `0001_p0_foundation_multi_tenancy_compliance.sql`
     - `0002_p1_core_club_operations.sql`
     - `0003_p2_ai_wellness.sql`
     - `0004_p3_growth_community.sql`
     - `0005_p4_saas_monetisation.sql`
     - `0006_triggers_rpcs_storage_and_complete_rls.sql`
     - `0007_hardening_rls_composite_fks_and_rpcs.sql`
   - V2 Incremental Migrations:
     - `0008_p5_smartserve.sql` (Digital Wallet, Smart Attendance, Token & Preparation Queue, Action Centre)
     - `0009_p6_wellness_passport.sql` (Measurement Definitions, PDF Exports, Consent-Gated Photo Vault, Appointments, Trial Conversion)
     - `0010_p7_inventory_financial_intelligence.sql` (Recipes, FEFO Deductions, Suppliers, POs, Wastage, Stock Audits, Cash Registers)
     - `0011_p9_customer_engagement.sql` (Habits, Points Ledger, Gift Cards, Polls, Events, Feedback)
     - `0012_p10_communication_marketing.sql` (WhatsApp Templates, Notification Preferences, Marketing Drafts)
     - `0013_p12_commercial_saas.sql` (White-Label Themes, Multi-Branches, SaaS Invoices, Feature Flags, Report Templates)
     - `0014_p13_advanced_integrations.sql` (Family Groups, Direct Messages, Indian Food Reference DB, Integration Adapter Registry)
     - See `docs/V2_DATABASE_CHANGES.md` for full ledger and SQL verification suites (`supabase/tests/01`–`07`).
4. Deploy Edge Functions (`supabase functions deploy`):
   - `signed-storage-url` (set optional `ALLOWED_ORIGIN` secret to your Cloudflare Pages origin)
   - `export-user-data`
   - `ai-gateway` (optional — leave `GEMINI_API_KEY` unset for zero-cost deterministic/local-only mode)
5. Confirm private storage buckets (`body-reports`, `payment-proofs`, `story-media`) are **not public** and enforce `{club_id}/{owner_user_id}/{file}`.
6. Configure Supabase Auth: enable Email/Password, set Site URL & Redirect URLs to your Cloudflare Pages domain, and require TOTP MFA enrollment for all `club_admin` and `super_admin` accounts.
7. Seed `supabase/seed.sql` **only** in development/staging environments — never seed synthetic demo records into production.

## 3. Cloudflare Pages Deployment & Mode Separation
1. Build command: `npm run build`
2. Build output directory: `dist`
3. Production Environment Variables:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
   - `VITE_APP_ENV=production`
   - `VITE_ENABLE_DEMO_MODE=false` (CRITICAL: disables demo role switcher & synthetic local login)
4. Verify SPA fallback (`public/_redirects`) and security headers (`public/_headers`).

## 4. Backup, Restore & CI
- Automated CI (`.github/workflows/ci.yml`) runs security scan, ESLint, strict `tsc`, Vitest unit tests, production build, full PostgreSQL 15 migration/seed/RLS/behavioral tests, and AES-256 encrypted backup/restore roundtrip on every push/PR to `main`.
- Manual encrypted backups: use `scripts/backup-db.ps1` / `scripts/backup-db.sh` and verify with `scripts/restore-db.ps1` / `scripts/restore-db.sh` (`SVH_BACKUP_PASSPHRASE` env var + `openssl` + `pg_dump`/`psql`).

## 5. Pre-Production Checklist
- [ ] All CI checks green (`lint`, `typecheck`, `test`, `build`, Postgres RLS tests, encrypted backup/restore).
- [ ] `npx playwright install chromium` and `npm run test:e2e` verified on desktop, tablet, and mobile.
- [ ] `VITE_ENABLE_DEMO_MODE=false` confirmed in production build environment.
- [ ] Draft Privacy Notice, Terms & Conditions, AI Disclaimers, and `docs/OPEN_DECISIONS.md` reviewed by qualified counsel.
