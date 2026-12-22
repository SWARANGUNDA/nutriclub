# SVH 360 — API & RPC Specification

SVH 360 communicates with PostgreSQL through the **Supabase PostgREST API (RLS-enforced)**, **PostgreSQL SECURITY DEFINER RPCs** (with explicit auth/tenant/role validation), and **Supabase Edge Functions** for privileged server-side workflows.

## 1. Core Database RPCs (Atomic Transactions)
| RPC Name | Caller Roles | Purpose |
|---|---|---|
| `create_club_onboarding(...)` | Authenticated User / Super Admin | Atomically creates `clubs`, `club_settings`, `usage_records`, initial `club_members` admin link, and trial `saas_subscriptions` (when Starter plan exists). |
| `record_attendance_and_deduct_serving(p_club_id, p_customer_id, p_method, p_f1_count, p_afresh_count)` | Club Admin / Assigned Permitted Coach / Validated QR Self Check-in | Validates active membership, serving counts, and duplicate check-in window; inserts `attendance` and `serving_transactions`, decrements balances, writes `audit_logs`. |
| `correct_attendance_record(p_club_id, p_attendance_id, p_status, p_reason)` | Club Admin | Marks attendance `corrected`/`voided`; restores deducted servings and writes reversal `serving_transactions` & `audit_logs` when voided. |
| `confirm_body_report(...)` | Club Admin / Assigned Permitted Coach (consent-checked) | Saves confirmed report + calculated BMI measurements, verifies `coach_health_access` consent for coaches, logs `audit_logs`. |
| `revise_body_report(p_club_id, p_report_id, p_weight_kg, p_body_fat_pct, p_reason)` | Club Admin | Preserves prior values in `report_revisions`, recalculates BMI, updates `report_measurements`, logs `audit_logs`. |
| `record_sale_and_payment(...)` | Club Admin | Validates inputs & customer club ownership; creates `sales`, `sale_items`, `payments`, `receipts`; computes genuine-sale `commissions` for verified cash sales; logs `audit_logs`. |
| `verify_club_upi_sale(p_club_id, p_sale_id, p_approved)` | Club Admin | Updates manual UPI verification status, accrues genuine-sale commission on approval if not already created, logs `audit_logs`. |
| `process_refund_reversal(p_club_id, p_sale_id, p_amount_paise, p_reason)` | Club Admin | Enforces cumulative refund <= paid total, supports partial & full refunds, reverses linked accrued `commissions`, logs `audit_logs`. |
| `verify_saas_upi_payment(p_payment_id, p_approved)` | Super Admin | Verifies manual UPI payment proof, activates/renews `saas_subscriptions`, records platform `audit_logs`. |
| `get_club_ai_usage_month(p_club_id)` | Authenticated / Edge Function | Counts club AI usage records for the current calendar month to enforce SaaS monthly limits. |

## 2. Edge Functions (`supabase/functions/`)
- `export-user-data`: Generates user-scoped JSON export (profile, club memberships, customer profiles, memberships, attendance, body reports, payments/receipts, offers, challenges, stories, consents, data requests) without leaking other tenants or private club margins.
- `ai-gateway`: Optional server-side proxy enforcing `ALLOWED_ORIGIN`, AI consent check, medical safety blocking, PII scrubbing, monthly `ai_usage` quota rate-limiting, `geminiRes.ok` fallback, and output sanitizing.
- `signed-storage-url`: Verifies JWT, `{club_id}/{owner_user_id}/{file}` path convention, club role, ownership, and `coach_health_access` / `public_stories` consent before issuing 60s signed URLs.

## 3. Input Validation & Error Contract
- All client forms and API payloads validated via shared **Zod** schemas (`src/schemas/`).
- Standardised error shape `{ code, message, fieldErrors?, actionableHint }`—never exposing stack traces, SQL errors, or PHI in error telemetry.
