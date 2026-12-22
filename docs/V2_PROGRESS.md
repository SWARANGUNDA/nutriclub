# SVH 360 — V2 Development Progress Tracker

**Started**: 2026-12-22 (from verified baseline `1c70e33`)  
**Current Phase**: **All V2 Local Phases (`P4.5`–`P13`) Complete** — External cloud/legal/hardware items kept separate below.  
**Overall Policy**: Sequential execution, incremental migrations from `0008_*.sql` through `0014_*.sql`, zero fake functionality, local Postgres 15 verification + automated unit/E2E tests.

| Phase | Name | Status | Migration(s) | Automated Tests | Evidence / Commit |
|---|---|---|---|---|---|
| **P0–P4** | Foundation, Club Ops, AI Wellness, Community, SaaS | Completed and tested | `0001`–`0007` | 34 unit + 10 SQL behavioral | `1c70e33` |
| **V2 Docs** | Master Plan, Feature Audit, Progress, Test Report, DB Changes | Completed and tested | — | — | `3c080b2` |
| **P4.5** | Production Stabilization, CI, Modular `p1Service`, E2E, Encrypted Backup | Completed and tested | — | 18/18 Playwright E2E + Docker OpenSSL AES-256 + `.github/workflows/ci.yml` | `3c080b2` |
| **P5** | SVH SmartServe (Wallet, Smart Attendance, Token Queue, Action Centre) | Completed and tested | `0008` | 5 unit + 7 SQL concurrency/deferred-deduction + E2E | `3c080b2` |
| **P6** | Digital Wellness Passport (CSV/XLSX-CSV, PDF `en`/`te`/`hi`, Gallery, Appointments, Trial Conversion) | Completed and tested | `0009` | 3 unit + SQL trial conversion | `dc6b364` |
| **P7** | Inventory & Financial Intelligence (Recipes, FEFO, Suppliers, POs, Wastage, Audits, Cash Register, P&L, Break-Even, Simulator) | Completed and tested | `0010` | 3 unit + SQL FEFO idempotency (`05`) | V2 completion commit |
| **P8** | SVH Intelligence (EN/TE Deterministic Assistant, Daily Briefing, Retention/Renewal Risk, Label Compare, Confirmation-Gated Voice Entry) | Completed and tested | — | 2 unit (`p8SvhIntelligence.test.ts`) | V2 completion commit |
| **P9** | Customer Engagement (Habits, Water, Sleep, Steps, Meal Diary, Streaks, Badges, Points, Loyalty, Gift Cards, Certificates, Challenges, Polls, Events, Feedback) | Completed and tested | `0011` | 3 unit + SQL idempotent habit points (`06`) | V2 completion commit |
| **P10** | Communication & Marketing (Assisted EN/TE/HI `wa.me` Templates, Browser Notif Prefs, Campaigns, Reactivation, Approval-Gated Marketing Studio) | Completed and tested | `0012` | 2 unit + SQL marketing RLS (`06`) | V2 completion commit |
| **P11** | Premium UI/UX Redesign (Animated Mesh Gradient, Light/Dark Theme, Large-Text Mode, `Ctrl+K` Command Palette, **Exact 3-Item Customer Nav: `Progress \| Reports \| Attendance`** + FAB) | Completed and tested | — | Updated `p0NavigationAndDashboard.test.tsx` + Playwright E2E | V2 completion commit |
| **P12** | Commercial SaaS Expansion (White-Label Themes, Custom UPI QR, Multi-Branch Rollup, Integer-Paise GST Invoices, Report Templates, Feature Flags, Bulk CSV Import Wizard) | Completed and tested | `0013` | 2 unit + SQL RLS (`07`) | V2 completion commit |
| **P13** | Advanced Integrations (Honest BLE Scale Adapter, Interactive Body SVG, Indian Food Reference DB, Family Groups, Coach-Member Direct Messages, VEDA Voice & Tally CSV Adapters, Adapter Registry) | Completed and tested (adapters labeled honestly) | `0014` | 2 unit + SQL DM privacy & food DB (`07`) | V2 completion commit |

## External Blockers (Kept Separate from Local Implementation)
- Live Supabase cloud credentials (`.env.local`, `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`) and Edge Function deployment authorization.
- Professional legal/tax sign-off on `docs/OPEN_DECISIONS.md` and draft Privacy/Terms/AI policies.
- Physical Bluetooth smart-scale hardware and third-party partner API/webhook approvals (P13 adapters remain clearly labeled `adapter_ready` or `external_dependency_pending`).
- Official WhatsApp Business API (intentionally excluded in ₹0 mode; P10 uses free assisted `wa.me` deep-links).
- Breaking major-version dependency upgrades (`i18next@27.x`, `zod@4.x`) tracked outside forced audit fixes.
