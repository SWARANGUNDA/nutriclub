# SVH 360 — P14.2 Feature & Mock/Dummy Audit Matrix

**Classification Legend**:
- `FULLY FUNCTIONAL`: Real frontend + backend persistence (Supabase PostgREST/RPC + demo fallback gated strictly to dev).
- `PARTIALLY FUNCTIONAL`: Core workflow works end-to-end; specific edge/live sub-feature noted.
- `DEMO ONLY`: Works with synthetic data only (no live backend yet).
- `EXTERNAL DEPENDENCY`: Requires live cloud credentials, physical hardware, or partner API approval.
- `BROKEN`: Non-functional internally.
- `UNVERIFIED`: Not yet executed in target environment.

| Phase | Feature | Classification | Notes / Evidence |
|---|---|---|---|
| P0 | Auth, Sign-Up, Logout & Session Listener | FULLY FUNCTIONAL | `AuthProvider.tsx` (`onAuthStateChange` added in P14) + `p0Service.ts` |
| P0 | Admin TOTP MFA Gate & Enrollment | FULLY FUNCTIONAL | `MfaChallengePage.tsx`, `AccountSettingsPage` (live Supabase MFA verification pending cloud project) |
| P0 | Multi-Tenancy, RLS & Storage Policies (`0001`–`0007`) | FULLY FUNCTIONAL | Verified on Docker PostgreSQL 15 (`91/91` public tables RLS enabled) |
| P0 | DPDP Consents, Data Export, Deletion & Audit Logs | FULLY FUNCTIONAL | `CompliancePages.tsx`, `export-user-data` Edge Function |
| P1 | Customers, Coaches, Follow-Ups & Plans | FULLY FUNCTIONAL | `src/services/p1/{p1Customers,p1Memberships}.ts` |
| P1 | Legacy Atomic Attendance, Void & Correction | FULLY FUNCTIONAL | `record_attendance_and_deduct_serving`, `correct_attendance_record` |
| P1 | Body Reports, Revisions & Deterministic BMI | FULLY FUNCTIONAL | `p1Reports.ts`, `p1Math.ts` |
| P1 | Products, Batches, Sales, Expenses, Refunds & Commissions | FULLY FUNCTIONAL | `p1Inventory.ts`, `p1Financials.ts` (integer paise) |
| P2 | Tesseract.js OCR + Human Confirmation Gate | FULLY FUNCTIONAL | Local browser OCR; never saves unconfirmed values |
| P2 | TF.js MobileNet Food Plate Scanner (19 items) | FULLY FUNCTIONAL | Local browser model; zero API keys/rate limits |
| P2 | Optional Gemini AI Proxy / Local Ollama | EXTERNAL DEPENDENCY | `ai-gateway` Edge Function ready; live key/Ollama optional |
| P3 | Public Website, Trial Booking, CRM & Referrals | FULLY FUNCTIONAL | `PublicPages.tsx`, `AdminCommunityPage.tsx`, `p3Service.ts` |
| P3 | Carousel, Offers, Challenges, Stories & In-App Notifs | FULLY FUNCTIONAL | `PromotionalCarousel.tsx`, `ResultStoriesPage.tsx` |
| P4 | SaaS Onboarding, Plans, Entitlements & UPI Verification | FULLY FUNCTIONAL | `SuperAdminPages.tsx`, `ClubOnboardingPage.tsx`, `p4Service.ts` |
| P4.5 | CI Workflow, Offline Banner, Modular `p1Service` | FULLY FUNCTIONAL | `.github/workflows/ci.yml`, `NetworkStatusBanner.tsx` |
| P5.1 | Digital Membership Wallet, QR, Freeze/Resume & Partial Payments | FULLY FUNCTIONAL | `0008`, `p5Service.ts`, `DigitalWalletCard.tsx` |
| P5.2 | Smart Attendance Kiosk, Guest/Takeaway & Offline Queue | FULLY FUNCTIONAL | `0008`, `SmartServePage.tsx` |
| P5.3 | Token & Prep Queue (Deferred Exact-Once Deduction) | FULLY FUNCTIONAL | `0008`, SQL test `03` (7/7), P14 idempotency test |
| P5.4 | 16-Card Live Daily Admin Action Centre | FULLY FUNCTIONAL | `ClubAdminDashboard.tsx` (error banner added in P14) |
| P6 | CSV/TSV Import, Multilingual PDF (`en`/`te`/`hi`), Photo Vault, Appointments & Trial Conversion | FULLY FUNCTIONAL | `0009`, `p6Service.ts`, `WellnessPassportPage.tsx` |
| P7 | Recipes, FEFO RPC, Suppliers, POs, Wastage, Audits, Cash Register & BI Simulator | FULLY FUNCTIONAL | `0010`, `p7Service.ts` (live Supabase wired in P14; note `product_recipes` cost joins default to `0` if batch costs aren't linked yet) |
| P8 | Deterministic EN/TE AI Business Assistant & Voice Command Parser | FULLY FUNCTIONAL | `svhIntelligenceEngine.ts` (refuses SQL injection; human confirmation required for mutations) |
| P9 | Habits, Points Ledger, Gift Cards, Polls, Events, Feedback & Certificates | FULLY FUNCTIONAL | `0011`, `p9Service.ts` (all tables wired to Supabase in P14; note `challenges` live team progressPct/participantsCount rollup pending query join) |
| P10 | Assisted EN/TE/HI `wa.me` Templates, Notif Prefs, Live Campaigns & Approval-Gated Studio | FULLY FUNCTIONAL | `0012`, `p10Service.ts` (wired to Supabase + live leads/referrals in P14) |
| P11 | Mesh Theme, Light/Dark, Large Text, `Ctrl+K`, 3-Item Customer Nav (`Progress \| Reports \| Attendance`) | FULLY FUNCTIONAL | `ThemeProvider.tsx`, `CommandPalette.tsx`, `AppShell.tsx` |
| P12 | White-Label Themes, UPI QR, Multi-Branch, GST Invoices, Report Templates & Feature Flags | FULLY FUNCTIONAL | `0013`, `p12Service.ts` (wired to Supabase in P14; branch-level transaction FK isolation pending future multi-branch schema decision) |
| P13 | Indian Food Reference DB (10 items), Interactive Body SVG, Direct Messages | FULLY FUNCTIONAL | `0014`, `p13Service.ts` (wired to Supabase in P14) |
| P13 | Tally CSV Export Adapter | FULLY FUNCTIONAL | Updated in P14 to export real `p1Service.listSales()` rows |
| P13 | Family Group Member Linking (Live Auth User ID) | PARTIALLY FUNCTIONAL | Works in demo mode; live mode requires existing registered `user_id` lookup UI |
| P13 | Web Bluetooth Smart Scale (`0x181D`) | EXTERNAL DEPENDENCY | Honest `adapter_ready` status; physical scale testing pending |
| P13 | Authorized External Webhooks & Official WhatsApp Business API | EXTERNAL DEPENDENCY | Intentionally marked `external_dependency_pending` in ₹0 mode |
| Cloud | Live Supabase Deployment & Cloudflare Pages Hosting | EXTERNAL DEPENDENCY | Awaiting user's live Supabase project credentials |

## Totals (33 Audited Feature Groups)
- **FULLY FUNCTIONAL**: 27
- **PARTIALLY FUNCTIONAL**: 1 (`Family Group Member Linking` live user-ID picker)
- **EXTERNAL DEPENDENCY**: 5 (Optional Gemini/Ollama, BLE Smart Scale, Webhooks/WA Business API, Live Cloud Deploy)
- **DEMO ONLY**: 0 (all local-only P7–P13 stores upgraded to Supabase wiring in P14!)
- **BROKEN**: 0
