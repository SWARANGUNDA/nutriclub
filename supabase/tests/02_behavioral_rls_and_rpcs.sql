-- SVH 360 — Behavioral Multi-Tenant RLS, Consent Withdrawal, Composite FK & RPC Verification
-- Executes entirely inside a transaction and rolls back cleanly.

BEGIN;

DO $$
DECLARE
  v_club_a UUID := '22222222-2222-4222-8222-222222222201';
  v_club_b UUID := '22222222-2222-4222-8222-222222222202';
  v_plan_a UUID := '44444444-4444-4444-8444-444444444402';
  v_plan_b UUID := '44444444-4444-4444-8444-444444444403';

  v_u_super   UUID := 'aaaaaaaa-0000-4000-8000-000000000001';
  v_u_admin_a UUID := 'aaaaaaaa-0000-4000-8000-000000000002';
  v_u_coach_a UUID := 'aaaaaaaa-0000-4000-8000-000000000003';
  v_u_cust_a  UUID := 'aaaaaaaa-0000-4000-8000-000000000004';
  v_u_cust_a2 UUID := 'aaaaaaaa-0000-4000-8000-000000000005';
  v_u_admin_b UUID := 'bbbbbbbb-0000-4000-8000-000000000002';
  v_u_cust_b  UUID := 'bbbbbbbb-0000-4000-8000-000000000004';

  v_coach_a_id UUID;
  v_cust_a_id  UUID;
  v_cust_b_id  UUID;
  v_mem_a_id   UUID;
  v_att_id     UUID;
  v_rep_id     UUID;
  v_sale_id    UUID;
  v_f1_after   INTEGER;
  v_cnt        INTEGER;
  v_fk_failed  BOOLEAN := false;
  v_dup_failed BOOLEAN := false;
  v_cap_failed BOOLEAN := false;
  v_coach_blocked BOOLEAN := false;
  v_bmi        NUMERIC;
  v_story_id   UUID;
