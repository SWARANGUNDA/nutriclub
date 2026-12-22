-- SVH 360 — P0–P4 Hardening: Consent Withdrawal Fix, Anon-Safe Public Story Consent,
-- Tenant-Aware Composite FKs, Strict Storage Policies, Atomic UPI Verification & Hardened RPCs

-- 1. Safe Consent Check Helpers (fixes withdrawal bug + allows anon public story checks without exposing consents)
CREATE OR REPLACE FUNCTION public.has_active_consent(
  p_club_id UUID,
  p_user_id UUID,
  p_category TEXT
)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT COALESCE(
    (
      SELECT cn.granted
      FROM public.consents cn
      WHERE cn.club_id = p_club_id
        AND cn.user_id = p_user_id
        AND cn.category = p_category
      ORDER BY cn.created_at DESC, cn.id DESC
      LIMIT 1
    ),
    false
  );
$$;

CREATE OR REPLACE FUNCTION public.has_public_story_consent(
  p_club_id UUID,
  p_user_id UUID
)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT public.has_active_consent(p_club_id, p_user_id, 'public_stories');
$$;

-- Restrict direct invocation of generic consent check helper to authenticated callers
REVOKE ALL ON FUNCTION public.has_active_consent(UUID, UUID, TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.has_active_consent(UUID, UUID, TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION public.has_public_story_consent(UUID, UUID) TO anon, authenticated;

-- 2. Replace Consent-Gated RLS Policies (fixes historical granted=true bug after withdrawal)
DROP POLICY IF EXISTS body_reports_select_scoped ON public.body_reports;
CREATE POLICY body_reports_select_scoped ON public.body_reports
  FOR SELECT USING (
    public.has_club_role(club_id, ARRAY['club_admin'])
    OR EXISTS (
      SELECT 1 FROM public.customers cu
      WHERE cu.id = body_reports.customer_id
        AND cu.club_id = body_reports.club_id
        AND (
          cu.user_id = auth.uid()
          OR (
            EXISTS (
              SELECT 1 FROM public.coaches co
              WHERE co.id = cu.assigned_coach_id
                AND co.club_id = body_reports.club_id
                AND co.user_id = auth.uid()
                AND co.status = 'active'
            )
            AND public.has_active_consent(body_reports.club_id, cu.user_id, 'coach_health_access')
          )
        )
    )
  );

DROP POLICY IF EXISTS ai_assessments_scoped ON public.ai_assessments;
CREATE POLICY ai_assessments_scoped ON public.ai_assessments
  FOR SELECT USING (
    public.has_club_role(club_id, ARRAY['club_admin'])
    OR EXISTS (
      SELECT 1 FROM public.customers cu
      WHERE cu.id = ai_assessments.customer_id
        AND cu.club_id = ai_assessments.club_id
        AND (
          cu.user_id = auth.uid()
          OR (
            EXISTS (
              SELECT 1 FROM public.coaches co
              WHERE co.id = cu.assigned_coach_id
                AND co.club_id = ai_assessments.club_id
                AND co.user_id = auth.uid()
                AND co.status = 'active'
            )
            AND public.has_active_consent(ai_assessments.club_id, cu.user_id, 'coach_health_access')
          )
        )
    )
  );

DROP POLICY IF EXISTS result_stories_select_public_or_own ON public.result_stories;
CREATE POLICY result_stories_select_public_or_own ON public.result_stories
  FOR SELECT USING (
    user_id = auth.uid()
    OR public.has_club_role(club_id, ARRAY['club_admin'])
    OR (
      moderation_status = 'approved'
      AND public.has_public_story_consent(club_id, user_id)
    )
  );

-- 3. Tighten leads insert, support ticket updates, and customer self-update restriction
DROP POLICY IF EXISTS leads_insert_public ON public.leads;
CREATE POLICY leads_insert_public ON public.leads
  FOR INSERT WITH CHECK (
    EXISTS (SELECT 1 FROM public.clubs c WHERE c.id = leads.club_id AND c.status = 'active')
  );

DROP POLICY IF EXISTS support_tickets_update_admin ON public.support_tickets;
CREATE POLICY support_tickets_update_admin ON public.support_tickets
  FOR UPDATE USING (
    public.is_super_admin()
    OR (club_id IS NOT NULL AND public.has_club_role(club_id, ARRAY['club_admin']))
  )
  WITH CHECK (
    public.is_super_admin()
    OR (club_id IS NOT NULL AND public.has_club_role(club_id, ARRAY['club_admin']))
  );

DROP POLICY IF EXISTS ai_assessments_insert_consented ON public.ai_assessments;
CREATE POLICY ai_assessments_insert_consented ON public.ai_assessments
  FOR INSERT WITH CHECK (
    created_by = auth.uid()
    AND public.is_club_member(club_id)
    AND public.has_active_consent(club_id, auth.uid(), 'ai_processing')
  );

-- 4. Tenant-Consistent Composite Unique Keys & Foreign Keys
DO $$
BEGIN
  ALTER TABLE public.coaches ADD CONSTRAINT uq_coaches_club_id UNIQUE (club_id, id);
EXCEPTION WHEN duplicate_table OR duplicate_object THEN NULL;
END $$;

DO $$
BEGIN
  ALTER TABLE public.customers ADD CONSTRAINT uq_customers_club_id UNIQUE (club_id, id);
EXCEPTION WHEN duplicate_table OR duplicate_object THEN NULL;
END $$;

DO $$
BEGIN
  ALTER TABLE public.membership_plans ADD CONSTRAINT uq_membership_plans_club_id UNIQUE (club_id, id);
EXCEPTION WHEN duplicate_table OR duplicate_object THEN NULL;
END $$;

DO $$
BEGIN
  ALTER TABLE public.memberships ADD CONSTRAINT uq_memberships_club_id UNIQUE (club_id, id);
EXCEPTION WHEN duplicate_table OR duplicate_object THEN NULL;
END $$;

DO $$
BEGIN
  ALTER TABLE public.body_reports ADD CONSTRAINT uq_body_reports_club_id UNIQUE (club_id, id);
EXCEPTION WHEN duplicate_table OR duplicate_object THEN NULL;
END $$;

DO $$
BEGIN
  ALTER TABLE public.products ADD CONSTRAINT uq_products_club_id UNIQUE (club_id, id);
EXCEPTION WHEN duplicate_table OR duplicate_object THEN NULL;
END $$;

DO $$
BEGIN
  ALTER TABLE public.sales ADD CONSTRAINT uq_sales_club_id UNIQUE (club_id, id);
EXCEPTION WHEN duplicate_table OR duplicate_object THEN NULL;
END $$;

DO $$
BEGIN
  ALTER TABLE public.payments ADD CONSTRAINT uq_payments_club_id UNIQUE (club_id, id);
EXCEPTION WHEN duplicate_table OR duplicate_object THEN NULL;
END $$;

DO $$
BEGIN
  ALTER TABLE public.offers ADD CONSTRAINT uq_offers_club_id UNIQUE (club_id, id);
EXCEPTION WHEN duplicate_table OR duplicate_object THEN NULL;
END $$;

DO $$
BEGIN
  ALTER TABLE public.challenges ADD CONSTRAINT uq_challenges_club_id UNIQUE (club_id, id);
EXCEPTION WHEN duplicate_table OR duplicate_object THEN NULL;
END $$;

DO $$
BEGIN
  ALTER TABLE public.customers
    ADD CONSTRAINT fk_customers_coach_same_club
    FOREIGN KEY (club_id, assigned_coach_id) REFERENCES public.coaches(club_id, id);
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$
BEGIN
  ALTER TABLE public.memberships
    ADD CONSTRAINT fk_memberships_customer_same_club
    FOREIGN KEY (club_id, customer_id) REFERENCES public.customers(club_id, id) ON DELETE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$
BEGIN
  ALTER TABLE public.memberships
    ADD CONSTRAINT fk_memberships_plan_same_club
    FOREIGN KEY (club_id, plan_id) REFERENCES public.membership_plans(club_id, id);
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$
BEGIN
  ALTER TABLE public.attendance
    ADD CONSTRAINT fk_attendance_customer_same_club
    FOREIGN KEY (club_id, customer_id) REFERENCES public.customers(club_id, id) ON DELETE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$
BEGIN
  ALTER TABLE public.attendance
    ADD CONSTRAINT fk_attendance_membership_same_club
    FOREIGN KEY (club_id, membership_id) REFERENCES public.memberships(club_id, id) ON DELETE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$
BEGIN
  ALTER TABLE public.body_reports
    ADD CONSTRAINT fk_body_reports_customer_same_club
    FOREIGN KEY (club_id, customer_id) REFERENCES public.customers(club_id, id) ON DELETE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$
BEGIN
  ALTER TABLE public.report_measurements
    ADD CONSTRAINT fk_report_measurements_report_same_club
    FOREIGN KEY (club_id, report_id) REFERENCES public.body_reports(club_id, id) ON DELETE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$
BEGIN
  ALTER TABLE public.product_batches
    ADD CONSTRAINT fk_batches_product_same_club
    FOREIGN KEY (club_id, product_id) REFERENCES public.products(club_id, id) ON DELETE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$
BEGIN
  ALTER TABLE public.sale_items
    ADD CONSTRAINT fk_sale_items_sale_same_club
    FOREIGN KEY (club_id, sale_id) REFERENCES public.sales(club_id, id) ON DELETE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$
BEGIN
  ALTER TABLE public.payments
    ADD CONSTRAINT fk_payments_sale_same_club
    FOREIGN KEY (club_id, sale_id) REFERENCES public.sales(club_id, id) ON DELETE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$
BEGIN
  ALTER TABLE public.refunds
    ADD CONSTRAINT fk_refunds_payment_same_club
    FOREIGN KEY (club_id, payment_id) REFERENCES public.payments(club_id, id) ON DELETE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$
BEGIN
  ALTER TABLE public.coach_follow_ups
    ADD CONSTRAINT fk_followups_coach_same_club
    FOREIGN KEY (club_id, coach_id) REFERENCES public.coaches(club_id, id) ON DELETE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$
BEGIN
  ALTER TABLE public.coach_follow_ups
    ADD CONSTRAINT fk_followups_customer_same_club
    FOREIGN KEY (club_id, customer_id) REFERENCES public.customers(club_id, id) ON DELETE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$
BEGIN
  ALTER TABLE public.offer_redemptions
    ADD CONSTRAINT fk_redemptions_offer_same_club
    FOREIGN KEY (club_id, offer_id) REFERENCES public.offers(club_id, id) ON DELETE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$
BEGIN
  ALTER TABLE public.challenge_participants
    ADD CONSTRAINT fk_participants_challenge_same_club
    FOREIGN KEY (club_id, challenge_id) REFERENCES public.challenges(club_id, id) ON DELETE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

-- 5. Hardened Transactional RPCs
CREATE OR REPLACE FUNCTION public.create_club_onboarding(
  p_name TEXT,
  p_slug TEXT,
  p_city TEXT,
  p_state TEXT,
  p_contact_email TEXT,
  p_contact_phone TEXT
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user_id UUID := auth.uid();
  v_club_id UUID;
  v_starter_plan_id UUID;
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  INSERT INTO public.clubs (slug, name, status, city, state, contact_email, contact_phone, created_by)
  VALUES (lower(trim(p_slug)), trim(p_name), 'pending', trim(p_city), trim(p_state), p_contact_email, p_contact_phone, v_user_id)
  RETURNING id INTO v_club_id;

  INSERT INTO public.club_settings (club_id) VALUES (v_club_id);
  INSERT INTO public.usage_records (club_id) VALUES (v_club_id);

  INSERT INTO public.club_members (club_id, user_id, role, is_active)
  VALUES (v_club_id, v_user_id, 'club_admin', true);

  SELECT id INTO v_starter_plan_id FROM public.saas_plans WHERE code = 'starter' AND is_active = true LIMIT 1;
  IF v_starter_plan_id IS NOT NULL THEN
    INSERT INTO public.saas_subscriptions (club_id, plan_id, status, period_start, period_end)
    VALUES (v_club_id, v_starter_plan_id, 'trial', CURRENT_DATE, CURRENT_DATE + 14);
  END IF;

  INSERT INTO public.audit_logs (club_id, actor_user_id, action, entity_type, entity_id, metadata_json)
  VALUES (v_club_id, v_user_id, 'club.onboarded', 'clubs', v_club_id::text, jsonb_build_object('status', 'pending'));

  RETURN v_club_id;
END;
$$;

CREATE OR REPLACE FUNCTION public.record_attendance_and_deduct_serving(
  p_club_id UUID,
  p_customer_id UUID,
  p_method TEXT,
  p_f1_count INTEGER DEFAULT 1,
  p_afresh_count INTEGER DEFAULT 1
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_actor UUID := auth.uid();
  v_membership public.memberships%ROWTYPE;
  v_attendance_id UUID;
BEGIN
  IF v_actor IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;
  IF p_method NOT IN ('qr', 'manual') THEN
    RAISE EXCEPTION 'Invalid attendance method';
  END IF;
  IF COALESCE(p_f1_count, 0) < 0 OR COALESCE(p_afresh_count, 0) < 0 OR (COALESCE(p_f1_count, 0) + COALESCE(p_afresh_count, 0)) <= 0 THEN
    RAISE EXCEPTION 'Serving deduction counts must be non-negative with at least 1 serving';
  END IF;

  IF NOT (
    public.has_club_role(p_club_id, ARRAY['club_admin'])
    OR EXISTS (
      SELECT 1 FROM public.coaches co
      JOIN public.customers cu ON cu.assigned_coach_id = co.id AND cu.club_id = co.club_id
      WHERE co.club_id = p_club_id
        AND co.user_id = v_actor
        AND co.status = 'active'
        AND co.can_record_attendance = true
        AND cu.id = p_customer_id
    )
    OR (
      p_method = 'qr'
      AND EXISTS (
        SELECT 1 FROM public.customers cu
        WHERE cu.id = p_customer_id AND cu.club_id = p_club_id AND cu.user_id = v_actor
      )
    )
  ) THEN
    RAISE EXCEPTION 'Permission denied to record attendance for this customer';
  END IF;

  SELECT * INTO v_membership
  FROM public.memberships
  WHERE club_id = p_club_id
    AND customer_id = p_customer_id
    AND status = 'active'
    AND CURRENT_DATE BETWEEN starts_on AND ends_on
  ORDER BY ends_on ASC
  LIMIT 1
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'No active membership within valid dates';
  END IF;

  IF v_membership.f1_remaining < p_f1_count OR v_membership.afresh_remaining < p_afresh_count THEN
    RAISE EXCEPTION 'Insufficient remaining servings';
  END IF;

  INSERT INTO public.attendance (club_id, customer_id, membership_id, check_in_date, method, recorded_by)
  VALUES (p_club_id, p_customer_id, v_membership.id, CURRENT_DATE, p_method, v_actor)
  RETURNING id INTO v_attendance_id;

  UPDATE public.memberships
  SET f1_remaining = f1_remaining - p_f1_count,
      afresh_remaining = afresh_remaining - p_afresh_count
  WHERE id = v_membership.id;

  IF p_f1_count > 0 THEN
    INSERT INTO public.serving_transactions (club_id, membership_id, attendance_id, beverage_type, delta, balance_after, created_by)
    VALUES (p_club_id, v_membership.id, v_attendance_id, 'f1', -p_f1_count, v_membership.f1_remaining - p_f1_count, v_actor);
  END IF;

  IF p_afresh_count > 0 THEN
    INSERT INTO public.serving_transactions (club_id, membership_id, attendance_id, beverage_type, delta, balance_after, created_by)
    VALUES (p_club_id, v_membership.id, v_attendance_id, 'afresh', -p_afresh_count, v_membership.afresh_remaining - p_afresh_count, v_actor);
  END IF;

  INSERT INTO public.audit_logs (club_id, actor_user_id, action, entity_type, entity_id, metadata_json)
  VALUES (p_club_id, v_actor, 'attendance.checked_in', 'attendance', v_attendance_id::text, jsonb_build_object('method', p_method));

  RETURN v_attendance_id;
END;
$$;

CREATE OR REPLACE FUNCTION public.correct_attendance_record(
  p_club_id UUID,
  p_attendance_id UUID,
  p_status TEXT,
  p_reason TEXT
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_actor UUID := auth.uid();
  v_att public.attendance%ROWTYPE;
  v_f1_restore INTEGER := 0;
  v_afresh_restore INTEGER := 0;
BEGIN
  IF NOT public.has_club_role(p_club_id, ARRAY['club_admin']) THEN
    RAISE EXCEPTION 'Club Admin role required';
  END IF;
  IF p_status NOT IN ('corrected', 'voided') THEN
    RAISE EXCEPTION 'Invalid attendance correction status';
  END IF;
  IF char_length(trim(COALESCE(p_reason, ''))) < 4 THEN
    RAISE EXCEPTION 'Correction reason is required (min 4 characters)';
  END IF;

  SELECT * INTO v_att FROM public.attendance WHERE id = p_attendance_id AND club_id = p_club_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Attendance record not found';
  END IF;
  IF v_att.status = 'voided' THEN
    RAISE EXCEPTION 'Attendance record is already voided';
  END IF;

  IF p_status = 'voided' THEN
    SELECT COALESCE(SUM(ABS(delta)), 0) INTO v_f1_restore
    FROM public.serving_transactions
    WHERE attendance_id = v_att.id AND beverage_type = 'f1' AND delta < 0;

    SELECT COALESCE(SUM(ABS(delta)), 0) INTO v_afresh_restore
    FROM public.serving_transactions
    WHERE attendance_id = v_att.id AND beverage_type = 'afresh' AND delta < 0;

    UPDATE public.memberships
    SET f1_remaining = f1_remaining + v_f1_restore,
        afresh_remaining = afresh_remaining + v_afresh_restore
    WHERE id = v_att.membership_id;

    IF v_f1_restore > 0 THEN
      INSERT INTO public.serving_transactions (club_id, membership_id, attendance_id, beverage_type, delta, balance_after, created_by)
      SELECT p_club_id, m.id, v_att.id, 'f1', v_f1_restore, m.f1_remaining, v_actor
      FROM public.memberships m WHERE m.id = v_att.membership_id;
    END IF;
    IF v_afresh_restore > 0 THEN
      INSERT INTO public.serving_transactions (club_id, membership_id, attendance_id, beverage_type, delta, balance_after, created_by)
      SELECT p_club_id, m.id, v_att.id, 'afresh', v_afresh_restore, m.afresh_remaining, v_actor
      FROM public.memberships m WHERE m.id = v_att.membership_id;
    END IF;
  END IF;

  UPDATE public.attendance
  SET status = p_status,
      notes = upper(p_status) || ': ' || trim(p_reason)
  WHERE id = v_att.id;

  INSERT INTO public.audit_logs (club_id, actor_user_id, action, entity_type, entity_id, metadata_json)
  VALUES (p_club_id, v_actor, 'attendance.' || p_status, 'attendance', v_att.id::text, jsonb_build_object('reason', trim(p_reason)));

  RETURN v_att.id;
END;
$$;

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
  v_cust_user_id UUID;
BEGIN
  IF v_actor IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;
  IF COALESCE(p_weight_kg, 0) <= 15 OR COALESCE(p_height_cm, 0) <= 40 THEN
    RAISE EXCEPTION 'Valid positive weight and height required';
  END IF;

  SELECT user_id INTO v_cust_user_id FROM public.customers WHERE id = p_customer_id AND club_id = p_club_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Customer not found in this club';
  END IF;

  IF NOT (
    public.has_club_role(p_club_id, ARRAY['club_admin'])
    OR (
      EXISTS (
        SELECT 1 FROM public.coaches co
        JOIN public.customers cu ON cu.assigned_coach_id = co.id AND cu.club_id = co.club_id
        WHERE co.club_id = p_club_id
          AND co.user_id = v_actor
          AND co.status = 'active'
          AND co.can_add_reports = true
          AND cu.id = p_customer_id
      )
      AND public.has_active_consent(p_club_id, v_cust_user_id, 'coach_health_access')
    )
  ) THEN
    RAISE EXCEPTION 'Permission denied or missing Coach Health Access consent';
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

  INSERT INTO public.audit_logs (club_id, actor_user_id, action, entity_type, entity_id, metadata_json)
  VALUES (p_club_id, v_actor, 'body_report.confirmed', 'body_reports', v_report_id::text, jsonb_build_object('source', p_source));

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
  IF char_length(trim(COALESCE(p_reason, ''))) < 4 THEN
    RAISE EXCEPTION 'Revision reason is required (min 4 characters)';
  END IF;
  IF COALESCE(p_weight_kg, 0) <= 15 OR COALESCE(p_weight_kg, 0) >= 350 THEN
    RAISE EXCEPTION 'Weight must be between 15 and 350 kg';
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

  INSERT INTO public.audit_logs (club_id, actor_user_id, action, entity_type, entity_id, metadata_json)
  VALUES (p_club_id, v_actor, 'body_report.revised', 'body_reports', p_report_id::text, jsonb_build_object('reason', trim(p_reason)));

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
  v_discount_paise BIGINT := COALESCE(p_discount_paise, 0);
  v_subtotal_paise BIGINT;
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
  IF COALESCE(p_quantity, 0) <= 0 OR COALESCE(p_unit_price_paise, -1) < 0 OR v_discount_paise < 0 THEN
    RAISE EXCEPTION 'Invalid quantity, price, or discount';
  END IF;
  IF p_sale_type NOT IN ('membership', 'product') OR p_payment_method NOT IN ('cash', 'upi_manual') THEN
    RAISE EXCEPTION 'Invalid sale type or payment method';
  END IF;
  IF p_customer_id IS NOT NULL AND NOT EXISTS (
    SELECT 1 FROM public.customers WHERE id = p_customer_id AND club_id = p_club_id
  ) THEN
    RAISE EXCEPTION 'Customer does not belong to this club';
  END IF;

  v_subtotal_paise := p_quantity::BIGINT * p_unit_price_paise;
  v_total_paise := GREATEST(0, v_subtotal_paise - v_discount_paise);
  v_verif := CASE WHEN p_payment_method = 'cash' THEN 'verified' ELSE 'pending' END;

  INSERT INTO public.sales (club_id, customer_id, sale_type, subtotal_paise, discount_paise, total_paise, cost_paise, status, created_by)
  VALUES (p_club_id, p_customer_id, p_sale_type, v_subtotal_paise, v_discount_paise, v_total_paise, 0, 'completed', v_actor)
  RETURNING id INTO v_sale_id;

  INSERT INTO public.sale_items (club_id, sale_id, item_label, quantity, unit_price_paise, line_total_paise)
  VALUES (p_club_id, v_sale_id, trim(p_item_label), p_quantity, p_unit_price_paise, v_total_paise);

  INSERT INTO public.payments (club_id, sale_id, customer_id, method, amount_paise, upi_reference, verification_status, verified_by)
  VALUES (p_club_id, v_sale_id, p_customer_id, p_payment_method, v_total_paise, NULLIF(trim(COALESCE(p_upi_reference, '')), ''), v_verif, CASE WHEN v_verif = 'verified' THEN v_actor ELSE NULL END)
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

  INSERT INTO public.audit_logs (club_id, actor_user_id, action, entity_type, entity_id, metadata_json)
  VALUES (p_club_id, v_actor, 'sale.recorded', 'sales', v_sale_id::text, jsonb_build_object('method', p_payment_method, 'status', v_verif));

  RETURN v_sale_id;
END;
$$;

CREATE OR REPLACE FUNCTION public.verify_club_upi_sale(
  p_club_id UUID,
  p_sale_id UUID,
  p_approved BOOLEAN
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_actor UUID := auth.uid();
  v_sale public.sales%ROWTYPE;
  v_coach_id UUID;
  v_rate_bps INTEGER;
BEGIN
  IF NOT public.has_club_role(p_club_id, ARRAY['club_admin']) THEN
    RAISE EXCEPTION 'Club Admin role required';
  END IF;

  SELECT * INTO v_sale FROM public.sales WHERE id = p_sale_id AND club_id = p_club_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Sale not found';
  END IF;

  UPDATE public.payments
  SET verification_status = CASE WHEN p_approved THEN 'verified' ELSE 'rejected' END,
      verified_by = v_actor
  WHERE sale_id = p_sale_id AND club_id = p_club_id;

  IF p_approved AND v_sale.customer_id IS NOT NULL AND NOT EXISTS (
    SELECT 1 FROM public.commissions WHERE sale_id = p_sale_id AND club_id = p_club_id
  ) THEN
    SELECT assigned_coach_id INTO v_coach_id FROM public.customers WHERE id = v_sale.customer_id AND club_id = p_club_id;
    SELECT rate_bps INTO v_rate_bps FROM public.commission_rules
    WHERE club_id = p_club_id AND is_active = true AND applies_to = CASE WHEN v_sale.sale_type = 'membership' THEN 'membership_sale' ELSE 'product_sale' END
    LIMIT 1;
    IF v_coach_id IS NOT NULL AND COALESCE(v_rate_bps, 0) > 0 THEN
      INSERT INTO public.commissions (club_id, coach_id, sale_id, amount_paise, status)
      VALUES (p_club_id, v_coach_id, p_sale_id, (v_sale.total_paise * v_rate_bps) / 10000, 'accrued');
    END IF;
  END IF;

  INSERT INTO public.audit_logs (club_id, actor_user_id, action, entity_type, entity_id, metadata_json)
  VALUES (p_club_id, v_actor, CASE WHEN p_approved THEN 'payment.verified' ELSE 'payment.rejected' END, 'sales', p_sale_id::text, '{}'::jsonb);

  RETURN p_sale_id;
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
  v_sale public.sales%ROWTYPE;
  v_payment public.payments%ROWTYPE;
  v_existing_refunded BIGINT := 0;
  v_new_total_refunded BIGINT;
  v_refund_id UUID;
BEGIN
  IF NOT public.has_club_role(p_club_id, ARRAY['club_admin']) THEN
    RAISE EXCEPTION 'Club Admin role required';
  END IF;
  IF COALESCE(p_amount_paise, 0) <= 0 THEN
    RAISE EXCEPTION 'Refund amount must be greater than zero';
  END IF;

  SELECT * INTO v_sale FROM public.sales WHERE id = p_sale_id AND club_id = p_club_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Sale not found';
  END IF;

  SELECT * INTO v_payment FROM public.payments WHERE sale_id = p_sale_id AND club_id = p_club_id LIMIT 1 FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Payment not found for sale';
  END IF;

  SELECT COALESCE(SUM(amount_paise), 0) INTO v_existing_refunded
  FROM public.refunds
  WHERE payment_id = v_payment.id AND club_id = p_club_id;

  v_new_total_refunded := v_existing_refunded + p_amount_paise;
  IF v_new_total_refunded > v_payment.amount_paise THEN
    RAISE EXCEPTION 'Refund exceeds remaining refundable amount';
  END IF;

  INSERT INTO public.refunds (club_id, payment_id, amount_paise, reason, processed_by)
  VALUES (p_club_id, v_payment.id, p_amount_paise, COALESCE(NULLIF(trim(p_reason), ''), 'Admin refund'), v_actor)
  RETURNING id INTO v_refund_id;

  UPDATE public.sales
  SET status = CASE WHEN v_new_total_refunded >= v_sale.total_paise THEN 'refunded' ELSE 'partial_refund' END
  WHERE id = p_sale_id;

  UPDATE public.commissions
  SET status = 'reversed'
  WHERE sale_id = p_sale_id AND club_id = p_club_id AND status = 'accrued';

  INSERT INTO public.audit_logs (club_id, actor_user_id, action, entity_type, entity_id, metadata_json)
  VALUES (p_club_id, v_actor, 'sale.refunded', 'sales', p_sale_id::text, jsonb_build_object('amount_paise', p_amount_paise, 'total_refunded_paise', v_new_total_refunded));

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

  INSERT INTO public.audit_logs (club_id, actor_user_id, action, entity_type, entity_id, metadata_json)
  VALUES (
    NULL,
    v_actor,
    CASE WHEN p_approved THEN 'saas.payment.verified' ELSE 'saas.payment.rejected' END,
    'saas_payments',
    p_payment_id::text,
    jsonb_build_object('target_club_id', v_pay.club_id, 'amount_paise', v_pay.amount_paise)
  );

  RETURN p_payment_id;
END;
$$;

CREATE OR REPLACE FUNCTION public.get_club_ai_usage_month(p_club_id UUID)
RETURNS INTEGER
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT COALESCE(COUNT(*)::INTEGER, 0)
  FROM public.ai_usage
  WHERE club_id = p_club_id
    AND created_at >= date_trunc('month', now());
$$;

GRANT EXECUTE ON FUNCTION public.get_club_ai_usage_month(UUID) TO authenticated;

-- 6. Strict Scoped Storage Policies (replaces broad club-wide read)
-- Expected object path convention: {club_id}/{owner_user_id}/{filename}
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'storage' AND table_name = 'objects') THEN
    DROP POLICY IF EXISTS svh_private_storage_read ON storage.objects;
    DROP POLICY IF EXISTS svh_private_storage_insert ON storage.objects;
    DROP POLICY IF EXISTS svh_private_storage_delete ON storage.objects;

    CREATE POLICY svh_private_storage_read ON storage.objects
      FOR SELECT USING (
        bucket_id IN ('body-reports', 'payment-proofs', 'story-media')
        AND (
          public.has_club_role(((storage.foldername(name))[1])::uuid, ARRAY['club_admin'])
          OR ((storage.foldername(name))[2] = auth.uid()::text AND public.is_club_member(((storage.foldername(name))[1])::uuid))
          OR (
            bucket_id = 'body-reports'
            AND EXISTS (
              SELECT 1 FROM public.customers cu
              JOIN public.coaches co ON co.id = cu.assigned_coach_id AND co.club_id = cu.club_id
              WHERE cu.club_id = ((storage.foldername(name))[1])::uuid
                AND cu.user_id::text = (storage.foldername(name))[2]
                AND co.user_id = auth.uid()
                AND co.status = 'active'
            )
            AND public.has_active_consent(
              ((storage.foldername(name))[1])::uuid,
              ((storage.foldername(name))[2])::uuid,
              'coach_health_access'
            )
          )
          OR (
            bucket_id = 'story-media'
            AND public.has_public_story_consent(
              ((storage.foldername(name))[1])::uuid,
              ((storage.foldername(name))[2])::uuid
            )
          )
        )
      );

    CREATE POLICY svh_private_storage_insert ON storage.objects
      FOR INSERT WITH CHECK (
        bucket_id IN ('body-reports', 'payment-proofs', 'story-media')
        AND (
          public.has_club_role(((storage.foldername(name))[1])::uuid, ARRAY['club_admin'])
          OR ((storage.foldername(name))[2] = auth.uid()::text AND public.is_club_member(((storage.foldername(name))[1])::uuid))
        )
      );

    CREATE POLICY svh_private_storage_delete ON storage.objects
      FOR DELETE USING (
        bucket_id IN ('body-reports', 'payment-proofs', 'story-media')
        AND (
          public.has_club_role(((storage.foldername(name))[1])::uuid, ARRAY['club_admin'])
          OR ((storage.foldername(name))[2] = auth.uid()::text AND public.is_club_member(((storage.foldername(name))[1])::uuid))
        )
      );
  END IF;
EXCEPTION WHEN duplicate_object THEN
  NULL;
END $$;
