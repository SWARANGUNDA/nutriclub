-- SVH 360 / NutriClub — V2.8 to V2.12 Migration
-- Advanced inventory (categories, variants, flavours, opened/unopened, remaining grams, batch costs),
-- versioned recipes with missing-scoop-weight guard & serving consumption ledger,
-- separate retail product sales with actual batch cost & discount tracking,
-- asset-vs-COGS financial ledger & business expenses, and private supporting slip attachments.

-- ============================================================
-- V2.8: Advanced Inventory Master & Batch Extensions
-- ============================================================
CREATE TABLE IF NOT EXISTS public.product_categories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  club_id UUID NOT NULL REFERENCES public.clubs(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  is_default BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (club_id, name)
);

ALTER TABLE public.products
  ADD COLUMN IF NOT EXISTS variant TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS flavour TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS pack_size_grams NUMERIC(10,3) CHECK (pack_size_grams IS NULL OR pack_size_grams > 0),
  ADD COLUMN IF NOT EXISTS measurement_unit TEXT NOT NULL DEFAULT 'unit',
  ADD COLUMN IF NOT EXISTS purchase_discount_bps INTEGER NOT NULL DEFAULT 0 CHECK (purchase_discount_bps BETWEEN 0 AND 10000),
  ADD COLUMN IF NOT EXISTS reorder_threshold INTEGER NOT NULL DEFAULT 3 CHECK (reorder_threshold >= 0),
  ADD COLUMN IF NOT EXISTS photo_url TEXT;

ALTER TABLE public.product_batches
  ADD COLUMN IF NOT EXISTS mfg_date DATE,
  ADD COLUMN IF NOT EXISTS container_state TEXT NOT NULL DEFAULT 'unopened' CHECK (container_state IN ('unopened', 'opened')),
  ADD COLUMN IF NOT EXISTS remaining_grams NUMERIC(12,3) CHECK (remaining_grams IS NULL OR remaining_grams >= 0),
  ADD COLUMN IF NOT EXISTS purchase_discount_bps INTEGER NOT NULL DEFAULT 0 CHECK (purchase_discount_bps BETWEEN 0 AND 10000),
  ADD COLUMN IF NOT EXISTS supplier_id UUID REFERENCES public.suppliers(id) ON DELETE SET NULL;

-- ============================================================
-- V2.9: Versioned Recipes (Scoop-to-Gram Guard) & Serving Consumption
-- ============================================================
CREATE TABLE IF NOT EXISTS public.recipe_versions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  club_id UUID NOT NULL REFERENCES public.clubs(id) ON DELETE CASCADE,
  beverage_type TEXT NOT NULL CHECK (beverage_type IN ('f1', 'afresh', 'daily_combo')),
  version_no INTEGER NOT NULL DEFAULT 1 CHECK (version_no > 0),
  label TEXT NOT NULL,
  effective_from DATE NOT NULL DEFAULT CURRENT_DATE,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (club_id, beverage_type, version_no),
  UNIQUE (club_id, id)
);

