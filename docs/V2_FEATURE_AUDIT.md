# SVH 360 — V2 Feature Audit (Baseline Commit `1c70e33`)

**Status Legend**:
- `Already implemented and verified`
- `Implemented but unverified`
- `Partially implemented`
- `Demo only`
- `Missing`
- `In progress`
- `Completed and tested`
- `External dependency pending`

## Existing P0–P4 Baseline Audit
| Area | Feature | Status | Evidence / Notes |
|---|---|---|---|
| P0 | Supabase Auth, RBAC, MFA Gate & Enrollment | Already implemented and verified | `AuthProvider.tsx`, `MfaChallengePage.tsx`, `p0Service.ts` |
| P0 | Multi-Tenancy, Composite FKs, RLS & Consent Withdrawal Fix | Already implemented and verified | `0001`–`0007`, verified on Docker Postgres 15 (`01` & `02` SQL tests) |
| P0 | DPDP Data Requests, Export, Policies, Retention & Audit Logs | Already implemented and verified | `CompliancePages.tsx`, `export-user-data` Edge Function |
| P1 | Customers, Coaches, Follow-Ups, Plans, Memberships | Already implemented and verified | `ClubManagementPage.tsx`, `CoachNetworkPage.tsx`, `p1Service.ts` |
| P1 | Legacy Atomic Attendance & Serving Deduction | Already implemented and verified | `record_attendance_and_deduct_serving`, `correct_attendance_record` |
| P1 | Body Reports, Revisions, Products, Batches, Paise Financials | Already implemented and verified | `p1Service.ts`, `ClubBusinessPage.tsx`, 34 unit tests |
| P2 | Deterministic Math Engine, Tesseract OCR Gate, `en`/`te`/`hi`, Voice | Already implemented and verified | `src/features/ai-wellness/engine/*`, `p2AiWellness.test.ts` |
| P2 | On-Device Food Plate Scanner (TF.js MobileNet + 19 items) | Already implemented and verified | `foodVisionScanner.ts`, `wellnessTools.ts` |
| P3 | Public Site, Trial Booking, CRM, Carousel, Offers, Challenges, Stories | Already implemented and verified | `PublicPages.tsx`, `PromotionalCarousel.tsx`, `AdminCommunityPage.tsx` |
| P4 | SaaS Plans, Entitlements, Manual UPI Billing, Super Admin Portal | Already implemented and verified | `SuperAdminPages.tsx`, `p4Service.ts` |
| Cloud | Live Supabase Deployment & Edge Functions Push | External dependency pending | No `.env.local` or live Supabase project credentials yet |
| Legal | Counsel review of `OPEN_DECISIONS.md` & draft policies | External dependency pending | Documented in `docs/OPEN_DECISIONS.md` |

## V2 Scope Audit (`P4.5` – `P13`)
| Phase | Feature Group | Status at Baseline `1c70e33` | Notes |
|---|---|---|---|
| **P4.5** | Playwright Chromium install & E2E run | Completed and tested | **18/18** passing across Desktop, Tablet 768×1024, Mobile Pixel 5 |
| **P4.5** | Encrypted OpenSSL backup/restore test | Completed and tested | OpenSSL 3.5.10 AES-256-CBC roundtrip passed in Docker Postgres 15 |
| **P4.5** | GitHub Actions CI workflow | Completed and tested | `.github/workflows/ci.yml` created |
| **P4.5** | Modularize `p1Service.ts` (2,030 lines) | Completed and tested | Split into 5 domain modules + `p1Shared` + facade |
| **P4.5** | Offline indicator banner & mode separation audit | Completed and tested | `NetworkStatusBanner.tsx` integrated in `AppShell.tsx` |
| **P4.5** | Deployment guide updated through `0007+` | Completed and tested | `docs/DEPLOYMENT_GUIDE.md` updated through `0008+` |
| **P5.1** | Digital Membership Wallet (QR, freeze/resume, carry-forward, partial payments, dues) | Completed and tested | `DigitalWalletCard.tsx`, `SmartServePage.tsx`, `0008` |
| **P5.2** | Smart Attendance (kiosk, morning/evening, guest, takeaway, offline sync & conflicts) | Completed and tested | `p5Service.ts`, Kiosk & Offline Sync tab, `0008` |
| **P5.3** | Digital Token & Preparation Queue (deferred serving deduction, flavours, pre-arrival) | Completed and tested | `create_smartserve_order` + `advance_serving_order_status` RPCs |
| **P5.4** | Daily Admin Action Centre (16 clickable KPI cards) | Completed and tested | `ClubAdminDashboard.tsx`, `get_admin_action_centre` RPC |
| **P6** | CSV/Excel-CSV import, configurable metrics, trial auto-conversion, PDF (`en`/`te`/`hi`), photo gallery, appointments | Completed and tested | `0009_p6_wellness_passport.sql`, `p6Service.ts`, `WellnessPassportPage.tsx` (Note: Excel via CSV export avoids heavy un-audited XLSX binary deps) |
| **P7** | Product recipes, ingredient deductions, barcode scan, FEFO, suppliers, POs, wastage, cash register, P&L, break-even, simulator | Partially implemented | Basic batches, sales, expenses exist; recipes/POs/BI missing |
| **P8** | AI business assistant (`en`/`te`), daily briefing, retention/inactivity, label compare, food diary, voice data entry | Partially implemented | Basic wellness assistant & voice output exist; BI & voice entry missing |
| **P9** | Habits, water, sleep, activity, meal diary, streaks, badges, points, wallet, loyalty, gift cards, polls, events, feedback | Missing | Basic challenges exist in P3; full P9 missing |
| **P10** | Assisted WhatsApp templates (`en`/`te`), browser notifications, campaign/reactivation analytics, Marketing Studio | Partially implemented | In-app notifications & lead CRM exist; WhatsApp/Studio missing |
| **P11** | Mesh theme, dark/light mode, large text, command palette, **3-item Customer Nav (`Progress | Reports | Attendance`)** | Partially implemented | Botanical theme, rings & carousel exist; dark/light, large-text, `Ctrl+K`, 3-item nav pending |
| **P12** | White-label themes, multi-branch, onboarding wizard, invoices, custom payment QR, data import wizard, feature flags | Partially implemented | Single-club onboarding & basic SaaS plans exist |
| **P13** | Web Bluetooth scale adapter, body visualizer, expanded Indian food DB, family memberships, coach messaging, VEDA/accounting adapters | Partially implemented | Food scanner (19 items) exists; hardware/messaging/adapters missing |
