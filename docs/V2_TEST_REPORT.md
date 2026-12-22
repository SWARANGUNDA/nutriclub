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
| **P4.5 + P5** | 2026-12-22 | Pass (0/0) | Pass (0) | **39/39** (8 files) | `0001`–`0008` + `01` + `02` (10/10) + `03` (7/7) + **OpenSSL 3.5.10 AES-256 backup/restore Pass** | **18/18 Pass** (Desktop, Tablet 768×1024, Mobile Pixel 5) | Pass (57 PWA precached) | Caught & fixed `768px` header overflow, `anon` RLS `has_active_consent` error & mutable `listWallets` ref |
| **P6** | 2026-12-22 | Pass (0/0) | Pass (0) | **42/42** (9 files) | `0001`–`0009` + `04_p6_wellness_passport.sql` Pass | Inherited green | Pass (62 PWA precached) | Branded printable PDF (`en`/`te`/`hi`), CSV validator, consent-gated photo vault, appointments & trial conversion |
| **P7 + P8 + P9 + P10 + P11 + P12 + P13** | 2026-12-22 | Pass (0/0) | Pass (0) | **56/56** (15 files) | `0001`–`0014` + double-seed + ALL 7 SQL suites (`01`–`07`) Pass | **18/18 Pass** (Desktop, Tablet 768×1024, Mobile Pixel 5) | Pass (**74 PWA precached**, 3607.55 KiB) | Caught & fixed mobile `393px` header crowding (moved theme/text-scale toggles to mobile drawer below `sm:`) + Toast/FAB overlap (`bottom-20`); frontend secret scan returned 0 matches |

## Real Issues Found & Fixed During V2 Final Validation
1. **Composite FK Hardening (`0010` & `0011`)**: Added `UNIQUE (club_id, id)` + tenant-aware composite foreign keys on `recipe_ingredients`, `purchase_orders`, `poll_votes`, and `event_registrations`, plus `log_habit_and_award_points` idempotent daily award RPC.
2. **Missing `Select` export in `MarketingStudioPage.tsx`**: Replaced with styled accessible native `<select>` elements matching `FormControls.tsx`.
3. **ESLint `react-refresh/only-export-components` warning in `ThemeProvider.tsx`**: Resolved following `AuthProvider.tsx` convention.
4. **Mobile (`393px`) Header Crowding & FAB/Toast Overlap**: Moved Large Text & Dark Theme icon toggles into the mobile navigation drawer below `sm:` and shifted `ToastProvider` to `bottom-20` above the Customer Quick Actions FAB — bringing mobile E2E from 3 failures to **18/18 green** across Desktop, Tablet, and Mobile.
