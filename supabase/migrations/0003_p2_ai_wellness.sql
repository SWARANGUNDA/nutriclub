-- SVH 360 — P2 AI Wellness Intelligence Migration

CREATE TABLE IF NOT EXISTS public.knowledge_sources (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  club_id UUID REFERENCES public.clubs(id) ON DELETE CASCADE,
  topic TEXT NOT NULL,
  title TEXT NOT NULL,
  summary TEXT NOT NULL,
  source_reference TEXT NOT NULL,
  source_version TEXT NOT NULL,
  reviewed_at DATE NOT NULL,
  language TEXT NOT NULL DEFAULT 'en' CHECK (language IN ('en', 'te', 'hi')),
  approval_status TEXT NOT NULL DEFAULT 'approved' CHECK (approval_status IN ('draft', 'approved', 'retired')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.ai_assessments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  club_id UUID NOT NULL REFERENCES public.clubs(id) ON DELETE CASCADE,
  customer_id UUID NOT NULL REFERENCES public.customers(id) ON DELETE CASCADE,
  report_id UUID REFERENCES public.body_reports(id) ON DELETE SET NULL,
  assessment_type TEXT NOT NULL CHECK (assessment_type IN ('report_explanation', 'food_plate', 'meal_plan', 'label_scan', 'assistant')),
  language TEXT NOT NULL DEFAULT 'en' CHECK (language IN ('en', 'te', 'hi')),
  provider_used TEXT NOT NULL DEFAULT 'rule_based',
  deterministic_metrics_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  safety_flags_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  explanation_text TEXT NOT NULL,
  created_by UUID NOT NULL REFERENCES public.profiles(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.ai_usage (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  club_id UUID NOT NULL REFERENCES public.clubs(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.profiles(id),
  provider TEXT NOT NULL,
  feature TEXT NOT NULL,
  tokens_estimated INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.knowledge_sources ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ai_assessments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ai_usage ENABLE ROW LEVEL SECURITY;

CREATE POLICY knowledge_sources_select ON public.knowledge_sources
  FOR SELECT USING (
    approval_status = 'approved' AND (club_id IS NULL OR public.is_club_member(club_id))
  );

CREATE POLICY ai_assessments_scoped ON public.ai_assessments
  FOR SELECT USING (
    public.has_club_role(club_id, ARRAY['club_admin'])
    OR EXISTS (
      SELECT 1 FROM public.customers cu
      WHERE cu.id = ai_assessments.customer_id
        AND (
          cu.user_id = auth.uid()
          OR (
            EXISTS (SELECT 1 FROM public.coaches co WHERE co.id = cu.assigned_coach_id AND co.user_id = auth.uid())
            AND EXISTS (
              SELECT 1 FROM public.consents cn
              WHERE cn.club_id = ai_assessments.club_id
                AND cn.user_id = cu.user_id
                AND cn.category = 'coach_health_access'
                AND cn.granted = true
              ORDER BY cn.created_at DESC LIMIT 1
            )
          )
        )
    )
  );

CREATE POLICY ai_usage_admin_only ON public.ai_usage
  FOR SELECT USING (public.has_club_role(club_id, ARRAY['club_admin']) OR public.is_super_admin());
