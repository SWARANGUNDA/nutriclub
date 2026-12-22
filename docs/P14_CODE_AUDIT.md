# SVH 360 — P14.1 Complete Codebase Audit

**Audit Date**: 2026-12-22  
**Scope**: All modules `P0` through `P13` (`src/`, `supabase/`, `public/`, `scripts/`, `tests/`, `.github/`).

## 1. Key Findings & Remediation Status
| ID | Severity | Area | Finding | Status |
|---|---|---|---|---|
| **AUD-01** | **CRITICAL** | `src/lib/supabase.ts` | `isDemoModeEnabled()` returned `flag !== 'false' && !isSupabaseConfigured()` — a production build missing env vars or `VITE_ENABLE_DEMO_MODE=false` **silently fell back to synthetic demo mode**. | **FIXED** — Added `isProductionMode()`, strict `isDemoModeEnabled()`, `BackendNotConfiguredError`, `assertDemoAllowed()`, and root production guard in `src/app/App.tsx`. |
| **AUD-02** | **HIGH** | `src/services/p7,p9,p10,p12,p13` | `p7Service` (only 1 RPC), `p9Service` (only 2 tables), `p10Service` (only 1 read), `p12Service` (0 calls), and `p13Service` (0 calls) were **partially or wholly in-memory only** even when Supabase was configured. | **FIXED** — Wired live Supabase PostgREST/RPC persistence across all 5 services and guarded every fallback with `assertDemoAllowed()`. |
| **AUD-03** | **HIGH** | `src/providers/AuthProvider.tsx` | Missing `supabase.auth.onAuthStateChange` listener — expired sessions or remote sign-outs left stale React state. | **FIXED** — Subscribed to `SIGNED_OUT`, `TOKEN_REFRESHED`, and `USER_UPDATED`. |
| **AUD-04** | **HIGH** | `src/app/App.tsx` | No global React `ErrorBoundary` — uncaught render errors caused blank screens. | **FIXED** — Added `src/components/shared/ErrorBoundary.tsx` (zero PHI logging) wrapping app routes. |
| **AUD-05** | **MEDIUM** | `public/_headers` | `Permissions-Policy: microphone=()` blocked Web Speech voice input (P8/P13) on Cloudflare Pages; missing HSTS & cross-domain headers. | **FIXED** — Updated to `microphone=(self)`, added `Strict-Transport-Security` and `X-Permitted-Cross-Domain-Policies: none`. |
| **AUD-06** | **MEDIUM** | `src/features/integrations/IntegrationsHubPage.tsx` | Tally CSV export used hardcoded synthetic rows (`650000`/`100000`) instead of real club sales. | **FIXED** — Wired to `p1Service.listSales()` with Club Admin role gate and error toast. |
| **AUD-07** | **MEDIUM** | `src/features/dashboard/ClubAdminDashboard.tsx` | Action Centre displayed `0` silently if `actionQuery` errored. | **FIXED** — Added explicit `role="alert"` error banner. |
| **AUD-08** | **MEDIUM** | `package.json` | 3 unused runtime dependencies (`@radix-ui/react-label`, `@radix-ui/react-select`, `@radix-ui/react-switch`). | **FIXED** — Uninstalled cleanly (removed 4 packages). |
| **AUD-09** | **LOW** | `src/services/p1,p3,p4,p5,p6` | Per-method `assertDemoAllowed()` not yet added inside older services (`p1`–`p6`); currently protected at app root by `App.tsx` backend-misconfigured gate. | **OPEN (Non-Blocking)** — Recommend adding per-method calls before exposing standalone service imports. |
| **AUD-10** | **LOW** | File sizes / modularity | Largest files: `ClubManagementPage.tsx` (1,112 lines), `p3Service.ts` (962), `AiWellnessPage.tsx` (942), `p0Service.ts` (929), `CustomerDashboard.tsx` (923). | **OPEN (Tech Debt)** — Modularize iteratively without breaking working routes. |
| **AUD-11** | **LOW** | `src/schemas/p1.ts` | `subcutaneousFatPct`, `bmrKcal`, `metabolicAge`, `skeletalMusclePct` are required in `bodyReportSchema`, blocking basic scales that lack them. | **PENDING DECISION** — Tracked in `docs/P14_PENDING_DECISIONS.md`. |
| **AUD-12** | **LOW** | `public/` PWA icons | Manifest uses `favicon.svg` only; some Android installers expect `192x192` and `512x512` PNG icons. | **OPEN (Polish)** — Add static PNG icon assets before Play/TWA or broad Android install push. |

## 2. Static & Secret Scan Summary
- `console.log` in `src/`: **0**
- `TODO` / `FIXME` / `HACK` in `src/`: **0**
- Empty `catch {}` blocks in `src/services/`: **0**
- `: any` / `as any` in `src/`: **0**
- `localStorage` usage: **Strictly restricted** to `src/lib/storage.ts` (allowlist: `svh360_lang`, `svh360_demo_user_id`, `svh360_theme`, `svh360_text_scale` + PHI regex block).
- Frontend secrets (`service_role`, `GEMINI_API_KEY`, private keys): **0 hits in `src/`** (`GEMINI_API_KEY` referenced only inside `supabase/functions/ai-gateway/index.ts` via `Deno.env.get`).

## 3. Dependency Vulnerability Audit (`npm audit`)
- **Production Runtime (`npm audit --omit=dev`) — 2 Advisories**:
  - `i18next <26.3.4` (Moderate, `GHSA-6jcc-5g8w-32mx`) — requires breaking major upgrade (`27.x`).
  - `zod <4.6.6` (High, `GHSA-mrhx-c7xc-m3w5`) — requires breaking major upgrade (`4.x`).
- **Dev-Only (`npm audit`) — 11 Additional Advisories**:
  - `tinypool <=2.1.1` (Critical — Vitest worker pool, dev/CI only), `@vitest/mocker` / `vitest` / `esbuild` / `vite-node` (Moderate — requires `vitest@5.x`), `parse5` / `jsdom` (High — requires `jsdom@29.x`), `glob` / `minimatch` (Moderate — non-breaking fix available in build tooling).
- **Policy Compliance**: `npm audit fix --force` was **NOT** executed. Schedule a dedicated major-version upgrade branch (`i18next@27`, `zod@4`, `vitest@5`, `jsdom@29`) before broad commercial SaaS rollout.
