# SVH 360 — API & RPC Specification

SVH 360 communicates with PostgreSQL through the **Supabase PostgREST API (RLS-enforced)**, **PostgreSQL SECURITY DEFINER RPCs** (with explicit auth/tenant/role validation), and **Supabase Edge Functions** for privileged server-side workflows.

## 1. Core Database RPCs (Atomic Transactions)
| RPC Name | Caller Roles | Purpose |
|---|---|---|
| `create_club_onboarding(...)` | Authenticated User / Super Admin | Atomically creates `clubs`, `club_settings`, initial `club_members` admin link, and trial `saas_subscriptions`. |
| `record_attendance_and_deduct_serving(p_club_id, p_customer_id, p_method, p_beverages)` | Club Admin / Permitted Coach / Validated QR Self Check-in | Validates active membership & duplicate check-in window, inserts `attendance`, inserts `serving_transactions`, decrements `f1_remaining`/`afresh_remaining`, writes `audit_logs`. |
| `confirm_body_report(p_club_id, p_report_id, p_measurements, p_reason)` | Club Admin / Permitted Coach | Saves confirmed report measurements, records `report_revisions` if editing an existing confirmed report. |
| `record_sale_and_payment(p_club_id, p_items, p_payment_method, p_upi_ref)` | Club Admin | Creates `sales`, `sale_items`, `payments`, deducts `product_batches` FIFO/selected batch, issues `receipts`, and computes eligible transaction `commissions`. |
| `process_refund_reversal(p_club_id, p_payment_id, p_amount_paise, p_reason)` | Club Admin | Records `refunds`, adjusts payment/sale status, reverses linked `commissions`, logs `audit_logs`. |
| `verify_saas_upi_payment(p_payment_id, p_approved, p_notes)` | Super Admin | Verifies manual UPI payment proof, activates/renews `saas_subscriptions`, records `audit_logs`. |

## 2. Edge Functions (`supabase/functions/`)
- `export-user-data`: Generates user-scoped JSON export (personal profile, consents, attendance, body reports, payments) without leaking other tenants or club confidential financials.
- `ai-gateway`: Optional server-side proxy enforcing rate limits, AI consent check, `ai_usage` metering, and PII scrubbing before calling approved providers.
- `signed-storage-url`: Verifies club membership + role + consent before issuing short-lived (60s) signed URLs for private report/receipt/story images.

## 3. Input Validation & Error Contract
- All client forms and API payloads validated via shared **Zod** schemas (`src/schemas/`).
- Standardised error shape `{ code, message, fieldErrors?, actionableHint }`—never exposing stack traces, SQL errors, or PHI in error telemetry.
