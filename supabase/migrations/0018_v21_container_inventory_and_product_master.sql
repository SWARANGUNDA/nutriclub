-- SVH 360 / NutriClub — V2.1 Container-Completion Inventory, Product Master & Purchase Invoices
-- Supersedes scoop/gram/ingredient deductions in active workflows while preserving historical tables/rows.
-- Physical product inventory changes ONLY via explicit movements (PURCHASE, CONTAINER_COMPLETED, RETAIL_SALE,
-- COMPLIMENTARY, DAMAGED, EXPIRED, MISSING, SUPPLIER_RETURN, CUSTOMER_RETURN, STOCK_ADJUSTMENT, REVERSAL).

-- 1. Disable legacy recipe-based automatic deduction in active SmartServe serving workflow (safe no-op)
CREATE OR REPLACE FUNCTION public.deduct_order_inventory_fefo(
  p_club_id UUID,
  p_order_id UUID
)
RETURNS INTEGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- V2.1 Authoritative Rule: Customer serving balances and physical container inventory are independent.
  -- Serving a shake/Afresh deducts ONLY membership servings — NEVER physical container inventory.
  RETURN 0;
END;
$$;

-- 2. Central Product Master Database (SKU stored strictly as TEXT to preserve leading zeros & letters)
CREATE TABLE IF NOT EXISTS public.product_master (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  sku TEXT NOT NULL UNIQUE,
  product_name TEXT NOT NULL,
  brand TEXT NOT NULL DEFAULT 'Nutrition Club Reference',
  category TEXT NOT NULL,
  subcategory TEXT NOT NULL DEFAULT '',
  variant TEXT NOT NULL DEFAULT '',
  flavour TEXT NOT NULL DEFAULT '',
  pack_size TEXT NOT NULL,
  measurement_unit TEXT NOT NULL DEFAULT 'g',
  image_url TEXT,
  description TEXT NOT NULL DEFAULT '',
  ingredients_text TEXT NOT NULL DEFAULT '',
  nutrition_json JSONB,
  preparation_instructions TEXT NOT NULL DEFAULT '',
  usage_instructions TEXT NOT NULL DEFAULT '',
  precautions_text TEXT NOT NULL DEFAULT '',
  allergens_text TEXT NOT NULL DEFAULT '',
  faq_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  source_document TEXT NOT NULL DEFAULT 'pending_pdf_import',
  source_page_number INTEGER,
  last_verified_on DATE,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Seed ALL 27 verified official SKU references (zero invented prices/ingredients!)
INSERT INTO public.product_master (sku, product_name, category, flavour, pack_size, measurement_unit, source_document) VALUES
  ('1239', 'Formula 1 Nutritional Shake Mix', 'Formula 1', 'Strawberry', '500', 'g', 'owner_verified_sku_list_pdf_pending'),
  ('1247', 'Formula 1 Nutritional Shake Mix', 'Formula 1', 'Vanilla', '500', 'g', 'owner_verified_sku_list_pdf_pending'),
  ('082K', 'Formula 1 Nutritional Shake Mix', 'Formula 1', 'Banana Caramel', '500', 'g', 'owner_verified_sku_list_pdf_pending'),
  ('1248', 'Formula 1 Nutritional Shake Mix', 'Formula 1', 'Dutch Chocolate', '500', 'g', 'owner_verified_sku_list_pdf_pending'),
  ('4114', 'Formula 1 Nutritional Shake Mix', 'Formula 1', 'Kulfi', '500', 'g', 'owner_verified_sku_list_pdf_pending'),
  ('1249', 'Formula 1 Nutritional Shake Mix', 'Formula 1', 'Mango', '500', 'g', 'owner_verified_sku_list_pdf_pending'),
  ('1269', 'Formula 1 Nutritional Shake Mix', 'Formula 1', 'Orange Cream', '500', 'g', 'owner_verified_sku_list_pdf_pending'),
  ('287K', 'Formula 1 Nutritional Shake Mix', 'Formula 1', 'Paan', '500', 'g', 'owner_verified_sku_list_pdf_pending'),
  ('154K', 'Formula 1 Nutritional Shake Mix', 'Formula 1', 'Rose Kheer', '500', 'g', 'owner_verified_sku_list_pdf_pending'),
  ('406K', 'Formula 1 Nutritional Shake Mix', 'Formula 1', 'Mango', '750', 'g', 'owner_verified_sku_list_pdf_pending'),
  ('407K', 'Formula 1 Nutritional Shake Mix', 'Formula 1', 'Vanilla', '750', 'g', 'owner_verified_sku_list_pdf_pending'),
  ('408K', 'Formula 1 Nutritional Shake Mix', 'Formula 1', 'Rose Kheer', '750', 'g', 'owner_verified_sku_list_pdf_pending'),
  ('409K', 'Formula 1 Nutritional Shake Mix', 'Formula 1', 'Kulfi', '750', 'g', 'owner_verified_sku_list_pdf_pending'),
  ('230K', 'Afresh Energy Drink Mix', 'Afresh', 'Kashmiri Kahwa', '50', 'g', 'owner_verified_sku_list_pdf_pending'),
  ('1295', 'Afresh Energy Drink Mix', 'Afresh', 'Lemon', '50', 'g', 'owner_verified_sku_list_pdf_pending'),
  ('1291', 'Afresh Energy Drink Mix', 'Afresh', 'Ginger', '50', 'g', 'owner_verified_sku_list_pdf_pending'),
  ('080K', 'Afresh Energy Drink Mix', 'Afresh', 'Tulsi', '50', 'g', 'owner_verified_sku_list_pdf_pending'),
  ('1294', 'Afresh Energy Drink Mix', 'Afresh', 'Elaichi', '50', 'g', 'owner_verified_sku_list_pdf_pending'),
  ('1238', 'Afresh Energy Drink Mix', 'Afresh', 'Cinnamon', '50', 'g', 'owner_verified_sku_list_pdf_pending'),
  ('1296', 'Afresh Energy Drink Mix', 'Afresh', 'Peach', '50', 'g', 'owner_verified_sku_list_pdf_pending'),
  ('1233', 'Personalized Protein Powder', 'Personalized Protein Powder', '', '200', 'g', 'owner_verified_sku_list_pdf_pending'),
  ('1569', 'Personalized Protein Powder', 'Personalized Protein Powder', '', '400', 'g', 'owner_verified_sku_list_pdf_pending'),
  ('183K', 'ShakeMate', 'ShakeMate', '', '500', 'g', 'owner_verified_sku_list_pdf_pending'),
  ('275K', 'Vritilife Facial Cleanser', 'Skin care', '', '100', 'ml', 'owner_verified_sku_list_pdf_pending'),
  ('315K', 'Vritilife Facial Toner', 'Skin care', '', '100', 'ml', 'owner_verified_sku_list_pdf_pending'),
  ('276K', 'Vritilife Facial Serum', 'Skin care', '', '30', 'ml', 'owner_verified_sku_list_pdf_pending'),
  ('277K', 'Vritilife Moisturizer', 'Skin care', '', '100', 'ml', 'owner_verified_sku_list_pdf_pending')
ON CONFLICT (sku) DO NOTHING;

-- 3. Multi-Item Purchase Invoices & Line Items
CREATE TABLE IF NOT EXISTS public.purchase_invoices (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  club_id UUID NOT NULL REFERENCES public.clubs(id) ON DELETE CASCADE,
  branch_id UUID REFERENCES public.club_branches(id) ON DELETE SET NULL,
  supplier_id UUID REFERENCES public.suppliers(id) ON DELETE SET NULL,
  supplier_name TEXT NOT NULL DEFAULT '',
  invoice_number TEXT NOT NULL,
  purchase_date DATE NOT NULL DEFAULT (now() AT TIME ZONE 'Asia/Kolkata')::date,
  total_investment_paise BIGINT NOT NULL DEFAULT 0 CHECK (total_investment_paise >= 0),
  additional_charges_paise BIGINT NOT NULL DEFAULT 0 CHECK (additional_charges_paise >= 0),
  amount_paid_paise BIGINT NOT NULL DEFAULT 0 CHECK (amount_paid_paise >= 0),
  supplier_due_paise BIGINT NOT NULL DEFAULT 0 CHECK (supplier_due_paise >= 0),
  payment_method TEXT NOT NULL DEFAULT 'upi' CHECK (payment_method IN ('cash', 'upi', 'bank_transfer', 'credit', 'other')),
  payment_status TEXT NOT NULL DEFAULT 'paid' CHECK (payment_status IN ('paid', 'partially_paid', 'pending')),
  invoice_photo_path TEXT,
  notes TEXT NOT NULL DEFAULT '',
  recorded_by UUID NOT NULL REFERENCES public.profiles(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (club_id, invoice_number),
  UNIQUE (club_id, id)
);

CREATE TABLE IF NOT EXISTS public.purchase_invoice_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  club_id UUID NOT NULL REFERENCES public.clubs(id) ON DELETE CASCADE,
  invoice_id UUID NOT NULL,
  product_master_id UUID REFERENCES public.product_master(id) ON DELETE RESTRICT,
  sku TEXT NOT NULL,
  product_name TEXT NOT NULL,
  flavour TEXT NOT NULL DEFAULT '',
  pack_size TEXT NOT NULL DEFAULT '',
  batch_number TEXT NOT NULL,
  expiry_date DATE,
  quantity_purchased INTEGER NOT NULL CHECK (quantity_purchased > 0),
  mrp_per_unit_paise BIGINT NOT NULL DEFAULT 0 CHECK (mrp_per_unit_paise >= 0),
  actual_unit_cost_paise BIGINT NOT NULL CHECK (actual_unit_cost_paise >= 0),
  discount_pct NUMERIC(5,2) NOT NULL DEFAULT 0 CHECK (discount_pct BETWEEN 0 AND 100),
  additional_discount_paise BIGINT NOT NULL DEFAULT 0 CHECK (additional_discount_paise >= 0),
  line_total_paise BIGINT NOT NULL CHECK (line_total_paise >= 0),
  FOREIGN KEY (club_id, invoice_id) REFERENCES public.purchase_invoices(club_id, id) ON DELETE CASCADE
);

-- 4. Authoritative Immutable Container Inventory Movements Ledger
CREATE TABLE IF NOT EXISTS public.v21_inventory_batches (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  club_id UUID NOT NULL REFERENCES public.clubs(id) ON DELETE CASCADE,
  branch_id UUID REFERENCES public.club_branches(id) ON DELETE SET NULL,
  sku TEXT NOT NULL,
  product_name TEXT NOT NULL,
  category TEXT NOT NULL DEFAULT 'Other Products',
  flavour TEXT NOT NULL DEFAULT '',
  pack_size TEXT NOT NULL DEFAULT '',
  batch_number TEXT NOT NULL,
  expiry_date DATE,
  unit_cost_paise BIGINT NOT NULL CHECK (unit_cost_paise >= 0),
  quantity_purchased INTEGER NOT NULL DEFAULT 0 CHECK (quantity_purchased >= 0),
  quantity_remaining INTEGER NOT NULL DEFAULT 0 CHECK (quantity_remaining >= 0),
  purchased_on DATE NOT NULL DEFAULT (now() AT TIME ZONE 'Asia/Kolkata')::date,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.inventory_movements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  club_id UUID NOT NULL REFERENCES public.clubs(id) ON DELETE CASCADE,
  branch_id UUID REFERENCES public.club_branches(id) ON DELETE SET NULL,
  batch_id UUID NOT NULL REFERENCES public.v21_inventory_batches(id) ON DELETE RESTRICT,
  sku TEXT NOT NULL,
  product_name TEXT NOT NULL,
  flavour TEXT NOT NULL DEFAULT '',
  pack_size TEXT NOT NULL DEFAULT '',
  movement_type TEXT NOT NULL CHECK (movement_type IN (
    'OPENING_STOCK', 'PURCHASE', 'CONTAINER_COMPLETED', 'RETAIL_SALE', 'COMPLIMENTARY',
    'DAMAGED', 'EXPIRED', 'MISSING', 'SUPPLIER_RETURN', 'CUSTOMER_RETURN', 'STOCK_ADJUSTMENT', 'REVERSAL'
  )),
  quantity_delta INTEGER NOT NULL,
  unit_cost_paise BIGINT NOT NULL CHECK (unit_cost_paise >= 0),
  total_cost_paise BIGINT NOT NULL CHECK (total_cost_paise >= 0),
  retail_revenue_paise BIGINT NOT NULL DEFAULT 0 CHECK (retail_revenue_paise >= 0),
  reason TEXT NOT NULL DEFAULT '',
  idempotency_key TEXT,
  reverses_movement_id UUID REFERENCES public.inventory_movements(id) ON DELETE RESTRICT,
  recorded_by UUID NOT NULL REFERENCES public.profiles(id),
  occurred_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (club_id, idempotency_key)
);

CREATE TABLE IF NOT EXISTS public.container_completions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  club_id UUID NOT NULL REFERENCES public.clubs(id) ON DELETE CASCADE,
  movement_id UUID NOT NULL UNIQUE REFERENCES public.inventory_movements(id) ON DELETE RESTRICT,
  batch_id UUID NOT NULL REFERENCES public.v21_inventory_batches(id) ON DELETE RESTRICT,
  sku TEXT NOT NULL,
  product_name TEXT NOT NULL,
  flavour TEXT NOT NULL DEFAULT '',
  pack_size TEXT NOT NULL DEFAULT '',
  quantity_completed INTEGER NOT NULL CHECK (quantity_completed > 0),
  unit_cost_paise BIGINT NOT NULL CHECK (unit_cost_paise >= 0),
  total_completion_cost_paise BIGINT NOT NULL CHECK (total_completion_cost_paise >= 0),
  note TEXT NOT NULL DEFAULT '',
  reversed_at TIMESTAMPTZ,
  recorded_by UUID NOT NULL REFERENCES public.profiles(id),
  completed_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.monthly_inventory_summaries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  club_id UUID NOT NULL REFERENCES public.clubs(id) ON DELETE CASCADE,
  period_month TEXT NOT NULL, -- YYYY-MM in Asia/Kolkata
  opening_containers INTEGER NOT NULL DEFAULT 0,
  opening_value_paise BIGINT NOT NULL DEFAULT 0,
  purchased_containers INTEGER NOT NULL DEFAULT 0,
  purchased_value_paise BIGINT NOT NULL DEFAULT 0,
  completed_containers INTEGER NOT NULL DEFAULT 0,
  completed_cost_paise BIGINT NOT NULL DEFAULT 0,
  retail_sold_containers INTEGER NOT NULL DEFAULT 0,
  retail_cost_paise BIGINT NOT NULL DEFAULT 0,
  loss_containers INTEGER NOT NULL DEFAULT 0,
  loss_value_paise BIGINT NOT NULL DEFAULT 0,
  closing_containers INTEGER NOT NULL DEFAULT 0,
  closing_value_paise BIGINT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (club_id, period_month)
);

