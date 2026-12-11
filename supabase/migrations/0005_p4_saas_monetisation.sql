-- SVH 360 — P4 SaaS Monetisation, Plans, Entitlements, Manual UPI Billing & Usage Metering

CREATE TABLE IF NOT EXISTS public.saas_plans (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  monthly_price_paise BIGINT NOT NULL CHECK (monthly_price_paise >= 0),
  customer_limit INTEGER NOT NULL CHECK (customer_limit > 0),
  storage_limit_mb INTEGER NOT NULL CHECK (storage_limit_mb > 0),
  ai_monthly_limit INTEGER NOT NULL CHECK (ai_monthly_limit >= 0),
  grace_days INTEGER NOT NULL DEFAULT 7 CHECK (grace_days >= 0),
  is_provisional BOOLEAN NOT NULL DEFAULT true,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.plan_entitlements (
  plan_id UUID PRIMARY KEY REFERENCES public.saas_plans(id) ON DELETE CASCADE,
  ai_explanations_enabled BOOLEAN NOT NULL DEFAULT false,
  coach_management_enabled BOOLEAN NOT NULL DEFAULT false,
  community_tools_enabled BOOLEAN NOT NULL DEFAULT false,
  custom_branding_enabled BOOLEAN NOT NULL DEFAULT false,
  business_analytics_enabled BOOLEAN NOT NULL DEFAULT false
);

CREATE TABLE IF NOT EXISTS public.saas_subscriptions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  club_id UUID NOT NULL UNIQUE REFERENCES public.clubs(id) ON DELETE CASCADE,
  plan_id UUID NOT NULL REFERENCES public.saas_plans(id),
  status TEXT NOT NULL DEFAULT 'trial' CHECK (status IN ('trial', 'active', 'grace_period', 'expired', 'suspended')),
  period_start DATE NOT NULL DEFAULT CURRENT_DATE,
  period_end DATE NOT NULL,
  grace_until DATE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.saas_payments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  subscription_id UUID NOT NULL REFERENCES public.saas_subscriptions(id) ON DELETE CASCADE,
  club_id UUID NOT NULL REFERENCES public.clubs(id) ON DELETE CASCADE,
  plan_id UUID NOT NULL REFERENCES public.saas_plans(id),
  amount_paise BIGINT NOT NULL CHECK (amount_paise >= 0),
  method TEXT NOT NULL DEFAULT 'upi_manual' CHECK (method IN ('upi_manual', 'gateway_future')),
  upi_reference TEXT NOT NULL DEFAULT '',
  verification_status TEXT NOT NULL DEFAULT 'pending' CHECK (verification_status IN ('pending', 'verified', 'rejected')),
  verified_by UUID REFERENCES public.profiles(id),
  paid_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.usage_records (
  club_id UUID PRIMARY KEY REFERENCES public.clubs(id) ON DELETE CASCADE,
  customers_count INTEGER NOT NULL DEFAULT 0,
  storage_used_mb NUMERIC(10,2) NOT NULL DEFAULT 0,
  ai_calls_month INTEGER NOT NULL DEFAULT 0,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.platform_announcements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  body TEXT NOT NULL,
  published_by UUID REFERENCES public.profiles(id),
  published_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.saas_plans ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.plan_entitlements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.saas_subscriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.saas_payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.usage_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.platform_announcements ENABLE ROW LEVEL SECURITY;

CREATE POLICY saas_plans_read_all ON public.saas_plans FOR SELECT USING (is_active = true OR public.is_super_admin());
CREATE POLICY saas_plans_manage_super ON public.saas_plans FOR ALL USING (public.is_super_admin()) WITH CHECK (public.is_super_admin());

CREATE POLICY plan_entitlements_read_all ON public.plan_entitlements FOR SELECT USING (true);
CREATE POLICY plan_entitlements_manage_super ON public.plan_entitlements FOR ALL USING (public.is_super_admin()) WITH CHECK (public.is_super_admin());

CREATE POLICY saas_subscriptions_scoped ON public.saas_subscriptions
  FOR SELECT USING (public.is_super_admin() OR public.has_club_role(club_id, ARRAY['club_admin']));
CREATE POLICY saas_subscriptions_manage_super ON public.saas_subscriptions
  FOR ALL USING (public.is_super_admin()) WITH CHECK (public.is_super_admin());

CREATE POLICY saas_payments_scoped ON public.saas_payments
  FOR SELECT USING (public.is_super_admin() OR public.has_club_role(club_id, ARRAY['club_admin']));
CREATE POLICY saas_payments_insert_club_admin ON public.saas_payments
  FOR INSERT WITH CHECK (public.has_club_role(club_id, ARRAY['club_admin']));
CREATE POLICY saas_payments_update_super ON public.saas_payments
  FOR UPDATE USING (public.is_super_admin()) WITH CHECK (public.is_super_admin());

CREATE POLICY usage_records_scoped ON public.usage_records
  FOR SELECT USING (public.is_super_admin() OR public.has_club_role(club_id, ARRAY['club_admin']));

CREATE POLICY announcements_read_all ON public.platform_announcements FOR SELECT USING (true);
CREATE POLICY announcements_manage_super ON public.platform_announcements FOR ALL USING (public.is_super_admin()) WITH CHECK (public.is_super_admin());
