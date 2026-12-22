# SVH 360 — Multi-Tenant AI Nutrition & Wellness SaaS Platform

**SVH 360** digitises daily nutrition club operations for **SVH Nutrition Centre** and provides a multi-tenant SaaS platform for independent nutrition centres in India — built with a **₹0 initial infrastructure target**.

## Core Capabilities (Baseline P0–P4 + V2 P4.5–P13)
- **P0 — Foundation, Security & Compliance**: Supabase Auth, Admin MFA, RBAC (`Customer`, `Coach`, `Club Admin`, `Super Admin`), tenant isolation via PostgreSQL RLS & composite FKs, DPDP consents, audit logs, data export/deletion workflows, and AES-256 encrypted backup scripts.
- **P1 — Core Club Operations**: Modular customer/coach/membership/report/inventory/financial services (`src/services/p1/*`), atomic QR & manual attendance, body analysis revisions, verified products, batches, and integer-paise ledgers.
- **P2 — AI Wellness Intelligence**: Browser OCR (Tesseract.js) with human confirmation gate, deterministic TypeScript analytics engine, multilingual (`en`, `te`, `hi`) explanations, Web Speech voice output, and zero-rate-limit TF.js MobileNet Food Plate Scanner.
- **P3 — Growth & Community**: Public website + trial booking, Lead CRM, referrals, Amazon-style dashboard carousel, offers, challenges, moderated Result Stories, notifications, and support tickets.
- **P4 — SaaS Monetisation**: Club onboarding, configurable SaaS plans & entitlements, manual UPI billing, usage metering, and Super Admin platform console.
- **P4.5 — Production Stabilization**: GitHub Actions CI, modular `p1Service`, offline network banner, OpenSSL AES-256 encrypted backup/restore, and Playwright multi-viewport E2E suite.
- **P5 — SVH SmartServe**: Digital membership wallet & QR, freeze/resume & partial payments, smart attendance kiosk & offline sync queue, live token preparation queue with **deferred exactly-once balance deduction**, and 16-card Daily Admin Action Centre.
- **P6 — Digital Wellness Passport**: CSV/TSV import validator, configurable metrics, Day 1 vs Day 4 comparison, trial auto-conversion, consent-gated WebP photo gallery, appointments, and branded `en`/`te`/`hi` printable PDF reports with `SVH-VER-*` codes.
- **P7 & P8 — Inventory/Financial Intelligence & SVH Intelligence**: Recipes, idempotent FEFO deductions coordinated with P5, suppliers, POs, wastage, stock audits, cash register, break-even calculator, what-if simulator, and deterministic EN/TE AI business assistant (zero unrestricted SQL) with confirmation-gated voice command parsing.
- **P9 & P10 — Customer Engagement & Communication/Marketing**: Habits/water/sleep/steps/meal diary, streaks, badges, points ledger, loyalty tiers, gift cards, certificates, team challenges, polls, events, feedback, free assisted EN/TE/HI `wa.me` templates, browser notification preferences, and approval-gated Marketing Studio.
- **P11 — Premium UI/UX Redesign**: Animated mesh gradient, Light/Dark theme toggle, Large-Text accessibility mode, `Ctrl+K` Admin Command Palette, quick-action FAB, and **exact 3-item Customer primary navigation (`Progress | Reports | Attendance`)**.
- **P12 & P13 — Commercial SaaS & Advanced Integrations**: White-label themes, custom UPI payment QR, multi-branch rollups, integer-paise GST invoices, feature flags, CSV import wizard, honest Web Bluetooth smart-scale adapter, interactive SVG body map, Indian food nutrition reference DB, family groups, coach-member direct messages, and VEDA/Tally adapters.

## Documentation & Verification
- See [`docs/`](./docs/) (`V2_MASTER_PLAN.md`, `V2_FEATURE_AUDIT.md`, `V2_PROGRESS.md`, `V2_TEST_REPORT.md`, `V2_DATABASE_CHANGES.md`, `DEPLOYMENT_GUIDE.md`, `OPEN_DECISIONS.md`) and [`AGENTS.md`](./AGENTS.md).
- Database migrations: `supabase/migrations/0001_*.sql` through `0014_*.sql`; SQL verification suites: `supabase/tests/01_*.sql` through `07_*.sql`.
- Run locally: `npm install`, `npm run dev`, `npm run lint`, `npm run typecheck`, `npm test`, `npm run build`, `npm run test:e2e`.
