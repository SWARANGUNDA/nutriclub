# SVH 360 — Changelog

## [0.6.0] — Stage 5: P4 SaaS Monetisation & Super Admin (2026-12-11)
### Added
- PostgreSQL migration `0005_p4_saas_monetisation.sql` (`saas_plans`, `plan_entitlements`, `saas_subscriptions`, `saas_payments`, `usage_records`, `platform_announcements`).
- Payment Gateway Abstraction (`paymentGateway.ts`) using `ManualUpiGatewayAdapter` with zero-cost manual verification.
- Super Admin pages (`SuperAdminOverviewPage`, `SuperAdminClubsPage`, `SuperAdminBillingPage`, `SuperAdminPlatformPage`) displaying real database MRR/ARR, plan distribution, club onboarding/suspension, quota usage, and manual UPI verification without exposing private customer health records or club margins.
- Club Admin Dashboard SaaS subscription & quota monitoring card.
- Added P4 unit/integration test suite (`tests/unit/p4SaasMonetisation.test.ts`).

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