CREATE TABLE IF NOT EXISTS public.inventory_alerts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  club_id UUID NOT NULL REFERENCES public.clubs(id) ON DELETE CASCADE,
  alert_type TEXT NOT NULL CHECK (alert_type IN (
    'low_stock', 'out_of_stock', 'expiring_soon', 'expired', 'high_completion',
    'missing', 'negative_attempt', 'duplicate_attempt', 'cost_increase', 'slow_moving'
  )),
  sku TEXT,
  message TEXT NOT NULL,
  severity TEXT NOT NULL DEFAULT 'warning' CHECK (severity IN ('info', 'warning', 'critical')),
  resolved BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 5. Atomic Container Completion RPC (row-locked, idempotent, zero negative stock!)
CREATE OR REPLACE FUNCTION public.mark_container_completed_atomic(
  p_club_id UUID,
  p_batch_id UUID,
  p_quantity INTEGER DEFAULT 1,
  p_idempotency_key TEXT DEFAULT NULL,
  p_note TEXT DEFAULT ''
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_actor UUID := auth.uid();
  v_existing UUID;
  v_batch public.v21_inventory_batches%ROWTYPE;
  v_mov_id UUID;
  v_total BIGINT;
BEGIN
  IF NOT public.has_club_role(p_club_id, ARRAY['club_admin', 'coach']) THEN
    RAISE EXCEPTION 'Authorised club staff role required';
  END IF;
  IF p_quantity <= 0 THEN RAISE EXCEPTION 'Quantity must be positive'; END IF;

  IF p_idempotency_key IS NOT NULL AND p_idempotency_key <> '' THEN
    SELECT id INTO v_existing FROM public.inventory_movements
    WHERE club_id = p_club_id AND idempotency_key = p_idempotency_key;
    IF FOUND THEN RETURN v_existing; END IF;
  END IF;

  SELECT * INTO v_batch FROM public.v21_inventory_batches
  WHERE id = p_batch_id AND club_id = p_club_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Inventory batch not found in this club'; END IF;
  IF v_batch.quantity_remaining < p_quantity THEN
    INSERT INTO public.inventory_alerts (club_id, alert_type, sku, message, severity)
    VALUES (p_club_id, 'negative_attempt', v_batch.sku, 'Blocked completion exceeding remaining containers', 'warning');
    RAISE EXCEPTION 'Insufficient container stock (% remaining, % requested)', v_batch.quantity_remaining, p_quantity;
  END IF;

  v_total := p_quantity * v_batch.unit_cost_paise;
  UPDATE public.v21_inventory_batches SET quantity_remaining = quantity_remaining - p_quantity WHERE id = p_batch_id;

  INSERT INTO public.inventory_movements (
    club_id, branch_id, batch_id, sku, product_name, flavour, pack_size,
    movement_type, quantity_delta, unit_cost_paise, total_cost_paise, reason, idempotency_key, recorded_by
  ) VALUES (
    p_club_id, v_batch.branch_id, p_batch_id, v_batch.sku, v_batch.product_name, v_batch.flavour, v_batch.pack_size,
    'CONTAINER_COMPLETED', -p_quantity, v_batch.unit_cost_paise, v_total, COALESCE(NULLIF(BTRIM(p_note), ''), 'Container marked empty'), p_idempotency_key, v_actor
  ) RETURNING id INTO v_mov_id;

  INSERT INTO public.container_completions (
    club_id, movement_id, batch_id, sku, product_name, flavour, pack_size,
    quantity_completed, unit_cost_paise, total_completion_cost_paise, note, recorded_by
  ) VALUES (
    p_club_id, v_mov_id, p_batch_id, v_batch.sku, v_batch.product_name, v_batch.flavour, v_batch.pack_size,
    p_quantity, v_batch.unit_cost_paise, v_total, COALESCE(p_note, ''), v_actor
  );

  RETURN v_mov_id;
END;
$$;

-- 6. Atomic Undo / Reversal RPC (restores stock + records permanent REVERSAL movement)
CREATE OR REPLACE FUNCTION public.reverse_inventory_movement_atomic(
  p_club_id UUID,
  p_movement_id UUID,
  p_reason TEXT DEFAULT 'Accidental entry undone'
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_actor UUID := auth.uid();
  v_orig public.inventory_movements%ROWTYPE;
  v_rev_id UUID;
BEGIN
  IF NOT public.has_club_role(p_club_id, ARRAY['club_admin']) THEN
    RAISE EXCEPTION 'Club Admin role required to reverse inventory movements';
  END IF;
  SELECT * INTO v_orig FROM public.inventory_movements WHERE id = p_movement_id AND club_id = p_club_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Original movement not found'; END IF;
  IF EXISTS (SELECT 1 FROM public.inventory_movements WHERE reverses_movement_id = p_movement_id) THEN
    RAISE EXCEPTION 'Movement has already been reversed';
  END IF;

  UPDATE public.v21_inventory_batches
  SET quantity_remaining = quantity_remaining - v_orig.quantity_delta
  WHERE id = v_orig.batch_id AND (quantity_remaining - v_orig.quantity_delta) >= 0;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Cannot reverse movement because remaining stock would become negative';
  END IF;

  INSERT INTO public.inventory_movements (
    club_id, branch_id, batch_id, sku, product_name, flavour, pack_size,
    movement_type, quantity_delta, unit_cost_paise, total_cost_paise, reason, reverses_movement_id, recorded_by
  ) VALUES (
    p_club_id, v_orig.branch_id, v_orig.batch_id, v_orig.sku, v_orig.product_name, v_orig.flavour, v_orig.pack_size,
    'REVERSAL', -v_orig.quantity_delta, v_orig.unit_cost_paise, v_orig.total_cost_paise, p_reason, p_movement_id, v_actor
  ) RETURNING id INTO v_rev_id;

  UPDATE public.container_completions SET reversed_at = now() WHERE movement_id = p_movement_id;
  RETURN v_rev_id;
END;
$$;

-- 7. Strict RLS (zero purchase cost / profit leakage to customers or unauthorized coaches!)
ALTER TABLE public.product_master ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.purchase_invoices ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.purchase_invoice_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.v21_inventory_batches ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.inventory_movements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.container_completions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.monthly_inventory_summaries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.inventory_alerts ENABLE ROW LEVEL SECURITY;

CREATE POLICY product_master_read ON public.product_master FOR SELECT TO authenticated USING (true);
CREATE POLICY product_master_super ON public.product_master FOR ALL TO authenticated
  USING (public.is_super_admin()) WITH CHECK (public.is_super_admin());

CREATE POLICY purchase_invoices_admin ON public.purchase_invoices FOR ALL TO authenticated
  USING (public.has_club_role(club_id, ARRAY['club_admin'])) WITH CHECK (public.has_club_role(club_id, ARRAY['club_admin']));
CREATE POLICY purchase_invoice_items_admin ON public.purchase_invoice_items FOR ALL TO authenticated
  USING (public.has_club_role(club_id, ARRAY['club_admin'])) WITH CHECK (public.has_club_role(club_id, ARRAY['club_admin']));
CREATE POLICY v21_batches_admin ON public.v21_inventory_batches FOR ALL TO authenticated
  USING (public.has_club_role(club_id, ARRAY['club_admin'])) WITH CHECK (public.has_club_role(club_id, ARRAY['club_admin']));
CREATE POLICY inventory_movements_admin ON public.inventory_movements FOR ALL TO authenticated
  USING (public.has_club_role(club_id, ARRAY['club_admin'])) WITH CHECK (public.has_club_role(club_id, ARRAY['club_admin']));
CREATE POLICY container_completions_admin ON public.container_completions FOR ALL TO authenticated
  USING (public.has_club_role(club_id, ARRAY['club_admin'])) WITH CHECK (public.has_club_role(club_id, ARRAY['club_admin']));
CREATE POLICY monthly_inv_summaries_admin ON public.monthly_inventory_summaries FOR ALL TO authenticated
  USING (public.has_club_role(club_id, ARRAY['club_admin'])) WITH CHECK (public.has_club_role(club_id, ARRAY['club_admin']));
CREATE POLICY inventory_alerts_admin ON public.inventory_alerts FOR ALL TO authenticated
  USING (public.has_club_role(club_id, ARRAY['club_admin'])) WITH CHECK (public.has_club_role(club_id, ARRAY['club_admin']));

GRANT EXECUTE ON FUNCTION public.mark_container_completed_atomic(UUID, UUID, INTEGER, TEXT, TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION public.reverse_inventory_movement_atomic(UUID, UUID, TEXT) TO authenticated;
