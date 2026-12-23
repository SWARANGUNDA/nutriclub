# SVH 360 — Changelog

## [3.1.0-v2.1-container-inventory] — V2.1 Product Investment, Container-Completion Inventory & Profit Management (2026-12-23, uncommitted)
### Added & Changed
- **Superseded Scoop/Recipe Auto-Deductions (`0018_v21_container_inventory_and_product_master.sql`)**: Preserved historical tables while replacing `deduct_order_inventory_fefo` with a safe no-op returning `0` so customer membership servings (`f1Remaining`, `afreshRemaining`) and physical product containers are strictly independent. Hardened `reverse_inventory_movement_atomic` to reject negative-stock reversals and normalized blank completion notes.
- **Central Product Master (`src/services/v21/productMasterData.ts`, `0019_v21_full_pdf_product_master.sql`)**: Extracted and imported **all 55 verified official SKUs** across 34 product families verbatim from uploaded `product specification.pdf` (260 pages) and `vritilife.pdf` (43 pages) with descriptions, key ingredients, usage/preparation instructions, allergens, precautions, FAQs, source document, page citations & `lastVerifiedOn = 2026-12-23`. Stored strictly as `TEXT`; zero invented commercial prices. Dinoshake `1279` / `1236` marked `"Chocolate / Strawberry (see pack)"` honestly (p.123 omits SKU-to-flavour pairing). Added expandable **Details** panel on the `Product Master (55 SKUs)` tab in `ContainerInventoryHubPage.tsx`.
- **Container-Completion Engine (`src/services/v21/v21InventoryService.ts`)**: Authoritative `inventory_movements` ledger (12 movement types), FEFO-suggested / FIFO-fallback batch selection, idempotency-key protection, immediate Undo/Reversal, zero negative stock, balanced reconciliation (`₹22,700 = ₹8,800 + ₹13,900` default seed), `"Estimated Operating Profit — Container Completion Basis"`, real prior-month carry-forward opening balances, completion-frequency reorder forecasting (zero scoop math), alerts, deterministic EN/TE/Tenglish BI, CSV export, and EN/TE/HI printable HTML/PDF report builder.
- **UI (`/admin/container-inventory` — `ContainerInventoryHubPage.tsx`)**: 6 tabs (`Empty Container (+1)` with EN/TE/HI labels, `Inventory & 10 Actions` with all 10 quick actions & inline movement history, multi-item `Purchases & Investment` invoice builder with optional discount %, live-wired `Business Overview (A–E)` with Recharts bar chart, `Insights, Alerts & 18 Reports` with CSV + PDF, and `Product Master`). Added superseded notice on `V2BusinessHubPage.tsx` (`Recipes & Retail` tab).
- **Tests & Docs**: Added `tests/unit/v21ContainerInventory.test.ts` (all 14 mandatory business tests `TEST 1`–`TEST 14` + seed reconciliation + PDF/BI checks), `supabase/tests/09_v21_container_inventory.sql` *(Docker offline — pending start)*, and 8 new V2.1 docs (`PRODUCT_MASTER.md`, `INVENTORY_BUSINESS_RULES.md`, `CONTAINER_COMPLETION_WORKFLOW.md`, `PRODUCT_INVESTMENT_TRACKING.md`, `FINANCIAL_CALCULATIONS.md`, `RETAIL_MANAGEMENT.md`, `MONTHLY_CARRY_FORWARD.md`, `INVENTORY_TEST_REPORT.md`).
- **Verification**: ESLint `0/0`, TypeScript `0`, Vitest **18/18 (67/67)**, Vite PWA Build **85 precached (`3759.43 KiB`)**, Playwright E2E **21/21 (`320px`–`1920px`)**, `SECRET_SCAN_CLEAN`.

