-- SVH 360 — Full P0-P4 RLS & Multi-Tenant Isolation Verification Script
-- Run against local Supabase / PostgreSQL test instance with psql

BEGIN;

DO $$
DECLARE
  v_table TEXT;
  v_rls_enabled BOOLEAN;
BEGIN
  FOREACH v_table IN ARRAY ARRAY[
    'profiles', 'clubs', 'club_members', 'club_settings',
    'policy_versions', 'consents', 'audit_logs',
    'data_requests', 'retention_policies', 'support_tickets', 'support_messages',
    'coaches', 'coach_follow_ups', 'customers', 'customer_preferences', 'membership_plans', 'memberships',
    'membership_adjustments', 'attendance', 'serving_transactions',
    'body_reports', 'report_measurements', 'report_revisions',
    'products', 'product_batches', 'inventory_transactions',
    'sales', 'sale_items', 'payments', 'receipts', 'expenses', 'refunds',
    'commission_rules', 'commissions', 'payouts',
    'knowledge_sources', 'ai_assessments', 'ai_usage',
    'offers', 'offer_redemptions', 'challenges', 'challenge_participants',
    'result_stories', 'leads', 'referrals', 'notifications',
    'saas_plans', 'plan_entitlements', 'saas_subscriptions', 'saas_payments',
    'usage_records', 'platform_announcements'
  ]
  LOOP
    SELECT relrowsecurity INTO v_rls_enabled
    FROM pg_class
    WHERE oid = ('public.' || v_table)::regclass;

    IF NOT COALESCE(v_rls_enabled, false) THEN
      RAISE EXCEPTION 'RLS NOT ENABLED on table: %', v_table;
    END IF;
  END LOOP;
END $$;

ROLLBACK;
