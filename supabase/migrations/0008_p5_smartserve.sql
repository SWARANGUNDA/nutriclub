-- SVH 360 V2 — P5 SVH SmartServe
-- Digital Membership Wallet, Smart Attendance (sessions/guest/takeaway/offline),
-- Digital Token & Preparation Queue (deferred exactly-once balance deduction),
-- Configurable Club Flavours, and Live Daily Admin Action Centre RPC.
-- Note: Preserves legacy record_attendance_and_deduct_serving RPC without double deductions.

-- 0. Scope consent-checking RLS policies strictly TO authenticated (prevents anon calling has_active_consent)
DROP POLICY IF EXISTS body_reports_select_scoped ON public.body_reports;
CREATE POLICY body_reports_select_scoped ON public.body_reports
  FOR SELECT TO authenticated USING (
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
  FOR SELECT TO authenticated USING (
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

-- 1. Digital Membership Wallet columns on public.memberships
ALTER TABLE public.memberships
  ADD COLUMN IF NOT EXISTS membership_code TEXT,
  ADD COLUMN IF NOT EXISTS membership_qr_code TEXT,
  ADD COLUMN IF NOT EXISTS frozen_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS freeze_reason TEXT,
  ADD COLUMN IF NOT EXISTS total_frozen_days INTEGER NOT NULL DEFAULT 0 CHECK (total_frozen_days >= 0),
  ADD COLUMN IF NOT EXISTS carry_forward_enabled BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS amount_due_paise BIGINT NOT NULL DEFAULT 0 CHECK (amount_due_paise >= 0),
  ADD COLUMN IF NOT EXISTS paid_paise BIGINT NOT NULL DEFAULT 0 CHECK (paid_paise >= 0);

-- Backfill unique wallet codes for any existing rows
UPDATE public.memberships
SET membership_code = 'MEM-' || upper(substr(replace(id::text, '-', ''), 1, 8)),
    membership_qr_code = 'svh360://wallet/' || club_id::text || '/' || id::text
WHERE membership_code IS NULL OR membership_qr_code IS NULL;

DO $$
BEGIN
  ALTER TABLE public.memberships ADD CONSTRAINT uq_memberships_qr UNIQUE (club_id, membership_qr_code);
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

-- Partial Payments & Dues Ledger
CREATE TABLE IF NOT EXISTS public.membership_payments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  club_id UUID NOT NULL REFERENCES public.clubs(id) ON DELETE CASCADE,
  membership_id UUID NOT NULL,
  customer_id UUID NOT NULL,
  amount_paise BIGINT NOT NULL CHECK (amount_paise > 0),
  method TEXT NOT NULL CHECK (method IN ('cash', 'upi_manual', 'bank_transfer')),
  reference_no TEXT NOT NULL DEFAULT '',
  verification_status TEXT NOT NULL DEFAULT 'verified' CHECK (verification_status IN ('pending', 'verified', 'rejected')),
  recorded_by UUID REFERENCES public.profiles(id),
  paid_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  FOREIGN KEY (club_id, membership_id) REFERENCES public.memberships(club_id, id) ON DELETE CASCADE,
  FOREIGN KEY (club_id, customer_id) REFERENCES public.customers(club_id, id) ON DELETE CASCADE
);

-- Membership Freeze / Resume Audit History
CREATE TABLE IF NOT EXISTS public.membership_freezes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  club_id UUID NOT NULL REFERENCES public.clubs(id) ON DELETE CASCADE,
  membership_id UUID NOT NULL,
  frozen_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  resumed_at TIMESTAMPTZ,
  days_extended INTEGER NOT NULL DEFAULT 0 CHECK (days_extended >= 0),
  reason TEXT NOT NULL,
  actor_user_id UUID NOT NULL REFERENCES public.profiles(id),
  FOREIGN KEY (club_id, membership_id) REFERENCES public.memberships(club_id, id) ON DELETE CASCADE
);

