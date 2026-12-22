-- SVH 360 V2 — P12/P13 Commercial SaaS & Integrations RLS Test
BEGIN;
DO $$
DECLARE
  v_club_a UUID := '22222222-2222-4222-8222-222222222201';
  v_u_cust UUID := '11111111-aaaa-4000-8000-000000000001';
  v_u_adm  UUID := '11111111-aaaa-4000-8000-000000000002';
  v_u_stranger UUID := '11111111-aaaa-4000-8000-000000000003';
  v_dm_cnt INTEGER;
  v_food_cnt INTEGER;
BEGIN
  INSERT INTO auth.users (id, email, raw_user_meta_data) VALUES
    (v_u_cust, 'p12cust@test.local', '{"full_name":"P12 Cust"}'),
    (v_u_adm,  'p12adm@test.local',  '{"full_name":"P12 Adm"}'),
    (v_u_stranger, 'p12str@test.local', '{"full_name":"P12 Stranger"}');
  INSERT INTO public.club_members (club_id, user_id, role) VALUES
    (v_club_a, v_u_cust, 'customer'),
    (v_club_a, v_u_adm,  'club_admin'),
    (v_club_a, v_u_stranger, 'customer');

  -- Admin creates white-label theme & branch
  PERFORM set_config('request.jwt.claim.sub', v_u_adm::text, true);
  EXECUTE 'SET LOCAL ROLE authenticated';
  INSERT INTO public.club_themes (club_id, brand_display_name, primary_hex, secondary_hex)
  VALUES (v_club_a, 'SVH WhiteLabel Test', '#153F32', '#29966C')
  ON CONFLICT (club_id) DO UPDATE SET brand_display_name = EXCLUDED.brand_display_name;
  INSERT INTO public.direct_messages (club_id, sender_user_id, recipient_user_id, body_text)
  VALUES (v_club_a, v_u_adm, v_u_cust, 'Private coach message');
  EXECUTE 'RESET ROLE';

  -- Customer sees own DM and Indian food reference DB
  PERFORM set_config('request.jwt.claim.sub', v_u_cust::text, true);
  EXECUTE 'SET LOCAL ROLE authenticated';
  SELECT COUNT(*) INTO v_dm_cnt FROM public.direct_messages WHERE recipient_user_id = v_u_cust;
  IF v_dm_cnt <> 1 THEN RAISE EXCEPTION 'Recipient must read own direct message'; END IF;
  SELECT COUNT(*) INTO v_food_cnt FROM public.indian_food_reference;
  IF v_food_cnt < 10 THEN RAISE EXCEPTION 'Expected seeded Indian food items, got %', v_food_cnt; END IF;
  EXECUTE 'RESET ROLE';

  -- Third-party member cannot read private DM between admin and customer
  PERFORM set_config('request.jwt.claim.sub', v_u_stranger::text, true);
  EXECUTE 'SET LOCAL ROLE authenticated';
  SELECT COUNT(*) INTO v_dm_cnt FROM public.direct_messages;
  IF v_dm_cnt <> 0 THEN RAISE EXCEPTION 'Stranger must not read private direct messages!'; END IF;
  EXECUTE 'RESET ROLE';

  RAISE NOTICE 'P12/P13 COMMERCIAL SAAS & INTEGRATIONS RLS TEST PASSED!';
END $$;
ROLLBACK;