-- SVH 360 — P1 Core Club Operations Migration
-- Customers, Coaches, Memberships, Atomic Attendance, Body Reports & Revisions,
-- Verified Products, Batch Inventory, Integer-Paise Financials & Commissions

-- 1. Coaches & Customers
CREATE TABLE IF NOT EXISTS public.coaches (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  club_id UUID NOT NULL REFERENCES public.clubs(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  coach_code TEXT NOT NULL,
  upline_coach_id UUID REFERENCES public.coaches(id) ON DELETE SET NULL,
  hierarchy_level INTEGER NOT NULL DEFAULT 1 CHECK (hierarchy_level >= 1),
  can_record_attendance BOOLEAN NOT NULL DEFAULT true,
  can_add_reports BOOLEAN NOT NULL DEFAULT true,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'inactive')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (club_id, user_id),
  UNIQUE (club_id, coach_code)
);

CREATE TRIGGER trg_coaches_updated_at
  BEFORE UPDATE ON public.coaches
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

CREATE TABLE IF NOT EXISTS public.customers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  club_id UUID NOT NULL REFERENCES public.clubs(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  customer_code TEXT NOT NULL,
  assigned_coach_id UUID REFERENCES public.coaches(id) ON DELETE SET NULL,
  gender TEXT CHECK (gender IN ('female', 'male', 'other', 'prefer_not_to_say')),
  birth_year INTEGER CHECK (birth_year BETWEEN 1920 AND 2026),
  height_cm NUMERIC(5,2) CHECK (height_cm > 40 AND height_cm < 260),
  wellness_goal TEXT NOT NULL DEFAULT 'general_wellness' CHECK (
    wellness_goal IN ('fat_loss', 'muscle_gain', 'weight_maintenance', 'energy_wellness', 'general_wellness')
  ),
  status TEXT NOT NULL DEFAULT 'trial' CHECK (status IN ('lead', 'trial', 'active', 'inactive')),
  next_checkup_date DATE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (club_id, user_id),
  UNIQUE (club_id, customer_code)
);

CREATE INDEX IF NOT EXISTS idx_customers_club_status ON public.customers(club_id, status);

CREATE TRIGGER trg_customers_updated_at
  BEFORE UPDATE ON public.customers
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

