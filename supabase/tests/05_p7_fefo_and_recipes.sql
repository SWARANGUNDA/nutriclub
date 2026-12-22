-- SVH 360 V2 — P7 FEFO Recipe Inventory Deduction Idempotency Test
BEGIN;
DO $$
DECLARE
  v_club_a UUID := '22222222-2222-4222-8222-222222222201';
  v_plan_a UUID := '44444444-4444-4444-8444-444444444402';
  v_u_admin UUID := 'eeeeeeee-0000-4000-8000-000000000001';
  v_u_cust  UUID := 'eeeeeeee-0000-4000-8000-000000000002';
  v_cust_id UUID;
  v_prod_id UUID;
  v_b_early UUID;
  v_b_late  UUID;
  v_rec_id  UUID;
  v_ord_id  UUID;
  v_cnt     INTEGER;
BEGIN
  INSERT INTO auth.users (id, email, raw_user_meta_data) VALUES
    (v_u_admin, 'p7admin@test.local', '{"full_name":"P7 Admin"}'),
    (v_u_cust,  'p7cust@test.local',  '{"full_name":"P7 Cust"}');
  INSERT INTO public.club_members (club_id, user_id, role) VALUES
    (v_club_a, v_u_admin, 'club_admin'),
    (v_club_a, v_u_cust,  'customer');
  INSERT INTO public.customers (club_id, user_id, customer_code, height_cm, status)
  VALUES (v_club_a, v_u_cust, 'P7-M01', 170, 'active') RETURNING id INTO v_cust_id;
  INSERT INTO public.memberships (club_id, customer_id, plan_id, status, starts_on, ends_on, f1_total, f1_remaining, afresh_total, afresh_remaining)
  VALUES (v_club_a, v_cust_id, v_plan_a, 'active', CURRENT_DATE, CURRENT_DATE + 30, 30, 30, 30, 30);

  INSERT INTO public.products (club_id, sku, category, name, description, mrp_paise, ingredients_text, usage_instructions, allergens_text, is_verified)
  VALUES (v_club_a, 'P7-F1', 'Shakes', 'F1 Test', 'Test', 244500, 'Soy', 'Mix', 'Soy', true) RETURNING id INTO v_prod_id;
  INSERT INTO public.product_batches (club_id, product_id, batch_code, expiry_date, quantity_on_hand, unit_cost_paise)
  VALUES (v_club_a, v_prod_id, 'EARLY', CURRENT_DATE + 10, 5, 160000) RETURNING id INTO v_b_early;
  INSERT INTO public.product_batches (club_id, product_id, batch_code, expiry_date, quantity_on_hand, unit_cost_paise)
  VALUES (v_club_a, v_prod_id, 'LATE', CURRENT_DATE + 180, 5, 160000) RETURNING id INTO v_b_late;
  INSERT INTO public.product_recipes (club_id, beverage_type, recipe_name, servings_per_unit)
  VALUES (v_club_a, 'f1', 'Test Recipe', 20) RETURNING id INTO v_rec_id;
  INSERT INTO public.recipe_ingredients (club_id, recipe_id, product_id, grams_per_serving, unit_pack_grams)
  VALUES (v_club_a, v_rec_id, v_prod_id, 25, 500);

  PERFORM set_config('request.jwt.claim.sub', v_u_admin::text, true);
  EXECUTE 'SET LOCAL ROLE authenticated';

  v_ord_id := public.create_smartserve_order(v_club_a, v_cust_id, NULL, 'dine_in', 'morning', 1, 0, 'Vanilla', '', '', 'idem-p7-fefo-1');
  PERFORM public.advance_serving_order_status(v_club_a, v_ord_id, 'SERVED', NULL);

  v_cnt := public.deduct_order_inventory_fefo(v_club_a, v_ord_id);
  IF v_cnt <> 1 THEN RAISE EXCEPTION 'Expected 1 FEFO deduction, got %', v_cnt; END IF;
  IF (SELECT quantity_on_hand FROM public.product_batches WHERE id = v_b_early) <> 4 THEN
    RAISE EXCEPTION 'FEFO did not deduct earliest-expiring batch';
  END IF;
  IF (SELECT quantity_on_hand FROM public.product_batches WHERE id = v_b_late) <> 5 THEN
    RAISE EXCEPTION 'FEFO wrongly deducted late-expiring batch';
  END IF;
  -- Replay must deduct 0 (strict idempotency!)
  IF public.deduct_order_inventory_fefo(v_club_a, v_ord_id) <> 0 THEN
    RAISE EXCEPTION 'FEFO replay caused duplicate deduction!';
  END IF;
  EXECUTE 'RESET ROLE';
  RAISE NOTICE 'P7 FEFO & IDEMPOTENCY SQL TEST PASSED!';
END $$;
ROLLBACK;
