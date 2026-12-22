-- SVH 360 V2 — P6 Digital Wellness Passport SQL Test
BEGIN;
DO $$
DECLARE
  v_club_a UUID := '22222222-2222-4222-8222-222222222201';
  v_plan_trial UUID := '44444444-4444-4444-8444-444444444401';
  v_plan_monthly UUID := '44444444-4444-4444-8444-444444444402';
  v_u_admin UUID := 'dddddddd-0000-4000-8000-000000000001';
  v_u_cust  UUID := 'dddddddd-0000-4000-8000-000000000002';
  v_cust_id UUID;
  v_trial_id UUID;
  v_new_mem UUID;
BEGIN
  INSERT INTO auth.users (id, email, raw_user_meta_data) VALUES
    (v_u_admin, 'p6admin@test.local', '{"full_name":"P6 Admin"}'),
    (v_u_cust,  'p6cust@test.local',  '{"full_name":"P6 Member"}');
  INSERT INTO public.club_members (club_id, user_id, role) VALUES
    (v_club_a, v_u_admin, 'club_admin'),
    (v_club_a, v_u_cust,  'customer');
  INSERT INTO public.customers (club_id, user_id, customer_code, height_cm, status)
  VALUES (v_club_a, v_u_cust, 'P6-M01', 168, 'trial') RETURNING id INTO v_cust_id;
  INSERT INTO public.memberships (club_id, customer_id, plan_id, status, starts_on, ends_on, f1_total, f1_remaining, afresh_total, afresh_remaining)
  VALUES (v_club_a, v_cust_id, v_plan_trial, 'active', CURRENT_DATE, CURRENT_DATE + 4, 4, 4, 4, 4) RETURNING id INTO v_trial_id;

  PERFORM set_config('request.jwt.claim.sub', v_u_admin::text, true);
  EXECUTE 'SET LOCAL ROLE authenticated';
  v_new_mem := public.convert_trial_to_monthly(v_club_a, v_cust_id, v_trial_id, v_plan_monthly);
  IF (SELECT status FROM public.memberships WHERE id = v_trial_id) <> 'expired' THEN
    RAISE EXCEPTION 'Trial membership was not expired during conversion';
  END IF;
  IF (SELECT f1_total FROM public.memberships WHERE id = v_new_mem) <> 30 THEN
    RAISE EXCEPTION 'Converted monthly membership servings mismatch';
  END IF;
  EXECUTE 'RESET ROLE';
  RAISE NOTICE 'P6 TRIAL CONVERSION & RLS TEST PASSED!';
END $$;
ROLLBACK;
