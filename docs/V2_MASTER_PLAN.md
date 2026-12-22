# SVH 360 — V2 Master Plan (`P4.5` – `P13`)

**Status**: Authorized V2 Development Specification (started 2026-12-22 from baseline commit `1c70e33`)  
**Repository**: `https://github.com/SWARANGUNDA/nutriclub.git` (`main`)  
**Permanent Companion Docs**: `AGENTS.md`, `docs/V2_FEATURE_AUDIT.md`, `docs/V2_PROGRESS.md`, `docs/V2_TEST_REPORT.md`, `docs/V2_DATABASE_CHANGES.md`

---

## 0. Mandatory Business Configuration & Non-Negotiable Principles
- **Default Trial Plan** (DB-configurable, never hardcoded): **₹1,000** (`100000` paise), **4 days**, Day 1 & Day 4 body analysis.
- **Default Monthly Plan** (DB-configurable, never hardcoded): **₹6,500** (`650000` paise), **30 shakes**, **30 Afresh**, weekly body analysis.
- **Currency**: INR — integer `paise` (`BIGINT`) or exact `NUMERIC` only.
- **Timezone**: `Asia/Kolkata` (`IST`, UTC+05:30).
- **Languages**: English (`en`), Telugu (`te`), Hindi (`hi`).
- **Initial Infrastructure Budget**: **₹0** (free tiers, open-source libraries, local deterministic analytics, browser-side processing, optional local Ollama).
- **Migration Discipline**: Existing migrations `0001`–`0007` are immutable. Every V2 schema change is incremental starting from `0008_*.sql`.
- **Multi-Tenancy & Privacy**: Every tenant-owned table includes `club_id`, composite FKs, RLS policies, and zero PHI in unencrypted `localStorage`, service worker caches, or logs. Super Admin has zero unrestricted access to customer health records or club margins.
- **AI Safety**: Deterministic TypeScript/SQL math only; no medical diagnosis, prescription changes, cure claims, or guaranteed weight loss; human confirmation before OCR/voice commits.

---

## P4.5 — Complete Production Stabilization
- **Technical Tasks**:
  1. Install Playwright Chromium (`npx playwright install chromium`) and run `npm run test:e2e`; fix any failing assertions.
  2. Verify desktop (`1280px`), tablet (`768px` iPad Mini), and mobile (`375px`/`Pixel 5`) layouts without horizontal overflow.
  3. Run complete Vitest suite, ESLint, `tsc --noEmit`, and production PWA build.
  4. Verify encrypted backup/restore in isolated Docker environment using OpenSSL AES-256-CBC + PostgreSQL 15.
  5. Audit dependencies (`npm audit --omit=dev`); apply safe non-breaking fixes only (never `npm audit fix --force`).
  6. Add GitHub Actions CI (`.github/workflows/ci.yml`): lint, typecheck, unit tests, build, PostgreSQL 15 migration/seed/RLS/behavioral verification.
  7. Verify loading, error, offline (live network-status indicator), and empty states.
  8. Safely split large service files (`src/services/p1/p1Service.ts`) into modular domain files re-exported through a backward-compatible `p1Service` facade.
  9. Verify strict demo vs production mode separation (`isDemoModeEnabled()`, banner, build safety).
  10. Update `docs/DEPLOYMENT_GUIDE.md` through migration `0007` and subsequent V2 migrations.
- **Dependencies**: Baseline `1c70e33`, Docker `postgres:15-alpine`, Playwright.
- **Acceptance Criteria**: CI workflow committed, E2E executed (or blocker logged honestly), `p1Service` modularized with zero broken imports, offline banner active, encrypted backup/restore verified locally, deployment guide current.

---

