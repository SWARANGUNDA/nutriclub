# SVH 360 — Multi-Tenant AI Nutrition & Wellness SaaS Platform

**SVH 360** digitises daily nutrition club operations for **SVH Nutrition Centre** and provides a multi-tenant SaaS platform for independent nutrition centres in India — built with a **₹0 initial infrastructure target**.

## Core Capabilities (Phases P0–P4)
- **P0 — Foundation, Security & Compliance**: Supabase Auth, Admin MFA support, RBAC (`Customer`, `Coach`, `Club Admin`, `Super Admin`), strict tenant isolation via PostgreSQL RLS, digital versioned consents, audit logs, data export/deletion workflows, and encrypted backup scripts.
- **P1 — Core Club Operations**: Customer & coach management, configurable trial/monthly memberships, atomic QR & manual attendance + serving deductions, body analysis reports with revision history, verified product catalogue, batch/expiry inventory, and confidential integer-paise financial & commission ledgers.
- **P2 — AI Wellness Intelligence**: Browser-based OCR (Tesseract.js) with mandatory human confirmation, deterministic TypeScript analytics engine, multilingual (`en`, `te`, `hi`) explanation templates, optional Web Speech voice output, food plate & nutrition label tools, and strict AI medical safety guardrails.
- **P3 — Growth & Community**: Public marketing website + trial booking, Lead CRM, referral links/QR codes, Amazon-style dashboard promotional carousel for offers & challenges, moderated Result Stories, in-app notifications, and support tickets.
- **P4 — SaaS Monetisation**: Independent club onboarding, configurable SaaS plans & entitlements, manual UPI payment verification, usage metering, and Super Admin platform analytics.

## Documentation & Verification
- See [`docs/`](./docs/) and [`AGENTS.md`](./AGENTS.md) for architecture, database migrations (`0001`–`0007`), Edge Functions (`supabase/functions/`), security rules, open business decisions (`docs/OPEN_DECISIONS.md`), and progress tracking (`docs/PROGRESS.md`).
- Run locally: `npm install`, `npm run dev`, `npm run lint`, `npm run typecheck`, `npm test`, `npm run build`.