-- 2. Smart Attendance enhancements (morning/evening sessions, guest/takeaway, deferred deduction, offline sync)
ALTER TABLE public.attendance
  ADD COLUMN IF NOT EXISTS session_slot TEXT NOT NULL DEFAULT 'morning' CHECK (session_slot IN ('morning', 'evening')),
  ADD COLUMN IF NOT EXISTS attendance_type TEXT NOT NULL DEFAULT 'member' CHECK (attendance_type IN ('member', 'guest', 'takeaway')),
  ADD COLUMN IF NOT EXISTS deduction_mode TEXT NOT NULL DEFAULT 'legacy_immediate' CHECK (deduction_mode IN ('legacy_immediate', 'deferred_token')),
  ADD COLUMN IF NOT EXISTS idempotency_key TEXT,
  ADD COLUMN IF NOT EXISTS client_recorded_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS sync_status TEXT NOT NULL DEFAULT 'synced' CHECK (sync_status IN ('synced', 'pending_sync', 'conflict'));

-- Allow both morning and evening sessions on the same day while preventing duplicates per session
ALTER TABLE public.attendance DROP CONSTRAINT IF EXISTS attendance_club_id_customer_id_check_in_date_key;
DO $$
BEGIN
  ALTER TABLE public.attendance ADD CONSTRAINT uq_attendance_session UNIQUE (club_id, customer_id, check_in_date, session_slot);
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$
BEGIN
  CREATE UNIQUE INDEX idx_attendance_idempotency ON public.attendance(club_id, idempotency_key) WHERE idempotency_key IS NOT NULL;
EXCEPTION WHEN duplicate_table THEN NULL;
END $$;

-- 3. Configurable Club Flavours (no hardcoded flavour lists)
CREATE TABLE IF NOT EXISTS public.club_flavours (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  club_id UUID NOT NULL REFERENCES public.clubs(id) ON DELETE CASCADE,
  beverage_type TEXT NOT NULL CHECK (beverage_type IN ('f1', 'afresh')),
  flavour_name TEXT NOT NULL CHECK (char_length(trim(flavour_name)) >= 2),
  is_active BOOLEAN NOT NULL DEFAULT true,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (club_id, beverage_type, flavour_name)
);

-- 4. Daily Token Counters & Serving Orders (Digital Token & Preparation Queue)
CREATE TABLE IF NOT EXISTS public.daily_token_counters (
  club_id UUID NOT NULL REFERENCES public.clubs(id) ON DELETE CASCADE,
  service_date DATE NOT NULL DEFAULT CURRENT_DATE,
  last_token INTEGER NOT NULL DEFAULT 0 CHECK (last_token >= 0),
  PRIMARY KEY (club_id, service_date)
);

CREATE TABLE IF NOT EXISTS public.serving_orders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  club_id UUID NOT NULL REFERENCES public.clubs(id) ON DELETE CASCADE,
  attendance_id UUID REFERENCES public.attendance(id) ON DELETE SET NULL,
  customer_id UUID REFERENCES public.customers(id) ON DELETE SET NULL,
  membership_id UUID REFERENCES public.memberships(id) ON DELETE SET NULL,
  guest_name TEXT,
  service_date DATE NOT NULL DEFAULT CURRENT_DATE,
  token_number INTEGER NOT NULL CHECK (token_number > 0),
  order_type TEXT NOT NULL CHECK (order_type IN ('dine_in', 'takeaway', 'guest', 'pre_arrival')),
  session_slot TEXT NOT NULL DEFAULT 'morning' CHECK (session_slot IN ('morning', 'evening')),
  status TEXT NOT NULL DEFAULT 'WAITING' CHECK (status IN ('WAITING', 'PREPARING', 'READY', 'SERVED', 'CANCELLED')),
  f1_servings INTEGER NOT NULL DEFAULT 1 CHECK (f1_servings >= 0),
  afresh_servings INTEGER NOT NULL DEFAULT 1 CHECK (afresh_servings >= 0),
  shake_flavour TEXT NOT NULL DEFAULT '',
  afresh_flavour TEXT NOT NULL DEFAULT '',
  special_instructions TEXT NOT NULL DEFAULT '',
  idempotency_key TEXT NOT NULL,
  balance_deducted BOOLEAN NOT NULL DEFAULT false,
  inventory_deducted BOOLEAN NOT NULL DEFAULT false,
  created_by UUID NOT NULL REFERENCES public.profiles(id),
  served_by UUID REFERENCES public.profiles(id),
  served_at TIMESTAMPTZ,
  cancelled_at TIMESTAMPTZ,
  cancellation_reason TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CHECK ((f1_servings + afresh_servings) > 0),
  UNIQUE (club_id, idempotency_key),
  UNIQUE (club_id, service_date, token_number)
);

