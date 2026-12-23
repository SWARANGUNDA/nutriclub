# SVH 360 / NutriClub — V2 Deployment Readiness

- **Frontend Hosting**: Cloudflare Pages (`npm run build` → `dist/`), `public/_redirects` SPA fallback, `public/_headers` (HSTS, `X-Frame-Options: DENY`, `nosniff`, `camera=(self), microphone=(self)`).
- **Production Lockout Verified**: Built `dist/` without Supabase credentials strictly renders `"Production Backend Not Configured"` (`PROD_DEMO_BLOCKED=true`).
- **Database Migration Order**: Apply `0001`–`0014` (baseline, verified on Docker Postgres 15) followed by `0015`, `0016`, `0017` (additive V2 migrations — verify in staging/Docker once Docker Desktop is running).
- **Edge Functions**: Deploy `signed-storage-url`, `export-user-data`, and updated `ai-gateway` (leave `GEMINI_API_KEY` unset for ₹0 deterministic local mode).
- **Estimated Operating Cost**: **₹0 / month** on Supabase Free + Cloudflare Pages Free + GitHub Free.
