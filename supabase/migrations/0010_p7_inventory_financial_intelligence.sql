-- SVH 360 V2 — P7 Inventory & Financial Intelligence
-- Configurable recipes, ingredient-level FEFO consumption linked to P5 serving_orders.inventory_deducted,
-- suppliers, purchase orders, wastage logs, physical stock verification, cash register & daily closings.

CREATE TABLE IF NOT EXISTS public.product_recipes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  club_id UUID NOT NULL REFERENCES public.clubs(id) ON DELETE CASCADE,
  beverage_type TEXT NOT NULL CHECK (beverage_type IN ('f1', 'afresh')),
  recipe_name TEXT NOT NULL,
  servings_per_unit INTEGER NOT NULL DEFAULT 20 CHECK (servings_per_unit > 0),
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (club_id, beverage_type, recipe_name),
  UNIQUE (club_id, id)
);

CREATE TABLE IF NOT EXISTS public.recipe_ingredients (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  club_id UUID NOT NULL REFERENCES public.clubs(id) ON DELETE CASCADE,
  recipe_id UUID NOT NULL,
  product_id UUID NOT NULL,
  grams_per_serving NUMERIC(8,2) NOT NULL CHECK (grams_per_serving > 0),
  unit_pack_grams NUMERIC(8,2) NOT NULL DEFAULT 500 CHECK (unit_pack_grams > 0),
  FOREIGN KEY (club_id, recipe_id) REFERENCES public.product_recipes(club_id, id) ON DELETE CASCADE,
  FOREIGN KEY (club_id, product_id) REFERENCES public.products(club_id, id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS public.suppliers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  club_id UUID NOT NULL REFERENCES public.clubs(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  contact_phone TEXT NOT NULL DEFAULT '',
  email TEXT NOT NULL DEFAULT '',
  lead_time_days INTEGER NOT NULL DEFAULT 3 CHECK (lead_time_days >= 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (club_id, id)
);

CREATE TABLE IF NOT EXISTS public.purchase_orders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  club_id UUID NOT NULL REFERENCES public.clubs(id) ON DELETE CASCADE,
  supplier_id UUID NOT NULL,
  po_number TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'ordered', 'received', 'cancelled')),
  total_paise BIGINT NOT NULL DEFAULT 0 CHECK (total_paise >= 0),
  expected_on DATE,
  received_at TIMESTAMPTZ,
  created_by UUID NOT NULL REFERENCES public.profiles(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (club_id, po_number),
  FOREIGN KEY (club_id, supplier_id) REFERENCES public.suppliers(club_id, id) ON DELETE RESTRICT
);

CREATE TABLE IF NOT EXISTS public.wastage_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  club_id UUID NOT NULL REFERENCES public.clubs(id) ON DELETE CASCADE,
  product_id UUID NOT NULL,
  batch_id UUID REFERENCES public.product_batches(id) ON DELETE SET NULL,
  quantity INTEGER NOT NULL CHECK (quantity > 0),
  reason TEXT NOT NULL,
  cost_paise BIGINT NOT NULL DEFAULT 0 CHECK (cost_paise >= 0),
  logged_by UUID NOT NULL REFERENCES public.profiles(id),
  logged_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  FOREIGN KEY (club_id, product_id) REFERENCES public.products(club_id, id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS public.stock_audits (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  club_id UUID NOT NULL REFERENCES public.clubs(id) ON DELETE CASCADE,
  batch_id UUID NOT NULL REFERENCES public.product_batches(id) ON DELETE CASCADE,
  system_qty INTEGER NOT NULL,
  physical_qty INTEGER NOT NULL CHECK (physical_qty >= 0),
  discrepancy INTEGER NOT NULL,
  notes TEXT NOT NULL DEFAULT '',
  audited_by UUID NOT NULL REFERENCES public.profiles(id),
  audited_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.cash_registers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  club_id UUID NOT NULL REFERENCES public.clubs(id) ON DELETE CASCADE,
  business_date DATE NOT NULL,
  opening_cash_paise BIGINT NOT NULL DEFAULT 0 CHECK (opening_cash_paise >= 0),
  cash_sales_paise BIGINT NOT NULL DEFAULT 0 CHECK (cash_sales_paise >= 0),
  upi_sales_paise BIGINT NOT NULL DEFAULT 0 CHECK (upi_sales_paise >= 0),
  expenses_paise BIGINT NOT NULL DEFAULT 0 CHECK (expenses_paise >= 0),
  closing_cash_paise BIGINT,
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'closed')),
  closed_by UUID REFERENCES public.profiles(id),
  closed_at TIMESTAMPTZ,
  UNIQUE (club_id, business_date)
);

-- Enable RLS (strictly Club Admin for confidential financials & inventory ops)
ALTER TABLE public.product_recipes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.recipe_ingredients ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.suppliers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.purchase_orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.wastage_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.stock_audits ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cash_registers ENABLE ROW LEVEL SECURITY;

