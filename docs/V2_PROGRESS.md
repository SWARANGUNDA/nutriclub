# SVH 360 / NutriClub — V2 Master Progress Tracker (`V2.0` → `V2.27`)

**Baseline**: Commit `b8aea84` (P0–P14 complete; **no auto-commit/push** per owner instruction).  
**Last Updated**: 2026-12-23

| Phase | Title | Status | Migration / Key Files | Verification |
|---|---|---|---|---|
| V2.0 | Existing System Audit | Completed and documented | `V2_GAP_ANALYSIS.md`, `V2_IMPLEMENTATION_PLAN.md`, `V2_OPEN_DECISIONS.md` | Verified baseline `b8aea84` |
| V2.1 | Business Model Corrections (disable 5% auto commission, preserve history) | Completed and tested | `0015`, `p1Financials.ts`, `p1SyntheticData.ts` | Unit PASS (`v2BusinessAndAi.test.ts`); SQL pending Docker |
| V2.2 | Permanent Original Customer-Coach Relationship & 8 Statuses | Completed and tested | `0015`, `v2BusinessService.ts` | Unit PASS; SQL trigger pending Docker |
| V2.3 | Coach Network & Circular-Safe Hierarchy | Completed and tested | `0015`, `V2BusinessHubPage.tsx` | Unit PASS; SQL CTE trigger pending Docker |
| V2.4 | Membership Management (`₹250` Daily Combo + Configurable Plans) | Completed and tested | `0015`, `p1SyntheticData.ts`, `src/types/p1.ts` | Unit PASS (`₹250`, 1 F1 + 1 Afresh) |
| V2.5 | SmartServe Deferred Deduction Alignment | Completed and tested | `SmartServePage.tsx`, `p5Service.ts` | Inherited P5/P14 unit + SQL `03` |
| V2.6 | Instalment Payments & Customer Dues Dashboard (EN/TE/HI WA) | Completed and tested | `0015`, `v2BusinessService.ts`, `V2BusinessHubPage.tsx` | Unit PASS (`wa.me` EN/TE/HI) |
| V2.7 | Internal Coach Reward Engine (5/10 Highest-Only, `Asia/Kolkata` Reset) | Completed and tested | `0015`, `v2BusinessService.ts`, `V2BusinessHubPage.tsx` | Unit PASS; SQL pending Docker |
| V2.8 | Advanced Inventory (11 Categories, 10 F1 Flavours, Multi-Batch Costs) | Implemented (SQL pending Docker) | `0016`, `v2InventoryFinanceService.ts` | Service + UI verified |
| V2.9 | Recipe Versions & Missing-Scoop-Weight Guard | Completed and tested | `0016`, `calculateRecipeServingCost()` | Unit PASS (NULL guard + verified math) |
| V2.10 | Separate Retail Product Sales (Exact Batch Cost, Zero Comp Math) | Completed and tested | `0016`, `recordRetailSale()` | Unit PASS (`10→6`, `₹2,000` GP) |
| V2.11 | Financial Accounting (Asset vs COGS vs Cash Flow vs Operating Profit) | Completed and tested | `0016`, `computeBusinessProfitability()` | Unit PASS |
| V2.12 | Manual Body Analysis + Private Supporting Slip Photos (No Handwriting OCR) | Implemented (SQL pending Docker) | `0016` (`record_attachments`) | Schema + RLS ready |
| V2.13 | Club Owner Dashboard Redesign (4 Sections + 9 Quick Actions + Simple Mode) | Completed and tested | `ClubAdminDashboard.tsx` | Build + 21/21 E2E PASS |
| V2.14 | Coach Dashboard Redesign (Personal/Coach Mode + Reward Widget + Coach AI) | Completed and tested | `CoachNetworkPage.tsx` | Build + 21/21 E2E PASS |
| V2.15 | Customer Dashboard (Exact 3-Item Nav + Eligibility-Filtered Carousel) | Completed and tested | `PromotionalCarousel.tsx`, `CustomerDashboard.tsx` | Unit + 21/21 E2E (`320px`–`1920px`) PASS |
| V2.16 | Two-Sided AI Architecture (Modular, Zero AI Subscriptions) | Completed and tested | `0017`, `ai-gateway/index.ts`, `v2AiService.ts` | Unit + Build PASS |
| V2.17 | Customer AI Assistant (EN/TE/Tenglish/HI) | Completed and tested | `v2AiService.ts`, `V2AiChatPanel.tsx` | Unit PASS (consent + language detection) |
| V2.18 | Coach AI Assistant (Assigned Only, Draft Follow-Ups, Profit Guard) | Completed and tested | `v2AiService.ts`, `V2AiChatPanel.tsx` | Unit PASS (blocks club profit queries) |
| V2.19 | Ephemeral AI Chat Memory (Zero Persistence, Wiped on Switch/Logout/Refresh) | Completed and tested | `V2AiChatPanel.tsx`, `0017` | Code & `useEffect` reset verified |
| V2.20 | Owner-Triggered AI Progress Reports (Manual Only, Branded PDF) | Completed and tested | `generateOwnerTriggeredProgressReportHtml()` | Unit PASS (blocks non-admin) |
| V2.21 | Single-Meal Food Plate Scanner (4-Scan Configurable Limit) | Completed and tested | `consumeAiQuota()`, `0017` | Unit PASS (5th scan blocked) |
| V2.22 | AI Usage Controls (Counters Only, Kill Switch, Zero Monetisation) | Completed and tested | `0017`, `V2BusinessHubPage.tsx` | Unit + Build PASS |
| V2.23 | UI/UX Improvements | Completed and tested | Shared responsive styles & themes | 21/21 E2E PASS (`320px`–`1920px`) |
| V2.24 | Multilingual Support (`en`/`te`/`hi` + AI Tenglish) | Partially completed (core V2 catalogs done; legacy P5–P13 strings pending) | `src/locales/{en,te,hi}/translation.json` | Build + E2E PASS |
| V2.25 | Database Integrity Review (`0001`–`0017`) | Partially verified (`0001`–`0014` verified; `0015`–`0017` pending Docker) | `supabase/migrations/0015`–`0017` | Docker Desktop offline during pass |
| V2.26 | Business Workflow Testing (Groups 1–8) | Completed (TS/Playwright); SQL `08` pending Docker | `tests/unit/v2BusinessAndAi.test.ts`, `supabase/tests/08_*.sql` | 67/67 unit + 21/21 E2E PASS |
| V2.27 | Final QA & Consolidated Report | Completed (uncommitted per user instruction) | All 23 V2 docs + `README.md` + `CHANGELOG.md` | Ready for owner review |
| **V2.1** | **Container-Completion Inventory, 55-SKU PDF Product Master & Business Overview (A–E)** | **Completed & unit/build-verified** (SQL `0018`–`0019` + `09` pending Docker; live PostgREST adapter pending credentials) | `0018`, `0019`, `src/services/v21/*`, `src/features/v21/ContainerInventoryHubPage.tsx`, `V2BusinessHubPage.tsx`, `tests/unit/v21ContainerInventory.test.ts`, `supabase/tests/09_v21_container_inventory.sql`, 8 new V2.1 docs | ESLint `0/0`, TS `0`, Vitest **18/18 (67/67)**, Build **85 precached (`3874.68 KiB`)**, E2E **21/21** (prior run), `SECRET_SCAN_CLEAN` |
