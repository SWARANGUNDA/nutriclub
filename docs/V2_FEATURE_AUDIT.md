# SVH 360 — V2 Feature Audit (Updated Through P13)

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
| P1 | Customers, Coaches, Follow-Ups, Plans, Memberships | Already implemented and verified | `ClubManagementPage.tsx`, `CoachNetworkPage.tsx`, modular `p1Service` |
| P1 | Legacy Atomic Attendance & Serving Deduction | Already implemented and verified | `record_attendance_and_deduct_serving`, `correct_attendance_record` |
| P1 | Body Reports, Revisions, Products, Batches, Paise Financials | Already implemented and verified | `src/services/p1/*`, `ClubBusinessPage.tsx` |
| P2 | Deterministic Math Engine, Tesseract OCR Gate, `en`/`te`/`hi`, Voice | Already implemented and verified | `src/features/ai-wellness/engine/*`, `p2AiWellness.test.ts` |
| P2 | On-Device Food Plate Scanner (TF.js MobileNet + 19 items) | Already implemented and verified | `foodVisionScanner.ts`, `wellnessTools.ts` |
| P3 | Public Site, Trial Booking, CRM, Carousel, Offers, Challenges, Stories | Already implemented and verified | `PublicPages.tsx`, `PromotionalCarousel.tsx`, `AdminCommunityPage.tsx` |
| P4 | SaaS Plans, Entitlements, Manual UPI Billing, Super Admin Portal | Already implemented and verified | `SuperAdminPages.tsx`, `p4Service.ts` |
| Cloud | Live Supabase Deployment & Edge Functions Push | External dependency pending | No `.env.local` or live Supabase project credentials yet |
| Legal | Counsel review of `OPEN_DECISIONS.md` & draft policies | External dependency pending | Documented in `docs/OPEN_DECISIONS.md` |

## V2 Scope Audit (`P4.5` – `P13`)
| Phase | Feature Group | Status | Evidence / Notes |
|---|---|---|---|
| **P4.5** | Playwright Chromium E2E, OpenSSL AES-256 backup/restore, CI, modular `p1Service`, offline banner, deployment docs | Completed and tested | `.github/workflows/ci.yml`, `NetworkStatusBanner.tsx`, `p1Shared`–`p1Financials` |
| **P5.1** | Digital Membership Wallet (QR, freeze/resume, carry-forward, partial payments, dues) | Completed and tested | `DigitalWalletCard.tsx`, `SmartServePage.tsx`, `0008` |
| **P5.2** | Smart Attendance (kiosk, morning/evening, guest, takeaway, offline sync & conflicts) | Completed and tested | `p5Service.ts`, Kiosk & Offline Sync tab, `0008` |
| **P5.3** | Digital Token & Preparation Queue (deferred exact-once serving deduction, flavours, pre-arrival) | Completed and tested | `create_smartserve_order` + `advance_serving_order_status` RPCs |
| **P5.4** | Daily Admin Action Centre (16 clickable KPI cards) | Completed and tested | `ClubAdminDashboard.tsx`, `get_admin_action_centre` RPC |
| **P6** | CSV/Excel-CSV import, configurable metrics, trial auto-conversion, PDF (`en`/`te`/`hi`), photo gallery, appointments | Completed and tested | `0009_p6_wellness_passport.sql`, `p6Service.ts`, `WellnessPassportPage.tsx` |
| **P7** | Product recipes, ingredient FEFO deductions coordinated with P5, suppliers, POs, wastage, stock audits, cash register, break-even & what-if simulator | Completed and tested | `0010_p7_inventory_financial_intelligence.sql`, `p7Service.ts`, `InventoryFinancialsPage.tsx`, SQL test `05` |
| **P8** | Deterministic EN/TE AI business assistant (no unrestricted SQL), daily briefing, inactivity/renewal risk, label comparison, confirmation-gated voice command entry | Completed and tested | `svhIntelligenceEngine.ts`, `SvhIntelligenceCard.tsx`, `p8SvhIntelligence.test.ts` |
| **P9** | Habit/water/sleep/steps/meal diary, streaks, badges, points ledger, loyalty tiers, gift cards, certificates, monthly/team challenges, polls, events, feedback | Completed and tested | `0011_p9_customer_engagement.sql`, `p9Service.ts`, `EngagementHubPage.tsx`, SQL test `06` |
| **P10** | Free assisted EN/TE/HI WhatsApp templates (`wa.me`), browser notification prefs, campaign/reactivation analytics, approval-gated Marketing Studio | Completed and tested | `0012_p10_communication_marketing.sql`, `p10Service.ts`, `MarketingStudioPage.tsx`, SQL test `06` |
| **P11** | Animated mesh gradient, light/dark theme toggle, large-text mode, `Ctrl+K` Admin Command Palette, **Exact 3-item Customer Nav (`Progress \| Reports \| Attendance`)** + quick-action FAB | Completed and tested | `ThemeProvider.tsx`, `CommandPalette.tsx`, `AppShell.tsx`, `index.css`, updated nav unit & E2E tests |
| **P12** | White-label club themes, custom UPI payment QR, multi-branch rollups, integer-paise GST SaaS invoices, custom report templates, feature flags, CSV bulk import wizard | Completed and tested | `0013_p12_commercial_saas.sql`, `p12Service.ts`, `CommercialSaasPage.tsx`, SQL test `07` |
| **P13** | Web Bluetooth scale adapter (honest status), interactive SVG body visualizer, Indian food reference DB, family groups, coach-member direct messaging, VEDA voice & Tally CSV export adapters | Completed and tested (external hardware/APIs clearly labeled) | `0014_p13_advanced_integrations.sql`, `bluetoothScaleAdapter.ts`, `p13Service.ts`, `IntegrationsHubPage.tsx`, SQL test `07` |
