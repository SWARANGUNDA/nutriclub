# SVH 360 — V2 Development Progress Tracker

**Started**: 2026-12-22 (from verified baseline `1c70e33`)  
**Current Phase**: `P7` — Inventory & Financial Intelligence (P4.5, P5 & P6 Completed and Tested!)  
**Overall Policy**: Sequential execution, incremental migrations from `0008_*.sql`, zero fake functionality, local Postgres 15 verification + automated unit/E2E tests.

| Phase | Name | Status | Migration(s) | Automated Tests | Evidence / Commit |
|---|---|---|---|---|---|
| **P0–P4** | Foundation, Club Ops, AI Wellness, Community, SaaS | Completed and tested | `0001`–`0007` | 34 unit + 10 SQL behavioral | `1c70e33` |
| **V2 Docs** | Master Plan, Feature Audit, Progress, Test Report, DB Changes | Completed and tested | — | — | `3c080b2` |
| **P4.5** | Production Stabilization, CI, Modular `p1Service`, E2E, Encrypted Backup | Completed and tested | — | 18/18 Playwright E2E + Docker OpenSSL AES-256 + `.github/workflows/ci.yml` | `3c080b2` |
| **P5** | SVH SmartServe (Wallet, Smart Attendance, Token Queue, Action Centre) | Completed and tested | `0008` | 5 unit + 7 SQL concurrency/deferred-deduction + E2E | `3c080b2` |
| **P6** | Digital Wellness Passport (CSV/XLSX-CSV, PDF `en`/`te`/`hi`, Gallery, Appointments, Trial Conversion) | Completed and tested | `0009` | 3 unit (42 total) + SQL trial conversion | P6 checkpoint |
| **P7** | Inventory & Financial Intelligence (Recipes, FEFO, Suppliers, POs, Cash, P&L, Break-Even) | Pending | `0010` | — | — |
| **P8** | SVH Intelligence (Business Assistant, Daily Briefing, Retention, Voice Entry) | Pending | — | — | — |
| **P9** | Customer Engagement (Habits, Streaks, Points, Loyalty, Gift Cards, Polls, Events) | Pending | `0011` | — | — |
| **P10** | Communication & Marketing (WhatsApp Templates, Browser Notifs, Marketing Studio) | Pending | `0012` | — | — |
| **P11** | Premium UI/UX Redesign (3-item Customer Nav, Themes, Large Text, `Ctrl+K`) | Pending | — | — | — |
| **P12** | Commercial SaaS Expansion (Themes, Multi-Branch, Invoices, Import, Feature Flags) | Pending | `0013` | — | — |
| **P13** | Advanced Integrations (Bluetooth Adapter, Body SVG, Indian Food DB, Family, Messaging, Adapters) | Pending | `0014` | — | — |

## External Blockers (Kept Separate from Local Implementation)
- Live Supabase cloud credentials (`.env.local`, `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`) and Edge Function deployment authorization.
- Professional legal/tax sign-off on `docs/OPEN_DECISIONS.md` and draft Privacy/Terms/AI policies.
- Physical Bluetooth smart-scale hardware and third-party partner API approvals (P13 adapters remain clearly marked adapter-ready).
- Breaking major-version dependency upgrades (`i18next@27.x`, `zod@4.x`) tracked outside forced audit fixes.