CREATE POLICY product_recipes_admin ON public.product_recipes FOR ALL TO authenticated
  USING (public.has_club_role(club_id, ARRAY['club_admin'])) WITH CHECK (public.has_club_role(club_id, ARRAY['club_admin']));
CREATE POLICY recipe_ingredients_admin ON public.recipe_ingredients FOR ALL TO authenticated
  USING (public.has_club_role(club_id, ARRAY['club_admin'])) WITH CHECK (public.has_club_role(club_id, ARRAY['club_admin']));
CREATE POLICY suppliers_admin ON public.suppliers FOR ALL TO authenticated
  USING (public.has_club_role(club_id, ARRAY['club_admin'])) WITH CHECK (public.has_club_role(club_id, ARRAY['club_admin']));
CREATE POLICY purchase_orders_admin ON public.purchase_orders FOR ALL TO authenticated
  USING (public.has_club_role(club_id, ARRAY['club_admin'])) WITH CHECK (public.has_club_role(club_id, ARRAY['club_admin']));
CREATE POLICY wastage_logs_admin ON public.wastage_logs FOR ALL TO authenticated
  USING (public.has_club_role(club_id, ARRAY['club_admin'])) WITH CHECK (public.has_club_role(club_id, ARRAY['club_admin']));
CREATE POLICY stock_audits_admin ON public.stock_audits FOR ALL TO authenticated
  USING (public.has_club_role(club_id, ARRAY['club_admin'])) WITH CHECK (public.has_club_role(club_id, ARRAY['club_admin']));
CREATE POLICY cash_registers_admin ON public.cash_registers FOR ALL TO authenticated
  USING (public.has_club_role(club_id, ARRAY['club_admin'])) WITH CHECK (public.has_club_role(club_id, ARRAY['club_admin']));

-- Expiry-first (FEFO) Inventory Deduction coordinated with P5 serving_orders.inventory_deducted = false
CREATE OR REPLACE FUNCTION public.deduct_order_inventory_fefo(
  p_club_id UUID,
  p_order_id UUID
)
RETURNS INTEGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_actor UUID := auth.uid();
  v_order public.serving_orders%ROWTYPE;
  v_ing RECORD;
  v_batch public.product_batches%ROWTYPE;
  v_deduct_units INTEGER;
  v_deductions_count INTEGER := 0;
BEGIN
  IF NOT public.has_club_role(p_club_id, ARRAY['club_admin', 'coach']) THEN
    RAISE EXCEPTION 'Club staff role required';
  END IF;

  SELECT * INTO v_order FROM public.serving_orders WHERE id = p_order_id AND club_id = p_club_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Order not found'; END IF;
  IF v_order.status <> 'SERVED' THEN RAISE EXCEPTION 'Inventory deducts only after SERVED confirmation'; END IF;
  IF v_order.inventory_deducted THEN RETURN 0; END IF; -- Strictly idempotent (zero duplicate deduction!)

  FOR v_ing IN
    SELECT ri.product_id, r.beverage_type,
           CASE WHEN r.beverage_type = 'f1' THEN v_order.f1_servings ELSE v_order.afresh_servings END AS servings
    FROM public.product_recipes r
    JOIN public.recipe_ingredients ri ON ri.recipe_id = r.id
    WHERE r.club_id = p_club_id AND r.is_active = true
      AND ((r.beverage_type = 'f1' AND v_order.f1_servings > 0) OR (r.beverage_type = 'afresh' AND v_order.afresh_servings > 0))
  LOOP
    v_deduct_units := v_ing.servings;
    -- Pick earliest-expiring non-empty batch (FEFO)
    SELECT * INTO v_batch
    FROM public.product_batches
    WHERE club_id = p_club_id AND product_id = v_ing.product_id AND quantity_on_hand >= v_deduct_units
    ORDER BY expiry_date ASC
    LIMIT 1
    FOR UPDATE;

    IF FOUND THEN
      UPDATE public.product_batches SET quantity_on_hand = quantity_on_hand - v_deduct_units WHERE id = v_batch.id;
      INSERT INTO public.inventory_transactions (club_id, product_id, batch_id, tx_type, quantity_delta, reason, actor_user_id)
      VALUES (p_club_id, v_ing.product_id, v_batch.id, 'deduction', -v_deduct_units, 'FEFO recipe deduction for token #' || v_order.token_number, v_actor);
      v_deductions_count := v_deductions_count + 1;
    END IF;
  END LOOP;

  UPDATE public.serving_orders SET inventory_deducted = true WHERE id = p_order_id;
  RETURN v_deductions_count;
END;
$$;

GRANT EXECUTE ON FUNCTION public.deduct_order_inventory_fefo(UUID, UUID) TO authenticated;