CREATE INDEX IF NOT EXISTS idx_serving_orders_club_date_status ON public.serving_orders(club_id, service_date, status);

CREATE TRIGGER trg_serving_orders_updated_at
  BEFORE UPDATE ON public.serving_orders
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

-- 5. Enable RLS & Policies on all P5 Tables
ALTER TABLE public.membership_payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.membership_freezes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.club_flavours ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.daily_token_counters ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.serving_orders ENABLE ROW LEVEL SECURITY;

CREATE POLICY membership_payments_scoped ON public.membership_payments
  FOR SELECT USING (
    public.has_club_role(club_id, ARRAY['club_admin'])
    OR EXISTS (SELECT 1 FROM public.customers cu WHERE cu.id = membership_payments.customer_id AND cu.user_id = auth.uid())
  );
CREATE POLICY membership_payments_admin_write ON public.membership_payments
  FOR INSERT WITH CHECK (public.has_club_role(club_id, ARRAY['club_admin']));

CREATE POLICY membership_freezes_scoped ON public.membership_freezes
  FOR SELECT USING (
    public.has_club_role(club_id, ARRAY['club_admin'])
    OR EXISTS (
      SELECT 1 FROM public.memberships m
      JOIN public.customers cu ON cu.id = m.customer_id
      WHERE m.id = membership_freezes.membership_id AND cu.user_id = auth.uid()
    )
  );

CREATE POLICY club_flavours_select_member ON public.club_flavours
  FOR SELECT USING (public.is_club_member(club_id));
CREATE POLICY club_flavours_manage_admin ON public.club_flavours
  FOR ALL USING (public.has_club_role(club_id, ARRAY['club_admin']))
  WITH CHECK (public.has_club_role(club_id, ARRAY['club_admin']));

CREATE POLICY daily_token_counters_staff ON public.daily_token_counters
  FOR ALL USING (public.has_club_role(club_id, ARRAY['club_admin', 'coach']))
  WITH CHECK (public.has_club_role(club_id, ARRAY['club_admin', 'coach']));

CREATE POLICY serving_orders_select_scoped ON public.serving_orders
  FOR SELECT USING (
    public.has_club_role(club_id, ARRAY['club_admin', 'coach'])
    OR created_by = auth.uid()
    OR EXISTS (SELECT 1 FROM public.customers cu WHERE cu.id = serving_orders.customer_id AND cu.user_id = auth.uid())
  );

-- 6. Atomic SmartServe RPCs

