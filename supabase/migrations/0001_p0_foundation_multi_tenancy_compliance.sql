-- SVH 360 — P0 Foundation, Multi-Tenancy, RBAC, Privacy, Consent & Audit Migration
-- PostgreSQL 15+ / Supabase

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- 1. Timestamp trigger helper
CREATE OR REPLACE FUNCTION public.touch_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

-- 2. User Profiles (1:1 with auth.users)
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL CHECK (char_length(trim(full_name)) >= 2),
  phone TEXT,
  preferred_language TEXT NOT NULL DEFAULT 'en' CHECK (preferred_language IN ('en', 'te', 'hi')),
  avatar_path TEXT,
  is_super_admin BOOLEAN NOT NULL DEFAULT false,
  mfa_enabled BOOLEAN NOT NULL DEFAULT false,
  account_status TEXT NOT NULL DEFAULT 'active' CHECK (account_status IN ('active', 'pending_deletion', 'suspended')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TRIGGER trg_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

-- 3. Multi-Tenant Clubs
CREATE TABLE IF NOT EXISTS public.clubs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT NOT NULL UNIQUE CHECK (slug ~ '^[a-z0-9-]+$'),
  name TEXT NOT NULL CHECK (char_length(trim(name)) >= 2),
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'active', 'suspended')),
  city TEXT NOT NULL DEFAULT '',
  state TEXT NOT NULL DEFAULT '',
  contact_email TEXT,
  contact_phone TEXT,
  branding_json JSONB NOT NULL DEFAULT '{"primaryColor":"#153F32","secondaryColor":"#29966C","tagline":"Healthy Active Lifestyle"}'::jsonb,
  created_by UUID REFERENCES public.profiles(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TRIGGER trg_clubs_updated_at
  BEFORE UPDATE ON public.clubs
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

-- 4. Club Members (Multi-Role per Club Support)
CREATE TABLE IF NOT EXISTS public.club_members (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  club_id UUID NOT NULL REFERENCES public.clubs(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  role TEXT NOT NULL CHECK (role IN ('customer', 'coach', 'club_admin')),
  is_active BOOLEAN NOT NULL DEFAULT true,
  joined_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (club_id, user_id, role)
);

CREATE INDEX IF NOT EXISTS idx_club_members_user ON public.club_members(user_id, is_active);
CREATE INDEX IF NOT EXISTS idx_club_members_club ON public.club_members(club_id, role, is_active);

CREATE TRIGGER trg_club_members_updated_at
  BEFORE UPDATE ON public.club_members
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

-- 5. Club Settings (No hardcoded business policies)
CREATE TABLE IF NOT EXISTS public.club_settings (
  club_id UUID PRIMARY KEY REFERENCES public.clubs(id) ON DELETE CASCADE,
  membership_policies_json JSONB NOT NULL DEFAULT '{"allowCarryForward":false,"graceDays":0,"autoExpireOnEndDate":true}'::jsonb,
  attendance_policies_json JSONB NOT NULL DEFAULT '{"maxCheckInsPerDay":1,"allowQrSelfCheckIn":true,"deductOnMissedDay":false}'::jsonb,
  commission_policies_json JSONB NOT NULL DEFAULT '{"enabled":false,"maxDownlineDepth":1,"genuineSaleOnly":true}'::jsonb,
  refund_policy_text TEXT NOT NULL DEFAULT 'Configurable club refund policy — pending final owner confirmation.',
  retention_days INTEGER NOT NULL DEFAULT 1095 CHECK (retention_days >= 30),
  online_product_sales_enabled BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TRIGGER trg_club_settings_updated_at
  BEFORE UPDATE ON public.club_settings
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

-- 6. Versioned Policies (Privacy, Terms, AI Disclaimers — Drafts clearly marked)
CREATE TABLE IF NOT EXISTS public.policy_versions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  policy_type TEXT NOT NULL CHECK (policy_type IN ('privacy', 'terms', 'ai_disclaimer')),
  version TEXT NOT NULL,
  title TEXT NOT NULL,
  content_md TEXT NOT NULL,
  is_draft_legal_review BOOLEAN NOT NULL DEFAULT true,
  is_active BOOLEAN NOT NULL DEFAULT true,
  effective_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (policy_type, version)
);

-- 7. Granular Consents (Separating necessary vs optional + full history)
CREATE TABLE IF NOT EXISTS public.consents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  club_id UUID NOT NULL REFERENCES public.clubs(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  category TEXT NOT NULL CHECK (
    category IN (
      'necessary',
      'coach_health_access',
      'ai_processing',
      'promotional_comms',
      'public_stories',
      'before_after_photos'
    )
  ),
  policy_version_id UUID REFERENCES public.policy_versions(id),
  granted BOOLEAN NOT NULL,
  granted_at TIMESTAMPTZ,
  withdrawn_at TIMESTAMPTZ,
  actor_user_id UUID NOT NULL REFERENCES public.profiles(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_consents_user_club ON public.consents(club_id, user_id, category, created_at DESC);

-- 8. Administrative Audit Logs (Zero PHI)
CREATE TABLE IF NOT EXISTS public.audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  club_id UUID REFERENCES public.clubs(id) ON DELETE SET NULL,
  actor_user_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  action TEXT NOT NULL,
  entity_type TEXT NOT NULL,
  entity_id TEXT,
  metadata_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_audit_logs_club_created ON public.audit_logs(club_id, created_at DESC);

-- 9. Data Export & Deletion Requests
CREATE TABLE IF NOT EXISTS public.data_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  club_id UUID NOT NULL REFERENCES public.clubs(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  request_type TEXT NOT NULL CHECK (request_type IN ('export', 'deletion', 'correction')),
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'in_review', 'completed', 'rejected')),
  reason TEXT NOT NULL DEFAULT '',
  resolved_by UUID REFERENCES public.profiles(id),
  resolved_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TRIGGER trg_data_requests_updated_at
  BEFORE UPDATE ON public.data_requests
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

-- 10. Retention Policies
CREATE TABLE IF NOT EXISTS public.retention_policies (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  club_id UUID NOT NULL REFERENCES public.clubs(id) ON DELETE CASCADE,
  data_category TEXT NOT NULL CHECK (data_category IN ('attendance', 'body_reports', 'financial_records', 'audit_logs', 'ai_assessments')),
  retain_days INTEGER NOT NULL CHECK (retain_days >= 30),
  auto_purge_images BOOLEAN NOT NULL DEFAULT true,
  updated_by UUID REFERENCES public.profiles(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (club_id, data_category)
);

CREATE TRIGGER trg_retention_policies_updated_at
  BEFORE UPDATE ON public.retention_policies
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

-- 11. Support & Grievance Tickets (P0 Compliance + P3 Support)
CREATE TABLE IF NOT EXISTS public.support_tickets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  club_id UUID REFERENCES public.clubs(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  category TEXT NOT NULL CHECK (category IN ('privacy_grievance', 'billing', 'technical', 'general')),
  subject TEXT NOT NULL CHECK (char_length(trim(subject)) >= 3),
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'in_progress', 'resolved', 'closed')),
  priority TEXT NOT NULL DEFAULT 'normal' CHECK (priority IN ('low', 'normal', 'high')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TRIGGER trg_support_tickets_updated_at
  BEFORE UPDATE ON public.support_tickets
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

CREATE TABLE IF NOT EXISTS public.support_messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  ticket_id UUID NOT NULL REFERENCES public.support_tickets(id) ON DELETE CASCADE,
  sender_user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  body TEXT NOT NULL CHECK (char_length(trim(body)) >= 1),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 12. Security Helper Functions
CREATE OR REPLACE FUNCTION public.is_super_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = auth.uid() AND is_super_admin = true AND account_status = 'active'
  );
$$;

CREATE OR REPLACE FUNCTION public.is_club_member(p_club_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.club_members
    WHERE club_id = p_club_id AND user_id = auth.uid() AND is_active = true
  );
$$;

CREATE OR REPLACE FUNCTION public.has_club_role(p_club_id UUID, p_roles TEXT[])
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.club_members
    WHERE club_id = p_club_id
      AND user_id = auth.uid()
      AND is_active = true
      AND role = ANY (p_roles)
  );
$$;

-- 13. Enable Row Level Security Everywhere
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.clubs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.club_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.club_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.policy_versions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.consents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.data_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.retention_policies ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.support_tickets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.support_messages ENABLE ROW LEVEL SECURITY;

-- Profiles policies
CREATE POLICY profiles_select_own_or_club_admin ON public.profiles
  FOR SELECT USING (
    id = auth.uid()
    OR public.is_super_admin()
    OR EXISTS (
      SELECT 1 FROM public.club_members cm_target
      JOIN public.club_members cm_actor ON cm_actor.club_id = cm_target.club_id
      WHERE cm_target.user_id = profiles.id
        AND cm_actor.user_id = auth.uid()
        AND cm_actor.is_active = true
        AND cm_actor.role IN ('club_admin', 'coach')
    )
  );

CREATE POLICY profiles_insert_self ON public.profiles
  FOR INSERT WITH CHECK (id = auth.uid() AND is_super_admin = false);

CREATE POLICY profiles_update_self ON public.profiles
  FOR UPDATE USING (id = auth.uid())
  WITH CHECK (id = auth.uid() AND is_super_admin = (SELECT p.is_super_admin FROM public.profiles p WHERE p.id = auth.uid()));

-- Clubs policies
CREATE POLICY clubs_select_active_or_member ON public.clubs
  FOR SELECT USING (
    status = 'active'
    OR public.is_club_member(id)
    OR public.is_super_admin()
  );

CREATE POLICY clubs_update_admin_or_super ON public.clubs
  FOR UPDATE USING (
    public.has_club_role(id, ARRAY['club_admin']) OR public.is_super_admin()
  );

-- Club members policies
CREATE POLICY club_members_select_scoped ON public.club_members
  FOR SELECT USING (
    user_id = auth.uid()
    OR public.has_club_role(club_id, ARRAY['club_admin', 'coach'])
    OR public.is_super_admin()
  );

CREATE POLICY club_members_manage_club_admin ON public.club_members
  FOR ALL USING (public.has_club_role(club_id, ARRAY['club_admin']) OR public.is_super_admin())
  WITH CHECK (public.has_club_role(club_id, ARRAY['club_admin']) OR public.is_super_admin());

-- Club settings policies (Super Admin cannot read private club settings unless club admin)
CREATE POLICY club_settings_select_member ON public.club_settings
  FOR SELECT USING (public.is_club_member(club_id));

CREATE POLICY club_settings_update_admin ON public.club_settings
  FOR UPDATE USING (public.has_club_role(club_id, ARRAY['club_admin']))
  WITH CHECK (public.has_club_role(club_id, ARRAY['club_admin']));

-- Policy versions readable by everyone (public legal notices)
CREATE POLICY policy_versions_select_all ON public.policy_versions
  FOR SELECT USING (is_active = true OR public.is_super_admin());

CREATE POLICY policy_versions_manage_super ON public.policy_versions
  FOR ALL USING (public.is_super_admin())
  WITH CHECK (public.is_super_admin());

-- Consents policies (Super Admin excluded from individual health consent records)
CREATE POLICY consents_select_own_or_club_admin ON public.consents
  FOR SELECT USING (
    (user_id = auth.uid() AND public.is_club_member(club_id))
    OR public.has_club_role(club_id, ARRAY['club_admin'])
  );

CREATE POLICY consents_insert_own ON public.consents
  FOR INSERT WITH CHECK (
    user_id = auth.uid()
    AND actor_user_id = auth.uid()
    AND public.is_club_member(club_id)
  );

-- Audit logs policies (Append-only via RPC or authorised insert; scoped read)
CREATE POLICY audit_logs_select_scoped ON public.audit_logs
  FOR SELECT USING (
    (club_id IS NOT NULL AND public.has_club_role(club_id, ARRAY['club_admin']))
    OR (club_id IS NULL AND public.is_super_admin())
  );

CREATE POLICY audit_logs_insert_authenticated ON public.audit_logs
  FOR INSERT WITH CHECK (
    actor_user_id = auth.uid()
    AND (club_id IS NULL OR public.is_club_member(club_id))
  );

-- Data requests policies
CREATE POLICY data_requests_select_scoped ON public.data_requests
  FOR SELECT USING (
    user_id = auth.uid()
    OR public.has_club_role(club_id, ARRAY['club_admin'])
  );

CREATE POLICY data_requests_insert_own ON public.data_requests
  FOR INSERT WITH CHECK (user_id = auth.uid() AND public.is_club_member(club_id));

CREATE POLICY data_requests_update_admin ON public.data_requests
  FOR UPDATE USING (public.has_club_role(club_id, ARRAY['club_admin']));

-- Retention policies
CREATE POLICY retention_select_admin ON public.retention_policies
  FOR SELECT USING (public.has_club_role(club_id, ARRAY['club_admin']));

CREATE POLICY retention_manage_admin ON public.retention_policies
  FOR ALL USING (public.has_club_role(club_id, ARRAY['club_admin']))
  WITH CHECK (public.has_club_role(club_id, ARRAY['club_admin']));

-- Support tickets & messages
CREATE POLICY support_tickets_select_scoped ON public.support_tickets
  FOR SELECT USING (
    user_id = auth.uid()
    OR (club_id IS NOT NULL AND public.has_club_role(club_id, ARRAY['club_admin']))
    OR public.is_super_admin()
  );

CREATE POLICY support_tickets_insert_own ON public.support_tickets
  FOR INSERT WITH CHECK (user_id = auth.uid());

CREATE POLICY support_messages_select_scoped ON public.support_messages
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.support_tickets t
      WHERE t.id = ticket_id
        AND (
          t.user_id = auth.uid()
          OR (t.club_id IS NOT NULL AND public.has_club_role(t.club_id, ARRAY['club_admin']))
          OR public.is_super_admin()
        )
    )
  );