## [3.0.0-v2-business-ai] — SVH 360 V2 Business Management & AI Enhancements (2026-12-23, uncommitted)
### Added & Changed
- **V2.1–V2.7 Business Model, Coaches, Dues & Rewards** (`0015`, `src/types/v2.ts`, `src/services/v2/v2BusinessService.ts`, `src/features/v2/V2BusinessHubPage.tsx`): Disabled automatic 5% membership commission for new transactions (preserving historical `commissions` records), added default `₹250` Daily Combo plan, permanent `original_referring_coach_id` lock trigger, duplicate phone detection, circular-safe `coach_hierarchy` & `associated_clubs`, instalment payment follow-ups with EN/TE/HI manual WhatsApp reminders, and milestone-based Internal Coach Reward Engine (5/10 highest-only non-stacking, `Asia/Kolkata` monthly reset, lifetime count, refund review flag).
- **V2.8–V2.12 Inventory, Recipes, Retail & Accounting** (`0016`, `src/services/v2/v2InventoryFinanceService.ts`): 11 customizable product categories, 10 default Formula 1 flavours, multi-batch cost preservation, `recipe_versions` (3 F1 + 2 Shake Mate + 1 Protein; 1 g Afresh) with missing-scoop-weight guard, separate `retail_sales` with exact batch cost & zero official comp math, asset-vs-COGS `financial_ledger` & deduplicated `business_expenses`, and private `record_attachments` (zero handwriting OCR).
- **V2.13–V2.15 Dashboards**: 4-section redesigned Owner Dashboard (`Today's Operations`, `Action Required`, `Business Performance`, `Coach & Trial Performance`) + 9 Quick Actions + Simple Daily Mode toggle; Coach Dashboard Personal/Coach Mode switch + Reward Milestone Progress Widget; eligibility-filtered Customer Promotional Carousel (hides trial offers from active monthly members).
- **V2.16–V2.22 Two-Sided AI & Privacy** (`0017`, `src/services/v2/v2AiService.ts`, `src/features/v2/V2AiChatPanel.tsx`, updated `supabase/functions/ai-gateway/index.ts`): Customer AI & Coach AI supporting Telugu, English, **Tenglish**, and Hindi; strictly ephemeral session-only chat memory (cleared on refresh/logout/account/role switch); owner-triggered-only progress report PDF generator; configurable 4-scan Food Plate Scanner limit; emergency AI pause toggle; **zero AI subscriptions/monetisation**.
- **V2.24 Multilingual**: Expanded `en`/`te`/`hi` translation catalogs with `v2.*` terminology across dashboards, plans, coach modes, rewards, AI privacy, finance, and states.
- **Tests**: Added `tests/unit/v2BusinessAndAi.test.ts` (Groups 1–7) and `supabase/tests/08_v2_business_rewards_recipes_ai.sql` *(Docker Desktop offline during this pass — SQL execution of `0015`–`0017` pending Docker start)*.

