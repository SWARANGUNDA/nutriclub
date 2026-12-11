# AGENTS.md — SVH 360 Permanent Project Instructions

## 1. Mission & Identity
- **Platform**: **SVH 360** — a production-oriented, multi-tenant, AI-powered nutrition and wellness SaaS platform associated with **SVH Nutrition Centre** (India).
- **Branding**: Use **SVH Nutrition Centre** / **SVH 360** branding. Do not present SVH 360 as an official Herbalife software product. Where product identification is required, use accurate, authorised descriptions without inventing ingredients, nutritional values, or medical claims.

## 2. Non-Negotiable Constraints
1. **Zero-Cost First**: ₹0 initial development and deployment target. Use open-source libraries and free tiers (Cloudflare Pages, Supabase free tier, GitHub, Tesseract.js, local deterministic intelligence, optional Ollama). Never activate paid APIs, paid templates, or billable cloud resources without explicit approval.
2. **No PHP / cPanel**: Stack is strictly React + Vite + TypeScript (strict) + Tailwind CSS + shadcn/ui + Supabase (PostgreSQL + RLS + Auth + Storage + Edge Functions).
3. **No Unnecessary Microservices**: Keep a clean modular monolith frontend with Supabase backend and PostgreSQL transactions/RPCs.
4. **Multi-Tenancy from Day One**: Every tenant-owned record carries `club_id`. Enforce isolation via PostgreSQL Row Level Security (RLS), tenant-aware composite FKs/constraints, validated membership checks, and private storage policies. Never trust client-supplied `club_id` without server/RLS verification.
5. **Security & Privacy**:
   - Never expose Supabase `service_role` keys, API secrets, or database passwords in frontend code or git.
   - Never store sensitive customer health records in unencrypted `localStorage` or cache private health reports in the PWA service worker.
   - Never log customer health information in console logs, analytics events, or error trackers.
   - Super Admin must NOT automatically have unrestricted access to individual customer health records or private club margins/transactions.
6. **Financial Integrity**:
   - Always use integer minor currency units (`paise`, `BIGINT`) or exact `NUMERIC` types in PostgreSQL. Never use floating-point math for money.
   - Never hardcode membership prices, durations, serving counts, commission percentages, or SaaS plan limits—keep all policies configurable in database tables.
   - Never implement recruitment-based compensation. Commissions apply only to legally permitted genuine transactions.
7. **AI Safety & Deterministic Math**:
   - Never rely on an LLM for mathematical calculations (BMI, deltas, percentages, trends); use the TypeScript deterministic intelligence engine.
   - Never save unconfirmed Tesseract.js OCR values as verified body composition measurements.
   - Never diagnose, prescribe, recommend stopping medication, claim supplements cure disease, or guarantee weight loss.
   - Do not send identifiable customer health data to unapproved external AI APIs. Gemini free-tier is restricted to synthetic development data unless appropriate production privacy terms are verified.
8. **Scope Discipline (P0–P4 Only)**:
   - Implement P0 (Foundation & Compliance), P1 (Core Club Ops), P2 (AI Wellness), P3 (Growth & Community), and P4 (SaaS Monetisation).
   - **P5 is strictly OUT OF SCOPE** (virtual clubs, consultation marketplaces, corporate wellness, paid academies, white-label licensing, native mobile apps).
9. **No Fake Functionality**:
   - Do not implement non-functional buttons or silently replace real implementations with mocks.
   - Preserve all existing working functionality during subsequent stages.
   - Use synthetic data during development; never introduce real customer PII/PHI before security and backup restoration are verified.

## 3. UI/UX & Navigation Rules
- **Design Palette**: Primary forest green `#153F32`, Secondary emerald `#29966C`, App background `#F6F8F7`, Surface `#FFFFFF`, Primary text `#17251F`. Inter/Geist typography with Telugu & Hindi fallbacks.
- **Minimal Role Navigation**:
  - Public: `Home | About | Our Services | Result Stories` + `Book a Trial` + `Login`
  - Customer: `Dashboard | AI Wellness | Products | Result Stories` (+ Notification + Profile dropdown)
  - Coach: `Dashboard | My Network | AI Wellness | Products | Result Stories` (+ Notification + Profile dropdown)
  - Club Admin: `Dashboard | Management | Business | Community` (+ Notification + Profile dropdown)
  - Super Admin: `Overview | Clubs | Billing | Platform` (+ Notification + Profile dropdown)
- **Strict Customer Dashboard Rule**: Only 3 primary functional sections (**Progress tracking**, **Attendance tracking**, **Body analysis report history**) plus the **Amazon-style promotional carousel** near the top for offers & challenges. Never add separate primary nav items for attendance, reports, offers, challenges, memberships, payments, or settings.

## 4. Development & Verification Discipline
- Work stage by stage (`Stage 0` → `Stage 6`).
- After every stage: run lint, TypeScript typecheck, unit/integration tests, production build, verify UI/responsiveness, update `docs/PROGRESS.md` & `docs/CHANGELOG.md`, and push to `origin main`.
- Document unresolved business decisions in `docs/OPEN_DECISIONS.md` rather than inventing final policies.