-- 6a. Freeze Membership
CREATE OR REPLACE FUNCTION public.freeze_membership(
  p_club_id UUID,
  p_membership_id UUID,
  p_reason TEXT
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_actor UUID := auth.uid();
  v_mem public.memberships%ROWTYPE;
  v_freeze_id UUID;
BEGIN
  IF NOT public.has_club_role(p_club_id, ARRAY['club_admin']) THEN
    RAISE EXCEPTION 'Club Admin role required';
  END IF;
  IF char_length(trim(COALESCE(p_reason, ''))) < 3 THEN
    RAISE EXCEPTION 'Freeze reason required';
  END IF;

  SELECT * INTO v_mem FROM public.memberships WHERE id = p_membership_id AND club_id = p_club_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Membership not found'; END IF;
  IF v_mem.status <> 'active' THEN RAISE EXCEPTION 'Only active memberships can be frozen'; END IF;
  IF v_mem.frozen_at IS NOT NULL THEN RAISE EXCEPTION 'Membership is already frozen'; END IF;

  UPDATE public.memberships
  SET frozen_at = now(), freeze_reason = trim(p_reason)
  WHERE id = p_membership_id;

  INSERT INTO public.membership_freezes (club_id, membership_id, reason, actor_user_id)
  VALUES (p_club_id, p_membership_id, trim(p_reason), v_actor)
  RETURNING id INTO v_freeze_id;

  INSERT INTO public.audit_logs (club_id, actor_user_id, action, entity_type, entity_id, metadata_json)
  VALUES (p_club_id, v_actor, 'membership.frozen', 'memberships', p_membership_id::text, jsonb_build_object('reason', trim(p_reason)));

  RETURN v_freeze_id;
END;
$$;

-- 6b. Resume Membership (extends validity automatically by frozen days)
CREATE OR REPLACE FUNCTION public.resume_membership(
  p_club_id UUID,
  p_membership_id UUID
)
RETURNS INTEGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_actor UUID := auth.uid();
  v_mem public.memberships%ROWTYPE;
  v_days INTEGER;
BEGIN
  IF NOT public.has_club_role(p_club_id, ARRAY['club_admin']) THEN
    RAISE EXCEPTION 'Club Admin role required';
  END IF;

  SELECT * INTO v_mem FROM public.memberships WHERE id = p_membership_id AND club_id = p_club_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Membership not found'; END IF;
  IF v_mem.frozen_at IS NULL THEN RAISE EXCEPTION 'Membership is not currently frozen'; END IF;

  v_days := GREATEST(0, (CURRENT_DATE - (v_mem.frozen_at AT TIME ZONE 'Asia/Kolkata')::date));

  UPDATE public.memberships
  SET frozen_at = NULL,
      freeze_reason = NULL,
      total_frozen_days = total_frozen_days + v_days,
      ends_on = ends_on + v_days
  WHERE id = p_membership_id;

  UPDATE public.membership_freezes
  SET resumed_at = now(), days_extended = v_days
  WHERE membership_id = p_membership_id AND club_id = p_club_id AND resumed_at IS NULL;

  INSERT INTO public.audit_logs (club_id, actor_user_id, action, entity_type, entity_id, metadata_json)
  VALUES (p_club_id, v_actor, 'membership.resumed', 'memberships', p_membership_id::text, jsonb_build_object('days_extended', v_days));

  RETURN v_days;
END;
$$;

-- 6c. Record Partial Payment against Membership Wallet
CREATE OR REPLACE FUNCTION public.record_membership_partial_payment(
  p_club_id UUID,
  p_membership_id UUID,
  p_amount_paise BIGINT,
  p_method TEXT,
  p_reference_no TEXT
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_actor UUID := auth.uid();
  v_mem public.memberships%ROWTYPE;
  v_pay_id UUID;
  v_new_paid BIGINT;
  v_new_due BIGINT;
  v_pay_status TEXT;
BEGIN
  IF NOT public.has_club_role(p_club_id, ARRAY['club_admin']) THEN
    RAISE EXCEPTION 'Club Admin role required';
  END IF;
  IF COALESCE(p_amount_paise, 0) <= 0 THEN
    RAISE EXCEPTION 'Payment amount must be greater than zero';
  END IF;
  IF p_method NOT IN ('cash', 'upi_manual', 'bank_transfer') THEN
    RAISE EXCEPTION 'Invalid payment method';
  END IF;

  SELECT * INTO v_mem FROM public.memberships WHERE id = p_membership_id AND club_id = p_club_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Membership not found'; END IF;

  v_new_paid := v_mem.paid_paise + p_amount_paise;
  v_new_due := GREATEST(0, v_mem.amount_due_paise - p_amount_paise);
  v_pay_status := CASE WHEN v_new_due = 0 THEN 'paid' ELSE 'pending' END;

  INSERT INTO public.membership_payments (club_id, membership_id, customer_id, amount_paise, method, reference_no, verification_status, recorded_by)
  VALUES (p_club_id, p_membership_id, v_mem.customer_id, p_amount_paise, p_method, COALESCE(trim(p_reference_no), ''), 'verified', v_actor)
  RETURNING id INTO v_pay_id;

  UPDATE public.memberships
  SET paid_paise = v_new_paid,
      amount_due_paise = v_new_due,
      payment_status = v_pay_status
  WHERE id = p_membership_id;

  INSERT INTO public.audit_logs (club_id, actor_user_id, action, entity_type, entity_id, metadata_json)
  VALUES (p_club_id, v_actor, 'membership.partial_payment', 'memberships', p_membership_id::text, jsonb_build_object('amount_paise', p_amount_paise, 'due_after_paise', v_new_due));

  RETURN v_pay_id;
END;
$$;

-- 6d. Create SmartServe Order & Token (NEVER deducts servings prematurely!)
CREATE OR REPLACE FUNCTION public.create_smartserve_order(
  p_club_id UUID,
  p_customer_id UUID,
  p_guest_name TEXT,
  p_order_type TEXT,
  p_session_slot TEXT,
  p_f1_servings INTEGER,
  p_afresh_servings INTEGER,
  p_shake_flavour TEXT,
  p_afresh_flavour TEXT,
  p_special_instructions TEXT,
  p_idempotency_key TEXT
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_actor UUID := auth.uid();
  v_existing_id UUID;
  v_mem public.memberships%ROWTYPE;
  v_att_id UUID;
  v_token INTEGER;
  v_order_id UUID;
  v_service_date DATE := (now() AT TIME ZONE 'Asia/Kolkata')::date;
BEGIN
  IF v_actor IS NULL THEN RAISE EXCEPTION 'Authentication required'; END IF;
  IF p_order_type NOT IN ('dine_in', 'takeaway', 'guest', 'pre_arrival') THEN
    RAISE EXCEPTION 'Invalid order type';
  END IF;
  IF p_session_slot NOT IN ('morning', 'evening') THEN
    RAISE EXCEPTION 'Invalid session slot';
  END IF;
  IF char_length(trim(COALESCE(p_idempotency_key, ''))) < 4 THEN
    RAISE EXCEPTION 'Idempotency key required';
  END IF;
  IF COALESCE(p_f1_servings, 0) < 0 OR COALESCE(p_afresh_servings, 0) < 0 OR (COALESCE(p_f1_servings, 0) + COALESCE(p_afresh_servings, 0)) <= 0 THEN
    RAISE EXCEPTION 'At least one serving required';
  END IF;

  -- Idempotent replay check
  SELECT id INTO v_existing_id
  FROM public.serving_orders
  WHERE club_id = p_club_id AND idempotency_key = trim(p_idempotency_key);
  IF FOUND THEN RETURN v_existing_id; END IF;

  -- Verify caller authority
  IF NOT (
    public.has_club_role(p_club_id, ARRAY['club_admin', 'coach'])
    OR (
      p_customer_id IS NOT NULL
      AND EXISTS (SELECT 1 FROM public.customers cu WHERE cu.id = p_customer_id AND cu.club_id = p_club_id AND cu.user_id = v_actor)
    )
  ) THEN
    RAISE EXCEPTION 'Permission denied to create serving order';
  END IF;

  -- For member orders, verify active non-frozen membership & balance availability WITHOUT deducting yet
  IF p_order_type <> 'guest' THEN
    IF p_customer_id IS NULL THEN
      RAISE EXCEPTION 'Customer ID required for member order';
    END IF;
    SELECT * INTO v_mem
    FROM public.memberships
    WHERE club_id = p_club_id
      AND customer_id = p_customer_id
      AND status = 'active'
      AND frozen_at IS NULL
      AND v_service_date BETWEEN starts_on AND ends_on
    ORDER BY ends_on ASC
    LIMIT 1;
    IF NOT FOUND THEN
      RAISE EXCEPTION 'No active, unfrozen membership valid for today';
    END IF;
    IF v_mem.f1_remaining < p_f1_servings OR v_mem.afresh_remaining < p_afresh_servings THEN
      RAISE EXCEPTION 'Insufficient remaining servings for requested order';
    END IF;

    -- Record deferred attendance for in-club check-ins (skip duplicate error gracefully if already checked in this session)
    IF p_order_type IN ('dine_in', 'takeaway') THEN
      INSERT INTO public.attendance (club_id, customer_id, membership_id, check_in_date, session_slot, attendance_type, deduction_mode, method, recorded_by, idempotency_key, notes)
      VALUES (p_club_id, p_customer_id, v_mem.id, v_service_date, p_session_slot, CASE WHEN p_order_type = 'takeaway' THEN 'takeaway' ELSE 'member' END, 'deferred_token', 'qr', v_actor, trim(p_idempotency_key), 'SmartServe deferred check-in')
      ON CONFLICT (club_id, customer_id, check_in_date, session_slot) DO NOTHING
      RETURNING id INTO v_att_id;
    END IF;
  END IF;

  -- Atomic daily sequential token generation
  INSERT INTO public.daily_token_counters (club_id, service_date, last_token)
  VALUES (p_club_id, v_service_date, 1)
  ON CONFLICT (club_id, service_date)
  DO UPDATE SET last_token = public.daily_token_counters.last_token + 1
  RETURNING last_token INTO v_token;

  INSERT INTO public.serving_orders (
    club_id, attendance_id, customer_id, membership_id, guest_name, service_date, token_number,
    order_type, session_slot, status, f1_servings, afresh_servings, shake_flavour, afresh_flavour,
    special_instructions, idempotency_key, balance_deducted, inventory_deducted, created_by
  )
  VALUES (
    p_club_id, v_att_id, p_customer_id, CASE WHEN p_order_type = 'guest' THEN NULL ELSE v_mem.id END,
    NULLIF(trim(COALESCE(p_guest_name, '')), ''), v_service_date, v_token,
    p_order_type, p_session_slot, 'WAITING', p_f1_servings, p_afresh_servings,
    COALESCE(trim(p_shake_flavour), ''), COALESCE(trim(p_afresh_flavour), ''),
    COALESCE(trim(p_special_instructions), ''), trim(p_idempotency_key), false, false, v_actor
  )
  RETURNING id INTO v_order_id;

  INSERT INTO public.audit_logs (club_id, actor_user_id, action, entity_type, entity_id, metadata_json)
  VALUES (p_club_id, v_actor, 'smartserve.token_created', 'serving_orders', v_order_id::text, jsonb_build_object('token', v_token, 'type', p_order_type));

  RETURN v_order_id;
END;
$$;

-- 6e. Advance Serving Order State Machine (deducts balance EXACTLY ONCE on transition to SERVED)
CREATE OR REPLACE FUNCTION public.advance_serving_order_status(
  p_club_id UUID,
  p_order_id UUID,
  p_next_status TEXT,
  p_reason TEXT DEFAULT NULL
)
RETURNS TEXT
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_actor UUID := auth.uid();
  v_order public.serving_orders%ROWTYPE;
  v_mem public.memberships%ROWTYPE;
BEGIN
  IF NOT public.has_club_role(p_club_id, ARRAY['club_admin', 'coach']) THEN
    RAISE EXCEPTION 'Club Admin or Coach role required to manage preparation queue';
  END IF;
  IF p_next_status NOT IN ('PREPARING', 'READY', 'SERVED', 'CANCELLED') THEN
    RAISE EXCEPTION 'Invalid target order status';
  END IF;

  SELECT * INTO v_order FROM public.serving_orders WHERE id = p_order_id AND club_id = p_club_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Serving order not found'; END IF;

  -- Idempotent no-op if already at target status
  IF v_order.status = p_next_status THEN
    RETURN v_order.status;
  END IF;

  IF v_order.status IN ('SERVED', 'CANCELLED') THEN
    RAISE EXCEPTION 'Cannot transition order from terminal status %', v_order.status;
  END IF;

  IF p_next_status = 'PREPARING' AND v_order.status <> 'WAITING' THEN
    RAISE EXCEPTION 'Only WAITING orders can move to PREPARING';
  END IF;
  IF p_next_status = 'READY' AND v_order.status NOT IN ('WAITING', 'PREPARING') THEN
    RAISE EXCEPTION 'Invalid transition to READY from %', v_order.status;
  END IF;
  IF p_next_status = 'SERVED' AND v_order.status NOT IN ('WAITING', 'PREPARING', 'READY') THEN
    RAISE EXCEPTION 'Invalid transition to SERVED from %', v_order.status;
  END IF;

  IF p_next_status = 'SERVED' THEN
    -- Exactly-once serving balance deduction for member orders
    IF v_order.membership_id IS NOT NULL AND NOT v_order.balance_deducted THEN
      SELECT * INTO v_mem FROM public.memberships WHERE id = v_order.membership_id AND club_id = p_club_id FOR UPDATE;
      IF NOT FOUND THEN RAISE EXCEPTION 'Linked membership not found'; END IF;
      IF v_mem.f1_remaining < v_order.f1_servings OR v_mem.afresh_remaining < v_order.afresh_servings THEN
        RAISE EXCEPTION 'Insufficient remaining servings to complete token #%', v_order.token_number;
      END IF;

      UPDATE public.memberships
      SET f1_remaining = f1_remaining - v_order.f1_servings,
          afresh_remaining = afresh_remaining - v_order.afresh_servings
      WHERE id = v_mem.id;

      IF v_order.f1_servings > 0 THEN
        INSERT INTO public.serving_transactions (club_id, membership_id, attendance_id, beverage_type, delta, balance_after, created_by)
        VALUES (p_club_id, v_mem.id, v_order.attendance_id, 'f1', -v_order.f1_servings, v_mem.f1_remaining - v_order.f1_servings, v_actor);
      END IF;
      IF v_order.afresh_servings > 0 THEN
        INSERT INTO public.serving_transactions (club_id, membership_id, attendance_id, beverage_type, delta, balance_after, created_by)
        VALUES (p_club_id, v_mem.id, v_order.attendance_id, 'afresh', -v_order.afresh_servings, v_mem.afresh_remaining - v_order.afresh_servings, v_actor);
      END IF;
    END IF;

    UPDATE public.serving_orders
    SET status = 'SERVED',
        balance_deducted = CASE WHEN membership_id IS NOT NULL THEN true ELSE false END,
        served_by = v_actor,
        served_at = now()
    WHERE id = p_order_id;
  ELSIF p_next_status = 'CANCELLED' THEN
    UPDATE public.serving_orders
    SET status = 'CANCELLED',
        cancelled_at = now(),
        cancellation_reason = COALESCE(NULLIF(trim(COALESCE(p_reason, '')), ''), 'Cancelled before serving')
    WHERE id = p_order_id;
  ELSE
    UPDATE public.serving_orders
    SET status = p_next_status
    WHERE id = p_order_id;
  END IF;

  INSERT INTO public.audit_logs (club_id, actor_user_id, action, entity_type, entity_id, metadata_json)
  VALUES (p_club_id, v_actor, 'smartserve.order_' || lower(p_next_status), 'serving_orders', p_order_id::text, jsonb_build_object('token', v_order.token_number));

  RETURN p_next_status;
END;
$$;

-- 6f. Live Daily Admin Action Centre (all real counts from database, zero mock stats)
CREATE OR REPLACE FUNCTION public.get_admin_action_centre(p_club_id UUID)
RETURNS JSONB
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_today DATE := (now() AT TIME ZONE 'Asia/Kolkata')::date;
  v_result JSONB;
BEGIN
  IF NOT public.has_club_role(p_club_id, ARRAY['club_admin']) THEN
    RAISE EXCEPTION 'Club Admin role required';
  END IF;

  SELECT jsonb_build_object(
    'todaysAttendance',        (SELECT count(*) FROM public.attendance WHERE club_id = p_club_id AND check_in_date = v_today AND status <> 'voided'),
    'pendingAttendance',       (SELECT count(*) FROM public.memberships WHERE club_id = p_club_id AND status = 'active' AND frozen_at IS NULL AND v_today BETWEEN starts_on AND ends_on AND customer_id NOT IN (SELECT customer_id FROM public.attendance WHERE club_id = p_club_id AND check_in_date = v_today AND status <> 'voided')),
    'activeMemberships',       (SELECT count(*) FROM public.memberships WHERE club_id = p_club_id AND status = 'active'),
    'trialCustomers',          (SELECT count(*) FROM public.customers WHERE club_id = p_club_id AND status = 'trial'),
    'trialsEndingToday',       (SELECT count(*) FROM public.memberships m JOIN public.membership_plans mp ON mp.id = m.plan_id WHERE m.club_id = p_club_id AND m.status = 'active' AND mp.plan_type = 'trial' AND m.ends_on = v_today),
    'renewalsDue',             (SELECT count(*) FROM public.memberships WHERE club_id = p_club_id AND status = 'active' AND ends_on BETWEEN v_today AND v_today + 7),
    'bodyAnalysesDue',         (SELECT count(*) FROM public.customers WHERE club_id = p_club_id AND status IN ('active', 'trial') AND (next_checkup_date IS NULL OR next_checkup_date <= v_today)),
    'pendingPayments',         (SELECT count(*) FROM public.payments WHERE club_id = p_club_id AND verification_status = 'pending'),
    'pendingPrepOrders',       (SELECT count(*) FROM public.serving_orders WHERE club_id = p_club_id AND service_date = v_today AND status IN ('WAITING', 'PREPARING', 'READY')),
    'lowStockProducts',        (SELECT count(*) FROM public.product_batches WHERE club_id = p_club_id AND quantity_on_hand <= low_stock_threshold),
    'expiringProducts',        (SELECT count(*) FROM public.product_batches WHERE club_id = p_club_id AND expiry_date BETWEEN v_today AND v_today + 45),
    'inactiveCustomers',       (SELECT count(*) FROM public.customers c WHERE c.club_id = p_club_id AND c.status = 'active' AND NOT EXISTS (SELECT 1 FROM public.attendance a WHERE a.club_id = p_club_id AND a.customer_id = c.id AND a.check_in_date >= v_today - 7 AND a.status <> 'voided')),
    'followUpsDue',            (SELECT count(*) FROM public.coach_follow_ups WHERE club_id = p_club_id AND completed = false AND due_date <= v_today),
    'todaysCollectionsPaise',  (SELECT COALESCE(sum(amount_paise), 0) FROM public.payments WHERE club_id = p_club_id AND verification_status = 'verified' AND (paid_at AT TIME ZONE 'Asia/Kolkata')::date = v_today),
    'todaysExpensesPaise',     (SELECT COALESCE(sum(amount_paise), 0) FROM public.expenses WHERE club_id = p_club_id AND incurred_on = v_today),
    'outstandingDuesPaise',    (SELECT COALESCE(sum(amount_due_paise), 0) FROM public.memberships WHERE club_id = p_club_id AND status = 'active')
  ) INTO v_result;

  RETURN v_result;
END;
$$;

GRANT EXECUTE ON FUNCTION public.freeze_membership(UUID, UUID, TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION public.resume_membership(UUID, UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION public.record_membership_partial_payment(UUID, UUID, BIGINT, TEXT, TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION public.create_smartserve_order(UUID, UUID, TEXT, TEXT, TEXT, INTEGER, INTEGER, TEXT, TEXT, TEXT, TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION public.advance_serving_order_status(UUID, UUID, TEXT, TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_admin_action_centre(UUID) TO authenticated;