## [2.2.0-v2-complete] — P7–P13 Full V2 Local Implementation & Verification (2026-12-22)
### Added
- **P7 Inventory & Financial Intelligence** (`0010_p7_inventory_financial_intelligence.sql`, `src/types/p7.ts`, `src/services/p7/p7Service.ts`, `src/features/intelligence/InventoryFinancialsPage.tsx`): Configurable recipes, atomic idempotent FEFO deduction RPC (`deduct_order_inventory_fefo` linked to `serving_orders.inventory_deducted`), suppliers, purchase orders, wastage logs, physical stock audits, daily cash register, deterministic break-even calculator & what-if monthly P&L simulator.
- **P8 SVH Intelligence** (`src/features/intelligence/svhIntelligenceEngine.ts`, `SvhIntelligenceCard.tsx`): Deterministic EN/TE AI business assistant (explicitly refuses SQL injection / never generates unrestricted SQL), daily briefing, inactivity/renewal risk alerts, nutrition label comparison, and confirmation-gated voice command parser.
- **P9 Customer Engagement** (`0011_p9_customer_engagement.sql`, `src/types/p9.ts`, `src/services/p9/p9Service.ts`, `src/features/engagement/EngagementHubPage.tsx`): Daily water/sleep/steps/meal diary tracker with idempotent daily points RPC (`log_habit_and_award_points`), attendance streaks, badges, loyalty tiers, gift cards, XSS-safe printable certificates (no body metrics disclosed), monthly & team challenges, polls, club events & feedback.
- **P10 Communication & Marketing** (`0012_p10_communication_marketing.sql`, `src/types/p10.ts`, `src/services/p10/p10Service.ts`, `src/features/marketing/MarketingStudioPage.tsx`): Zero-cost assisted EN/TE/HI `wa.me` templates, browser notification opt-in preferences, campaign & reactivation intelligence, and approval-gated Marketing Studio drafts.
- **P11 Premium UI/UX Redesign** (`src/providers/ThemeProvider.tsx`, `src/components/shared/CommandPalette.tsx`, `src/styles/index.css`, `src/components/layout/AppShell.tsx`): Animated mesh gradient backdrop (respecting reduced-motion), Light/Dark theme toggle, Large-Text accessibility mode, `Ctrl+K` Admin Command Palette, Customer Quick Actions FAB, and **exact 3-item Customer primary navigation (`Progress | Reports | Attendance`)**.
- **P12 Commercial SaaS Expansion** (`0013_p12_commercial_saas.sql`, `src/services/p12/p12Service.ts`, `src/features/saas/CommercialSaasPage.tsx`): White-label brand theme editor, custom UPI payment QR, multi-branch rollups, integer-paise GST invoices, report templates, feature flags & bulk CSV import validator.
- **P13 Advanced Integrations** (`0014_p13_advanced_integrations.sql`, `src/services/p13/bluetoothScaleAdapter.ts`, `src/services/p13/p13Service.ts`, `src/features/integrations/IntegrationsHubPage.tsx`): Honest Web Bluetooth smart-scale adapter status, interactive SVG body map, 10-item regional Indian food reference DB, family membership groups, coach-member private direct messaging, VEDA voice & Tally CSV export adapters, and honest adapter status registry.
- **Tests**: Added unit suites `p7InventoryFinancials`, `p8SvhIntelligence`, `p9CustomerEngagement`, `p10CommunicationMarketing`, `p12CommercialSaas`, `p13AdvancedIntegrations` (**15 files, 56/56 passing**) and SQL suites `05_p7_fefo_and_recipes.sql`, `06_p9_p10_engagement_marketing.sql`, `07_p12_p13_saas_integrations.sql` (all 7 SQL suites passing on Docker PostgreSQL 15 across `0001`–`0014`).

### Fixed
- Added tenant-consistent composite FKs in `0010` and `0011`, fixed `Select` import in `MarketingStudioPage.tsx`, resolved `ThemeProvider.tsx` ESLint Fast Refresh warning, and fixed mobile (`393px`) header crowding & FAB/Toast overlap caught by Playwright E2E (**18/18 green**).

## [2.1.0-p6] — P6 Digital Wellness Passport (2026-12-22)
### Added
- Incremental migration `0009_p6_wellness_passport.sql` (`measurement_definitions`, `report_exports`, `transformation_photos`, `appointments`, `trial_conversions`, atomic `convert_trial_to_monthly` RPC with RLS).
- `src/types/p6.ts`, `src/services/p6/p6Service.ts` (CSV/TSV measurement validator, branded `en`/`te`/`hi` printable PDF report generator with `SVH-VER-*` verification codes, consent-gated WebP transformation photo vault, appointments scheduler, trial conversion).
- `src/features/passport/WellnessPassportPage.tsx` wired at `/app/passport` and `/admin/passport` + contextual link from `CustomerDashboard`.
- Tests: `tests/unit/p6WellnessPassport.test.ts` (42/42 total), `supabase/tests/04_p6_wellness_passport.sql` verified on Docker PostgreSQL 15.

## [2.0.0-p5] — V2 Docs, P4.5 Stabilization & P5 SVH SmartServe (2026-12-22)
### Added
- **V2 Documentation Suite**: `docs/V2_MASTER_PLAN.md`, `docs/V2_FEATURE_AUDIT.md`, `docs/V2_PROGRESS.md`, `docs/V2_TEST_REPORT.md`, `docs/V2_DATABASE_CHANGES.md`; updated `AGENTS.md` for V2 (`P4.5`–`P13`).
- **P4.5 Stabilization**: `.github/workflows/ci.yml` (security scan, lint, typecheck, unit tests, build, Postgres 15 RLS & OpenSSL AES-256 backup/restore), `NetworkStatusBanner.tsx`, updated `docs/DEPLOYMENT_GUIDE.md` through `0008+`, modularized `p1Service.ts` into `p1Shared`/`p1Customers`/`p1Memberships`/`p1Reports`/`p1Inventory`/`p1Financials` + thin facade.
- **P5 SVH SmartServe**: `0008_p5_smartserve.sql`, `src/types/p5.ts`, `src/schemas/p5.ts`, `src/services/p5/{p5SyntheticData,p5Service}.ts`, `DigitalWalletCard.tsx`, `SmartServePage.tsx` (Digital Wallet & Dues, live Token & Prep Queue with deferred exactly-once balance deduction, Self-Service Kiosk & Offline Sync conflict queue, Configurable Flavours), and 16-card live **Daily Admin Action Centre** in `ClubAdminDashboard.tsx`.
- **Tests**: `supabase/tests/03_p5_smartserve_and_concurrency.sql` (7/7), `tests/unit/p5SmartServe.test.ts` (5/5 → 39/39 total), and Playwright Chromium **18/18** passing across Desktop Chrome, Tablet 768×1024, and Mobile Pixel 5.

