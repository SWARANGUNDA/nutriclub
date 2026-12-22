-- SVH 360 V2 — P5 SmartServe Concurrency, Deferred Balance Deduction, Freeze/Resume & Action Centre Test
BEGIN;

DO $$
DECLARE
  v_club_a UUID := '22222222-2222-4222-8222-222222222201';
  v_plan_a UUID := '44444444-4444-4444-8444-444444444402';
  v_u_admin UUID := 'cccccccc-0000-4000-8000-000000000001';
  v_u_cust  UUID := 'cccccccc-0000-4000-8000-000000000002';
  v_cust_id UUID;
  v_mem_id  UUID;
  v_ord_1   UUID;
  v_ord_1b  UUID;
  v_ord_2   UUID;
  v_f1_bal  INTEGER;
  v_stats   JSONB;
  v_days    INTEGER;
  v_err     BOOLEAN := false;
BEGIN
  INSERT INTO auth.users (id, email, raw_user_meta_data) VALUES
    (v_u_admin, 'p5admin@test.local', '{"full_name":"P5 Admin"}'),
    (v_u_cust,  'p5cust@test.local',  '{"full_name":"P5 Member"}');

  INSERT INTO public.club_members (club_id, user_id, role) VALUES
    (v_club_a, v_u_admin, 'club_admin'),
    (v_club_a, v_u_cust,  'customer');

  INSERT INTO public.customers (club_id, user_id, customer_code, height_cm, wellness_goal, status)
  VALUES (v_club_a, v_u_cust, 'P5-M01', 170, 'fat_loss', 'active')
  RETURNING id INTO v_cust_id;

  INSERT INTO public.memberships (
    club_id, customer_id, plan_id, status, starts_on, ends_on,
    f1_total, f1_remaining, afresh_total, afresh_remaining,
    payment_status, amount_due_paise, paid_paise
  ) VALUES (
    v_club_a, v_cust_id, v_plan_a, 'active', CURRENT_DATE - 1, CURRENT_DATE + 29,
    30, 30, 30, 30, 'pending', 150000, 500000
  ) RETURNING id INTO v_mem_id;

  PERFORM set_config('request.jwt.claim.sub', v_u_admin::text, true);
  EXECUTE 'SET LOCAL ROLE authenticated';

  -- 1. Create order -> MUST NOT deduct balance prematurely
  v_ord_1 := public.create_smartserve_order(v_club_a, v_cust_id, NULL, 'dine_in', 'morning', 1, 1, 'Mango', 'Lemon', 'Less ice', 'idem-p5-order-1');
  SELECT f1_remaining INTO v_f1_bal FROM public.memberships WHERE id = v_mem_id;
  IF v_f1_bal <> 30 THEN
    RAISE EXCEPTION 'PREMATURE DEDUCTION BUG: expected 30 before SERVED, got %', v_f1_bal;
  END IF;

  -- 2. Idempotent replay returns same order ID, no duplicate token
  v_ord_1b := public.create_smartserve_order(v_club_a, v_cust_id, NULL, 'dine_in', 'morning', 1, 1, 'Mango', 'Lemon', 'Less ice', 'idem-p5-order-1');
  IF v_ord_1 <> v_ord_1b THEN
    RAISE EXCEPTION 'IDEMPOTENCY FAILURE: duplicate order created for same key';
  END IF;

  -- 3. Advance WAITING -> PREPARING -> READY -> SERVED -> SERVED (replay) deducts EXACTLY ONCE
  PERFORM public.advance_serving_order_status(v_club_a, v_ord_1, 'PREPARING', NULL);
  PERFORM public.advance_serving_order_status(v_club_a, v_ord_1, 'READY', NULL);
  PERFORM public.advance_serving_order_status(v_club_a, v_ord_1, 'SERVED', NULL);
  PERFORM public.advance_serving_order_status(v_club_a, v_ord_1, 'SERVED', NULL); -- replay must be no-op

  SELECT f1_remaining INTO v_f1_bal FROM public.memberships WHERE id = v_mem_id;
  IF v_f1_bal <> 29 THEN
    RAISE EXCEPTION 'DOUBLE DEDUCTION BUG: expected 29 after SERVED + replay, got %', v_f1_bal;
  END IF;

  -- 4. Cancelled pre-arrival order does not deduct balance
  v_ord_2 := public.create_smartserve_order(v_club_a, v_cust_id, NULL, 'pre_arrival', 'evening', 1, 0, 'Vanilla', '', '', 'idem-p5-order-2');
  PERFORM public.advance_serving_order_status(v_club_a, v_ord_2, 'CANCELLED', 'Member rescheduled');
  SELECT f1_remaining INTO v_f1_bal FROM public.memberships WHERE id = v_mem_id;
  IF v_f1_bal <> 29 THEN
    RAISE EXCEPTION 'CANCELLED ORDER DEDUCTION BUG: expected 29, got %', v_f1_bal;
  END IF;

  -- 5. Partial payment clears dues
  PERFORM public.record_membership_partial_payment(v_club_a, v_mem_id, 150000, 'upi_manual', 'UTR-FINAL-1500');
  IF (SELECT amount_due_paise FROM public.memberships WHERE id = v_mem_id) <> 0 THEN
    RAISE EXCEPTION 'Partial payment did not zero out amount_due_paise';
  END IF;

  -- 6. Freeze blocks new ordering; resume unlocks ordering
  PERFORM public.freeze_membership(v_club_a, v_mem_id, 'Travel week');
  BEGIN
    PERFORM public.create_smartserve_order(v_club_a, v_cust_id, NULL, 'takeaway', 'evening', 1, 0, 'Kulfi', '', '', 'idem-p5-frozen');
  EXCEPTION WHEN OTHERS THEN
    v_err := true;
  END;
  IF NOT v_err THEN
    RAISE EXCEPTION 'FREEZE BUG: frozen membership allowed new order';
  END IF;

  v_days := public.resume_membership(v_club_a, v_mem_id);
  IF v_days < 0 THEN
    RAISE EXCEPTION 'Resume returned negative days';
  END IF;

  -- 7. Live Daily Admin Action Centre returns valid JSON with integer keys
  v_stats := public.get_admin_action_centre(v_club_a);
  IF (v_stats->>'activeMemberships')::int < 1 THEN
    RAISE EXCEPTION 'Action centre activeMemberships count unexpected: %', v_stats;
  END IF;

  EXECUTE 'RESET ROLE';
  RAISE NOTICE 'ALL 7 P5 SMARTSERVE SQL TESTS PASSED!';
END $$;

ROLLBACK;
