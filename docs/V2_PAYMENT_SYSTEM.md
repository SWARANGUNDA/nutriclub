# SVH 360 / NutriClub — V2 Instalment Payment & Customer Dues System

- **Multiple Instalments**: Example ₹6,500 monthly pass → ₹3,000 paid (₹3,500 due) → ₹2,000 paid (₹1,500 due) → ₹1,500 paid (₹0 due → `FULLY PAID`).
- **Methods & Statuses**: `cash`, `upi`, `bank_transfer`, `other`; statuses `pending_verification`, `verified`, `rejected`, `refunded`.
- **Duplicate Reference Protection**: Unique partial index `idx_membership_payments_unique_ref` on `(club_id, reference_no)`.
- **Follow-Ups & Dues Dashboard**: `payment_followups` table + `/admin/v2-business` → **Dues & Instalments** tab showing paid, remaining due, promised date, days overdue, and manual **EN / TE / HI WhatsApp (`wa.me`)** reminder links (zero auto-send).