BEGIN
  -- 1. Trigger test: auth.users insert auto-creates profiles
  INSERT INTO auth.users (id, email, raw_user_meta_data) VALUES
    (v_u_super,   'super@test.local',   '{"full_name":"Platform Super","preferred_language":"en"}'),
    (v_u_admin_a, 'admin_a@test.local', '{"full_name":"Admin Alpha","preferred_language":"en"}'),
    (v_u_coach_a, 'coach_a@test.local', '{"full_name":"Coach Alpha","preferred_language":"te"}'),
    (v_u_cust_a,  'cust_a@test.local',  '{"full_name":"Customer Alpha","preferred_language":"en"}'),
    (v_u_cust_a2, 'cust_a2@test.local', '{"full_name":"Customer Alpha Two","preferred_language":"hi"}'),
    (v_u_admin_b, 'admin_b@test.local', '{"full_name":"Admin Beta","preferred_language":"en"}'),
    (v_u_cust_b,  'cust_b@test.local',  '{"full_name":"Customer Beta","preferred_language":"hi"}');

  SELECT count(*) INTO v_cnt FROM public.profiles WHERE id IN (v_u_super, v_u_admin_a, v_u_coach_a, v_u_cust_a, v_u_cust_b);
  IF v_cnt <> 5 THEN
    RAISE EXCEPTION 'handle_new_user trigger failed: expected 5 profiles, got %', v_cnt;
  END IF;

  UPDATE public.profiles SET is_super_admin = true WHERE id = v_u_super;

  INSERT INTO public.club_members (club_id, user_id, role) VALUES
    (v_club_a, v_u_admin_a, 'club_admin'),
    (v_club_a, v_u_coach_a, 'coach'),
    (v_club_a, v_u_cust_a,  'customer'),
    (v_club_a, v_u_cust_a2, 'customer'),
    (v_club_b, v_u_admin_b, 'club_admin'),
    (v_club_b, v_u_cust_b,  'customer');

  INSERT INTO public.coaches (club_id, user_id, coach_code, can_record_attendance, can_add_reports)
  VALUES (v_club_a, v_u_coach_a, 'C-A1', true, true)
  RETURNING id INTO v_coach_a_id;

  INSERT INTO public.customers (club_id, user_id, customer_code, assigned_coach_id, height_cm, wellness_goal, status)
  VALUES (v_club_a, v_u_cust_a, 'M-A1', v_coach_a_id, 174, 'fat_loss', 'active')
  RETURNING id INTO v_cust_a_id;

  INSERT INTO public.customers (club_id, user_id, customer_code, height_cm, wellness_goal, status)
  VALUES (v_club_b, v_u_cust_b, 'M-B1', 170, 'general_wellness', 'trial')
  RETURNING id INTO v_cust_b_id;

  INSERT INTO public.memberships (club_id, customer_id, plan_id, status, starts_on, ends_on, f1_total, f1_remaining, afresh_total, afresh_remaining, payment_status)
  VALUES (v_club_a, v_cust_a_id, v_plan_a, 'active', CURRENT_DATE - 1, CURRENT_DATE + 29, 30, 30, 30, 30, 'paid')
  RETURNING id INTO v_mem_a_id;

  INSERT INTO public.commission_rules (club_id, name, applies_to, rate_bps, is_active)
  VALUES (v_club_a, 'Test 5% Rule', 'membership_sale', 500, true);

  -- 2. Composite FK must block linking Club A customer to Club B plan
  BEGIN
    INSERT INTO public.memberships (club_id, customer_id, plan_id, status, starts_on, ends_on, f1_total, f1_remaining, afresh_total, afresh_remaining)
    VALUES (v_club_a, v_cust_a_id, v_plan_b, 'active', CURRENT_DATE, CURRENT_DATE + 4, 4, 4, 4, 4);
  EXCEPTION WHEN foreign_key_violation THEN
    v_fk_failed := true;
  END;
  IF NOT v_fk_failed THEN
    RAISE EXCEPTION 'SECURITY FAILURE: composite FK allowed cross-tenant plan link';
  END IF;

  -- Seed consents (initial grant for coach health + public stories)
  INSERT INTO public.consents (club_id, user_id, category, granted, granted_at, actor_user_id, created_at) VALUES
    (v_club_a, v_u_cust_a, 'coach_health_access', true, now() - interval '2 hours', v_u_cust_a, now() - interval '2 hours'),
    (v_club_a, v_u_cust_a, 'public_stories',      true, now() - interval '2 hours', v_u_cust_a, now() - interval '2 hours');

  -- Seed approved public story + storage objects
  INSERT INTO public.result_stories (club_id, user_id, author_display_name, title, story_text, rating, moderation_status)
  VALUES (v_club_a, v_u_cust_a, 'Aarav', 'Healthy Routine', 'Consistent mornings.', 5, 'approved')
  RETURNING id INTO v_story_id;

  INSERT INTO storage.objects (bucket_id, name) VALUES
    ('body-reports', v_club_a::text || '/' || v_u_cust_a::text || '/slip1.webp');

  -- 3. As Admin A: create confirmed body report, revise, record UPI sale, verify UPI, test partial refund cap
  PERFORM set_config('request.jwt.claim.sub', v_u_admin_a::text, true);
  EXECUTE 'SET LOCAL ROLE authenticated';

  v_rep_id := public.confirm_body_report(v_club_a, v_cust_a_id, 'initial', 'manual', 'Omron', 80.0, 174.0, 26.0, 10.0, 20.0, 1700, 34, 30.0);
  SELECT bmi INTO v_bmi FROM public.report_measurements WHERE report_id = v_rep_id;
  IF v_bmi <> 26.42 THEN
    RAISE EXCEPTION 'Expected deterministic BMI 26.42, got %', v_bmi;
  END IF;

  PERFORM public.revise_body_report(v_club_a, v_rep_id, 78.5, 25.2, 'Scale calibration fix');
  SELECT count(*) INTO v_cnt FROM public.report_revisions WHERE report_id = v_rep_id;
  IF v_cnt <> 1 THEN
    RAISE EXCEPTION 'Expected 1 report revision row, got %', v_cnt;
  END IF;

  v_sale_id := public.record_sale_and_payment(v_club_a, v_cust_a_id, 'membership', 'Monthly Plan', 1, 650000, 0, 'upi_manual', 'UTR-TEST-001');
  PERFORM public.verify_club_upi_sale(v_club_a, v_sale_id, true);

  SELECT count(*) INTO v_cnt FROM public.commissions WHERE sale_id = v_sale_id AND amount_paise = 32500 AND status = 'accrued';
  IF v_cnt <> 1 THEN
    RAISE EXCEPTION 'Expected accrued commission of 32500 paise after UPI verify, got % rows', v_cnt;
  END IF;

  -- Partial refund (300000 paise) succeeds and sets status = partial_refund
  PERFORM public.process_refund_reversal(v_club_a, v_sale_id, 300000, 'Partial adjustment');
  IF (SELECT status FROM public.sales WHERE id = v_sale_id) <> 'partial_refund' THEN
    RAISE EXCEPTION 'Expected sale status partial_refund';
  END IF;
  -- Over-refund (400000 more > 350000 remaining) must fail
  BEGIN
    PERFORM public.process_refund_reversal(v_club_a, v_sale_id, 400000, 'Too large');
  EXCEPTION WHEN OTHERS THEN
    v_cap_failed := true;
  END;
  IF NOT v_cap_failed THEN
    RAISE EXCEPTION 'FINANCIAL FAILURE: refund exceeded remaining paid total';
  END IF;
  -- Accrued commission must be reversed
  SELECT count(*) INTO v_cnt FROM public.commissions WHERE sale_id = v_sale_id AND status = 'reversed';
  IF v_cnt <> 1 THEN
    RAISE EXCEPTION 'Expected commission status reversed after refund';
  END IF;

  -- 4. Attendance atomic deduct + duplicate block + void restore
  v_att_id := public.record_attendance_and_deduct_serving(v_club_a, v_cust_a_id, 'manual', 1, 1);
  SELECT f1_remaining INTO v_f1_after FROM public.memberships WHERE id = v_mem_a_id;
  IF v_f1_after <> 29 THEN
    RAISE EXCEPTION 'Expected f1_remaining = 29 after check-in, got %', v_f1_after;
  END IF;

  BEGIN
    PERFORM public.record_attendance_and_deduct_serving(v_club_a, v_cust_a_id, 'manual', 1, 1);
  EXCEPTION WHEN unique_violation THEN
    v_dup_failed := true;
  END;
  IF NOT v_dup_failed THEN
    RAISE EXCEPTION 'Duplicate check-in was not blocked';
  END IF;

  PERFORM public.correct_attendance_record(v_club_a, v_att_id, 'voided', 'Duplicate entry corrected');
  SELECT f1_remaining INTO v_f1_after FROM public.memberships WHERE id = v_mem_a_id;
  IF v_f1_after <> 30 THEN
    RAISE EXCEPTION 'Expected f1_remaining restored to 30 after void, got %', v_f1_after;
  END IF;

  -- 5. Coach A WITH consent reads body report + private storage object
  EXECUTE 'RESET ROLE';
  PERFORM set_config('request.jwt.claim.sub', v_u_coach_a::text, true);
  EXECUTE 'SET LOCAL ROLE authenticated';
  IF (SELECT count(*) FROM public.body_reports WHERE id = v_rep_id) <> 1 THEN
    RAISE EXCEPTION 'Coach with active consent could not read assigned customer body report';
  END IF;
  IF (SELECT count(*) FROM storage.objects WHERE bucket_id = 'body-reports') <> 1 THEN
    RAISE EXCEPTION 'Coach with active consent could not read assigned body report file';
  END IF;

  -- 6. Customer A2 (same club, unrelated user) CANNOT read Customer A body report or storage file
  EXECUTE 'RESET ROLE';
  PERFORM set_config('request.jwt.claim.sub', v_u_cust_a2::text, true);
  EXECUTE 'SET LOCAL ROLE authenticated';
  IF (SELECT count(*) FROM public.body_reports) <> 0 THEN
    RAISE EXCEPTION 'RLS LEAK: unrelated same-club customer read another customer body_report';
  END IF;
  IF (SELECT count(*) FROM storage.objects WHERE bucket_id = 'body-reports') <> 0 THEN
    RAISE EXCEPTION 'STORAGE LEAK: unrelated same-club customer read another customer storage file';
  END IF;

  -- 7. Club B Admin CANNOT see Club A customers/sales/reports
  EXECUTE 'RESET ROLE';
  PERFORM set_config('request.jwt.claim.sub', v_u_admin_b::text, true);
  EXECUTE 'SET LOCAL ROLE authenticated';
  IF (SELECT count(*) FROM public.customers WHERE club_id = v_club_a) <> 0 THEN
    RAISE EXCEPTION 'TENANT LEAK: Club B admin saw Club A customer';
  END IF;
  IF (SELECT count(*) FROM public.sales WHERE club_id = v_club_a) <> 0 THEN
    RAISE EXCEPTION 'TENANT LEAK: Club B admin saw Club A sale';
  END IF;

  -- 8. Super Admin CANNOT see body_reports or private club sales
  EXECUTE 'RESET ROLE';
  PERFORM set_config('request.jwt.claim.sub', v_u_super::text, true);
  EXECUTE 'SET LOCAL ROLE authenticated';
  IF (SELECT count(*) FROM public.body_reports) <> 0 THEN
    RAISE EXCEPTION 'PRIVACY LEAK: Super Admin read individual body_reports';
  END IF;
  IF (SELECT count(*) FROM public.sales) <> 0 THEN
    RAISE EXCEPTION 'PRIVACY LEAK: Super Admin read private club sales';
  END IF;

  -- 9. Anonymous user CAN read approved story while consent active
  EXECUTE 'RESET ROLE';
  EXECUTE 'SET LOCAL ROLE anon';
  IF (SELECT count(*) FROM public.result_stories WHERE id = v_story_id) <> 1 THEN
    RAISE EXCEPTION 'Anon user could not read approved story with active public_stories consent';
  END IF;

  -- 10. Withdraw consents -> Coach loses body report & storage access; Anon loses public story access!
  EXECUTE 'RESET ROLE';
  INSERT INTO public.consents (club_id, user_id, category, granted, withdrawn_at, actor_user_id, created_at) VALUES
    (v_club_a, v_u_cust_a, 'coach_health_access', false, now(), v_u_cust_a, now()),
    (v_club_a, v_u_cust_a, 'public_stories',      false, now(), v_u_cust_a, now());

  PERFORM set_config('request.jwt.claim.sub', v_u_coach_a::text, true);
  EXECUTE 'SET LOCAL ROLE authenticated';
  IF (SELECT count(*) FROM public.body_reports WHERE id = v_rep_id) <> 0 THEN
    RAISE EXCEPTION 'CONSENT LEAK: Coach still read body_report after consent withdrawal';
  END IF;
  IF (SELECT count(*) FROM storage.objects WHERE bucket_id = 'body-reports') <> 0 THEN
    RAISE EXCEPTION 'STORAGE CONSENT LEAK: Coach still read body-report file after withdrawal';
  END IF;
  BEGIN
    PERFORM public.confirm_body_report(v_club_a, v_cust_a_id, 'weekly', 'manual', 'Omron', 79.0, 174.0, 25.0, 10.0, 20.0, 1700, 34, 30.0);
  EXCEPTION WHEN OTHERS THEN
    v_coach_blocked := true;
  END;
  IF NOT v_coach_blocked THEN
    RAISE EXCEPTION 'CONSENT LEAK: Coach created body report after consent withdrawal';
  END IF;

  EXECUTE 'RESET ROLE';
  EXECUTE 'SET LOCAL ROLE anon';
  IF (SELECT count(*) FROM public.result_stories WHERE id = v_story_id) <> 0 THEN
    RAISE EXCEPTION 'CONSENT LEAK: Anon still read public story after public_stories withdrawal';
  END IF;

  EXECUTE 'RESET ROLE';
  RAISE NOTICE 'ALL 10 BEHAVIORAL MULTI-TENANT RLS, CONSENT, STORAGE, COMPOSITE FK & RPC TESTS PASSED!';
END $$;

ROLLBACK;
