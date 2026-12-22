# SVH 360 — P14.5 UI/UX, Responsive & Performance Report

## 1. 8-Viewport Responsive Matrix (`tests/e2e/p14-responsive-matrix.spec.ts`)
| Viewport | Public Home Overflow | Customer Dashboard Overflow | Status |
|---|---|---|---|
| `320 × 640` | None | None *(fixed header spacing + `min-w-0` grid track)* | **PASS** |
| `360 × 740` | None | None | **PASS** |
| `393 × 851` | None | None | **PASS** |
| `430 × 932` | None | None | **PASS** |
| `768 × 1024` | None | None | **PASS** |
| `1024 × 768` | None | None | **PASS** |
| `1366 × 768` | None | None | **PASS** |
| `1920 × 1080` | None | None | **PASS** |

## 2. Accessibility, Themes & Navigation Verification
- **Customer Primary Navigation**: Strictly **3 primary items** (`Progress | Reports | Attendance`) verified by unit test & E2E.
- **Dark & Light Themes**: Toggle verified in DOM (`html.dark` class applied & persisted via `src/lib/storage.ts`).
- **Large-Text Accessibility Mode**: Toggle verified in DOM (`html.text-scale-lg` `112.5%` scaling).
- **Reduced Motion**: `@media (prefers-reduced-motion: reduce)` CSS rule disables mesh drift and transitions; React wrapped in `<MotionConfig reducedMotion="user">`.
- **SEO & Image Accessibility (Public Home)**: `lang="en"`, `<meta name="description">` present, `h1Count = 1`, `4` images with **`0` missing `alt` attributes**, **`0` console errors**.
- **PWA / Offline**: `vite-plugin-pwa` generated `dist/sw.js` with **74 precached entries (`3629.80 KiB`)** and `NetworkOnly` exclusions for Supabase API/Auth/Storage/Functions (never caches PHI). `NetworkStatusBanner.tsx` alerts users offline. *(Note: manifest currently uses `favicon.svg`; add `192x192` & `512x512` PNG icons before broad Android install campaigns.)*

## 3. Actual Measured Performance Metrics
> **Honest Disclosure**: **Lighthouse CLI is not installed** on this workstation, so Lighthouse category scores (Performance/Accessibility/Best Practices/SEO) are marked **UNMEASURED locally** (recommended to run via Chrome DevTools / CI Lighthouse against the live Cloudflare Pages staging URL once deployed). Actual measured Chromium metrics below:

| Target | `dclMs` | `loadMs` | `fcpMs` | Console Errors | Notes |
|---|---|---|---|---|---|
| Public Home (`localhost:5173`, dev server) | `415 ms` | `417 ms` | `796 ms` | `0` | `1` `<h1>`, `4` images (`0` missing `alt`) |
| Unconfigured Production Build (`vite preview` `dist/`) | `1742 ms` | `1773 ms` | `1828 ms` | `0` | Cold first load; strictly rendered `"Production Backend Not Configured"` (`PROD_DEMO_BLOCKED=true`) |

- **Chunk Optimization**: Route-level `React.lazy` splitting + Vite `manualChunks` (`vendor-react`, `vendor-query-forms`, `vendor-charts`, `vendor-supabase`). Large chunks remain lazy-loaded only on AI Vision (`mobilenet`/`graph_model` / `dist` TF.js).
