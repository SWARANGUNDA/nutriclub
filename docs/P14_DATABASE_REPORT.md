# SVH 360 — P14.3 Database & Access Control Validation Report

**Environment**: Isolated Docker PostgreSQL 15 (`postgres:15-alpine`) with Supabase-compatible `auth`/`storage` stubs and synthetic records only.

## 1. Schema & Migration Coverage
- Migrations applied sequentially cleanly with `ON_ERROR_STOP=1`: `0001` through `0014`.
- Seed idempotency: `supabase/seed.sql` executed **twice consecutively** with zero errors or duplicate rows.
- **Total public tables**: **91**
- **Tables with Row Level Security (`rowsecurity = true`)**: **91 / 91 (100%)**
- Incremental immutability: `0001`–`0007` untouched; all V2 tables added in `0008`–`0014`.

## 2. Automated SQL Test Results (`supabase/tests/01`–`07`)
| Suite | Coverage | Result |
|---|---|---|
| `01_rls_tenant_isolation.sql` | RLS enabled check, helper functions, composite FKs, anon isolation | **PASS** |
| `02_behavioral_rls_and_rpcs.sql` | `handle_new_user` trigger, composite FK rejection, BMI/revisions, UPI verify/commission/refund cap, atomic attendance/void restore, Coach/Club B/Super Admin/Anon RLS & storage isolation, consent withdrawal revocation (10 assertions) | **PASS (10/10)** |
| `03_p5_smartserve_and_concurrency.sql` | Wallet freeze/resume, partial payments, deferred serving deduction on `SERVED`, idempotency replay, anon `body_reports` scoping, Action Centre RPC (7 assertions) | **PASS (7/7)** |
| `04_p6_wellness_passport.sql` | `convert_trial_to_monthly` RPC & P6 RLS isolation | **PASS** |
| `05_p7_fefo_and_recipes.sql` | Expiry-first (FEFO) batch deduction & idempotent replay (0 duplicate deductions) | **PASS** |
| `06_p9_p10_engagement_marketing.sql` | `log_habit_and_award_points` daily idempotency & marketing draft RLS blocking customers | **PASS** |
| `07_p12_p13_saas_integrations.sql` | White-label theme admin write, seeded Indian food DB read, private DM isolation from third-party club members | **PASS** |

## 3. Access Control & Security Verification
- **Privileged Credentials**: Zero `service_role`, DB passwords, or `GEMINI_API_KEY` references inside `src/`.
- **Production Demo-Mode Isolation**: Verified via `p14ProductionAndWorkflows.test.ts` — setting `VITE_APP_ENV=production` forces `isDemoModeEnabled() === false` and throws `BackendNotConfiguredError` on `assertDemoAllowed()`. `App.tsx` blocks app mount and displays `"Production Backend Not Configured"` when built without Supabase credentials.
- **Session Expiration & Remote Sign-Out**: Fixed in P14 via `supabase.auth.onAuthStateChange` inside `AuthProvider.tsx`.
- **Storage Access Policies**: Private buckets enforce `{club_id}/{owner_user_id}/{file}` prefix ownership, Club Admin club match, and Coach `has_active_consent`.

## 4. Known Database Notes (Honest Disclosure)
- **Branch-level RLS isolation (`club_branches`)**: Branches currently carry summary metrics (`active_members_count`, `inventory_units_count`) scoped to `club_id`. Full per-branch transactional isolation (branch-scoped sales/batches/attendance) requires adding `branch_id` FKs if a single tenant runs separate legal/staff permissions per branch (logged in `P14_PENDING_DECISIONS.md`).
- **Live Supabase Auth / JWT / PostgREST**: Verified against Postgres 15 stubs locally; final live verification against hosted Supabase (`auth.mfa`, real JWT claims, Storage signed URLs) remains an external dependency pending cloud credentials.
