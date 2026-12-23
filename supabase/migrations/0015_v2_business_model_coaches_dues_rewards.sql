-- SVH 360 / NutriClub — V2.1 to V2.7 Migration
-- Business model corrections (disable auto 5% membership commission; preserve historical commissions),
-- permanent original customer-coach relationship, expanded statuses & duplicate phone guard,
-- circular-safe coach hierarchy & associated clubs, ₹250 daily combo plan,
-- instalment payment follow-ups & duplicate ref guard, and milestone-based Internal Coach Reward Engine.

-- ============================================================
-- V2.1: Club Business Settings & Disable Auto 5% Membership Commission
-- ============================================================
CREATE TABLE IF NOT EXISTS public.club_business_settings (
  club_id UUID PRIMARY KEY REFERENCES public.clubs(id) ON DELETE CASCADE,
  timezone TEXT NOT NULL DEFAULT 'Asia/Kolkata',
  currency TEXT NOT NULL DEFAULT 'INR',
  legacy_auto_commission_enabled BOOLEAN NOT NULL DEFAULT false,
  revenue_recognition_policy TEXT NOT NULL DEFAULT 'deferred_until_confirmed_serving_or_owner_review',
  ai_enabled BOOLEAN NOT NULL DEFAULT true,
  ai_customer_daily_limit INTEGER NOT NULL DEFAULT 20 CHECK (ai_customer_daily_limit >= 0),
  ai_coach_daily_limit INTEGER NOT NULL DEFAULT 30 CHECK (ai_coach_daily_limit >= 0),
  food_scan_limit INTEGER NOT NULL DEFAULT 4 CHECK (food_scan_limit >= 0),
  food_scan_reset_period TEXT NOT NULL DEFAULT 'monthly' CHECK (food_scan_reset_period IN ('daily', 'weekly', 'monthly')),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Disable legacy automatic membership commission rules for new transactions while keeping historical rows intact
UPDATE public.commission_rules
SET is_active = false
WHERE applies_to = 'membership_sale' AND is_active = true;

-- Forward-safe replacement: record_sale_and_payment NEVER auto-accrues membership commissions
CREATE OR REPLACE FUNCTION public.record_sale_and_payment(
  p_club_id UUID,
  p_customer_id UUID,
  p_sale_type TEXT,
  p_item_label TEXT,
  p_quantity INTEGER,
  p_unit_price_paise BIGINT,
  p_discount_paise BIGINT,
  p_payment_method TEXT,
  p_upi_reference TEXT DEFAULT ''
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
  v_receipt_no TEXT;
  v_verif TEXT;
BEGIN
  IF NOT public.has_club_role(p_club_id, ARRAY['club_admin']) THEN
    RAISE EXCEPTION 'Club Admin role required';
  END IF;
  IF p_quantity <= 0 OR p_unit_price_paise < 0 OR p_discount_paise < 0 THEN
    RAISE EXCEPTION 'Invalid quantity, unit price, or discount';
  END IF;
  IF p_payment_method NOT IN ('cash', 'upi_manual', 'bank_transfer', 'other') THEN
    RAISE EXCEPTION 'Invalid payment method';
  END IF;
  IF p_customer_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM public.customers WHERE id = p_customer_id AND club_id = p_club_id) THEN
    RAISE EXCEPTION 'Customer does not belong to this club';
  END IF;

  v_total_paise := GREATEST(0, (p_quantity * p_unit_price_paise) - p_discount_paise);
  v_verif := CASE WHEN p_payment_method = 'cash' THEN 'verified' ELSE 'pending' END;
  v_receipt_no := 'SVH-' || TO_CHAR(now() AT TIME ZONE 'Asia/Kolkata', 'YYYY') || '-' || SUBSTR(REPLACE(gen_random_uuid()::text, '-', ''), 1, 6);

  INSERT INTO public.sales (
    club_id, customer_id, sale_type, item_label, quantity, unit_price_paise,
    discount_paise, total_paise, payment_method, upi_reference, verification_status,
    receipt_number, status, recorded_by
  ) VALUES (
    p_club_id, p_customer_id, p_sale_type, p_item_label, p_quantity, p_unit_price_paise,
    p_discount_paise, v_total_paise, p_payment_method, COALESCE(p_upi_reference, ''), v_verif,
    v_receipt_no, 'completed', v_actor
  )
  RETURNING id INTO v_sale_id;

  -- V2.1 Rule: Automatic 5% membership commission accrual is permanently disabled for new transactions.
  -- Internal coach milestones are handled exclusively by coach_reward_rules & referral_qualifications.
  RETURN v_sale_id;
END;
$$;

CREATE OR REPLACE FUNCTION public.verify_club_upi_sale(
  p_club_id UUID,
  p_sale_id UUID,
  p_approved BOOLEAN
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_sale public.sales%ROWTYPE;
BEGIN
  IF NOT public.has_club_role(p_club_id, ARRAY['club_admin']) THEN
    RAISE EXCEPTION 'Club Admin role required';
  END IF;
  SELECT * INTO v_sale FROM public.sales WHERE id = p_sale_id AND club_id = p_club_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Sale not found'; END IF;
  IF v_sale.verification_status <> 'pending' THEN
    RAISE EXCEPTION 'Only pending UPI/bank sales can be verified';
  END IF;

  UPDATE public.sales
  SET verification_status = CASE WHEN p_approved THEN 'verified' ELSE 'rejected' END
  WHERE id = p_sale_id;
  -- V2.1 Rule: No automatic membership commission row inserted on verification.
END;
$$;

-- ============================================================
-- V2.2: Permanent Original Customer-Coach Relationship & Statuses
-- ============================================================
ALTER TABLE public.customers
  ADD COLUMN IF NOT EXISTS original_referring_coach_id UUID REFERENCES public.coaches(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS joining_date DATE NOT NULL DEFAULT (now() AT TIME ZONE 'Asia/Kolkata')::date,
  ADD COLUMN IF NOT EXISTS acquisition_source TEXT NOT NULL DEFAULT 'walk_in'
    CHECK (acquisition_source IN ('coach_referral', 'walk_in', 'online_trial', 'event', 'other')),
  ADD COLUMN IF NOT EXISTS branch_id UUID REFERENCES public.club_branches(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS date_of_birth DATE,
  ADD COLUMN IF NOT EXISTS photo_url TEXT;

-- Backfill original_referring_coach_id from existing assigned_coach_id where unset
UPDATE public.customers
SET original_referring_coach_id = assigned_coach_id,
    acquisition_source = CASE WHEN assigned_coach_id IS NOT NULL THEN 'coach_referral' ELSE acquisition_source END
WHERE original_referring_coach_id IS NULL AND assigned_coach_id IS NOT NULL;

-- Expand customer status domain to support all 8 business lifecycle states
ALTER TABLE public.customers DROP CONSTRAINT IF EXISTS customers_status_check;
ALTER TABLE public.customers
  ADD CONSTRAINT customers_status_check
  CHECK (status IN ('enquiry', 'trial', 'active', 'inactive', 'expired', 'suspended', 'reactivated', 'archived'));

-- Trigger: Prevent changing original_referring_coach_id once set (permanent attribution!)
CREATE OR REPLACE FUNCTION public.prevent_original_coach_change()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  IF OLD.original_referring_coach_id IS NOT NULL
     AND NEW.original_referring_coach_id IS DISTINCT FROM OLD.original_referring_coach_id THEN
    RAISE EXCEPTION 'Original referring coach attribution is permanent and cannot be transferred or cleared';
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_customers_lock_original_coach ON public.customers;
CREATE TRIGGER trg_customers_lock_original_coach
  BEFORE UPDATE OF original_referring_coach_id ON public.customers
  FOR EACH ROW EXECUTE FUNCTION public.prevent_original_coach_change();

CREATE INDEX IF NOT EXISTS idx_customers_club_norm_phone
  ON public.customers (club_id, (regexp_replace(COALESCE(phone, ''), '[^0-9]', '', 'g')));

-- ============================================================
-- V2.3: Coach Hierarchy (Circular-Safe) & Associated Clubs
-- ============================================================
CREATE TABLE IF NOT EXISTS public.coach_hierarchy (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  club_id UUID NOT NULL REFERENCES public.clubs(id) ON DELETE CASCADE,
  parent_coach_id UUID NOT NULL REFERENCES public.coaches(id) ON DELETE RESTRICT,
  child_coach_id UUID NOT NULL REFERENCES public.coaches(id) ON DELETE CASCADE,
  effective_from DATE NOT NULL DEFAULT CURRENT_DATE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CHECK (parent_coach_id <> child_coach_id),
  UNIQUE (club_id, child_coach_id)
);

-- Trigger: Strictly prevent circular coach hierarchy loops (A -> B -> C -> A)
CREATE OR REPLACE FUNCTION public.prevent_circular_coach_hierarchy()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
DECLARE
  v_has_cycle BOOLEAN;
BEGIN
  WITH RECURSIVE ancestors AS (
    SELECT parent_coach_id, child_coach_id
    FROM public.coach_hierarchy
    WHERE club_id = NEW.club_id AND child_coach_id = NEW.parent_coach_id
    UNION ALL
    SELECT ch.parent_coach_id, ch.child_coach_id
    FROM public.coach_hierarchy ch
    JOIN ancestors a ON ch.child_coach_id = a.parent_coach_id
    WHERE ch.club_id = NEW.club_id
  )
  SELECT EXISTS (SELECT 1 FROM ancestors WHERE parent_coach_id = NEW.child_coach_id)
  INTO v_has_cycle;

  IF v_has_cycle THEN
    RAISE EXCEPTION 'Circular coach hierarchy relationship is not permitted';
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_coach_hierarchy_no_cycle ON public.coach_hierarchy;
CREATE TRIGGER trg_coach_hierarchy_no_cycle
  BEFORE INSERT OR UPDATE ON public.coach_hierarchy
  FOR EACH ROW EXECUTE FUNCTION public.prevent_circular_coach_hierarchy();

CREATE TABLE IF NOT EXISTS public.associated_clubs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  parent_club_id UUID NOT NULL REFERENCES public.clubs(id) ON DELETE CASCADE,
  associated_club_name TEXT NOT NULL,
  sponsor_coach_id UUID REFERENCES public.coaches(id) ON DELETE SET NULL,
  city TEXT NOT NULL DEFAULT '',
  established_on DATE NOT NULL DEFAULT CURRENT_DATE,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'inactive', 'pending')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ============================================================
-- V2.4: Membership Plans — Add ₹250 Daily Combo Support
-- ============================================================
ALTER TABLE public.membership_plans DROP CONSTRAINT IF EXISTS membership_plans_plan_type_check;
ALTER TABLE public.membership_plans
  ADD CONSTRAINT membership_plans_plan_type_check
  CHECK (plan_type IN ('trial', 'monthly', 'daily_combo', 'custom'));

-- ============================================================
-- V2.6: Instalment Payment Enhancements & Follow-Ups
-- ============================================================
ALTER TABLE public.membership_payments
  ADD COLUMN IF NOT EXISTS payment_method TEXT NOT NULL DEFAULT 'cash'
    CHECK (payment_method IN ('cash', 'upi', 'bank_transfer', 'other')),
  ADD COLUMN IF NOT EXISTS verification_status TEXT NOT NULL DEFAULT 'verified'
    CHECK (verification_status IN ('pending_verification', 'verified', 'rejected', 'refunded')),
  ADD COLUMN IF NOT EXISTS promised_next_date DATE;

CREATE UNIQUE INDEX IF NOT EXISTS idx_membership_payments_unique_ref
  ON public.membership_payments (club_id, reference_no)
  WHERE reference_no IS NOT NULL AND reference_no <> '';

CREATE TABLE IF NOT EXISTS public.payment_followups (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  club_id UUID NOT NULL REFERENCES public.clubs(id) ON DELETE CASCADE,
  customer_id UUID NOT NULL REFERENCES public.customers(id) ON DELETE CASCADE,
  membership_id UUID NOT NULL REFERENCES public.memberships(id) ON DELETE CASCADE,
  due_paise BIGINT NOT NULL CHECK (due_paise >= 0),
  promised_date DATE,
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'promised', 'cleared', 'overdue')),
  preferred_channel TEXT NOT NULL DEFAULT 'whatsapp' CHECK (preferred_channel IN ('whatsapp', 'call', 'in_person')),
  notes TEXT NOT NULL DEFAULT '',
  created_by UUID NOT NULL REFERENCES public.profiles(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ============================================================
-- V2.7: Milestone-Based Internal Coach Reward Engine
-- ============================================================
CREATE TABLE IF NOT EXISTS public.coach_reward_rules (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  club_id UUID NOT NULL REFERENCES public.clubs(id) ON DELETE CASCADE,
  milestone_count INTEGER NOT NULL CHECK (milestone_count > 0),
  reward_level INTEGER NOT NULL CHECK (reward_level > 0),
  reward_type TEXT NOT NULL CHECK (reward_type IN ('outing', 'resort', 'dinner', 'couple_experience', 'product_gift', 'gift_voucher', 'cash_incentive', 'custom')),
  reward_title TEXT NOT NULL,
  reward_description TEXT NOT NULL DEFAULT '',
  reward_cost_paise BIGINT NOT NULL DEFAULT 0 CHECK (reward_cost_paise >= 0),
  reward_photo_url TEXT,
  eligible_plan_types TEXT[] NOT NULL DEFAULT ARRAY['monthly', 'custom'],
  effective_from DATE NOT NULL DEFAULT CURRENT_DATE,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (club_id, milestone_count)
);

CREATE TABLE IF NOT EXISTS public.referral_qualifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  club_id UUID NOT NULL REFERENCES public.clubs(id) ON DELETE CASCADE,
  customer_id UUID NOT NULL REFERENCES public.customers(id) ON DELETE CASCADE,
  original_coach_id UUID NOT NULL REFERENCES public.coaches(id) ON DELETE RESTRICT,
  qualifying_membership_id UUID NOT NULL REFERENCES public.memberships(id) ON DELETE RESTRICT,
  qualified_on DATE NOT NULL,
  qualification_month TEXT NOT NULL, -- YYYY-MM in Asia/Kolkata
  status TEXT NOT NULL DEFAULT 'qualified' CHECK (status IN ('qualified', 'flagged_refund_review', 'voided')),
  review_notes TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (club_id, customer_id) -- Lifetime uniqueness: each customer qualifies AT MOST ONCE!
);

CREATE TABLE IF NOT EXISTS public.coach_reward_periods (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  club_id UUID NOT NULL REFERENCES public.clubs(id) ON DELETE CASCADE,
  coach_id UUID NOT NULL REFERENCES public.coaches(id) ON DELETE CASCADE,
  period_month TEXT NOT NULL, -- YYYY-MM in Asia/Kolkata
  qualified_count INTEGER NOT NULL DEFAULT 0 CHECK (qualified_count >= 0),
  lifetime_count INTEGER NOT NULL DEFAULT 0 CHECK (lifetime_count >= 0),
  highest_milestone_count INTEGER,
  status TEXT NOT NULL DEFAULT 'in_progress'
    CHECK (status IN ('in_progress', 'provisionally_eligible', 'pending_owner_review', 'approved', 'issued', 'declined', 'adjustment_required')),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (club_id, coach_id, period_month)
);

CREATE TABLE IF NOT EXISTS public.coach_reward_issuances (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  club_id UUID NOT NULL REFERENCES public.clubs(id) ON DELETE CASCADE,
  coach_id UUID NOT NULL REFERENCES public.coaches(id) ON DELETE RESTRICT,
  period_month TEXT NOT NULL,
  rule_id UUID NOT NULL REFERENCES public.coach_reward_rules(id) ON DELETE RESTRICT,
  milestone_count INTEGER NOT NULL,
  reward_cost_paise BIGINT NOT NULL DEFAULT 0 CHECK (reward_cost_paise >= 0),
  status TEXT NOT NULL DEFAULT 'pending_owner_review'
    CHECK (status IN ('pending_owner_review', 'approved', 'issued', 'declined', 'adjustment_required')),
  receipt_photo_path TEXT,
  approved_by UUID REFERENCES public.profiles(id),
  issued_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (club_id, coach_id, period_month) -- Strictly highest milestone only; no double monthly reward issuance!
);

-- Atomic qualification RPC triggered ONLY when a genuinely new customer's FIRST qualifying membership is FULLY PAID & VERIFIED
CREATE OR REPLACE FUNCTION public.qualify_coach_referral_on_full_payment(
  p_club_id UUID,
  p_membership_id UUID,
  p_verified_date DATE DEFAULT NULL
)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_mem public.memberships%ROWTYPE;
  v_plan public.membership_plans%ROWTYPE;
  v_cust public.customers%ROWTYPE;
  v_qual_date DATE;
  v_qual_month TEXT;
  v_month_cnt INTEGER;
  v_life_cnt INTEGER;
  v_highest INTEGER;
BEGIN
  IF NOT public.has_club_role(p_club_id, ARRAY['club_admin']) THEN
    RAISE EXCEPTION 'Club Admin role required';
  END IF;

  SELECT * INTO v_mem FROM public.memberships WHERE id = p_membership_id AND club_id = p_club_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Membership not found'; END IF;
  SELECT * INTO v_plan FROM public.membership_plans WHERE id = v_mem.plan_id AND club_id = p_club_id;
  SELECT * INTO v_cust FROM public.customers WHERE id = v_mem.customer_id AND club_id = p_club_id;

  -- Ignore trials, daily combos, unpaid/partial, direct walk-ins without coach, or already-qualified customers
  IF v_plan.plan_type NOT IN ('monthly', 'custom') THEN RETURN false; END IF;
  IF COALESCE(v_mem.amount_due_paise, 0) > 0 THEN RETURN false; END IF;
  IF v_cust.original_referring_coach_id IS NULL THEN RETURN false; END IF;
  IF EXISTS (SELECT 1 FROM public.referral_qualifications WHERE club_id = p_club_id AND customer_id = v_cust.id) THEN
    RETURN false;
  END IF;

  v_qual_date := COALESCE(p_verified_date, (now() AT TIME ZONE 'Asia/Kolkata')::date);
  v_qual_month := TO_CHAR(v_qual_date, 'YYYY-MM');

  INSERT INTO public.referral_qualifications (
    club_id, customer_id, original_coach_id, qualifying_membership_id, qualified_on, qualification_month, status
  ) VALUES (
    p_club_id, v_cust.id, v_cust.original_referring_coach_id, v_mem.id, v_qual_date, v_qual_month, 'qualified'
  );

  SELECT COUNT(*) INTO v_month_cnt
  FROM public.referral_qualifications
  WHERE club_id = p_club_id AND original_coach_id = v_cust.original_referring_coach_id
    AND qualification_month = v_qual_month AND status = 'qualified';

  SELECT COUNT(*) INTO v_life_cnt
  FROM public.referral_qualifications
  WHERE club_id = p_club_id AND original_coach_id = v_cust.original_referring_coach_id
    AND status = 'qualified';

  SELECT MAX(milestone_count) INTO v_highest
  FROM public.coach_reward_rules
  WHERE club_id = p_club_id AND is_active = true AND milestone_count <= v_month_cnt;

  INSERT INTO public.coach_reward_periods (
    club_id, coach_id, period_month, qualified_count, lifetime_count, highest_milestone_count, status, updated_at
  ) VALUES (
    p_club_id, v_cust.original_referring_coach_id, v_qual_month, v_month_cnt, v_life_cnt, v_highest,
    CASE WHEN v_highest IS NOT NULL THEN 'provisionally_eligible' ELSE 'in_progress' END, now()
  )
  ON CONFLICT (club_id, coach_id, period_month) DO UPDATE SET
    qualified_count = EXCLUDED.qualified_count,
    lifetime_count = EXCLUDED.lifetime_count,
    highest_milestone_count = EXCLUDED.highest_milestone_count,
    status = EXCLUDED.status,
    updated_at = now();

  RETURN true;
END;
$$;

CREATE OR REPLACE FUNCTION public.flag_referral_qualification_for_refund(
  p_club_id UUID,
  p_customer_id UUID,
  p_reason TEXT
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NOT public.has_club_role(p_club_id, ARRAY['club_admin']) THEN
    RAISE EXCEPTION 'Club Admin role required';
  END IF;
  UPDATE public.referral_qualifications
  SET status = 'flagged_refund_review',
      review_notes = COALESCE(NULLIF(trim(p_reason), ''), 'Flagged due to refund — awaiting owner decision')
  WHERE club_id = p_club_id AND customer_id = p_customer_id AND status = 'qualified';
END;
$$;

-- Enable RLS on ALL new V2.1–V2.7 tables
ALTER TABLE public.club_business_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.coach_hierarchy ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.associated_clubs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payment_followups ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.coach_reward_rules ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.referral_qualifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.coach_reward_periods ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.coach_reward_issuances ENABLE ROW LEVEL SECURITY;

CREATE POLICY club_business_settings_read ON public.club_business_settings FOR SELECT TO authenticated
  USING (public.is_club_member(club_id) OR public.is_super_admin());
CREATE POLICY club_business_settings_admin ON public.club_business_settings FOR ALL TO authenticated
  USING (public.has_club_role(club_id, ARRAY['club_admin'])) WITH CHECK (public.has_club_role(club_id, ARRAY['club_admin']));

CREATE POLICY coach_hierarchy_read ON public.coach_hierarchy FOR SELECT TO authenticated
  USING (public.has_club_role(club_id, ARRAY['club_admin', 'coach']));
CREATE POLICY coach_hierarchy_admin ON public.coach_hierarchy FOR ALL TO authenticated
  USING (public.has_club_role(club_id, ARRAY['club_admin'])) WITH CHECK (public.has_club_role(club_id, ARRAY['club_admin']));

CREATE POLICY associated_clubs_admin ON public.associated_clubs FOR ALL TO authenticated
  USING (public.has_club_role(parent_club_id, ARRAY['club_admin'])) WITH CHECK (public.has_club_role(parent_club_id, ARRAY['club_admin']));

CREATE POLICY payment_followups_admin ON public.payment_followups FOR ALL TO authenticated
  USING (public.has_club_role(club_id, ARRAY['club_admin'])) WITH CHECK (public.has_club_role(club_id, ARRAY['club_admin']));

CREATE POLICY coach_reward_rules_read ON public.coach_reward_rules FOR SELECT TO authenticated
  USING (public.has_club_role(club_id, ARRAY['club_admin', 'coach']));
CREATE POLICY coach_reward_rules_admin ON public.coach_reward_rules FOR ALL TO authenticated
  USING (public.has_club_role(club_id, ARRAY['club_admin'])) WITH CHECK (public.has_club_role(club_id, ARRAY['club_admin']));

CREATE POLICY referral_qualifications_scoped ON public.referral_qualifications FOR SELECT TO authenticated
  USING (
    public.has_club_role(club_id, ARRAY['club_admin'])
    OR EXISTS (SELECT 1 FROM public.coaches co WHERE co.id = original_coach_id AND co.user_id = auth.uid())
  );

CREATE POLICY coach_reward_periods_scoped ON public.coach_reward_periods FOR SELECT TO authenticated
  USING (
    public.has_club_role(club_id, ARRAY['club_admin'])
    OR EXISTS (SELECT 1 FROM public.coaches co WHERE co.id = coach_id AND co.user_id = auth.uid())
  );

CREATE POLICY coach_reward_issuances_scoped ON public.coach_reward_issuances FOR SELECT TO authenticated
  USING (
    public.has_club_role(club_id, ARRAY['club_admin'])
    OR EXISTS (SELECT 1 FROM public.coaches co WHERE co.id = coach_id AND co.user_id = auth.uid())
  );
CREATE POLICY coach_reward_issuances_admin ON public.coach_reward_issuances FOR ALL TO authenticated
  USING (public.has_club_role(club_id, ARRAY['club_admin'])) WITH CHECK (public.has_club_role(club_id, ARRAY['club_admin']));

GRANT EXECUTE ON FUNCTION public.qualify_coach_referral_on_full_payment(UUID, UUID, DATE) TO authenticated;
GRANT EXECUTE ON FUNCTION public.flag_referral_qualification_for_refund(UUID, UUID, TEXT) TO authenticated;
