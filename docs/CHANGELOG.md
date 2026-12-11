# SVH 360 — Changelog

## [0.5.0] — Stage 4: P3 Growth & Community (2026-12-11)
### Added
- PostgreSQL migration `0004_p3_growth_community.sql` (`offers`, `offer_redemptions`, `challenges`, `challenge_participants`, `result_stories`, `leads`, `referrals`, `notifications`).
- Public marketing pages (`PublicHomePage`, `AboutPage`, `ServicesPage`, `BookTrialPage`) connected to Lead CRM & referral code attribution.
- Amazon-style `PromotionalCarousel` on Customer/Coach Dashboard with auto-rotation, pause on interaction, swipe/keyboard navigation, reduced-motion support, and automatic filtering of expired campaigns.
- Consent-verified Result Stories with Club Admin moderation and instant consent withdrawal, plus In-App Notification bell popover.
- Added P3 unit/integration test suite (`tests/unit/p3GrowthAndCommunity.test.tsx`).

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