CREATE POLICY support_messages_insert_scoped ON public.support_messages
  FOR INSERT WITH CHECK (
    sender_user_id = auth.uid()
    AND EXISTS (
      SELECT 1 FROM public.support_tickets t
      WHERE t.id = ticket_id
        AND (
          t.user_id = auth.uid()
          OR (t.club_id IS NOT NULL AND public.has_club_role(t.club_id, ARRAY['club_admin']))
          OR public.is_super_admin()
        )
    )
  );

-- 14. Atomic Club Onboarding RPC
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
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  INSERT INTO public.clubs (slug, name, status, city, state, contact_email, contact_phone, created_by)
  VALUES (lower(trim(p_slug)), trim(p_name), 'pending', trim(p_city), trim(p_state), p_contact_email, p_contact_phone, v_user_id)
  RETURNING id INTO v_club_id;

  INSERT INTO public.club_settings (club_id) VALUES (v_club_id);

  INSERT INTO public.club_members (club_id, user_id, role, is_active)
  VALUES (v_club_id, v_user_id, 'club_admin', true);

  INSERT INTO public.audit_logs (club_id, actor_user_id, action, entity_type, entity_id, metadata_json)
  VALUES (v_club_id, v_user_id, 'club.onboarded', 'clubs', v_club_id::text, jsonb_build_object('status', 'pending'));

  RETURN v_club_id;
END;
$$;

-- 15. Private Storage Buckets & Policies (when storage schema exists)
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.schemata WHERE schema_name = 'storage') THEN
    INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
    VALUES
      ('body-reports', 'body-reports', false, 2097152, ARRAY['image/jpeg', 'image/png', 'image/webp']),
      ('payment-proofs', 'payment-proofs', false, 2097152, ARRAY['image/jpeg', 'image/png', 'image/webp']),
      ('story-media', 'story-media', false, 2097152, ARRAY['image/jpeg', 'image/png', 'image/webp'])
    ON CONFLICT (id) DO NOTHING;
  END IF;
END $$;
