-- SVH 360 V2 — P10 Communication & Marketing
-- Editable WhatsApp templates (free assisted wa.me deep-links), notification preferences,
-- Marketing Studio drafts requiring manual approval before publishing.

CREATE TABLE IF NOT EXISTS public.whatsapp_templates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  club_id UUID NOT NULL REFERENCES public.clubs(id) ON DELETE CASCADE,
  template_key TEXT NOT NULL,
  title TEXT NOT NULL,
  language TEXT NOT NULL DEFAULT 'en' CHECK (language IN ('en', 'te', 'hi')),
  body_text TEXT NOT NULL,
  requires_approval BOOLEAN NOT NULL DEFAULT true,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (club_id, template_key, language)
);

CREATE TABLE IF NOT EXISTS public.notification_preferences (
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  club_id UUID NOT NULL REFERENCES public.clubs(id) ON DELETE CASCADE,
  browser_push_enabled BOOLEAN NOT NULL DEFAULT false,
  checkup_reminders BOOLEAN NOT NULL DEFAULT true,
  offer_alerts BOOLEAN NOT NULL DEFAULT false,
  challenge_updates BOOLEAN NOT NULL DEFAULT true,
  PRIMARY KEY (user_id, club_id)
);

CREATE TABLE IF NOT EXISTS public.marketing_drafts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  club_id UUID NOT NULL REFERENCES public.clubs(id) ON DELETE CASCADE,
  channel TEXT NOT NULL CHECK (channel IN ('instagram_post', 'whatsapp_status', 'festival_greeting', 'banner', 'reel_script')),
  language TEXT NOT NULL DEFAULT 'en' CHECK (language IN ('en', 'te', 'hi')),
  title TEXT NOT NULL,
  content_text TEXT NOT NULL,
  approval_status TEXT NOT NULL DEFAULT 'draft' CHECK (approval_status IN ('draft', 'approved', 'published', 'archived')),
  approved_by UUID REFERENCES public.profiles(id),
  created_by UUID NOT NULL REFERENCES public.profiles(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.whatsapp_templates ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notification_preferences ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.marketing_drafts ENABLE ROW LEVEL SECURITY;

CREATE POLICY whatsapp_templates_staff ON public.whatsapp_templates FOR ALL TO authenticated
  USING (public.has_club_role(club_id, ARRAY['club_admin', 'coach']))
  WITH CHECK (public.has_club_role(club_id, ARRAY['club_admin']));
CREATE POLICY notification_prefs_own ON public.notification_preferences FOR ALL TO authenticated
  USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid() AND public.is_club_member(club_id));
CREATE POLICY marketing_drafts_admin ON public.marketing_drafts FOR ALL TO authenticated
  USING (public.has_club_role(club_id, ARRAY['club_admin']))
  WITH CHECK (public.has_club_role(club_id, ARRAY['club_admin']));
