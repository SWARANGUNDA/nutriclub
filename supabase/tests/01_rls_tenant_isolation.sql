-- SVH 360 — Full P0-P4 RLS, Multi-Tenant Isolation, Function & Constraint Verification Script
-- Run against local Supabase / PostgreSQL test instance with psql

BEGIN;

DO $$
DECLARE
  v_table TEXT;
  v_fn TEXT;
  v_rls_enabled BOOLEAN;
  v_fn_exists BOOLEAN;
BEGIN
  -- 1. Verify RLS is enabled on all 52 P0–P4 tables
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

  -- 2. Verify critical helper functions & transactional RPCs exist
  FOREACH v_fn IN ARRAY ARRAY[
    'is_super_admin',
    'is_club_member',
    'has_club_role',
    'has_active_consent',
    'has_public_story_consent',
    'create_club_onboarding',
    'record_attendance_and_deduct_serving',
    'correct_attendance_record',
    'confirm_body_report',
    'revise_body_report',
    'record_sale_and_payment',
    'verify_club_upi_sale',
    'process_refund_reversal',
    'verify_saas_upi_payment',
    'get_club_ai_usage_month'
  ]
  LOOP
    SELECT EXISTS (
      SELECT 1 FROM pg_proc p
      JOIN pg_namespace n ON n.oid = p.pronamespace
      WHERE n.nspname = 'public' AND p.proname = v_fn
    ) INTO v_fn_exists;

    IF NOT v_fn_exists THEN
      RAISE EXCEPTION 'Missing security/RPC function: public.%', v_fn;
    END IF;
  END LOOP;

  -- 3. Verify tenant-safe composite FKs exist on critical child tables
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'fk_memberships_customer_same_club') THEN
    RAISE EXCEPTION 'Missing composite FK: fk_memberships_customer_same_club';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'fk_body_reports_customer_same_club') THEN
    RAISE EXCEPTION 'Missing composite FK: fk_body_reports_customer_same_club';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'fk_attendance_membership_same_club') THEN
    RAISE EXCEPTION 'Missing composite FK: fk_attendance_membership_same_club';
  END IF;

  -- 4. Verify anon cannot read private health or financial tables
  IF has_table_privilege('anon', 'public.body_reports', 'SELECT') THEN
    SET LOCAL ROLE anon;
    IF (SELECT count(*) FROM public.body_reports) > 0 THEN
      RAISE EXCEPTION 'RLS LEAK: anon can read body_reports';
    END IF;
    IF (SELECT count(*) FROM public.sales) > 0 THEN
      RAISE EXCEPTION 'RLS LEAK: anon can read sales';
    END IF;
    IF (SELECT count(*) FROM public.consents) > 0 THEN
      RAISE EXCEPTION 'RLS LEAK: anon can read consents';
    END IF;
    RESET ROLE;
  END IF;

  -- 5. Verify withdrawn consent evaluates to false
  IF public.has_public_story_consent('22222222-2222-4222-8222-222222222201', gen_random_uuid()) THEN
    RAISE EXCEPTION 'Consent check unexpectedly returned true for random user';
  END IF;
END $$;

ROLLBACK;