### Fixed
- Scoped `body_reports_select_scoped` and `ai_assessments_scoped` RLS policies `TO authenticated` in `0008` (preventing `anon` from triggering `permission denied for function has_active_consent`).
- Fixed `768px` tablet header overflow in `AppShell.tsx` by moving desktop pill nav breakpoint to `lg:flex`/`lg:hidden`.
- Made `p5Service.listWallets` return shallow copies so callers never hold mutable store references.

## [1.6.1] — Local PostgreSQL 15 Verification & Expanded E2E Matrix (2026-12-22)
### Added & Verified
- Added `supabase/tests/02_behavioral_rls_and_rpcs.sql` and executed all migrations `0001`–`0007`, idempotent double-seeding (`supabase/seed.sql`), `01_rls_tenant_isolation.sql`, all 10 behavioral multi-tenant RLS/consent/composite-FK/storage/RPC checks, and a `pg_dump` → `psql` restore roundtrip on local Docker PostgreSQL 15 (`postgres:15-alpine`).
- Expanded `playwright.config.ts` (`tablet` iPad Mini project) and `tests/e2e/svh360.spec.ts` (2 independent clubs, all 4 roles, MFA gates, client-side route guards, Food Plate Scanner, and accessibility landmark checks).

## [1.6.0] — Full Project Audit, SQL/Edge Hardening & Complete Supabase Wiring (2026-12-22)
### Added
- SQL migration `0007_hardening_rls_composite_fks_and_rpcs.sql`: `has_active_consent` & `has_public_story_consent` helpers (fixing withdrawn-consent historical-row leak and anonymous public story RLS read), tenant-consistent composite FKs across 15 child relationships, strict owner/admin/consented-coach private `storage.objects` read/insert/delete policies, `correct_attendance_record`, `verify_club_upi_sale`, `get_club_ai_usage_month`, hardened refunds (partial refund + cap validation), sale/report validation, and `create_club_onboarding` trial subscription & usage initialization.
- POSIX backup/restore scripts `scripts/backup-db.sh` and `scripts/restore-db.sh` matching `docs/SECURITY_AND_PRIVACY.md`.
- Expanded `supabase/seed.sql` with provisional SaaS plans, entitlements, subscriptions, usage rows, default club membership plans, approved knowledge sources, sample offer/challenge, and platform announcement.
- Expanded `supabase/tests/01_rls_tenant_isolation.sql` to verify RLS on all 52 tables, 15 helper/RPC functions, composite FKs, anon isolation, and consent check defaults.
- UI workflow completions: extracted `MfaChallengePage.tsx` (eliminating Vite chunk warning), Admin TOTP MFA enrollment UI in `AccountSettingsPage`, dynamic month-navigable Attendance Calendar & selectable 2-report Comparison Modal in `CustomerDashboard`, Coach Record Body Report modal in `CoachNetworkPage`, SaaS quota warning banner / coach reassignment / customer status / plan toggle / membership adjustments / revision history timeline / product availability toggle in `ClubManagementPage`, `businessAnalytics` entitlement gate banner in `ClubBusinessPage`, active toggles / lead notes editor / reported count & photo thumbnails in `AdminCommunityPage`, full Edit Plan & Entitlements modal / plan assignment / safe expiry / platform support ticket queue in `SuperAdminPages`, and AI assessment history persistence + display in `AiWellnessPage`.
- Expanded `tests/unit/p0p4CompletedWorkflows.test.ts` (7 test files, 34/34 tests passing).