## P5 — SVH SmartServe (Intelligent Serving Management)
### 5.1 Digital Membership Wallet
- Unique membership code & QR (`membership_qr_code`), digital card UI, independent `f1_remaining` & `afresh_remaining` balances, full membership history, renewal, freeze/resume (extends validity by frozen days), configurable carry-forward, partial payments & outstanding dues ledger (`membership_payments`), authorized serving adjustments, complete serving transaction history.
### 5.2 Smart Attendance
- QR & manual check-in, self-service Kiosk mode, `morning` / `evening` sessions, duplicate prevention per club/customer/date/session, guest attendance, takeaway orders, offline sync queue with conflict resolution (`synced` / `pending_sync` / `conflict`), correction/void history.
### 5.3 Digital Token & Preparation System
- Workflow: `Check-in → Membership verification → Serving selection → Flavour selection → Token generation → Preparation queue → Ready → Served → Balance deduction → Inventory deduction → Dashboard update`.
- Statuses: `WAITING`, `PREPARING`, `READY`, `SERVED`, `CANCELLED`.
- Features: Live preparation queue screen, token display, customer flavour preferences, configurable club Shake & Afresh flavours (`club_flavours`), special instructions, pre-arrival ordering, cancellation with reason, daily serving summary.
- **Backward-Compatible Transition (CRITICAL)**: Keep legacy `record_attendance_and_deduct_serving` working for historical/direct check-ins (`deduction_mode = 'legacy_immediate'`). New SmartServe flow uses `create_smartserve_order` (`deduction_mode = 'deferred_token'`) which **does NOT deduct balances prematurely**. Balance and recipe-inventory deductions occur **exactly once** inside `advance_serving_order_status(..., 'SERVED')` protected by row lock (`FOR UPDATE`), `idempotency_key`, and boolean guards (`balance_deducted`, `inventory_deducted`).
### 5.4 Daily Admin Action Centre
- 16 live KPI cards backed by `get_admin_action_centre(p_club_id)` RPC — each card navigates directly to its functional screen/tab:
  1. Today's attendance
  2. Pending attendance
  3. Active memberships
  4. Trial customers
  5. Trials ending today
  6. Renewals due
  7. Body analyses due
  8. Pending payments
  9. Pending preparation orders
  10. Low-stock products
  11. Expiring products
  12. Inactive customers
  13. Follow-ups due
  14. Today's collections
  15. Today's expenses
  16. Ready / awaiting pickup tokens (plus pending dues quick jump)
- **Migration**: `supabase/migrations/0008_p5_smartserve.sql`.
- **Tests**: `tests/unit/p5SmartServe.test.ts` + `supabase/tests/03_p5_smartserve_and_concurrency.sql`.

---

## P6 — Digital Wellness Passport
- **Features**: Advanced body analysis, OCR extraction (existing + enhanced), CSV & Excel (`xlsx`) import with validation preview, configurable measurement parameters per club, weekly/monthly comparisons, interactive progress graphs, Day 1 vs Day 4 trial comparison, automatic trial-to-monthly conversion workflow, private consent-gated transformation photo gallery, personal wellness timeline, branded PDF reports (English & Telugu with verification reference codes), appointment booking, coach consultations, reminders, rescheduling & cancellation.
- **Migration**: `supabase/migrations/0009_p6_wellness_passport.sql` (`measurement_definitions`, `report_exports`, `transformation_photos`, `appointments`, `trial_conversions`).
- **UI**: Digital Wellness Passport view, CSV/XLSX importer, Printable/PDF English & Telugu report generator (`jspdf` / print stylesheet — zero paid APIs), Appointments scheduler.
- **Tests**: `tests/unit/p6WellnessPassport.test.ts` + SQL RLS checks.

---

## P7 — Inventory & Financial Intelligence
- **Features**: Configurable product recipes (`product_recipes`, `recipe_ingredients`), ingredient-level consumption tied to P5 `serving_orders.inventory_deducted = false` guard (zero duplicate deductions!), barcode scanning (`BarcodeDetector` + manual SKU fallback), batch management & expiry-first FEFO consumption, suppliers, purchase orders, wastage tracking, physical stock verification & discrepancies, stock forecasting & reorder recommendations, daily cash register, UPI reconciliation, pending dues dashboard, expenses, digital receipts, daily closing reports, Profit & Loss, cost per shake/Afresh, customer profitability, break-even calculator, business what-if simulator.
- **Migration**: `supabase/migrations/0010_p7_inventory_financial_intelligence.sql`.
- **Tests**: `tests/unit/p7InventoryFinancials.test.ts` + SQL atomic FEFO/recipe deduction tests.

