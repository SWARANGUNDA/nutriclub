-- SVH 360 / NutriClub — V2.1 Container-Completion Inventory SQL Verification
BEGIN;
DO $$
DECLARE
  v_club_a UUID := '22222222-2222-4222-8222-222222222201';
  v_u_adm  UUID := '77777777-aaaa-4000-8000-000000000001';
  v_u_cust UUID := '77777777-aaaa-4000-8000-000000000002';
  v_batch  UUID;
  v_m1     UUID;
  v_m2     UUID;
  v_sku_cnt INTEGER;
  v_cust_vis INTEGER;
BEGIN
  SELECT COUNT(*) INTO v_sku_cnt FROM public.product_master;
  IF v_sku_cnt < 55 THEN RAISE EXCEPTION 'Expected 55 PDF-verified SKUs (after 0019), got %', v_sku_cnt; END IF;

  INSERT INTO auth.users (id, email, raw_user_meta_data) VALUES
    (v_u_adm,  'v21adm@test.local',  '{"full_name":"V21 Admin"}'),
    (v_u_cust, 'v21cust@test.local', '{"full_name":"V21 Cust"}');
  INSERT INTO public.club_members (club_id, user_id, role) VALUES
    (v_club_a, v_u_adm,  'club_admin'),
    (v_club_a, v_u_cust, 'customer');

  INSERT INTO public.v21_inventory_batches (club_id, sku, product_name, category, flavour, pack_size, batch_number, unit_cost_paise, quantity_purchased, quantity_remaining)
  VALUES (v_club_a, '1247', 'Formula 1 Nutritional Shake Mix', 'Formula 1', 'Vanilla', '500', 'SQL-B1', 120000, 10, 10)
  RETURNING id INTO v_batch;

  PERFORM set_config('request.jwt.claim.sub', v_u_adm::text, true);
  EXECUTE 'SET LOCAL ROLE authenticated';

  -- Legacy FEFO recipe deduction MUST now return 0 (no-op)
  IF public.deduct_order_inventory_fefo(v_club_a, gen_random_uuid()) <> 0 THEN
    RAISE EXCEPTION 'Legacy recipe deduction must be disabled (return 0)!';
  END IF;

  -- Complete 1 container twice with same idempotency key → deducts ONCE!
  v_m1 := public.mark_container_completed_atomic(v_club_a, v_batch, 1, 'sql-idem-cc-1', 'Test');
  v_m2 := public.mark_container_completed_atomic(v_club_a, v_batch, 1, 'sql-idem-cc-1', 'Replay');
  IF v_m1 <> v_m2 THEN RAISE EXCEPTION 'Idempotent replay created duplicate movement!'; END IF;
  IF (SELECT quantity_remaining FROM public.v21_inventory_batches WHERE id = v_batch) <> 9 THEN
    RAISE EXCEPTION 'Expected 9 containers remaining';
  END IF;

  -- Undo/reversal restores back to 10
  PERFORM public.reverse_inventory_movement_atomic(v_club_a, v_m1, 'Undo test');
  IF (SELECT quantity_remaining FROM public.v21_inventory_batches WHERE id = v_batch) <> 10 THEN
    RAISE EXCEPTION 'Reversal did not restore batch quantity to 10';
  END IF;
  EXECUTE 'RESET ROLE';

  -- Customer must NOT read confidential batches or movements
  PERFORM set_config('request.jwt.claim.sub', v_u_cust::text, true);
  EXECUTE 'SET LOCAL ROLE authenticated';
  SELECT COUNT(*) INTO v_cust_vis FROM public.v21_inventory_batches;
  IF v_cust_vis <> 0 THEN RAISE EXCEPTION 'Customer must not see confidential inventory costs!'; END IF;
  EXECUTE 'RESET ROLE';

  RAISE NOTICE 'ALL V2.1 CONTAINER-COMPLETION SQL TESTS PASSED!';
END $$;
ROLLBACK;