### Changed
- Completed live Supabase PostgREST/RPC/MFA wiring across all remaining methods in `p0Service.ts`, `p1Service.ts` (35 methods including customer quota blocking), `p3Service.ts`, `p4Service.ts`, and `aiProvider.ts`.
- Hardened all three Edge Functions: `signed-storage-url` (ownership, admin, and coach health consent checks + `ALLOWED_ORIGIN`), `export-user-data` (added customers, memberships, attendance, body reports, payments/receipts, offers, challenges, stories), and `ai-gateway` (medical safety blocking, PII scrubbing, monthly `ai_usage` quota rate-limiting, `geminiRes.ok` check, output sanitizer).
- Removed unused `src/features/p0-shells/RoleHomePages.tsx` and synced `AuthProvider.setLanguage` with session state.

## [1.5.0] — Live Supabase Wiring, Transactional RPCs & Edge Functions (2026-12-11)
### Added
- SQL migration `0006_triggers_rpcs_storage_and_complete_rls.sql`: `auth.users` → `profiles` auto-creation trigger, `coach_follow_ups` table & RLS, full P1–P4 RLS insert/update coverage, private `storage.objects` tenant policies, and transactional RPCs (`confirm_body_report`, `revise_body_report`, `record_sale_and_payment`, `process_refund_reversal`, `verify_saas_upi_payment`).
- Supabase Edge Functions: `signed-storage-url` (60s signed URLs), `export-user-data` (DPDP export), and `ai-gateway` (server-side rate-limited Gemini proxy).
- Wired live Supabase PostgREST/RPC/MFA branches across `p0Service.ts`, `p1Service.ts`, `p3Service.ts`, `p4Service.ts`, `aiProvider.ts`, and `AuthProvider.tsx` while preserving local demo mode fallback.

## [1.4.0] — Cross-Device Zero-Rate-Limit Food Plate Scanner (2026-12-11)
### Added
- Built `foodVisionScanner.ts` (`scanFoodPlateOnDevice`) using lazy-loaded browser-side TensorFlow.js MobileNet (zero API keys, zero third-party rate limits, works on mobile camera, tablet, laptop, and desktop) + optional local Ollama Vision fallback.
- Expanded `INDIAN_FOOD_ITEMS` in `wellnessTools.ts` to 19 Indian meal items with approximate Energy (kcal), Protein (g), Carbohydrates (g), Fat (g), and Dietary Fibre (g) ranges, food-group coverage counts, and portion multipliers (`0.5×`–`2×`).
- Upgraded the Food Plate Analyser tab in `AiWellnessPage.tsx` with camera/photo capture (`capture="environment"`), WebP compression preview, editable confirmation checklist, sample plate scan button, and full macro range tiles.

## [1.3.0] — Complete P0–P4 UI Workflows & QR/Calendar/Revision Suite (2026-12-11)
### Added
- **P0**: Client-side WebP compression (`imageCompression.ts`), Club Admin DPDP Data Request resolution queue (`CompliancePages.tsx`), and dedicated profile menu views (`AccountSubPages.tsx`: `/account/challenges`, `/account/offers`, `/account/payments`, `/account/settings`).
- **P1**: Scannable QR Code cards (`QrCodeCard.tsx` via `qrcode`) for Customer Check-In Pass and Club Reception Desk; monthly Attendance Calendar grid + Club Admin void/correction workflow restoring servings; Body Report Revision modal with mandatory reason + WebP slip compression; Coach permission toggles, downline view, and follow-up reminders; Add Verified Product & Receive Stock Batch forms; Coach Payout recording & payout history in `ClubBusinessPage.tsx`.
- **P2**: Save OCR-confirmed body report directly to member history (`AiWellnessPage.tsx`) + SaaS AI entitlement check.
- **P3**: WebP before-and-after photo uploads gated by `before_after_photos` consent + My Stories withdrawal (`ResultStoriesPage.tsx`); Lead Coach assignment + scannable Referral QR Invitation Card (`AdminCommunityPage.tsx`).
- **P4**: Self-serve Club Onboarding form (`/onboard-club`, `ClubOnboardingPage.tsx`) and SaaS plan entitlement gating (`p4Service.getClubEntitlements`).
- Added unit/integration test suite `tests/unit/p0p4CompletedWorkflows.test.ts` (32 total tests passing).

