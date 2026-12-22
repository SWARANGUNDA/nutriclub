# SVH 360 — V2 Database Changes Ledger

> **Immutability Rule**: Migrations `0001` through `0007` are finalized and NEVER modified. Every V2 schema change is applied as a new incremental SQL migration from `0008_*.sql` through `0014_*.sql`.

## Baseline Migrations (`0001`–`0007`, Verified on PostgreSQL 15)
| Migration | Purpose |
|---|---|
| `0001_p0_foundation_multi_tenancy_compliance.sql` | Profiles, clubs, club_members, club_settings, policy_versions, consents, audit_logs, data_requests, retention_policies, support_tickets/messages, storage buckets |
| `0002_p1_core_club_operations.sql` | Coaches, customers, customer_preferences, membership_plans, memberships, adjustments, attendance, serving_transactions, body_reports/measurements/revisions, products/batches/inventory_tx, sales/payments/receipts/expenses/refunds, commissions/payouts, legacy `record_attendance_and_deduct_serving` |
| `0003_p2_ai_wellness.sql` | knowledge_sources, ai_assessments, ai_usage |
| `0004_p3_growth_community.sql` | offers, offer_redemptions, challenges, challenge_participants, result_stories, leads, referrals, notifications |
| `0005_p4_saas_monetisation.sql` | saas_plans, plan_entitlements, saas_subscriptions, saas_payments, usage_records, platform_announcements |
| `0006_triggers_rpcs_storage_and_complete_rls.sql` | `handle_new_user` trigger, `coach_follow_ups`, complete RLS coverage, P1–P4 RPCs |
| `0007_hardening_rls_composite_fks_and_rpcs.sql` | Consent-withdrawal helpers, anon-safe story consent, 15 composite FKs, strict scoped storage policies, `correct_attendance_record`, `verify_club_upi_sale`, `get_club_ai_usage_month`, hardened refund cap & validation |

## V2 Incremental Migrations (`0008`–`0014`, Verified on PostgreSQL 15)
| Migration | Phase | Key Tables / Columns / RPCs | Status |
|---|---|---|---|
| `0008_p5_smartserve.sql` | P5 | Scoped `body_reports_select_scoped` & `ai_assessments_scoped` `TO authenticated`; membership wallet columns; `membership_payments`, `membership_freezes`; Smart Attendance columns (`session_slot`, `attendance_type`, `deduction_mode`, `idempotency_key`, `sync_status`); `club_flavours`, `daily_token_counters`, `serving_orders`; atomic RPCs `freeze_membership`, `resume_membership`, `record_membership_partial_payment`, `create_smartserve_order`, `advance_serving_order_status`, `get_admin_action_centre` | Completed & Verified (Postgres 15) |
| `0009_p6_wellness_passport.sql` | P6 | `measurement_definitions`, `report_exports`, `transformation_photos`, `appointments`, `trial_conversions`, `convert_trial_to_monthly` | Completed & Verified (Postgres 15) |
| `0010_p7_inventory_financial_intelligence.sql` | P7 | `product_recipes`, `recipe_ingredients`, `suppliers`, `purchase_orders`, `wastage_logs`, `stock_audits`, `cash_registers` (with tenant-aware composite FKs) + idempotent FEFO `deduct_order_inventory_fefo` linked to `serving_orders.inventory_deducted` | Completed & Verified (Postgres 15) |
| `0011_p9_customer_engagement.sql` | P9 | `habit_logs`, `points_ledger`, `gift_cards`, `community_polls`, `poll_votes`, `club_events`, `event_registrations`, `customer_feedback` (with tenant-aware composite FKs) + `log_habit_and_award_points` idempotent daily award RPC | Completed & Verified (Postgres 15) |
| `0012_p10_communication_marketing.sql` | P10 | `whatsapp_templates`, `notification_preferences`, `marketing_drafts` with strict role-scoped RLS | Completed & Verified (Postgres 15) |
| `0013_p12_commercial_saas.sql` | P12 | `club_themes`, `club_branches`, `saas_invoices`, `feature_flags`, `club_feature_flags`, `custom_report_templates` + default feature flags seed | Completed & Verified (Postgres 15) |
| `0014_p13_advanced_integrations.sql` | P13 | `family_groups`, `family_group_members`, `direct_messages`, `indian_food_reference` (10 seeded items), `integration_configs` with strict participant-only DM RLS | Completed & Verified (Postgres 15) |
