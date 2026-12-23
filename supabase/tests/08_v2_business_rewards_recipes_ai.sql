-- SVH 360 / NutriClub — V2 Business Rules, Permanent Coach, Circular Guard, Rewards, Retail & AI Counters SQL Test
BEGIN;
DO $$
DECLARE
  v_club_a UUID := '22222222-2222-4222-8222-222222222201';
  v_plan_m UUID := '44444444-4444-4444-8444-444444444402';
  v_u_adm  UUID := '99999999-aaaa-4000-8000-000000000001';
  v_u_c1   UUID := '99999999-aaaa-4000-8000-000000000002';
  v_u_c2   UUID := '99999999-aaaa-4000-8000-000000000003';
  v_u_m1   UUID := '99999999-aaaa-4000-8000-000000000004';
  v_coach1 UUID;
  v_coach2 UUID;
  v_cust1  UUID;
  v_mem1   UUID;
  v_prod   UUID;
  v_batch  UUID;
  v_rsale  UUID;
  v_comm_before INTEGER;
  v_comm_after  INTEGER;
  v_qual_res BOOLEAN;
  v_ai_ok BOOLEAN;
  v_ai_cnt INTEGER;
  v_ai_lim INTEGER;
  v_blocked BOOLEAN := false;
BEGIN
  INSERT INTO auth.users (id, email, raw_user_meta_data) VALUES
    (v_u_adm, 'v2adm@test.local', '{"full_name":"V2 Admin"}'),
    (v_u_c1,  'v2c1@test.local',  '{"full_name":"V2 Coach 1"}'),
    (v_u_c2,  'v2c2@test.local',  '{"full_name":"V2 Coach 2"}'),
    (v_u_m1,  'v2m1@test.local',  '{"full_name":"V2 Member 1"}');
  INSERT INTO public.club_members (club_id, user_id, role) VALUES
    (v_club_a, v_u_adm, 'club_admin'),
    (v_club_a, v_u_c1,  'coach'),
    (v_club_a, v_u_c2,  'coach'),
    (v_club_a, v_u_m1,  'customer');
  INSERT INTO public.coaches (club_id, user_id, coach_code) VALUES (v_club_a, v_u_c1, 'V2-CO1') RETURNING id INTO v_coach1;
  INSERT INTO public.coaches (club_id, user_id, coach_code) VALUES (v_club_a, v_u_c2, 'V2-CO2') RETURNING id INTO v_coach2;
  INSERT INTO public.customers (club_id, user_id, customer_code, assigned_coach_id, original_referring_coach_id, height_cm, status)
  VALUES (v_club_a, v_u_m1, 'V2-M01', v_coach1, v_coach1, 170, 'active') RETURNING id INTO v_cust1;
  INSERT INTO public.memberships (club_id, customer_id, plan_id, status, starts_on, ends_on, f1_total, f1_remaining, afresh_total, afresh_remaining, amount_due_paise)
  VALUES (v_club_a, v_cust1, v_plan_m, 'active', CURRENT_DATE, CURRENT_DATE + 30, 30, 30, 30, 30, 0) RETURNING id INTO v_mem1;

  -- 1. Permanent original referring coach cannot be transferred
  BEGIN
    UPDATE public.customers SET original_referring_coach_id = v_coach2 WHERE id = v_cust1;
  EXCEPTION WHEN others THEN v_blocked := true; END;
  IF NOT v_blocked THEN RAISE EXCEPTION 'Original coach transfer must be blocked!'; END IF;

  -- 2. Circular coach hierarchy blocked (coach1 -> coach2 -> coach1)
  INSERT INTO public.coach_hierarchy (club_id, parent_coach_id, child_coach_id) VALUES (v_club_a, v_coach1, v_coach2);
  v_blocked := false;
  BEGIN
    INSERT INTO public.coach_hierarchy (club_id, parent_coach_id, child_coach_id) VALUES (v_club_a, v_coach2, v_coach1);
  EXCEPTION WHEN others THEN v_blocked := true; END;
  IF NOT v_blocked THEN RAISE EXCEPTION 'Circular coach hierarchy must be blocked!'; END IF;

  -- 3. Automatic 5% membership commission disabled for new sales
  SELECT COUNT(*) INTO v_comm_before FROM public.commissions WHERE club_id = v_club_a;
  PERFORM set_config('request.jwt.claim.sub', v_u_adm::text, true);
  EXECUTE 'SET LOCAL ROLE authenticated';
  PERFORM public.record_sale_and_payment(v_club_a, v_cust1, 'membership', 'Monthly Test', 1, 650000, 0, 'cash', '');
  SELECT COUNT(*) INTO v_comm_after FROM public.commissions WHERE club_id = v_club_a;
  IF v_comm_after <> v_comm_before THEN RAISE EXCEPTION 'Auto membership commission must stay disabled!'; END IF;

  -- 4. Reward qualification: first full payment qualifies ONCE; replay returns false
  v_qual_res := public.qualify_coach_referral_on_full_payment(v_club_a, v_mem1, CURRENT_DATE);
  IF NOT v_qual_res THEN RAISE EXCEPTION 'Expected first full payment to qualify coach referral'; END IF;
  v_qual_res := public.qualify_coach_referral_on_full_payment(v_club_a, v_mem1, CURRENT_DATE);
  IF v_qual_res THEN RAISE EXCEPTION 'Duplicate qualification must be rejected!'; END IF;

  -- 5. Separate retail sale deducts exact batch once & records asset-vs-COGS ledger entries
  EXECUTE 'RESET ROLE';
  INSERT INTO public.products (club_id, sku, category, name, description, mrp_paise, ingredients_text, usage_instructions, allergens_text, is_verified)
  VALUES (v_club_a, 'V2-RET-1', 'Formula 1', 'F1 Retail', 'Test', 244500, 'Soy', 'Mix', 'Soy', true) RETURNING id INTO v_prod;
  INSERT INTO public.product_batches (club_id, product_id, batch_code, expiry_date, quantity_on_hand, unit_cost_paise)
  VALUES (v_club_a, v_prod, 'RET-B1', CURRENT_DATE + 180, 10, 100000) RETURNING id INTO v_batch;

  EXECUTE 'SET LOCAL ROLE authenticated';
  v_rsale := public.record_retail_sale_atomic(v_club_a, v_cust1, v_prod, v_batch, 4, 150000, 0, 'upi', 600000);
  IF (SELECT quantity_on_hand FROM public.product_batches WHERE id = v_batch) <> 6 THEN
    RAISE EXCEPTION 'Expected 6 remaining inventory units after selling 4 of 10';
  END IF;
  IF (SELECT gross_profit_paise FROM public.retail_sales WHERE id = v_rsale) <> 200000 THEN
    RAISE EXCEPTION 'Expected ₹2,000 retail gross profit (₹6,000 rev - ₹4,000 COGS)';
  END IF;

  -- 6. AI Usage Counter: 4-scan food limit enforced cleanly (no AI subscription tables!)
  EXECUTE 'RESET ROLE';
  PERFORM set_config('request.jwt.claim.sub', v_u_m1::text, true);
  EXECUTE 'SET LOCAL ROLE authenticated';
  FOR i IN 1..4 LOOP
    SELECT allowed, current_count, max_limit INTO v_ai_ok, v_ai_cnt, v_ai_lim
    FROM public.check_and_increment_ai_usage(v_club_a, 'food_scanner', TO_CHAR(CURRENT_DATE, 'YYYY-MM'), true, 0);
    IF NOT v_ai_ok THEN RAISE EXCEPTION 'Scan % should be allowed', i; END IF;
  END LOOP;
  SELECT allowed INTO v_ai_ok FROM public.check_and_increment_ai_usage(v_club_a, 'food_scanner', TO_CHAR(CURRENT_DATE, 'YYYY-MM'), true, 0);
  IF v_ai_ok THEN RAISE EXCEPTION '5th food scan must be blocked by default 4-scan limit!'; END IF;
  EXECUTE 'RESET ROLE';

  RAISE NOTICE 'ALL 6 V2 BUSINESS/REWARD/RETAIL/AI SQL TESTS PASSED!';
END $$;
ROLLBACK;