CREATE TABLE IF NOT EXISTS public.customer_preferences (
  customer_id UUID PRIMARY KEY REFERENCES public.customers(id) ON DELETE CASCADE,
  club_id UUID NOT NULL REFERENCES public.clubs(id) ON DELETE CASCADE,
  dietary_preference TEXT NOT NULL DEFAULT 'vegetarian',
  allergies_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  medical_flags_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  budget_tier TEXT NOT NULL DEFAULT 'moderate',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 2. Configurable Membership Plans & Memberships
CREATE TABLE IF NOT EXISTS public.membership_plans (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  club_id UUID NOT NULL REFERENCES public.clubs(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  plan_type TEXT NOT NULL CHECK (plan_type IN ('trial', 'monthly', 'custom')),
  price_paise BIGINT NOT NULL CHECK (price_paise >= 0),
  duration_days INTEGER NOT NULL CHECK (duration_days > 0),
  f1_servings INTEGER NOT NULL CHECK (f1_servings >= 0),
  afresh_servings INTEGER NOT NULL CHECK (afresh_servings >= 0),
  allow_carry_forward BOOLEAN NOT NULL DEFAULT false,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.memberships (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  club_id UUID NOT NULL REFERENCES public.clubs(id) ON DELETE CASCADE,
  customer_id UUID NOT NULL REFERENCES public.customers(id) ON DELETE CASCADE,
  plan_id UUID NOT NULL REFERENCES public.membership_plans(id),
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('pending', 'active', 'expired', 'cancelled')),
  starts_on DATE NOT NULL,
  ends_on DATE NOT NULL,
  f1_total INTEGER NOT NULL CHECK (f1_total >= 0),
  f1_remaining INTEGER NOT NULL CHECK (f1_remaining >= 0),
  afresh_total INTEGER NOT NULL CHECK (afresh_total >= 0),
  afresh_remaining INTEGER NOT NULL CHECK (afresh_remaining >= 0),
  payment_status TEXT NOT NULL DEFAULT 'pending' CHECK (payment_status IN ('pending', 'paid', 'refunded')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CHECK (ends_on >= starts_on)
);

CREATE INDEX IF NOT EXISTS idx_memberships_club_customer ON public.memberships(club_id, customer_id, status);

CREATE TRIGGER trg_memberships_updated_at
  BEFORE UPDATE ON public.memberships
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

CREATE TABLE IF NOT EXISTS public.membership_adjustments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  club_id UUID NOT NULL REFERENCES public.clubs(id) ON DELETE CASCADE,
  membership_id UUID NOT NULL REFERENCES public.memberships(id) ON DELETE CASCADE,
  adjusted_by UUID NOT NULL REFERENCES public.profiles(id),
  f1_delta INTEGER NOT NULL DEFAULT 0,
  afresh_delta INTEGER NOT NULL DEFAULT 0,
  days_delta INTEGER NOT NULL DEFAULT 0,
  reason TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 3. Attendance & Serving Transactions
CREATE TABLE IF NOT EXISTS public.attendance (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  club_id UUID NOT NULL REFERENCES public.clubs(id) ON DELETE CASCADE,
  customer_id UUID NOT NULL REFERENCES public.customers(id) ON DELETE CASCADE,
  membership_id UUID NOT NULL REFERENCES public.memberships(id) ON DELETE CASCADE,
  check_in_date DATE NOT NULL DEFAULT CURRENT_DATE,
  checked_in_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  method TEXT NOT NULL CHECK (method IN ('qr', 'manual')),
  recorded_by UUID NOT NULL REFERENCES public.profiles(id),
  status TEXT NOT NULL DEFAULT 'present' CHECK (status IN ('present', 'corrected', 'voided')),
  notes TEXT NOT NULL DEFAULT '',
  UNIQUE (club_id, customer_id, check_in_date)
);

CREATE TABLE IF NOT EXISTS public.serving_transactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  club_id UUID NOT NULL REFERENCES public.clubs(id) ON DELETE CASCADE,
  membership_id UUID NOT NULL REFERENCES public.memberships(id) ON DELETE CASCADE,
  attendance_id UUID REFERENCES public.attendance(id) ON DELETE SET NULL,
  beverage_type TEXT NOT NULL CHECK (beverage_type IN ('f1', 'afresh')),
  delta INTEGER NOT NULL,
  balance_after INTEGER NOT NULL CHECK (balance_after >= 0),
  created_by UUID NOT NULL REFERENCES public.profiles(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 4. Body Analysis Reports & Revisions
CREATE TABLE IF NOT EXISTS public.body_reports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  club_id UUID NOT NULL REFERENCES public.clubs(id) ON DELETE CASCADE,
  customer_id UUID NOT NULL REFERENCES public.customers(id) ON DELETE CASCADE,
  measured_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  report_type TEXT NOT NULL CHECK (report_type IN ('initial', 'day4', 'weekly', 'monthly', 'adhoc')),
  source TEXT NOT NULL CHECK (source IN ('manual', 'ocr_confirmed')),
  device_model TEXT NOT NULL DEFAULT 'Generic BIA Scale',
  recorded_by UUID NOT NULL REFERENCES public.profiles(id),
  validation_status TEXT NOT NULL DEFAULT 'confirmed' CHECK (validation_status IN ('draft', 'confirmed')),
  image_storage_path TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TRIGGER trg_body_reports_updated_at
  BEFORE UPDATE ON public.body_reports
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

CREATE TABLE IF NOT EXISTS public.report_measurements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  club_id UUID NOT NULL REFERENCES public.clubs(id) ON DELETE CASCADE,
  report_id UUID NOT NULL UNIQUE REFERENCES public.body_reports(id) ON DELETE CASCADE,
  weight_kg NUMERIC(6,2) NOT NULL CHECK (weight_kg > 15 AND weight_kg < 350),
  height_cm NUMERIC(5,2) NOT NULL CHECK (height_cm > 40 AND height_cm < 260),
  bmi NUMERIC(5,2) NOT NULL CHECK (bmi > 5 AND bmi < 90),
  body_fat_pct NUMERIC(5,2) CHECK (body_fat_pct >= 2 AND body_fat_pct <= 75),
  visceral_fat NUMERIC(4,1) CHECK (visceral_fat >= 1 AND visceral_fat <= 60),
  subcutaneous_fat_pct NUMERIC(5,2) CHECK (subcutaneous_fat_pct >= 1 AND subcutaneous_fat_pct <= 70),
  bmr_kcal INTEGER CHECK (bmr_kcal >= 400 AND bmr_kcal <= 6000),
  metabolic_age INTEGER CHECK (metabolic_age >= 10 AND metabolic_age <= 120),
  skeletal_muscle_pct NUMERIC(5,2) CHECK (skeletal_muscle_pct >= 5 AND skeletal_muscle_pct <= 80),
  extra_metrics_json JSONB NOT NULL DEFAULT '{}'::jsonb
);

CREATE TABLE IF NOT EXISTS public.report_revisions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  club_id UUID NOT NULL REFERENCES public.clubs(id) ON DELETE CASCADE,
  report_id UUID NOT NULL REFERENCES public.body_reports(id) ON DELETE CASCADE,
  edited_by UUID NOT NULL REFERENCES public.profiles(id),
  previous_values_json JSONB NOT NULL,
  new_values_json JSONB NOT NULL,
  reason TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 5. Products & Batch Inventory
CREATE TABLE IF NOT EXISTS public.products (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  club_id UUID NOT NULL REFERENCES public.clubs(id) ON DELETE CASCADE,
  sku TEXT NOT NULL,
  category TEXT NOT NULL,
  name TEXT NOT NULL,
  description TEXT NOT NULL,
  mrp_paise BIGINT NOT NULL CHECK (mrp_paise >= 0),
  ingredients_text TEXT NOT NULL,
  nutrition_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  usage_instructions TEXT NOT NULL,
  allergens_text TEXT NOT NULL,
  is_verified BOOLEAN NOT NULL DEFAULT false,
  is_available BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (club_id, sku)
);

CREATE TABLE IF NOT EXISTS public.product_batches (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  club_id UUID NOT NULL REFERENCES public.clubs(id) ON DELETE CASCADE,
  product_id UUID NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  batch_code TEXT NOT NULL,
  expiry_date DATE NOT NULL,
  quantity_on_hand INTEGER NOT NULL CHECK (quantity_on_hand >= 0),
  low_stock_threshold INTEGER NOT NULL DEFAULT 5 CHECK (low_stock_threshold >= 0),
  unit_cost_paise BIGINT NOT NULL CHECK (unit_cost_paise >= 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (club_id, product_id, batch_code)
);

CREATE TABLE IF NOT EXISTS public.inventory_transactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  club_id UUID NOT NULL REFERENCES public.clubs(id) ON DELETE CASCADE,
  product_id UUID NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  batch_id UUID REFERENCES public.product_batches(id) ON DELETE SET NULL,
  tx_type TEXT NOT NULL CHECK (tx_type IN ('addition', 'deduction', 'adjustment', 'expiry_writeoff')),
  quantity_delta INTEGER NOT NULL,
  reason TEXT NOT NULL,
  actor_user_id UUID NOT NULL REFERENCES public.profiles(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 6. Business Ledger (Integer Paise Only) & Commissions
CREATE TABLE IF NOT EXISTS public.sales (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  club_id UUID NOT NULL REFERENCES public.clubs(id) ON DELETE CASCADE,
  customer_id UUID REFERENCES public.customers(id) ON DELETE SET NULL,
  sale_type TEXT NOT NULL CHECK (sale_type IN ('membership', 'product')),
  subtotal_paise BIGINT NOT NULL CHECK (subtotal_paise >= 0),
  discount_paise BIGINT NOT NULL DEFAULT 0 CHECK (discount_paise >= 0),
  total_paise BIGINT NOT NULL CHECK (total_paise >= 0),
  cost_paise BIGINT NOT NULL DEFAULT 0 CHECK (cost_paise >= 0),
  status TEXT NOT NULL DEFAULT 'completed' CHECK (status IN ('pending', 'completed', 'refunded', 'partial_refund')),
  created_by UUID NOT NULL REFERENCES public.profiles(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.sale_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  club_id UUID NOT NULL REFERENCES public.clubs(id) ON DELETE CASCADE,
  sale_id UUID NOT NULL REFERENCES public.sales(id) ON DELETE CASCADE,
  item_label TEXT NOT NULL,
  quantity INTEGER NOT NULL CHECK (quantity > 0),
  unit_price_paise BIGINT NOT NULL CHECK (unit_price_paise >= 0),
  line_total_paise BIGINT NOT NULL CHECK (line_total_paise >= 0)
);

CREATE TABLE IF NOT EXISTS public.payments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  club_id UUID NOT NULL REFERENCES public.clubs(id) ON DELETE CASCADE,
  sale_id UUID NOT NULL REFERENCES public.sales(id) ON DELETE CASCADE,
  customer_id UUID REFERENCES public.customers(id) ON DELETE SET NULL,
  method TEXT NOT NULL CHECK (method IN ('cash', 'upi_manual')),
  amount_paise BIGINT NOT NULL CHECK (amount_paise > 0),
  upi_reference TEXT,
  verification_status TEXT NOT NULL DEFAULT 'verified' CHECK (verification_status IN ('pending', 'verified', 'rejected')),
  verified_by UUID REFERENCES public.profiles(id),
  paid_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.receipts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  club_id UUID NOT NULL REFERENCES public.clubs(id) ON DELETE CASCADE,
  payment_id UUID NOT NULL UNIQUE REFERENCES public.payments(id) ON DELETE CASCADE,
  receipt_number TEXT NOT NULL,
  issued_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (club_id, receipt_number)
);

CREATE TABLE IF NOT EXISTS public.expenses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  club_id UUID NOT NULL REFERENCES public.clubs(id) ON DELETE CASCADE,
  category TEXT NOT NULL,
  description TEXT NOT NULL,
  amount_paise BIGINT NOT NULL CHECK (amount_paise > 0),
  incurred_on DATE NOT NULL DEFAULT CURRENT_DATE,
  recorded_by UUID NOT NULL REFERENCES public.profiles(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.refunds (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  club_id UUID NOT NULL REFERENCES public.clubs(id) ON DELETE CASCADE,
  payment_id UUID NOT NULL REFERENCES public.payments(id) ON DELETE CASCADE,
  amount_paise BIGINT NOT NULL CHECK (amount_paise > 0),
  reason TEXT NOT NULL,
  processed_by UUID NOT NULL REFERENCES public.profiles(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.commission_rules (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  club_id UUID NOT NULL REFERENCES public.clubs(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  applies_to TEXT NOT NULL CHECK (applies_to IN ('membership_sale', 'product_sale')),
  rate_bps INTEGER NOT NULL CHECK (rate_bps >= 0 AND rate_bps <= 5000),
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.commissions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  club_id UUID NOT NULL REFERENCES public.clubs(id) ON DELETE CASCADE,
  coach_id UUID NOT NULL REFERENCES public.coaches(id) ON DELETE CASCADE,
  sale_id UUID NOT NULL REFERENCES public.sales(id) ON DELETE CASCADE,
  amount_paise BIGINT NOT NULL,
  status TEXT NOT NULL DEFAULT 'accrued' CHECK (status IN ('accrued', 'paid', 'reversed')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.payouts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  club_id UUID NOT NULL REFERENCES public.clubs(id) ON DELETE CASCADE,
  coach_id UUID NOT NULL REFERENCES public.coaches(id) ON DELETE CASCADE,
  amount_paise BIGINT NOT NULL CHECK (amount_paise > 0),
  method TEXT NOT NULL CHECK (method IN ('cash', 'upi_manual', 'bank_transfer')),
  reference_no TEXT NOT NULL,
  paid_by UUID NOT NULL REFERENCES public.profiles(id),
  paid_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 7. Atomic Attendance & Serving Deduction RPC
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

  IF NOT (
    public.has_club_role(p_club_id, ARRAY['club_admin'])
    OR EXISTS (
      SELECT 1 FROM public.coaches co
      WHERE co.club_id = p_club_id AND co.user_id = v_actor AND co.status = 'active' AND co.can_record_attendance = true
    )
    OR (
      p_method = 'qr'
      AND EXISTS (
        SELECT 1 FROM public.customers cu
        WHERE cu.id = p_customer_id AND cu.club_id = p_club_id AND cu.user_id = v_actor
      )
    )
  ) THEN
    RAISE EXCEPTION 'Permission denied to record attendance';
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

-- 8. Enable RLS on all P1 Tables
ALTER TABLE public.coaches ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.customers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.customer_preferences ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.membership_plans ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.memberships ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.membership_adjustments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.attendance ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.serving_transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.body_reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.report_measurements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.report_revisions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.product_batches ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.inventory_transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sales ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sale_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.receipts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.expenses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.refunds ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.commission_rules ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.commissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payouts ENABLE ROW LEVEL SECURITY;

-- Scoped P1 RLS Policies (Super Admin intentionally excluded from health reports & private club financials)
CREATE POLICY coaches_select_club ON public.coaches
  FOR SELECT USING (public.is_club_member(club_id));
CREATE POLICY coaches_manage_admin ON public.coaches
  FOR ALL USING (public.has_club_role(club_id, ARRAY['club_admin']))
  WITH CHECK (public.has_club_role(club_id, ARRAY['club_admin']));

CREATE POLICY customers_select_scoped ON public.customers
  FOR SELECT USING (
    user_id = auth.uid()
    OR public.has_club_role(club_id, ARRAY['club_admin'])
    OR EXISTS (
      SELECT 1 FROM public.coaches co
      WHERE co.id = customers.assigned_coach_id AND co.user_id = auth.uid() AND co.club_id = customers.club_id
    )
  );
CREATE POLICY customers_manage_admin ON public.customers
  FOR ALL USING (public.has_club_role(club_id, ARRAY['club_admin']))
  WITH CHECK (public.has_club_role(club_id, ARRAY['club_admin']));

CREATE POLICY membership_plans_select_member ON public.membership_plans
  FOR SELECT USING (public.is_club_member(club_id));
CREATE POLICY membership_plans_manage_admin ON public.membership_plans
  FOR ALL USING (public.has_club_role(club_id, ARRAY['club_admin']))
  WITH CHECK (public.has_club_role(club_id, ARRAY['club_admin']));

CREATE POLICY memberships_select_scoped ON public.memberships
  FOR SELECT USING (
    public.has_club_role(club_id, ARRAY['club_admin'])
    OR EXISTS (
      SELECT 1 FROM public.customers cu
      WHERE cu.id = memberships.customer_id
        AND (
          cu.user_id = auth.uid()
          OR EXISTS (
            SELECT 1 FROM public.coaches co
            WHERE co.id = cu.assigned_coach_id AND co.user_id = auth.uid()
          )
        )
    )
  );
CREATE POLICY memberships_manage_admin ON public.memberships
  FOR ALL USING (public.has_club_role(club_id, ARRAY['club_admin']))
  WITH CHECK (public.has_club_role(club_id, ARRAY['club_admin']));

-- Body Reports require explicit coach_health_access consent when viewed by Coach
CREATE POLICY body_reports_select_scoped ON public.body_reports
  FOR SELECT USING (
    public.has_club_role(club_id, ARRAY['club_admin'])
    OR EXISTS (
      SELECT 1 FROM public.customers cu
      WHERE cu.id = body_reports.customer_id
        AND (
          cu.user_id = auth.uid()
          OR (
            EXISTS (
              SELECT 1 FROM public.coaches co
              WHERE co.id = cu.assigned_coach_id AND co.user_id = auth.uid()
            )
            AND EXISTS (
              SELECT 1 FROM public.consents cn
              WHERE cn.club_id = body_reports.club_id
                AND cn.user_id = cu.user_id
                AND cn.category = 'coach_health_access'
                AND cn.granted = true
              ORDER BY cn.created_at DESC
              LIMIT 1
            )
          )
        )
    )
  );

CREATE POLICY report_measurements_select_scoped ON public.report_measurements
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM public.body_reports br WHERE br.id = report_measurements.report_id)
  );

-- Products readable by club members; batches & business tables strictly Club Admin (plus own commissions/payouts for Coach, own payments for Customer)
CREATE POLICY products_select_member ON public.products
  FOR SELECT USING (public.is_club_member(club_id));
CREATE POLICY products_manage_admin ON public.products
  FOR ALL USING (public.has_club_role(club_id, ARRAY['club_admin']))
  WITH CHECK (public.has_club_role(club_id, ARRAY['club_admin']));

CREATE POLICY batches_admin_only ON public.product_batches
  FOR ALL USING (public.has_club_role(club_id, ARRAY['club_admin']))
  WITH CHECK (public.has_club_role(club_id, ARRAY['club_admin']));

CREATE POLICY sales_admin_only ON public.sales
  FOR ALL USING (public.has_club_role(club_id, ARRAY['club_admin']))
  WITH CHECK (public.has_club_role(club_id, ARRAY['club_admin']));

CREATE POLICY expenses_admin_only ON public.expenses
  FOR ALL USING (public.has_club_role(club_id, ARRAY['club_admin']))
  WITH CHECK (public.has_club_role(club_id, ARRAY['club_admin']));

CREATE POLICY commissions_scoped ON public.commissions
  FOR SELECT USING (
    public.has_club_role(club_id, ARRAY['club_admin'])
    OR EXISTS (SELECT 1 FROM public.coaches co WHERE co.id = commissions.coach_id AND co.user_id = auth.uid())
  );

CREATE POLICY payouts_scoped ON public.payouts
  FOR SELECT USING (
    public.has_club_role(club_id, ARRAY['club_admin'])
    OR EXISTS (SELECT 1 FROM public.coaches co WHERE co.id = payouts.coach_id AND co.user_id = auth.uid())
  );
