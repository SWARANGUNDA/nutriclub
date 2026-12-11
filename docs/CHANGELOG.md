# SVH 360 — Changelog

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
