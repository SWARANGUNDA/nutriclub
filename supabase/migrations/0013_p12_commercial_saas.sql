-- SVH 360 V2 — P12 Commercial SaaS Expansion
-- White-label club themes, multi-branch management, subscription invoices,
-- feature flags & custom report templates.

CREATE TABLE IF NOT EXISTS public.club_themes (
  club_id UUID PRIMARY KEY REFERENCES public.clubs(id) ON DELETE CASCADE,
  brand_display_name TEXT NOT NULL DEFAULT 'SVH Nutrition Centre',
  primary_hex TEXT NOT NULL DEFAULT '#153F32',
  secondary_hex TEXT NOT NULL DEFAULT '#29966C',
  logo_url TEXT,
  custom_upi_id TEXT,
  report_footer_note TEXT NOT NULL DEFAULT 'Wellness tracking only — not medical advice.',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.club_branches (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  club_id UUID NOT NULL REFERENCES public.clubs(id) ON DELETE CASCADE,
  branch_name TEXT NOT NULL,
  city TEXT NOT NULL,
  address TEXT NOT NULL DEFAULT '',
  active_members_count INTEGER NOT NULL DEFAULT 0 CHECK (active_members_count >= 0),
  inventory_units_count INTEGER NOT NULL DEFAULT 0 CHECK (inventory_units_count >= 0),
  is_primary BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (club_id, branch_name)
);

CREATE TABLE IF NOT EXISTS public.saas_invoices (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  club_id UUID NOT NULL REFERENCES public.clubs(id) ON DELETE CASCADE,
  invoice_number TEXT NOT NULL UNIQUE,
  plan_name TEXT NOT NULL,
  subtotal_paise BIGINT NOT NULL CHECK (subtotal_paise >= 0),
  gst_rate_bps INTEGER NOT NULL DEFAULT 0 CHECK (gst_rate_bps BETWEEN 0 AND 2800),
  gst_paise BIGINT NOT NULL DEFAULT 0 CHECK (gst_paise >= 0),
  total_paise BIGINT NOT NULL CHECK (total_paise >= 0),
  status TEXT NOT NULL DEFAULT 'issued' CHECK (status IN ('issued', 'paid', 'overdue', 'void')),
  issued_on DATE NOT NULL DEFAULT CURRENT_DATE,
  due_on DATE NOT NULL DEFAULT CURRENT_DATE + 7
);

CREATE TABLE IF NOT EXISTS public.feature_flags (
  flag_key TEXT PRIMARY KEY,
  description TEXT NOT NULL,
  default_enabled BOOLEAN NOT NULL DEFAULT false
);

CREATE TABLE IF NOT EXISTS public.club_feature_flags (
  club_id UUID NOT NULL REFERENCES public.clubs(id) ON DELETE CASCADE,
  flag_key TEXT NOT NULL REFERENCES public.feature_flags(flag_key) ON DELETE CASCADE,
  enabled BOOLEAN NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (club_id, flag_key)
);

CREATE TABLE IF NOT EXISTS public.custom_report_templates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  club_id UUID NOT NULL REFERENCES public.clubs(id) ON DELETE CASCADE,
  template_name TEXT NOT NULL,
  include_bmi BOOLEAN NOT NULL DEFAULT true,
  include_visceral_fat BOOLEAN NOT NULL DEFAULT true,
  include_body_age BOOLEAN NOT NULL DEFAULT true,
  default_language TEXT NOT NULL DEFAULT 'en' CHECK (default_language IN ('en', 'te', 'hi')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (club_id, template_name)
);

ALTER TABLE public.club_themes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.club_branches ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.saas_invoices ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.feature_flags ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.club_feature_flags ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.custom_report_templates ENABLE ROW LEVEL SECURITY;

CREATE POLICY club_themes_read ON public.club_themes FOR SELECT TO authenticated USING (public.is_club_member(club_id) OR public.is_super_admin());
CREATE POLICY club_themes_admin ON public.club_themes FOR ALL TO authenticated
  USING (public.has_club_role(club_id, ARRAY['club_admin'])) WITH CHECK (public.has_club_role(club_id, ARRAY['club_admin']));
CREATE POLICY club_branches_read ON public.club_branches FOR SELECT TO authenticated USING (public.is_club_member(club_id) OR public.is_super_admin());
CREATE POLICY club_branches_admin ON public.club_branches FOR ALL TO authenticated
  USING (public.has_club_role(club_id, ARRAY['club_admin'])) WITH CHECK (public.has_club_role(club_id, ARRAY['club_admin']));
CREATE POLICY saas_invoices_scoped ON public.saas_invoices FOR SELECT TO authenticated
  USING (public.has_club_role(club_id, ARRAY['club_admin']) OR public.is_super_admin());
CREATE POLICY saas_invoices_super ON public.saas_invoices FOR ALL TO authenticated
  USING (public.is_super_admin()) WITH CHECK (public.is_super_admin());
CREATE POLICY feature_flags_read ON public.feature_flags FOR SELECT TO authenticated USING (true);
CREATE POLICY feature_flags_super ON public.feature_flags FOR ALL TO authenticated
  USING (public.is_super_admin()) WITH CHECK (public.is_super_admin());
CREATE POLICY club_feature_flags_read ON public.club_feature_flags FOR SELECT TO authenticated
  USING (public.is_club_member(club_id) OR public.is_super_admin());
CREATE POLICY club_feature_flags_manage ON public.club_feature_flags FOR ALL TO authenticated
  USING (public.is_super_admin() OR public.has_club_role(club_id, ARRAY['club_admin']))
  WITH CHECK (public.is_super_admin() OR public.has_club_role(club_id, ARRAY['club_admin']));
CREATE POLICY custom_report_templates_admin ON public.custom_report_templates FOR ALL TO authenticated
  USING (public.has_club_role(club_id, ARRAY['club_admin'])) WITH CHECK (public.has_club_role(club_id, ARRAY['club_admin']));

INSERT INTO public.feature_flags (flag_key, description, default_enabled) VALUES
  ('smartserve_kiosk', 'Enable self-service QR check-in kiosk mode', true),
  ('wellness_passport_pdf', 'Enable multilingual printable PDF Wellness Passport', true),
  ('food_plate_tfjs', 'Enable local browser TF.js MobileNet food scanner', true),
  ('bluetooth_scale_adapter', 'Enable experimental Web Bluetooth smart-scale adapter UI', false)
ON CONFLICT (flag_key) DO NOTHING;
