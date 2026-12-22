-- SVH 360 V2 — P13 Advanced Integrations
-- Family membership groups, coach-to-customer private direct messaging,
-- Indian food nutrition reference table & honest integration adapter registry.

CREATE TABLE IF NOT EXISTS public.family_groups (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  club_id UUID NOT NULL REFERENCES public.clubs(id) ON DELETE CASCADE,
  group_name TEXT NOT NULL,
  primary_user_id UUID NOT NULL REFERENCES public.profiles(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (club_id, id)
);

CREATE TABLE IF NOT EXISTS public.family_group_members (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  club_id UUID NOT NULL REFERENCES public.clubs(id) ON DELETE CASCADE,
  group_id UUID NOT NULL,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  relation TEXT NOT NULL DEFAULT 'member',
  UNIQUE (group_id, user_id),
  FOREIGN KEY (club_id, group_id) REFERENCES public.family_groups(club_id, id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS public.direct_messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  club_id UUID NOT NULL REFERENCES public.clubs(id) ON DELETE CASCADE,
  sender_user_id UUID NOT NULL REFERENCES public.profiles(id),
  recipient_user_id UUID NOT NULL REFERENCES public.profiles(id),
  body_text TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.indian_food_reference (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  food_name TEXT NOT NULL UNIQUE,
  region TEXT NOT NULL DEFAULT 'Pan-India',
  serving_label TEXT NOT NULL,
  kcal_approx INTEGER NOT NULL CHECK (kcal_approx >= 0),
  protein_g NUMERIC(5,1) NOT NULL CHECK (protein_g >= 0),
  carbs_g NUMERIC(5,1) NOT NULL CHECK (carbs_g >= 0),
  fat_g NUMERIC(5,1) NOT NULL CHECK (fat_g >= 0),
  fibre_g NUMERIC(5,1) NOT NULL DEFAULT 0 CHECK (fibre_g >= 0)
);

CREATE TABLE IF NOT EXISTS public.integration_configs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  club_id UUID NOT NULL REFERENCES public.clubs(id) ON DELETE CASCADE,
  adapter_key TEXT NOT NULL CHECK (adapter_key IN ('bluetooth_scale', 'veda_voice', 'tally_export', 'webhook_api', 'whatsapp_business_api')),
  status TEXT NOT NULL DEFAULT 'external_dependency_pending' CHECK (status IN ('local_ready', 'adapter_ready', 'external_dependency_pending', 'connected')),
  config_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (club_id, adapter_key)
);

ALTER TABLE public.family_groups ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.family_group_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.direct_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.indian_food_reference ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.integration_configs ENABLE ROW LEVEL SECURITY;

CREATE POLICY family_groups_scoped ON public.family_groups FOR ALL TO authenticated
  USING (primary_user_id = auth.uid() OR public.has_club_role(club_id, ARRAY['club_admin']))
  WITH CHECK (primary_user_id = auth.uid() OR public.has_club_role(club_id, ARRAY['club_admin']));
CREATE POLICY family_members_scoped ON public.family_group_members FOR SELECT TO authenticated
  USING (user_id = auth.uid() OR public.has_club_role(club_id, ARRAY['club_admin']));
CREATE POLICY direct_messages_participant ON public.direct_messages FOR SELECT TO authenticated
  USING ((sender_user_id = auth.uid() OR recipient_user_id = auth.uid()) AND public.is_club_member(club_id));
CREATE POLICY direct_messages_send ON public.direct_messages FOR INSERT TO authenticated
  WITH CHECK (sender_user_id = auth.uid() AND public.is_club_member(club_id));
CREATE POLICY indian_food_read ON public.indian_food_reference FOR SELECT TO authenticated USING (true);
CREATE POLICY integration_configs_admin ON public.integration_configs FOR ALL TO authenticated
  USING (public.has_club_role(club_id, ARRAY['club_admin'])) WITH CHECK (public.has_club_role(club_id, ARRAY['club_admin']));

INSERT INTO public.indian_food_reference (food_name, region, serving_label, kcal_approx, protein_g, carbs_g, fat_g, fibre_g) VALUES
  ('Idli (Steamed)', 'South India', '2 medium (120 g)', 140, 4.4, 29.0, 0.6, 1.8),
  ('Moong Dal Pesarattu', 'Telugu States', '1 dosa (110 g)', 175, 7.8, 25.0, 4.6, 4.2),
  ('Ragi Mudde', 'South India', '1 ball (150 g)', 195, 4.1, 41.0, 0.8, 6.2),
  ('Whole Wheat Phulka', 'North India', '2 small (70 g)', 180, 6.0, 35.0, 1.4, 5.4),
  ('Toor Dal Tadka', 'Pan-India', '1 bowl (150 g)', 165, 8.5, 22.0, 4.8, 5.0),
  ('Paneer Bhurji', 'North India', '100 g', 235, 14.5, 4.2, 17.5, 1.0),
  ('Sprouted Moong Chaat', 'Pan-India', '1 bowl (120 g)', 120, 8.2, 19.0, 0.8, 5.8),
  ('Boiled Eggs', 'Pan-India', '2 eggs (100 g)', 155, 12.6, 1.1, 10.6, 0.0),
  ('Curd (Plain Home-Set)', 'Pan-India', '1 bowl (150 g)', 95, 5.0, 6.8, 5.2, 0.0),
  ('Sambar (Mixed Veg)', 'South India', '1 bowl (180 g)', 110, 4.5, 15.5, 2.8, 3.6)
ON CONFLICT (food_name) DO NOTHING;
