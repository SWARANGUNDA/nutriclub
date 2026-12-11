# SVH 360 — Changelog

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
