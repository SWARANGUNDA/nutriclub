-- SVH 360 V2 — P9 Customer Engagement
-- Habit/water/sleep/activity trackers, wellness goals, achievements, points ledger,
-- gift cards, community polls, club events, registrations & customer feedback.

CREATE TABLE IF NOT EXISTS public.habit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  club_id UUID NOT NULL REFERENCES public.clubs(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  log_date DATE NOT NULL DEFAULT CURRENT_DATE,
  water_glasses INTEGER NOT NULL DEFAULT 0 CHECK (water_glasses BETWEEN 0 AND 30),
  sleep_hours NUMERIC(4,1) NOT NULL DEFAULT 0 CHECK (sleep_hours BETWEEN 0 AND 24),
  steps_count INTEGER NOT NULL DEFAULT 0 CHECK (steps_count BETWEEN 0 AND 100000),
  meal_notes TEXT NOT NULL DEFAULT '',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (club_id, user_id, log_date)
);

CREATE TABLE IF NOT EXISTS public.points_ledger (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  club_id UUID NOT NULL REFERENCES public.clubs(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  points_delta INTEGER NOT NULL,
  reason TEXT NOT NULL,
  category TEXT NOT NULL CHECK (category IN ('attendance', 'habit', 'challenge', 'referral', 'birthday', 'redemption')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.gift_cards (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  club_id UUID NOT NULL REFERENCES public.clubs(id) ON DELETE CASCADE,
  code TEXT NOT NULL,
  value_paise BIGINT NOT NULL CHECK (value_paise > 0),
  balance_paise BIGINT NOT NULL CHECK (balance_paise >= 0),
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'redeemed', 'expired')),
  issued_to_user_id UUID REFERENCES public.profiles(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (club_id, code)
);

CREATE TABLE IF NOT EXISTS public.community_polls (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  club_id UUID NOT NULL REFERENCES public.clubs(id) ON DELETE CASCADE,
  question TEXT NOT NULL,
  options_json JSONB NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (club_id, id)
);

CREATE TABLE IF NOT EXISTS public.poll_votes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  club_id UUID NOT NULL REFERENCES public.clubs(id) ON DELETE CASCADE,
  poll_id UUID NOT NULL,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  option_index INTEGER NOT NULL CHECK (option_index >= 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (poll_id, user_id),
  FOREIGN KEY (club_id, poll_id) REFERENCES public.community_polls(club_id, id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS public.club_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  club_id UUID NOT NULL REFERENCES public.clubs(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  event_date TIMESTAMPTZ NOT NULL,
  capacity INTEGER NOT NULL DEFAULT 50 CHECK (capacity > 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (club_id, id)
);

CREATE TABLE IF NOT EXISTS public.event_registrations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  club_id UUID NOT NULL REFERENCES public.clubs(id) ON DELETE CASCADE,
  event_id UUID NOT NULL,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  registered_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (event_id, user_id),
  FOREIGN KEY (club_id, event_id) REFERENCES public.club_events(club_id, id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS public.customer_feedback (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  club_id UUID NOT NULL REFERENCES public.clubs(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  rating INTEGER NOT NULL CHECK (rating BETWEEN 1 AND 5),
  comment TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.habit_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.points_ledger ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.gift_cards ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.community_polls ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.poll_votes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.club_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.event_registrations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.customer_feedback ENABLE ROW LEVEL SECURITY;

CREATE POLICY habit_logs_own ON public.habit_logs FOR ALL TO authenticated
  USING (user_id = auth.uid() AND public.is_club_member(club_id))
  WITH CHECK (user_id = auth.uid() AND public.is_club_member(club_id));
CREATE POLICY points_ledger_scoped ON public.points_ledger FOR SELECT TO authenticated
  USING (user_id = auth.uid() OR public.has_club_role(club_id, ARRAY['club_admin']));
CREATE POLICY points_ledger_admin_insert ON public.points_ledger FOR INSERT TO authenticated
  WITH CHECK (public.has_club_role(club_id, ARRAY['club_admin']));
CREATE POLICY gift_cards_scoped ON public.gift_cards FOR SELECT TO authenticated
  USING (issued_to_user_id = auth.uid() OR public.has_club_role(club_id, ARRAY['club_admin']));
CREATE POLICY gift_cards_admin ON public.gift_cards FOR ALL TO authenticated
  USING (public.has_club_role(club_id, ARRAY['club_admin'])) WITH CHECK (public.has_club_role(club_id, ARRAY['club_admin']));
CREATE POLICY community_polls_read ON public.community_polls FOR SELECT TO authenticated USING (public.is_club_member(club_id));
CREATE POLICY community_polls_admin ON public.community_polls FOR ALL TO authenticated
  USING (public.has_club_role(club_id, ARRAY['club_admin'])) WITH CHECK (public.has_club_role(club_id, ARRAY['club_admin']));
CREATE POLICY poll_votes_own ON public.poll_votes FOR ALL TO authenticated
  USING (user_id = auth.uid() OR public.has_club_role(club_id, ARRAY['club_admin']))
  WITH CHECK (user_id = auth.uid() AND public.is_club_member(club_id));
CREATE POLICY club_events_read ON public.club_events FOR SELECT TO authenticated USING (public.is_club_member(club_id));
CREATE POLICY club_events_admin ON public.club_events FOR ALL TO authenticated
  USING (public.has_club_role(club_id, ARRAY['club_admin'])) WITH CHECK (public.has_club_role(club_id, ARRAY['club_admin']));
CREATE POLICY event_registrations_own ON public.event_registrations FOR ALL TO authenticated
  USING (user_id = auth.uid() OR public.has_club_role(club_id, ARRAY['club_admin']))
  WITH CHECK (user_id = auth.uid() AND public.is_club_member(club_id));
CREATE POLICY customer_feedback_scoped ON public.customer_feedback FOR SELECT TO authenticated
  USING (user_id = auth.uid() OR public.has_club_role(club_id, ARRAY['club_admin']));
CREATE POLICY customer_feedback_insert ON public.customer_feedback FOR INSERT TO authenticated
  WITH CHECK (user_id = auth.uid() AND public.is_club_member(club_id));

-- Privacy-safe member habit logger with idempotent daily points award (once per day)
CREATE OR REPLACE FUNCTION public.log_habit_and_award_points(
  p_club_id UUID,
  p_log_date DATE,
  p_water_glasses INTEGER,
  p_sleep_hours NUMERIC,
  p_steps_count INTEGER,
  p_meal_notes TEXT DEFAULT ''
)
RETURNS public.habit_logs
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid UUID := auth.uid();
  v_row public.habit_logs%ROWTYPE;
  v_already BOOLEAN;
BEGIN
  IF v_uid IS NULL OR NOT public.is_club_member(p_club_id) THEN
    RAISE EXCEPTION 'Club membership required';
  END IF;

  INSERT INTO public.habit_logs (club_id, user_id, log_date, water_glasses, sleep_hours, steps_count, meal_notes, updated_at)
  VALUES (p_club_id, v_uid, COALESCE(p_log_date, CURRENT_DATE), LEAST(GREATEST(p_water_glasses, 0), 30),
          LEAST(GREATEST(p_sleep_hours, 0), 24), LEAST(GREATEST(p_steps_count, 0), 100000), COALESCE(p_meal_notes, ''), now())
  ON CONFLICT (club_id, user_id, log_date)
  DO UPDATE SET
    water_glasses = EXCLUDED.water_glasses,
    sleep_hours = EXCLUDED.sleep_hours,
    steps_count = EXCLUDED.steps_count,
    meal_notes = EXCLUDED.meal_notes,
    updated_at = now()
  RETURNING * INTO v_row;

  SELECT EXISTS (
    SELECT 1 FROM public.points_ledger
    WHERE club_id = p_club_id AND user_id = v_uid AND category = 'habit'
      AND reason = 'Daily habit check-in ' || v_row.log_date::text
  ) INTO v_already;

  IF NOT v_already AND (v_row.water_glasses >= 6 OR v_row.steps_count >= 5000) THEN
    INSERT INTO public.points_ledger (club_id, user_id, points_delta, reason, category)
    VALUES (p_club_id, v_uid, 10, 'Daily habit check-in ' || v_row.log_date::text, 'habit');
  END IF;

  RETURN v_row;
END;
$$;

GRANT EXECUTE ON FUNCTION public.log_habit_and_award_points(UUID, DATE, INTEGER, NUMERIC, INTEGER, TEXT) TO authenticated;
