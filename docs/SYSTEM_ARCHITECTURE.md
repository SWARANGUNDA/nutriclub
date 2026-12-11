# SVH 360 — System Architecture

## 1. Architectural Pattern
SVH 360 uses a **modular feature-based SPA/PWA frontend** backed by **Supabase (PostgreSQL + RLS + Auth + Private Storage + Edge Functions)** — avoiding unnecessary microservices while keeping strict separation of concerns.

```
Users (Customer / Coach / Club Admin / Super Admin / Public)
  │ HTTPS (Cloudflare Pages)
  ▼
React + Vite + TypeScript (Strict) Frontend
  ├── Feature Modules (auth, dashboard, customers, coaches, memberships,
  │                    attendance, reports, products, inventory, business,
  │                    ai-wellness, offers, challenges, result-stories,
  │                    crm, notifications, compliance, saas, support)
  ├── Deterministic Intelligence Engine & Tesseract.js OCR (Browser)
  ├── AI Provider Abstraction (Rule-based / Local Ollama / Edge Function)
  └── TanStack Query + React Hook Form + Zod + i18next (en, te, hi)
  │
  ├── Supabase JS Client (Anon Key + User JWT only — NEVER service_role)
  ▼
Supabase Backend
  ├── Supabase Auth (Email/Password, Session, Admin TOTP MFA)
  ├── PostgreSQL + Row Level Security (Mandatory Tenant & Role Boundary)
  ├── Atomic PostgreSQL RPC Functions (Attendance + Serving Deduction,
  │                                    Sales/Refunds, Commission Calc)
  ├── Supabase Storage (Private Buckets + Signed URLs + File Validation)
  └── Edge Functions (Rate-limited privileged ops, AI gateway, Data Export)
```

## 2. Multi-Tenancy Model
- Every tenant-owned table includes `club_id UUID NOT NULL REFERENCES clubs(id)`.
- Composite unique constraints `(club_id, id)` allow tenant-aware foreign keys so a record in Club A can never link to a record in Club B.
- Helper SQL functions (`current_user_id()`, `is_super_admin()`, `has_club_role(club_id, roles[])`, `is_club_member(club_id)`) drive RLS policies.
- Active club context is resolved from verified `club_members` rows for the authenticated user (`auth.uid()`), never blindly trusted from frontend state or URL params.

## 3. Offline / Demo Resilience & PWA Boundaries
- PWA service worker caches static app shell assets (`JS`, `CSS`, `fonts`, `icons`) ONLY.
- **Strict Rule**: API responses containing health metrics, body reports, payments, or customer PII are **never** cached in the service worker or unencrypted `localStorage`.
- During local development prior to live Supabase binding (`VITE_ENABLE_DEMO_MODE=true`), a synthetic in-memory/sandboxed repository adapter matching the exact service interfaces enables deterministic verification and testing without hardcoding mock logic over real Supabase services.

## 4. Transactional Integrity
- **Attendance Check-in**: PostgreSQL `record_attendance_and_deduct_serving(...)` executes inside one transaction: verifies active membership, checks duplicate check-in window, inserts `attendance`, inserts `serving_transactions`, decrements `remaining_servings`, and writes `audit_logs`.
- **Financials**: All monetary columns use `BIGINT` minor units (`amount_paise`). Totals, GST/taxes (when configured), refunds, and commissions are computed server-side/RPC-side without floating-point arithmetic.
