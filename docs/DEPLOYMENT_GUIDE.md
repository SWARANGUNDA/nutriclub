# SVH 360 — Deployment Guide (₹0 Free-Tier Stack)

## 1. Prerequisites
1. **GitHub Repository**: `https://github.com/SWARANGUNDA/nutriclub.git` (private recommended before production).
2. **Supabase Free Project**: Create a free-tier project in Supabase (`ap-south-1` Mumbai region recommended for lowest latency in India).
3. **Cloudflare Pages Free Account**: Connect the GitHub repo for automatic builds (`npm run build`, output directory `dist`).

## 2. Supabase Setup Steps
1. Create a new Supabase project and copy:
   - `Project URL` → `VITE_SUPABASE_URL`
   - `anon public key` → `VITE_SUPABASE_ANON_KEY`
2. Never put `service_role` in frontend env vars or `.env` committed to git.
3. Apply SQL migrations in `supabase/migrations/` in numeric order using the Supabase CLI (`supabase db push`) or Supabase SQL Editor.
4. Create private storage buckets (`body-reports`, `payment-proofs`, `story-media`) via the migration/storage setup script.
5. Configure Supabase Auth: enable Email/Password, set Site URL to your Cloudflare Pages URL, and enable TOTP MFA for Admin accounts.
6. Only seed synthetic demo data (`supabase/seed.sql`) in development/staging—never in production.

## 3. Cloudflare Pages Deployment
1. Build command: `npm run build`
2. Build output directory: `dist`
3. Add environment variables in Cloudflare Pages dashboard:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
   - `VITE_APP_ENV=production`
   - `VITE_ENABLE_DEMO_MODE=false`
4. Configure SPA fallback (`public/_redirects`: `/* /index.html 200`) and security headers (`public/_headers`: CSP, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`).

## 4. Pre-Production Checklist
- [ ] All P0–P4 tests pass (`npm test`, `npm run typecheck`, `npm run lint`, `npm run build`).
- [ ] Backup & restore tested on staging database.
- [ ] Legal/privacy drafts reviewed by qualified counsel.
- [ ] `VITE_ENABLE_DEMO_MODE=false` verified in production.
