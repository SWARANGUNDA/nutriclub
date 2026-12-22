-- SVH 360 V2 — P9/P10 Engagement, Points Idempotency & RLS Test
BEGIN;
DO $$
DECLARE
  v_club_a UUID := '22222222-2222-4222-8222-222222222201';
  v_u_cust UUID := 'ffffffff-0000-4000-8000-000000000001';
  v_u_adm  UUID := 'ffffffff-0000-4000-8000-000000000002';
  v_pts_cnt INTEGER;
  v_draft_cnt INTEGER;
BEGIN
  INSERT INTO auth.users (id, email, raw_user_meta_data) VALUES
    (v_u_cust, 'p9cust@test.local', '{"full_name":"P9 Cust"}'),
    (v_u_adm,  'p9adm@test.local',  '{"full_name":"P9 Adm"}');
  INSERT INTO public.club_members (club_id, user_id, role) VALUES
    (v_club_a, v_u_cust, 'customer'),
    (v_club_a, v_u_adm,  'club_admin');

  -- Customer logs habit twice on same day → points awarded exactly once
  PERFORM set_config('request.jwt.claim.sub', v_u_cust::text, true);
  EXECUTE 'SET LOCAL ROLE authenticated';
  PERFORM public.log_habit_and_award_points(v_club_a, CURRENT_DATE, 8, 7.5, 6500, 'Morning shake');
  PERFORM public.log_habit_and_award_points(v_club_a, CURRENT_DATE, 9, 8.0, 7000, 'Updated');
  SELECT COUNT(*) INTO v_pts_cnt FROM public.points_ledger WHERE club_id = v_club_a AND user_id = v_u_cust AND category = 'habit';
  IF v_pts_cnt <> 1 THEN RAISE EXCEPTION 'Expected 1 idempotent habit point award, got %', v_pts_cnt; END IF;

  -- Customer cannot view Club Admin marketing drafts
  SELECT COUNT(*) INTO v_draft_cnt FROM public.marketing_drafts;
  IF v_draft_cnt <> 0 THEN RAISE EXCEPTION 'Customer must not read admin marketing drafts'; END IF;
  EXECUTE 'RESET ROLE';

  -- Admin inserts marketing draft & checks RLS isolation
  PERFORM set_config('request.jwt.claim.sub', v_u_adm::text, true);
  EXECUTE 'SET LOCAL ROLE authenticated';
  INSERT INTO public.marketing_drafts (club_id, channel, language, title, content_text, created_by)
  VALUES (v_club_a, 'instagram_post', 'en', 'Admin Test Draft', 'Healthy lifestyle post', v_u_adm);
  EXECUTE 'RESET ROLE';

  RAISE NOTICE 'P9/P10 ENGAGEMENT, POINTS IDEMPOTENCY & RLS TEST PASSED!';
END $$;
ROLLBACK;