-- SVH 360 — RLS & Multi-Tenant Isolation Verification Script
-- Run against local Supabase / PostgreSQL test instance with psql

BEGIN;

-- Verify RLS is enabled on all P0 tenant tables
DO $$
DECLARE
  v_table TEXT;
  v_rls_enabled BOOLEAN;
BEGIN
  FOREACH v_table IN ARRAY ARRAY[
    'profiles', 'clubs', 'club_members', 'club_settings',
    'policy_versions', 'consents', 'audit_logs',
    'data_requests', 'retention_policies', 'support_tickets', 'support_messages'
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
