# SVH 360 — P14.7 Production Deployment Guide (₹0 Target Stack)

## Architecture
- **Frontend**: Cloudflare Pages (free tier, global CDN, automatic HTTPS)
- **Backend / Auth / DB / Storage / Edge Functions**: Supabase Free Tier (`ap-south-1` Mumbai recommended)
- **CI**: GitHub Actions (`.github/workflows/ci.yml`)

## Step-by-Step Deployment Checklist
1. **Supabase Project Setup**
   - Create a free-tier project in `ap-south-1` (Mumbai).
   - Copy `Project URL` and `anon public key` ONLY (never `service_role` in frontend!).
2. **Apply Database Migrations (`0001`–`0014`)**
   - Run strictly in numeric order (`supabase db push` or SQL Editor): `0001_*.sql` → `0014_*.sql`.
   - Confirm `91/91` public tables have RLS enabled.
   - **Do NOT run `supabase/seed.sql` in production.**
3. **Deploy Edge Functions**
   - `supabase functions deploy signed-storage-url` (set secret `ALLOWED_ORIGIN=https://<your-domain>`)
   - `supabase functions deploy export-user-data`
   - `supabase functions deploy ai-gateway` (leave `GEMINI_API_KEY` unset for ₹0 deterministic/local-only mode)
4. **Supabase Auth & Storage**
   - Enable Email/Password; configure Site URL & Redirect URLs for your Cloudflare Pages domain.
   - Enforce TOTP MFA enrollment for all `club_admin` and `super_admin` accounts.
   - Verify buckets (`body-reports`, `payment-proofs`, `story-media`) are **private**.
5. **Cloudflare Pages Build & Env Vars**
   - Build command: `npm run build`
   - Output directory: `dist`
   - Required production env vars:
     - `VITE_SUPABASE_URL=<project-url>`
     - `VITE_SUPABASE_ANON_KEY=<anon-key>`
     - `VITE_APP_ENV=production`
     - `VITE_ENABLE_DEMO_MODE=false`
   - Safety check: If env vars are missing, SVH 360 **halts on "Production Backend Not Configured"** and never falls back to demo data.
6. **Custom Domain, Headers & Monitoring**
   - `public/_redirects` handles SPA fallback (`/* /index.html 200`).
   - `public/_headers` enforces `X-Frame-Options: DENY`, `nosniff`, HSTS, `camera=(self), microphone=(self)`.
   - Monitor Supabase Dashboard (DB size, Auth errors, Edge Function logs) and Cloudflare Pages Web Analytics (free, cookie-less, zero PHI).
7. **Free-Tier Limits to Watch (₹0 Mode)**
   - Supabase Free: 500 MB database, 1 GB file storage, 50,000 MAUs, projects pause after 7 days of zero activity (keep healthy with regular morning club usage).
   - Cloudflare Pages Free: 500 builds/month, unlimited static bandwidth.
   - WebP client-side compression keeps transformation/report photo storage small.
