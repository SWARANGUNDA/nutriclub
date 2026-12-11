# SVH 360 — Implementation Roadmap

| Stage | Scope | Key Deliverables | Exit Gate |
|---|---|---|---|
| **Stage 0** | Planning & Governance | Git repo (`nutriclub`), `AGENTS.md`, `.gitignore`, `.env.example`, all 16 `docs/*.md` files | Docs complete, pushed to `origin main` |
| **Stage 1 (P0)** | Foundation, Security & Compliance | Vite + React + TS + Tailwind + shadcn/ui + i18n (`en`/`te`/`hi`), Design System, Role Layouts, Supabase SQL schema + RLS migrations, Auth, MFA setup, Consents, Audit Logs, Data Requests, Backup scripts, Tenant isolation tests | Lint, `tsc`, Vitest unit/RLS tests, build, push |
| **Stage 2 (P1)** | Core Club Operations | Customers, Coaches & hierarchy, Configurable Memberships (Trial/Monthly), Atomic QR & Manual Attendance + Serving deductions, Body Reports + Revisions, Products & Batch Inventory, Integer-paise Sales/Payments/Receipts/Expenses/Refunds/Commissions | Lint, `tsc`, unit/integration tests, build, push |
| **Stage 3 (P2)** | AI Wellness Intelligence | Deterministic TypeScript Engine, Tesseract.js OCR + Confirmation Gate, Multilingual Templates (`en`/`te`/`hi`), Web Speech Voice, Food Plate Analyser, Meal Planner, Label Scanner, Knowledge Assistant, AI Safety Guardrails | Lint, `tsc`, AI safety & calc tests, build, push |
| **Stage 4 (P3)** | Growth & Community | Public Marketing Site, Trial Booking, Lead CRM, Referrals & QR Cards, Amazon-style Dashboard Carousel, Offers & Challenges, Moderated Result Stories, In-App Notifications, Support Tickets | Lint, `tsc`, tests, build, push |
| **Stage 5 (P4)** | SaaS Monetisation | Super Admin Portal, Club Onboarding & Approval, Configurable SaaS Plans & Entitlements, Manual UPI Billing Verification + Gateway Abstraction, Usage Metering, Real Platform Analytics | Lint, `tsc`, multi-tenant & SaaS limit tests, build, push |
| **Stage 6** | Full Validation | End-to-end Playwright suite (2 independent clubs + all 4 roles), WCAG 2.2 AA & responsive audit, free-tier quota review, backup/restore verification, deployment checklist | Zero errors, all checks green, final push |
