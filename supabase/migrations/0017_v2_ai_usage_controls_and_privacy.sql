-- SVH 360 / NutriClub — V2.16 to V2.22 Migration
-- Privacy-first AI Usage Counters ONLY (zero persistent AI chat history tables,
-- zero prompts/responses stored, zero AI subscription/billing tables!).

CREATE TABLE IF NOT EXISTS public.ai_usage_counters (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  club_id UUID NOT NULL REFERENCES public.clubs(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  feature_type TEXT NOT NULL CHECK (feature_type IN ('customer_ai', 'coach_ai', 'owner_progress_report', 'food_scanner')),
  usage_period TEXT NOT NULL, -- YYYY-MM-DD (daily), YYYY-IW (weekly), or YYYY-MM (monthly)
  request_count INTEGER NOT NULL DEFAULT 0 CHECK (request_count >= 0),
  success_count INTEGER NOT NULL DEFAULT 0 CHECK (success_count >= 0),
  failure_count INTEGER NOT NULL DEFAULT 0 CHECK (failure_count >= 0),
  approx_tokens INTEGER NOT NULL DEFAULT 0 CHECK (approx_tokens >= 0),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (club_id, user_id, feature_type, usage_period)
);

ALTER TABLE public.ai_usage_counters ENABLE ROW LEVEL SECURITY;

-- Users can view only their own minimal counters; Club Admin & Super Admin see aggregate counts (zero chat content exists!)
CREATE POLICY ai_usage_counters_select ON public.ai_usage_counters FOR SELECT TO authenticated
  USING (
    user_id = auth.uid()
    OR public.has_club_role(club_id, ARRAY['club_admin'])
    OR public.is_super_admin()
  );

-- Atomic rate-limit check & counter increment respecting emergency kill switch!
CREATE OR REPLACE FUNCTION public.check_and_increment_ai_usage(
  p_club_id UUID,
  p_feature_type TEXT,
  p_period_key TEXT,
  p_success BOOLEAN DEFAULT true,
  p_approx_tokens INTEGER DEFAULT 0
)
RETURNS TABLE(allowed BOOLEAN, current_count INTEGER, max_limit INTEGER)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid UUID := auth.uid();
  v_settings public.club_business_settings%ROWTYPE;
  v_limit INTEGER;
  v_count INTEGER;
BEGIN
  IF v_uid IS NULL OR NOT public.is_club_member(p_club_id) THEN
    RAISE EXCEPTION 'Club membership required';
  END IF;
  IF p_feature_type NOT IN ('customer_ai', 'coach_ai', 'owner_progress_report', 'food_scanner') THEN
    RAISE EXCEPTION 'Unsupported AI feature type';
  END IF;

  SELECT * INTO v_settings FROM public.club_business_settings WHERE club_id = p_club_id;
  IF FOUND AND NOT v_settings.ai_enabled THEN
    RETURN QUERY SELECT false, 0, 0;
    RETURN;
  END IF;

  v_limit := CASE p_feature_type
    WHEN 'food_scanner' THEN COALESCE(v_settings.food_scan_limit, 4)
    WHEN 'coach_ai' THEN COALESCE(v_settings.ai_coach_daily_limit, 30)
    WHEN 'customer_ai' THEN COALESCE(v_settings.ai_customer_daily_limit, 20)
    ELSE 50
  END;

  INSERT INTO public.ai_usage_counters (club_id, user_id, feature_type, usage_period, request_count, success_count, failure_count, approx_tokens)
  VALUES (p_club_id, v_uid, p_feature_type, p_period_key, 0, 0, 0, 0)
  ON CONFLICT (club_id, user_id, feature_type, usage_period) DO NOTHING;

  SELECT request_count INTO v_count
  FROM public.ai_usage_counters
  WHERE club_id = p_club_id AND user_id = v_uid AND feature_type = p_feature_type AND usage_period = p_period_key
  FOR UPDATE;

  IF v_count >= v_limit THEN
    RETURN QUERY SELECT false, v_count, v_limit;
    RETURN;
  END IF;

  UPDATE public.ai_usage_counters
  SET request_count = request_count + 1,
      success_count = success_count + CASE WHEN p_success THEN 1 ELSE 0 END,
      failure_count = failure_count + CASE WHEN p_success THEN 0 ELSE 1 END,
      approx_tokens = approx_tokens + GREATEST(0, COALESCE(p_approx_tokens, 0)),
      updated_at = now()
  WHERE club_id = p_club_id AND user_id = v_uid AND feature_type = p_feature_type AND usage_period = p_period_key
  RETURNING request_count INTO v_count;

  RETURN QUERY SELECT true, v_count, v_limit;
END;
$$;

GRANT EXECUTE ON FUNCTION public.check_and_increment_ai_usage(UUID, TEXT, TEXT, BOOLEAN, INTEGER) TO authenticated;