---

## P8 — SVH Intelligence
- **Features**: Deterministic AI business assistant with English & Telugu natural-language query routing (NO unrestricted SQL generation!), intelligent daily briefing, customer inactivity detection, retention analytics, renewal risk indicators, follow-up prioritization, trial conversion analytics, weekly wellness summaries, measurement trend explanations, nutrition label comparison, food diary assistance, voice-based data entry (Web Speech API) with mandatory human confirmation before any mutation, Telugu voice output.
- **Constraints**: Zero paid AI APIs required; strict tenant/permission scoping; no medical diagnosis or guaranteed results.

---

## P9 — Customer Engagement
- **Features**: Habit tracker, water tracker, sleep tracker, activity tracker, meal diary, personal goals, attendance streaks, achievement badges, wellness points, reward wallet, loyalty levels, referral rewards (non-recruitment, genuine activity/trial), birthday rewards, digital certificates, gift cards, monthly & team challenges, community polls, event registration, customer feedback.
- **Migration**: `supabase/migrations/0011_p9_customer_engagement.sql`.
- **Privacy**: Reward consistency & participation; body measurements remain strictly private.

---

## P10 — Communication & Marketing
- **Features**: Free assisted WhatsApp messaging (`wa.me` deep links with editable English & Telugu templates — zero paid BSP APIs), in-app notifications, configurable Web Notifications API + user preferences, lead pipeline, follow-up calendar, trial conversion tracking, customer reactivation list, referral & campaign analytics, Marketing Studio (Instagram post drafts, WhatsApp status templates, festival greetings, promotional banners, awareness content, Reel scripts).
- **Guardrail**: Mandatory manual approval before sending/publishing; default branding `SVH Nutrition Centre`.
- **Migration**: `supabase/migrations/0012_p10_communication_marketing.sql`.

---

## P11 — Premium UI/UX Redesign
- **Features**: Animated mesh gradient backdrop, subtle botanical floating accents, premium glass/emerald Digital Membership Card, interactive progress rings, Recharts visualizations, animated KPI counters, smooth transitions (`reducedMotion="user"`), skeletons, **Dark & Light theme toggle**, mobile-first layouts, full Telugu interface toggle, **Large-text accessibility mode**, installable PWA, **Admin Command Palette** (`Ctrl+K` / `Cmd+K`), Amazon-style promotional carousel.
- **V2 Customer Primary Navigation (EXACTLY 3 PRIMARY ITEMS)**:
  1. `Progress`
  2. `Reports`
  3. `Attendance`
  All secondary customer features (AI Wellness, Products, Result Stories, Wallet, Habits, Challenges, Offers, Payments, Settings, Support) are accessed through contextual cards, modals, floating action button, and profile dropdown.

---

## P12 — Commercial SaaS Expansion
- **Features**: White-label club branding & custom themes (`club_themes`), custom membership plans & report templates, multi-branch management (`club_branches`) with branch-specific inventory, centralized multi-branch analytics, guided Club Onboarding Wizard, subscription entitlements, usage limits, GST-ready configurable subscription invoices, custom club UPI payment QR, CSV/XLSX data import wizard, platform monitoring, feature flags (`feature_flags`), club-specific config.
- **Migration**: `supabase/migrations/0013_p12_commercial_saas.sql`.

---

## P13 — Advanced Integrations
- **Features**: Web Bluetooth smart-scale adapter interface (`WebBluetoothScaleAdapter` with graceful fallback for unsupported browsers), interactive SVG body composition visualizer, expanded Indian food nutrition database (ICMR-NIN style reference ranges), on-device food image recognition (existing MobileNetV2 + improved keyword mapping), family membership grouping, coach-to-customer private messaging (`direct_messages`), VEDA voice assistant command adapter interface, accounting CSV/Tally-compatible export adapter, authorized webhook/API integration registry.
- **Honesty Rule**: Hardware/external integrations requiring physical scales or partner API credentials are clearly labeled as adapter-ready / external dependency pending — never misrepresented as tested live hardware.