## [1.2.0-ui] — Reference-Aligned Visual Polish & Color Palette (2026-12-11)
### Changed
- Added subtle botanical radial-gradient canvas backdrop (`index.css`).
- Upgraded `AppShell.tsx` with botanical leaf logo emblem, icon-pill navigation tabs, solid `#153F32` active tab pills, and avatar badge.
- Upgraded `PromotionalCarousel.tsx` with dark-forest-to-photo blended banner, warm gold price/offer highlights, cream-gold CTA pill (`#F7E5AE`), circular translucent controls, and centered pill dots.
- Upgraded `CustomerDashboard.tsx` to asymmetric 2-column layout with pastel color-coded metric tiles (mint, lavender, peach, sky-blue), emerald `AreaChart` + `Total Change` highlight card, circular SVG serving-balance progress ring, and `View History` / `View All` modals.
- Applied matching pastel KPI cards to `ClubAdminDashboard.tsx` and `SuperAdminPages.tsx`.

## [1.1.0-ui] — Visual Design Upgrade & Studio Photography (2026-12-11)
### Added & Improved
- Generated and bundled local studio photography in `public/images/` (`hero-wellness.jpg`, `product-formula1.jpg`, `product-afresh.jpg`, `product-protein.jpg`, `carousel-plate.jpg`).
- Upgraded `ProductsPage.tsx` with 4:3 product photo cards, category filter pills, MRP highlight cards, nutrition quick-tags, and a two-column verified detail modal.
- Upgraded `PublicPages.tsx` with a split editorial Hero, 3-step wellness journey cards, studio product preview strip, and elevated Result Stories cards.
- Upgraded `PromotionalCarousel.tsx` with split campaign imagery, warm-gold accent badges, and forest-emerald gradients.
- Upgraded `CustomerDashboard.tsx` with emerald AreaChart gradient trends, Formula 1 & Afresh serving progress bars, tabular-numeral metric cards, and polished modals.

## [1.0.0-pilot] — Stage 6: Validation & Pilot Readiness (2026-12-11)
### Added
- Route-level `React.lazy` code splitting and Vite `manualChunks` vendor optimization (`vendor-react`, `vendor-query-forms`, `vendor-charts`, `vendor-supabase`).
- Playwright configuration (`playwright.config.ts`) and E2E smoke/responsive spec (`tests/e2e/svh360.spec.ts`).
- Full P0–P4 RLS assertion coverage in `supabase/tests/01_rls_tenant_isolation.sql`.
- Verified security scan, ESLint, strict TypeScript typecheck, 27 Vitest unit/integration tests, and production PWA build.

## [0.6.0] — Stage 5: P4 SaaS Monetisation & Super Admin (2026-12-11)
### Added
- Configurable SaaS plans, entitlements, manual UPI billing verification, usage metering, payment gateway abstraction & Super Admin portal.

## [0.5.0] — Stage 4: P3 Growth & Community (2026-12-11)
### Added
- Public site, trial booking CRM, referral attribution, Amazon-style dashboard carousel, offers, challenges, consent-gated result stories & in-app notifications.

## [0.4.0] — Stage 3: P2 AI Wellness Intelligence (2026-12-11)
### Added
- Deterministic intelligence engine, Tesseract.js browser OCR + human confirmation gate, `en`/`te`/`hi` templates + Web Speech voice, Indian meal/plate tools & AI safety guardrails.

## [0.3.0] — Stage 2: P1 Core Nutrition Club Operations (2026-12-11)
### Added
- P1 club ops schema, 3-section Customer Dashboard, Coach Network, Verified Products, Club Management, Confidential Business Ledger & unit tests.

## [0.2.0] — Stage 1: P0 Foundation, Security & Compliance (2026-12-11)
### Added
- React + Vite + TS + Tailwind + i18n + PWA + P0 Supabase RLS migration + Auth/MFA/Compliance suite.

## [0.1.0] — Stage 0: Planning & Documentation (2026-12-11)
### Added
- Repository setup, `AGENTS.md`, and 16 documentation files in `docs/`.
