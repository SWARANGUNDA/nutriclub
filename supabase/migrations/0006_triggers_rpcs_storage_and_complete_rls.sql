-- SVH 360 — P0–P4 Triggers, Transactional RPCs, Storage Policies & Complete RLS Coverage

-- 1. Auto-create public.profiles on Supabase Auth signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_name TEXT;
  v_lang TEXT;
BEGIN
  v_name := COALESCE(NULLIF(trim(NEW.raw_user_meta_data->>'full_name'), ''), split_part(COALESCE(NEW.email, 'Member'), '@', 1));
  v_lang := COALESCE(NEW.raw_user_meta_data->>'preferred_language', 'en');
  IF v_lang NOT IN ('en', 'te', 'hi') THEN
    v_lang := 'en';
  END IF;

  INSERT INTO public.profiles (id, full_name, phone, preferred_language)
  VALUES (NEW.id, v_name, NEW.raw_user_meta_data->>'phone', v_lang)
  ON CONFLICT (id) DO NOTHING;

  RETURN NEW;
END;
$$;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_trigger WHERE tgname = 'on_auth_user_created') THEN
    CREATE TRIGGER on_auth_user_created
      AFTER INSERT ON auth.users
      FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();
  END IF;
END $$;

-- 2. Coach Follow-Ups Table (P1)
CREATE TABLE IF NOT EXISTS public.coach_follow_ups (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  club_id UUID NOT NULL REFERENCES public.clubs(id) ON DELETE CASCADE,
  coach_id UUID NOT NULL REFERENCES public.coaches(id) ON DELETE CASCADE,
  customer_id UUID NOT NULL REFERENCES public.customers(id) ON DELETE CASCADE,
  due_date DATE NOT NULL,
  note TEXT NOT NULL,
  completed BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.coach_follow_ups ENABLE ROW LEVEL SECURITY;

CREATE POLICY coach_follow_ups_scoped ON public.coach_follow_ups
  FOR ALL USING (
    public.has_club_role(club_id, ARRAY['club_admin'])
    OR EXISTS (SELECT 1 FROM public.coaches co WHERE co.id = coach_follow_ups.coach_id AND co.user_id = auth.uid())
  )
  WITH CHECK (
    public.has_club_role(club_id, ARRAY['club_admin'])
    OR EXISTS (SELECT 1 FROM public.coaches co WHERE co.id = coach_follow_ups.coach_id AND co.user_id = auth.uid())
  );

-- 3. Complete RLS Policies for P1–P4 Tables
CREATE POLICY customer_preferences_scoped ON public.customer_preferences
  FOR ALL USING (
    public.has_club_role(club_id, ARRAY['club_admin'])
    OR EXISTS (SELECT 1 FROM public.customers cu WHERE cu.id = customer_preferences.customer_id AND cu.user_id = auth.uid())
  );

CREATE POLICY membership_adjustments_admin ON public.membership_adjustments
  FOR ALL USING (public.has_club_role(club_id, ARRAY['club_admin']))
  WITH CHECK (public.has_club_role(club_id, ARRAY['club_admin']));

CREATE POLICY attendance_select_scoped ON public.attendance
  FOR SELECT USING (
    public.has_club_role(club_id, ARRAY['club_admin'])
    OR EXISTS (
      SELECT 1 FROM public.customers cu
      WHERE cu.id = attendance.customer_id
        AND (cu.user_id = auth.uid() OR EXISTS (SELECT 1 FROM public.coaches co WHERE co.id = cu.assigned_coach_id AND co.user_id = auth.uid()))
    )
  );

CREATE POLICY serving_tx_select_scoped ON public.serving_transactions
  FOR SELECT USING (
    public.has_club_role(club_id, ARRAY['club_admin'])
    OR EXISTS (
      SELECT 1 FROM public.memberships m
      JOIN public.customers cu ON cu.id = m.customer_id
      WHERE m.id = serving_transactions.membership_id AND cu.user_id = auth.uid()
    )
  );

CREATE POLICY body_reports_write_scoped ON public.body_reports
  FOR INSERT WITH CHECK (
    public.has_club_role(club_id, ARRAY['club_admin'])
    OR EXISTS (
      SELECT 1 FROM public.coaches co
      WHERE co.club_id = body_reports.club_id AND co.user_id = auth.uid() AND co.can_add_reports = true
    )
  );

CREATE POLICY report_revisions_scoped ON public.report_revisions
  FOR SELECT USING (
    public.has_club_role(club_id, ARRAY['club_admin'])
    OR EXISTS (
      SELECT 1 FROM public.body_reports br
      JOIN public.customers cu ON cu.id = br.customer_id
      WHERE br.id = report_revisions.report_id AND cu.user_id = auth.uid()
    )
  );

CREATE POLICY inventory_tx_admin ON public.inventory_transactions
  FOR ALL USING (public.has_club_role(club_id, ARRAY['club_admin']))
  WITH CHECK (public.has_club_role(club_id, ARRAY['club_admin']));

CREATE POLICY sale_items_admin ON public.sale_items
  FOR ALL USING (public.has_club_role(club_id, ARRAY['club_admin']))
  WITH CHECK (public.has_club_role(club_id, ARRAY['club_admin']));

CREATE POLICY payments_scoped ON public.payments
  FOR SELECT USING (
    public.has_club_role(club_id, ARRAY['club_admin'])
    OR EXISTS (SELECT 1 FROM public.customers cu WHERE cu.id = payments.customer_id AND cu.user_id = auth.uid())
  );

CREATE POLICY receipts_scoped ON public.receipts
  FOR SELECT USING (
    public.has_club_role(club_id, ARRAY['club_admin'])
    OR EXISTS (
      SELECT 1 FROM public.payments p
      JOIN public.customers cu ON cu.id = p.customer_id
      WHERE p.id = receipts.payment_id AND cu.user_id = auth.uid()
    )
  );

CREATE POLICY refunds_admin ON public.refunds
  FOR ALL USING (public.has_club_role(club_id, ARRAY['club_admin']))
  WITH CHECK (public.has_club_role(club_id, ARRAY['club_admin']));

CREATE POLICY commission_rules_admin ON public.commission_rules
  FOR ALL USING (public.has_club_role(club_id, ARRAY['club_admin']))
  WITH CHECK (public.has_club_role(club_id, ARRAY['club_admin']));

CREATE POLICY ai_assessments_insert_consented ON public.ai_assessments
  FOR INSERT WITH CHECK (
    created_by = auth.uid() AND public.is_club_member(club_id)
  );

CREATE POLICY ai_usage_insert_member ON public.ai_usage
  FOR INSERT WITH CHECK (
    user_id = auth.uid() AND public.is_club_member(club_id)
  );

CREATE POLICY offer_redemptions_scoped ON public.offer_redemptions
  FOR ALL USING (user_id = auth.uid() OR public.has_club_role(club_id, ARRAY['club_admin']))
  WITH CHECK (user_id = auth.uid() AND public.is_club_member(club_id));

CREATE POLICY challenge_participants_scoped ON public.challenge_participants
  FOR ALL USING (user_id = auth.uid() OR public.has_club_role(club_id, ARRAY['club_admin']))
  WITH CHECK (user_id = auth.uid() AND public.is_club_member(club_id));

CREATE POLICY result_stories_insert_own ON public.result_stories
  FOR INSERT WITH CHECK (user_id = auth.uid() AND public.is_club_member(club_id));

CREATE POLICY result_stories_update_own_or_admin ON public.result_stories
  FOR UPDATE USING (user_id = auth.uid() OR public.has_club_role(club_id, ARRAY['club_admin']));

CREATE POLICY referrals_scoped ON public.referrals
  FOR ALL USING (referrer_user_id = auth.uid() OR public.has_club_role(club_id, ARRAY['club_admin']))
  WITH CHECK (referrer_user_id = auth.uid() AND public.is_club_member(club_id));

CREATE POLICY leads_update_club ON public.leads
  FOR UPDATE USING (public.has_club_role(club_id, ARRAY['club_admin', 'coach']));

-- 4. Transactional RPCs
CREATE OR REPLACE FUNCTION public.confirm_body_report(
  p_club_id UUID,
  p_customer_id UUID,
  p_report_type TEXT,
  p_source TEXT,
  p_device_model TEXT,
  p_weight_kg NUMERIC,
  p_height_cm NUMERIC,
  p_body_fat_pct NUMERIC,
  p_visceral_fat NUMERIC,
  p_subcutaneous_fat_pct NUMERIC,
  p_bmr_kcal INTEGER,
  p_metabolic_age INTEGER,
  p_skeletal_muscle_pct NUMERIC
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_actor UUID := auth.uid();
  v_report_id UUID;
  v_bmi NUMERIC(5,2);
BEGIN
  IF v_actor IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  IF NOT (
    public.has_club_role(p_club_id, ARRAY['club_admin'])
    OR EXISTS (
      SELECT 1 FROM public.coaches co
      JOIN public.customers cu ON cu.assigned_coach_id = co.id
      WHERE co.club_id = p_club_id AND co.user_id = v_actor AND co.can_add_reports = true AND cu.id = p_customer_id
    )
  ) THEN
    RAISE EXCEPTION 'Permission denied to record body report';
  END IF;

  v_bmi := round((p_weight_kg / ((p_height_cm / 100.0) * (p_height_cm / 100.0)))::numeric, 2);

  INSERT INTO public.body_reports (club_id, customer_id, report_type, source, device_model, recorded_by, validation_status)
  VALUES (p_club_id, p_customer_id, p_report_type, p_source, p_device_model, v_actor, 'confirmed')
  RETURNING id INTO v_report_id;

  INSERT INTO public.report_measurements (
    club_id, report_id, weight_kg, height_cm, bmi, body_fat_pct, visceral_fat,
    subcutaneous_fat_pct, bmr_kcal, metabolic_age, skeletal_muscle_pct
  )
  VALUES (
    p_club_id, v_report_id, p_weight_kg, p_height_cm, v_bmi, p_body_fat_pct, p_visceral_fat,
    p_subcutaneous_fat_pct, p_bmr_kcal, p_metabolic_age, p_skeletal_muscle_pct
  );

  RETURN v_report_id;
END;
$$;

CREATE OR REPLACE FUNCTION public.revise_body_report(
  p_club_id UUID,
  p_report_id UUID,
  p_weight_kg NUMERIC,
  p_body_fat_pct NUMERIC,
  p_reason TEXT
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_actor UUID := auth.uid();
  v_prev public.report_measurements%ROWTYPE;
  v_bmi NUMERIC(5,2);
BEGIN
  IF NOT public.has_club_role(p_club_id, ARRAY['club_admin']) THEN
    RAISE EXCEPTION 'Club Admin role required';
  END IF;

  SELECT * INTO v_prev FROM public.report_measurements WHERE report_id = p_report_id AND club_id = p_club_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Body report measurements not found';
  END IF;

  v_bmi := round((p_weight_kg / ((v_prev.height_cm / 100.0) * (v_prev.height_cm / 100.0)))::numeric, 2);

  INSERT INTO public.report_revisions (club_id, report_id, edited_by, previous_values_json, new_values_json, reason)
  VALUES (
    p_club_id,
    p_report_id,
    v_actor,
    to_jsonb(v_prev),
    jsonb_build_object('weight_kg', p_weight_kg, 'body_fat_pct', p_body_fat_pct, 'bmi', v_bmi),
    trim(p_reason)
  );

  UPDATE public.report_measurements
  SET weight_kg = p_weight_kg, body_fat_pct = p_body_fat_pct, bmi = v_bmi
  WHERE id = v_prev.id;

  RETURN p_report_id;
END;
$$;

CREATE OR REPLACE FUNCTION public.record_sale_and_payment(
  p_club_id UUID,
  p_customer_id UUID,
  p_sale_type TEXT,
  p_item_label TEXT,
  p_quantity INTEGER,
  p_unit_price_paise BIGINT,
  p_discount_paise BIGINT,
  p_payment_method TEXT,
  p_upi_reference TEXT
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_actor UUID := auth.uid();
  v_total_paise BIGINT;
  v_sale_id UUID;
  v_payment_id UUID;
  v_receipt_no TEXT;
  v_coach_id UUID;
  v_rate_bps INTEGER;
  v_verif TEXT;
BEGIN
  IF NOT public.has_club_role(p_club_id, ARRAY['club_admin']) THEN
    RAISE EXCEPTION 'Club Admin role required';
  END IF;

  v_total_paise := GREATEST(0, (p_quantity * p_unit_price_paise) - p_discount_paise);
  v_verif := CASE WHEN p_payment_method = 'cash' THEN 'verified' ELSE 'pending' END;

  INSERT INTO public.sales (club_id, customer_id, sale_type, subtotal_paise, discount_paise, total_paise, cost_paise, status, created_by)
  VALUES (p_club_id, p_customer_id, p_sale_type, p_quantity * p_unit_price_paise, p_discount_paise, v_total_paise, (v_total_paise * 35) / 100, 'completed', v_actor)
  RETURNING id INTO v_sale_id;

  INSERT INTO public.sale_items (club_id, sale_id, item_label, quantity, unit_price_paise, line_total_paise)
  VALUES (p_club_id, v_sale_id, p_item_label, p_quantity, p_unit_price_paise, v_total_paise);

  INSERT INTO public.payments (club_id, sale_id, customer_id, method, amount_paise, upi_reference, verification_status, verified_by)
  VALUES (p_club_id, v_sale_id, p_customer_id, p_payment_method, v_total_paise, p_upi_reference, v_verif, CASE WHEN v_verif = 'verified' THEN v_actor ELSE NULL END)
  RETURNING id INTO v_payment_id;

  v_receipt_no := 'SVH-' || to_char(now(), 'YYYY') || '-' || substr(replace(v_sale_id::text, '-', ''), 1, 6);
  INSERT INTO public.receipts (club_id, payment_id, receipt_number) VALUES (p_club_id, v_payment_id, v_receipt_no);

  IF p_customer_id IS NOT NULL AND v_verif = 'verified' THEN
    SELECT assigned_coach_id INTO v_coach_id FROM public.customers WHERE id = p_customer_id AND club_id = p_club_id;
    SELECT rate_bps INTO v_rate_bps FROM public.commission_rules
    WHERE club_id = p_club_id AND is_active = true AND applies_to = CASE WHEN p_sale_type = 'membership' THEN 'membership_sale' ELSE 'product_sale' END
    LIMIT 1;

    IF v_coach_id IS NOT NULL AND COALESCE(v_rate_bps, 0) > 0 THEN
      INSERT INTO public.commissions (club_id, coach_id, sale_id, amount_paise, status)
      VALUES (p_club_id, v_coach_id, v_sale_id, (v_total_paise * v_rate_bps) / 10000, 'accrued');
    END IF;
  END IF;

  RETURN v_sale_id;
END;
$$;

CREATE OR REPLACE FUNCTION public.process_refund_reversal(
  p_club_id UUID,
  p_sale_id UUID,
  p_amount_paise BIGINT,
  p_reason TEXT
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_actor UUID := auth.uid();
  v_payment_id UUID;
  v_refund_id UUID;
BEGIN
  IF NOT public.has_club_role(p_club_id, ARRAY['club_admin']) THEN
    RAISE EXCEPTION 'Club Admin role required';
  END IF;

  SELECT id INTO v_payment_id FROM public.payments WHERE sale_id = p_sale_id AND club_id = p_club_id LIMIT 1;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Payment not found for sale';
  END IF;

  INSERT INTO public.refunds (club_id, payment_id, amount_paise, reason, processed_by)
  VALUES (p_club_id, v_payment_id, p_amount_paise, p_reason, v_actor)
  RETURNING id INTO v_refund_id;

  UPDATE public.sales SET status = 'refunded' WHERE id = p_sale_id;
  UPDATE public.commissions SET status = 'reversed' WHERE sale_id = p_sale_id AND club_id = p_club_id AND status = 'accrued';

  INSERT INTO public.audit_logs (club_id, actor_user_id, action, entity_type, entity_id, metadata_json)
  VALUES (p_club_id, v_actor, 'sale.refunded', 'sales', p_sale_id::text, jsonb_build_object('amount_paise', p_amount_paise));

  RETURN v_refund_id;
END;
$$;

CREATE OR REPLACE FUNCTION public.verify_saas_upi_payment(
  p_payment_id UUID,
  p_approved BOOLEAN
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_actor UUID := auth.uid();
  v_pay public.saas_payments%ROWTYPE;
BEGIN
  IF NOT public.is_super_admin() THEN
    RAISE EXCEPTION 'Super Admin role required';
  END IF;

  SELECT * INTO v_pay FROM public.saas_payments WHERE id = p_payment_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'SaaS payment not found';
  END IF;

  UPDATE public.saas_payments
  SET verification_status = CASE WHEN p_approved THEN 'verified' ELSE 'rejected' END,
      verified_by = v_actor
  WHERE id = p_payment_id;

  IF p_approved THEN
    UPDATE public.saas_subscriptions
    SET status = 'active',
        plan_id = v_pay.plan_id,
        period_start = CURRENT_DATE,
        period_end = CURRENT_DATE + INTERVAL '30 days'
    WHERE id = v_pay.subscription_id;
  END IF;

  RETURN p_payment_id;
END;
$$;

-- 5. Private Storage Bucket RLS Policies
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'storage' AND table_name = 'objects') THEN
    CREATE POLICY svh_private_storage_read ON storage.objects
      FOR SELECT USING (
        bucket_id IN ('body-reports', 'payment-proofs', 'story-media')
        AND public.is_club_member(((storage.foldername(name))[1])::uuid)
      );

    CREATE POLICY svh_private_storage_insert ON storage.objects
      FOR INSERT WITH CHECK (
        bucket_id IN ('body-reports', 'payment-proofs', 'story-media')
        AND public.is_club_member(((storage.foldername(name))[1])::uuid)
      );
  END IF;
EXCEPTION WHEN duplicate_object THEN
  NULL;
END $$;
