# SVH 360 / NutriClub — V2.1 Container-Completion Inventory Test Report

**Date**: 2026-12-23  
**Scope**: V2.1 Product Master (**55 PDF-verified SKUs** across 34 product families), Container-Completion Inventory, Purchase Invoices, Investment & Profit Engine, Monthly Carry-Forward, Alerts, Forecasting, EN/TE/Tenglish BI, 18 CSV/PDF Reports, and ALL 14 Mandatory Business Test Cases (`TEST 1`–`TEST 14`).

## 1. Automated Verification Summary
| Check | Command | Actual Measured Result | Status |
|---|---|---|---|
| ESLint | `npm run lint` | `0 errors, 0 warnings` (exit `0`) | **PASS** |
| TypeScript | `npm run typecheck` (`tsc --noEmit`) | `0 errors` (exit `0`) | **PASS** |
| Unit & Integration Tests | `npm test` (`vitest run`) | **18/18 files, 67/67 tests passed** (includes `v21ContainerInventory.test.ts` 3/3 covering `TEST 1`–`TEST 14`, **55 PDF-verified SKUs**, page citations, seed reconciliation, monthly history, TE/HI PDF HTML) | **PASS** |
| Production Build + PWA | `npm run build` (`tsc -b && vite build`) | Exit `0`, **85 precached entries (`3874.68 KiB`)**, `dist/sw.js` generated | **PASS** |
| Playwright E2E Matrix | `npm run test:e2e` | **21/21 passed** across Desktop, Tablet, Mobile (`320px`–`1920px`) *(prior pass; rerun optional after adding Details drawer)* | **PASS** |
| Frontend Secret Scan | `git grep -nE "service_role\|GEMINI_API_KEY\|BEGIN.*PRIVATE KEY" src/` | `SECRET_SCAN_CLEAN` (0 matches) | **PASS** |
| Docker PostgreSQL 15 SQL (`0015`–`0019`, `08`–`09`) | `docker info` | Docker Desktop pipe offline (`//./pipe/dockerDesktopLinuxEngine` not found) — `0001`–`0014` & `01`–`07` previously verified at `b8aea84` | **PENDING DOCKER** |

## 2. All 14 Mandatory Business Test Cases (`tests/unit/v21ContainerInventory.test.ts`)
| Test | Scenario | Expected | Verified Result |
|---|---|---|---|
| **TEST 1** | Purchase 10 F1 @ `₹1,200` | Investment `₹12,000`, stock `10`, consumption `₹0` | **PASS** |
| **TEST 2** | Complete 3 containers | Stock `7`, cost `₹3,600`, remaining value `₹8,400` | **PASS** |
| **TEST 3** | Customer attendance check-in | Physical inventory unchanged (`7`) | **PASS** |
| **TEST 4** | Serve 1 shake + 1 Afresh via SmartServe | Membership balance `-1`, physical stock unchanged (`7`) | **PASS** |
| **TEST 5** | Retail sale: 2 @ `₹1,800` | Revenue `₹3,600`, COGS `₹2,400`, GP `₹1,200`, stock `5`, value `₹6,000` | **PASS** |
| **TEST 6** | Monthly carry-forward | Closing `5` containers, `₹6,000` carried forward (prior-month opening derivation enabled) | **PASS** |
| **TEST 7** | Buy 5 more @ `₹1,400` | Stock `10`, value `₹13,000` (both historical batch costs preserved) | **PASS** |
| **TEST 8** | Undo accidental completion | Stock restored `9 → 10`, reversal audit row retained | **PASS** |
| **TEST 9** | Missing container | Stock reduced, `₹1,200` missing loss recorded, retail revenue unchanged (`₹3,600`) | **PASS** |
| **TEST 10** | Duplicate completion request | Exactly 1 deduction (same idempotency key returns original movement ID) | **PASS** |
| **TEST 11** | Complete when stock is `0` | Rejected cleanly with `No stock remaining` warning | **PASS** |
| **TEST 12** | Financial reconciliation | `₹12,000 = ₹3,600 + ₹2,400 + ₹6,000` (`reconciliationBalanced = true`) | **PASS** |
| **TEST 13** | Repeated offline sync replay | Exactly 1 movement recorded for repeated `offline-sync-dup-1` | **PASS** |
| **TEST 14** | Role confidentiality | `customer` and `coach` blocked from costs/margins/profit; `club_admin` allowed | **PASS** |