CREATE TABLE IF NOT EXISTS public.recipe_version_ingredients (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  club_id UUID NOT NULL REFERENCES public.clubs(id) ON DELETE CASCADE,
  recipe_version_id UUID NOT NULL,
  product_id UUID,
  ingredient_role TEXT NOT NULL, -- 'formula1', 'shake_mate', 'protein', 'afresh', 'extra'
  scoops NUMERIC(6,2) NOT NULL DEFAULT 0 CHECK (scoops >= 0),
  grams_per_scoop NUMERIC(8,3) CHECK (grams_per_scoop IS NULL OR grams_per_scoop > 0), -- NULL blocks inaccurate auto deduction!
  fixed_grams NUMERIC(8,3) NOT NULL DEFAULT 0 CHECK (fixed_grams >= 0),
  default_pack_grams NUMERIC(10,3) NOT NULL CHECK (default_pack_grams > 0),
  FOREIGN KEY (club_id, recipe_version_id) REFERENCES public.recipe_versions(club_id, id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS public.serving_consumption (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  club_id UUID NOT NULL REFERENCES public.clubs(id) ON DELETE CASCADE,
  serving_order_id UUID REFERENCES public.serving_orders(id) ON DELETE SET NULL,
  recipe_version_id UUID REFERENCES public.recipe_versions(id) ON DELETE RESTRICT,
  beverage_type TEXT NOT NULL CHECK (beverage_type IN ('f1', 'afresh', 'daily_combo')),
  total_cost_paise BIGINT NOT NULL DEFAULT 0 CHECK (total_cost_paise >= 0),
  ingredient_breakdown_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  recorded_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (serving_order_id, beverage_type) -- Strictly prevents duplicate consumption cost records!
);

-- ============================================================
-- V2.10: Separate Retail Product Sales (Exact Batch Cost & Profit)
-- ============================================================
CREATE TABLE IF NOT EXISTS public.retail_sales (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  club_id UUID NOT NULL REFERENCES public.clubs(id) ON DELETE CASCADE,
  customer_id UUID REFERENCES public.customers(id) ON DELETE SET NULL,
  original_coach_id UUID REFERENCES public.coaches(id) ON DELETE SET NULL,
  gross_amount_paise BIGINT NOT NULL DEFAULT 0 CHECK (gross_amount_paise >= 0),
  discount_paise BIGINT NOT NULL DEFAULT 0 CHECK (discount_paise >= 0),
  net_amount_paise BIGINT NOT NULL DEFAULT 0 CHECK (net_amount_paise >= 0),
  total_cost_paise BIGINT NOT NULL DEFAULT 0 CHECK (total_cost_paise >= 0),
  gross_profit_paise BIGINT NOT NULL DEFAULT 0,
  payment_method TEXT NOT NULL CHECK (payment_method IN ('cash', 'upi', 'bank_transfer', 'other')),
  payment_status TEXT NOT NULL DEFAULT 'fully_paid' CHECK (payment_status IN ('unpaid', 'partially_paid', 'pending_verification', 'fully_paid', 'refunded', 'partially_refunded', 'cancelled')),
  amount_paid_paise BIGINT NOT NULL DEFAULT 0 CHECK (amount_paid_paise >= 0),
  outstanding_paise BIGINT NOT NULL DEFAULT 0 CHECK (outstanding_paise >= 0),
  return_status TEXT NOT NULL DEFAULT 'none' CHECK (return_status IN ('none', 'partial_return', 'returned')),
  sale_date DATE NOT NULL DEFAULT (now() AT TIME ZONE 'Asia/Kolkata')::date,
  created_by UUID NOT NULL REFERENCES public.profiles(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (club_id, id)
);

CREATE TABLE IF NOT EXISTS public.retail_sale_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  club_id UUID NOT NULL REFERENCES public.clubs(id) ON DELETE CASCADE,
  retail_sale_id UUID NOT NULL,
  product_id UUID NOT NULL REFERENCES public.products(id) ON DELETE RESTRICT,
  batch_id UUID NOT NULL REFERENCES public.product_batches(id) ON DELETE RESTRICT,
  flavour TEXT NOT NULL DEFAULT '',
  quantity INTEGER NOT NULL CHECK (quantity > 0),
  unit_cost_paise BIGINT NOT NULL CHECK (unit_cost_paise >= 0),
  selling_price_paise BIGINT NOT NULL CHECK (selling_price_paise >= 0),
  discount_paise BIGINT NOT NULL DEFAULT 0 CHECK (discount_paise >= 0),
  line_total_paise BIGINT NOT NULL CHECK (line_total_paise >= 0),
  gross_profit_paise BIGINT NOT NULL,
  FOREIGN KEY (club_id, retail_sale_id) REFERENCES public.retail_sales(club_id, id) ON DELETE CASCADE
);

-- ============================================================
-- V2.11: Business Expenses & Asset-vs-COGS Financial Ledger
-- ============================================================
CREATE TABLE IF NOT EXISTS public.business_expenses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  club_id UUID NOT NULL REFERENCES public.clubs(id) ON DELETE CASCADE,
  category TEXT NOT NULL CHECK (category IN (
    'rent', 'electricity', 'water', 'internet', 'staff_salaries', 'cleaning',
    'transportation', 'maintenance', 'marketing', 'coach_rewards', 'consumables', 'wastage', 'other'
  )),
  description TEXT NOT NULL,
  amount_paise BIGINT NOT NULL CHECK (amount_paise > 0),
  is_recurring BOOLEAN NOT NULL DEFAULT false,
  incurred_on DATE NOT NULL DEFAULT (now() AT TIME ZONE 'Asia/Kolkata')::date,
  invoice_photo_path TEXT,
  dedup_key TEXT,
  recorded_by UUID NOT NULL REFERENCES public.profiles(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (club_id, dedup_key) -- Prevents duplicate recurring/manual expense recognition!
);

CREATE TABLE IF NOT EXISTS public.financial_ledger (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  club_id UUID NOT NULL REFERENCES public.clubs(id) ON DELETE CASCADE,
  entry_type TEXT NOT NULL CHECK (entry_type IN (
    'cash_inflow', 'cash_outflow', 'inventory_asset_purchase',
    'earned_club_revenue', 'deferred_advance', 'earned_retail_revenue',
    'serving_cogs', 'retail_cogs', 'operating_expense', 'reward_expense', 'inventory_loss'
  )),
  amount_paise BIGINT NOT NULL,
  reference_type TEXT NOT NULL,
  reference_id TEXT NOT NULL,
  entry_date DATE NOT NULL DEFAULT (now() AT TIME ZONE 'Asia/Kolkata')::date,
  notes TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ============================================================
-- V2.12: Private Supporting Record Attachments (No Handwriting OCR)
-- ============================================================
CREATE TABLE IF NOT EXISTS public.record_attachments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  club_id UUID NOT NULL REFERENCES public.clubs(id) ON DELETE CASCADE,
  owner_user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
  record_type TEXT NOT NULL CHECK (record_type IN ('body_report_slip', 'handwritten_note', 'expense_invoice', 'reward_receipt')),
  record_id UUID NOT NULL,
  storage_path TEXT NOT NULL,
  content_type TEXT NOT NULL DEFAULT 'image/webp',
  uploaded_by UUID NOT NULL REFERENCES public.profiles(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Atomic retail sale RPC: deducts exact batch once & preserves batch cost + inventory asset accounting!
CREATE OR REPLACE FUNCTION public.record_retail_sale_atomic(
  p_club_id UUID,
  p_customer_id UUID,
  p_product_id UUID,
  p_batch_id UUID,
  p_quantity INTEGER,
  p_selling_price_paise BIGINT,
  p_discount_paise BIGINT,
  p_payment_method TEXT,
  p_amount_paid_paise BIGINT
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_actor UUID := auth.uid();
  v_batch public.product_batches%ROWTYPE;
  v_coach_id UUID;
  v_gross BIGINT;
  v_net BIGINT;
  v_cost BIGINT;
  v_profit BIGINT;
  v_out BIGINT;
  v_sale_id UUID;
  v_pay_status TEXT;
BEGIN
  IF NOT public.has_club_role(p_club_id, ARRAY['club_admin']) THEN
    RAISE EXCEPTION 'Club Admin role required';
  END IF;
  IF p_quantity <= 0 OR p_selling_price_paise < 0 OR p_discount_paise < 0 OR p_amount_paid_paise < 0 THEN
    RAISE EXCEPTION 'Invalid sale amounts';
  END IF;

  SELECT * INTO v_batch FROM public.product_batches
  WHERE id = p_batch_id AND club_id = p_club_id AND product_id = p_product_id
  FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Product batch not found in this club'; END IF;
  IF v_batch.quantity_on_hand < p_quantity THEN
    RAISE EXCEPTION 'Insufficient batch stock (% remaining, % requested)', v_batch.quantity_on_hand, p_quantity;
  END IF;

  IF p_customer_id IS NOT NULL THEN
    SELECT original_referring_coach_id INTO v_coach_id FROM public.customers WHERE id = p_customer_id AND club_id = p_club_id;
  END IF;

  v_gross := p_quantity * p_selling_price_paise;
  v_net := GREATEST(0, v_gross - p_discount_paise);
  v_cost := p_quantity * v_batch.unit_cost_paise;
  v_profit := v_net - v_cost;
  v_out := GREATEST(0, v_net - p_amount_paid_paise);
  v_pay_status := CASE WHEN v_out = 0 THEN 'fully_paid' WHEN p_amount_paid_paise = 0 THEN 'unpaid' ELSE 'partially_paid' END;

  UPDATE public.product_batches SET quantity_on_hand = quantity_on_hand - p_quantity WHERE id = p_batch_id;

  INSERT INTO public.retail_sales (
    club_id, customer_id, original_coach_id, gross_amount_paise, discount_paise, net_amount_paise,
    total_cost_paise, gross_profit_paise, payment_method, payment_status, amount_paid_paise, outstanding_paise, created_by
  ) VALUES (
    p_club_id, p_customer_id, v_coach_id, v_gross, p_discount_paise, v_net,
    v_cost, v_profit, p_payment_method, v_pay_status, p_amount_paid_paise, v_out, v_actor
  ) RETURNING id INTO v_sale_id;

  INSERT INTO public.retail_sale_items (
    club_id, retail_sale_id, product_id, batch_id, quantity, unit_cost_paise,
    selling_price_paise, discount_paise, line_total_paise, gross_profit_paise
  ) VALUES (
    p_club_id, v_sale_id, p_product_id, p_batch_id, p_quantity, v_batch.unit_cost_paise,
    p_selling_price_paise, p_discount_paise, v_net, v_profit
  );

  INSERT INTO public.inventory_transactions (club_id, product_id, batch_id, tx_type, quantity_delta, reason, actor_user_id)
  VALUES (p_club_id, p_product_id, p_batch_id, 'deduction', -p_quantity, 'Retail sale ' || v_sale_id::text, v_actor);

  INSERT INTO public.financial_ledger (club_id, entry_type, amount_paise, reference_type, reference_id, notes) VALUES
    (p_club_id, 'earned_retail_revenue', v_net, 'retail_sale', v_sale_id::text, 'Retail product revenue'),
    (p_club_id, 'retail_cogs', v_cost, 'retail_sale', v_sale_id::text, 'Actual batch cost of goods sold');

  IF p_amount_paid_paise > 0 THEN
    INSERT INTO public.financial_ledger (club_id, entry_type, amount_paise, reference_type, reference_id, notes)
    VALUES (p_club_id, 'cash_inflow', p_amount_paid_paise, 'retail_sale', v_sale_id::text, 'Retail cash/UPI inflow');
  END IF;

  RETURN v_sale_id;
END;
$$;

-- Enable RLS on ALL new V2.8–V2.12 tables
ALTER TABLE public.product_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.recipe_versions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.recipe_version_ingredients ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.serving_consumption ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.retail_sales ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.retail_sale_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.business_expenses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.financial_ledger ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.record_attachments ENABLE ROW LEVEL SECURITY;

CREATE POLICY product_categories_read ON public.product_categories FOR SELECT TO authenticated USING (public.is_club_member(club_id));
CREATE POLICY product_categories_admin ON public.product_categories FOR ALL TO authenticated
  USING (public.has_club_role(club_id, ARRAY['club_admin'])) WITH CHECK (public.has_club_role(club_id, ARRAY['club_admin']));
CREATE POLICY recipe_versions_admin ON public.recipe_versions FOR ALL TO authenticated
  USING (public.has_club_role(club_id, ARRAY['club_admin'])) WITH CHECK (public.has_club_role(club_id, ARRAY['club_admin']));
CREATE POLICY recipe_version_ingredients_admin ON public.recipe_version_ingredients FOR ALL TO authenticated
  USING (public.has_club_role(club_id, ARRAY['club_admin'])) WITH CHECK (public.has_club_role(club_id, ARRAY['club_admin']));
CREATE POLICY serving_consumption_admin ON public.serving_consumption FOR ALL TO authenticated
  USING (public.has_club_role(club_id, ARRAY['club_admin'])) WITH CHECK (public.has_club_role(club_id, ARRAY['club_admin']));
CREATE POLICY retail_sales_admin ON public.retail_sales FOR ALL TO authenticated
  USING (public.has_club_role(club_id, ARRAY['club_admin'])) WITH CHECK (public.has_club_role(club_id, ARRAY['club_admin']));
CREATE POLICY retail_sale_items_admin ON public.retail_sale_items FOR ALL TO authenticated
  USING (public.has_club_role(club_id, ARRAY['club_admin'])) WITH CHECK (public.has_club_role(club_id, ARRAY['club_admin']));
CREATE POLICY business_expenses_admin ON public.business_expenses FOR ALL TO authenticated
  USING (public.has_club_role(club_id, ARRAY['club_admin'])) WITH CHECK (public.has_club_role(club_id, ARRAY['club_admin']));
CREATE POLICY financial_ledger_admin ON public.financial_ledger FOR ALL TO authenticated
  USING (public.has_club_role(club_id, ARRAY['club_admin'])) WITH CHECK (public.has_club_role(club_id, ARRAY['club_admin']));
CREATE POLICY record_attachments_scoped ON public.record_attachments FOR SELECT TO authenticated
  USING (
    public.has_club_role(club_id, ARRAY['club_admin'])
    OR (owner_user_id = auth.uid() AND public.is_club_member(club_id))
    OR (record_type IN ('body_report_slip', 'handwritten_note') AND owner_user_id IS NOT NULL AND public.has_active_consent(club_id, owner_user_id, 'coach_health_access') AND public.has_club_role(club_id, ARRAY['coach']))
  );
CREATE POLICY record_attachments_insert ON public.record_attachments FOR INSERT TO authenticated
  WITH CHECK (uploaded_by = auth.uid() AND public.has_club_role(club_id, ARRAY['club_admin', 'coach']));

GRANT EXECUTE ON FUNCTION public.record_retail_sale_atomic(UUID, UUID, UUID, UUID, INTEGER, BIGINT, BIGINT, TEXT, BIGINT) TO authenticated;
