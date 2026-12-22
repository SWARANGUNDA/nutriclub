-- SVH 360 V2 — P6 Digital Wellness Passport
-- Configurable measurement parameters, report export verification references,
-- consent-gated transformation photo gallery, coach appointments, and trial conversions.

CREATE TABLE IF NOT EXISTS public.measurement_definitions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  club_id UUID NOT NULL REFERENCES public.clubs(id) ON DELETE CASCADE,
  metric_key TEXT NOT NULL,
  label TEXT NOT NULL,
  unit TEXT NOT NULL DEFAULT '',
  min_value NUMERIC(8,2) NOT NULL DEFAULT 0,
  max_value NUMERIC(8,2) NOT NULL DEFAULT 999,
  higher_is_better BOOLEAN,
  is_active BOOLEAN NOT NULL DEFAULT true,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (club_id, metric_key)
);

CREATE TABLE IF NOT EXISTS public.report_exports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  club_id UUID NOT NULL REFERENCES public.clubs(id) ON DELETE CASCADE,
  customer_id UUID NOT NULL,
  report_id UUID,
  verification_code TEXT NOT NULL UNIQUE,
  language TEXT NOT NULL DEFAULT 'en' CHECK (language IN ('en', 'te', 'hi')),
  format TEXT NOT NULL DEFAULT 'pdf' CHECK (format IN ('pdf', 'json', 'csv')),
  exported_by UUID NOT NULL REFERENCES public.profiles(id),
  exported_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  FOREIGN KEY (club_id, customer_id) REFERENCES public.customers(club_id, id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS public.transformation_photos (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  club_id UUID NOT NULL REFERENCES public.clubs(id) ON DELETE CASCADE,
  customer_id UUID NOT NULL,
  owner_user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  label TEXT NOT NULL CHECK (label IN ('baseline', 'progress', 'milestone')),
  storage_path TEXT NOT NULL,
  caption TEXT NOT NULL DEFAULT '',
  taken_on DATE NOT NULL DEFAULT CURRENT_DATE,
  visibility TEXT NOT NULL DEFAULT 'private' CHECK (visibility IN ('private', 'coach_consented')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  FOREIGN KEY (club_id, customer_id) REFERENCES public.customers(club_id, id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS public.appointments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  club_id UUID NOT NULL REFERENCES public.clubs(id) ON DELETE CASCADE,
  customer_id UUID NOT NULL,
  coach_id UUID NOT NULL,
  appointment_type TEXT NOT NULL CHECK (appointment_type IN ('body_analysis', 'consultation', 'trial_day4', 'renewal_review')),
  scheduled_for TIMESTAMPTZ NOT NULL,
  duration_minutes INTEGER NOT NULL DEFAULT 20 CHECK (duration_minutes BETWEEN 10 AND 120),
  status TEXT NOT NULL DEFAULT 'scheduled' CHECK (status IN ('scheduled', 'rescheduled', 'completed', 'cancelled')),
  notes TEXT NOT NULL DEFAULT '',
  reminder_sent BOOLEAN NOT NULL DEFAULT false,
  created_by UUID NOT NULL REFERENCES public.profiles(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  FOREIGN KEY (club_id, customer_id) REFERENCES public.customers(club_id, id) ON DELETE CASCADE,
  FOREIGN KEY (club_id, coach_id) REFERENCES public.coaches(club_id, id) ON DELETE CASCADE
);

CREATE TRIGGER trg_appointments_updated_at
  BEFORE UPDATE ON public.appointments
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

CREATE TABLE IF NOT EXISTS public.trial_conversions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  club_id UUID NOT NULL REFERENCES public.clubs(id) ON DELETE CASCADE,
  customer_id UUID NOT NULL,
  trial_membership_id UUID NOT NULL,
  monthly_membership_id UUID NOT NULL,
  converted_by UUID NOT NULL REFERENCES public.profiles(id),
  converted_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  FOREIGN KEY (club_id, customer_id) REFERENCES public.customers(club_id, id) ON DELETE CASCADE
);

ALTER TABLE public.measurement_definitions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.report_exports ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.transformation_photos ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.appointments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.trial_conversions ENABLE ROW LEVEL SECURITY;

CREATE POLICY measurement_defs_select ON public.measurement_definitions
  FOR SELECT TO authenticated USING (public.is_club_member(club_id));
CREATE POLICY measurement_defs_admin ON public.measurement_definitions
  FOR ALL TO authenticated
  USING (public.has_club_role(club_id, ARRAY['club_admin']))
  WITH CHECK (public.has_club_role(club_id, ARRAY['club_admin']));

CREATE POLICY report_exports_scoped ON public.report_exports
  FOR SELECT TO authenticated USING (
    public.has_club_role(club_id, ARRAY['club_admin'])
    OR EXISTS (SELECT 1 FROM public.customers cu WHERE cu.id = report_exports.customer_id AND cu.user_id = auth.uid())
  );
CREATE POLICY report_exports_insert ON public.report_exports
  FOR INSERT TO authenticated WITH CHECK (
    exported_by = auth.uid() AND public.is_club_member(club_id)
  );

-- Private Transformation Photo Gallery: owner, club_admin, or assigned coach ONLY with before_after_photos consent
CREATE POLICY transformation_photos_select ON public.transformation_photos
  FOR SELECT TO authenticated USING (
    owner_user_id = auth.uid()
    OR public.has_club_role(club_id, ARRAY['club_admin'])
    OR (
      visibility = 'coach_consented'
      AND EXISTS (
        SELECT 1 FROM public.customers cu
        JOIN public.coaches co ON co.id = cu.assigned_coach_id AND co.club_id = cu.club_id
        WHERE cu.id = transformation_photos.customer_id AND co.user_id = auth.uid() AND co.status = 'active'
      )
      AND public.has_active_consent(club_id, owner_user_id, 'before_after_photos')
    )
  );
CREATE POLICY transformation_photos_insert ON public.transformation_photos
  FOR INSERT TO authenticated WITH CHECK (
    owner_user_id = auth.uid() AND public.is_club_member(club_id)
  );
CREATE POLICY transformation_photos_delete ON public.transformation_photos
  FOR DELETE TO authenticated USING (
    owner_user_id = auth.uid() OR public.has_club_role(club_id, ARRAY['club_admin'])
  );

CREATE POLICY appointments_scoped ON public.appointments
  FOR ALL TO authenticated
  USING (
    public.has_club_role(club_id, ARRAY['club_admin'])
    OR EXISTS (SELECT 1 FROM public.coaches co WHERE co.id = appointments.coach_id AND co.user_id = auth.uid())
    OR EXISTS (SELECT 1 FROM public.customers cu WHERE cu.id = appointments.customer_id AND cu.user_id = auth.uid())
  )
  WITH CHECK (
    public.has_club_role(club_id, ARRAY['club_admin'])
    OR EXISTS (SELECT 1 FROM public.coaches co WHERE co.id = appointments.coach_id AND co.user_id = auth.uid())
    OR EXISTS (SELECT 1 FROM public.customers cu WHERE cu.id = appointments.customer_id AND cu.user_id = auth.uid())
  );

CREATE POLICY trial_conversions_admin ON public.trial_conversions
  FOR ALL TO authenticated
  USING (public.has_club_role(club_id, ARRAY['club_admin']))
  WITH CHECK (public.has_club_role(club_id, ARRAY['club_admin']));

-- Atomic Trial-to-Monthly Conversion RPC
CREATE OR REPLACE FUNCTION public.convert_trial_to_monthly(
  p_club_id UUID,
  p_customer_id UUID,
  p_trial_membership_id UUID,
  p_monthly_plan_id UUID
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_actor UUID := auth.uid();
  v_plan public.membership_plans%ROWTYPE;
  v_new_mem_id UUID;
BEGIN
  IF NOT public.has_club_role(p_club_id, ARRAY['club_admin']) THEN
    RAISE EXCEPTION 'Club Admin role required';
  END IF;

  SELECT * INTO v_plan FROM public.membership_plans WHERE id = p_monthly_plan_id AND club_id = p_club_id AND is_active = true;
  IF NOT FOUND THEN RAISE EXCEPTION 'Target monthly plan not found'; END IF;

  UPDATE public.memberships SET status = 'expired' WHERE id = p_trial_membership_id AND club_id = p_club_id;
  UPDATE public.customers SET status = 'active' WHERE id = p_customer_id AND club_id = p_club_id;

  INSERT INTO public.memberships (
    club_id, customer_id, plan_id, status, starts_on, ends_on,
    f1_total, f1_remaining, afresh_total, afresh_remaining,
    payment_status, amount_due_paise, paid_paise
  ) VALUES (
    p_club_id, p_customer_id, v_plan.id, 'active', CURRENT_DATE, CURRENT_DATE + v_plan.duration_days,
    v_plan.f1_servings, v_plan.f1_servings, v_plan.afresh_servings, v_plan.afresh_servings,
    'pending', v_plan.price_paise, 0
  ) RETURNING id INTO v_new_mem_id;

  INSERT INTO public.trial_conversions (club_id, customer_id, trial_membership_id, monthly_membership_id, converted_by)
  VALUES (p_club_id, p_customer_id, p_trial_membership_id, v_new_mem_id, v_actor);

  INSERT INTO public.audit_logs (club_id, actor_user_id, action, entity_type, entity_id, metadata_json)
  VALUES (p_club_id, v_actor, 'trial.converted_to_monthly', 'memberships', v_new_mem_id::text, jsonb_build_object('plan_id', v_plan.id));

  RETURN v_new_mem_id;
END;
$$;

GRANT EXECUTE ON FUNCTION public.convert_trial_to_monthly(UUID, UUID, UUID, UUID) TO authenticated;