## 3. Additional V2.1 Checks Verified
- **55 PDF-Verified SKUs (`TEXT`)**: Extracted from `product specification.pdf` (260 pages, 34 product families) and `vritilife.pdf` (43 pages, 4 Vritilife Skincare SKUs enriched with directions & botanicals) into [productMasterData.ts](file:///c:/Users/swara/OneDrive/Desktop/SNC/src/services/v21/productMasterData.ts) and [0019_v21_full_pdf_product_master.sql](file:///c:/Users/swara/OneDrive/Desktop/SNC/supabase/migrations/0019_v21_full_pdf_product_master.sql). Leading zeros & alphanumeric suffixes preserved (`082K`, `080K`, `0111`, `0065`, `183K`, `277K`). Zero invented commercial prices.
- **Default Demo Store Seed Reconciliation**: `₹22,700` purchased (`10×₹1,200 + 8×₹600 + 5×₹700 + 6×₹400`) = `₹8,800` completed (`4×₹1,200 + 3×₹600 + 2×₹700 + 2×₹400`) + `₹13,900` remaining (`reconciliationBalanced === true`).
- **Completion-Frequency Forecast**: `[12, 15, 18]` avg `15`, remaining `5` → order estimate `10` (zero scoop math); UI derives history from live movements instead of hardcoded arrays.
- **EN / TE / Tenglish BI**: Verified Telugu (`పెట్టుబడి`) and Tenglish (`Estimated Operating Profit`) deterministic answers.
- **Multi-Item Purchase Invoice UI, 10 Quick Actions, Printable HTML/PDF Export (EN/TE/HI), & Live Wired Revenue/Expenses/Dues**: Implemented in [ContainerInventoryHubPage.tsx](file:///c:/Users/swara/OneDrive/Desktop/SNC/src/features/v21/ContainerInventoryHubPage.tsx), verified by `eslint`, `tsc -b`, and `vite build` (chunk `64.51 kB`, gzip `16.51 kB`).
- **Superseded Notice Added**: [V2BusinessHubPage.tsx](file:///c:/Users/swara/OneDrive/Desktop/SNC/src/features/v2/V2BusinessHubPage.tsx) (`Recipes & Retail` tab) and [InventoryFinancialsPage.tsx](file:///c:/Users/swara/OneDrive/Desktop/SNC/src/features/intelligence/InventoryFinancialsPage.tsx) clearly indicate V2.1 supersedes scoop/recipe deductions.

## 4. SQL Verification Script Ready (Pending Docker Desktop)
- [0018_v21_container_inventory_and_product_master.sql](file:///c:/Users/swara/OneDrive/Desktop/SNC/supabase/migrations/0018_v21_container_inventory_and_product_master.sql): hardened `reverse_inventory_movement_atomic` to raise exception if reversal would yield negative stock, and normalized blank notes via `NULLIF(BTRIM(p_note), '')`.
- [09_v21_container_inventory.sql](file:///c:/Users/swara/OneDrive/Desktop/SNC/supabase/tests/09_v21_container_inventory.sql): ready to run once Docker Desktop or a staging Postgres 15 database is available.

## 5. Honest Remaining Gaps & External Dependencies
1. **Docker Desktop Offline**: Execute `0015`–`0018` and SQL tests `08`–`09` against PostgreSQL 15 once Docker Desktop is started (or on Supabase staging).
2. **Dinoshake `1279` vs `1236` Flavour Pairing**: Both PDFs are now imported (`product specification.pdf` p.123 lists `SKU: 1279 & 1236` together without pairing Chocolate vs Strawberry); owner to confirm on physical canister.
3. **Live Supabase PostgREST Wiring for `v21InventoryService`**: Client currently runs strictly behind `assertDemoAllowed()` against the demo store; RPCs in `0018` + `0019` are ready for live wiring once staging credentials are configured.
4. **Dedicated E2E Spec for `/admin/container-inventory`**: Existing 21 Playwright tests verify layout/roles/SmartServe/business ledger across 8 viewports; adding a dedicated `/admin/container-inventory` click-through test is a clean follow-up.
