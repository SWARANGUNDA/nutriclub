-- SVH 360 — Synthetic Development Seed Data (NO real customer PII/PHI)
-- Two independent nutrition clubs + draft policy versions

INSERT INTO public.policy_versions (id, policy_type, version, title, content_md, is_draft_legal_review, is_active)
VALUES
  (
    '11111111-1111-4111-8111-111111111101',
    'privacy',
    'v1.0-draft',
    'Privacy Notice (DRAFT — FOR PROFESSIONAL LEGAL REVIEW)',
    'DRAFT NOTICE: SVH 360 collects only necessary identity, membership, attendance, and consented wellness measurements under applicable Indian data protection principles (DPDP Act). Body composition records are never shared across independent clubs or sold to third parties.',
    true,
    true
  ),
  (
    '11111111-1111-4111-8111-111111111102',
    'terms',
    'v1.0-draft',
    'Terms & Conditions (DRAFT — FOR PROFESSIONAL LEGAL REVIEW)',
    'DRAFT TERMS: SVH 360 is an independent club operations and wellness tracking software platform operated for SVH Nutrition Centre and subscribing clubs. It is not an official Herbalife product. Membership terms, serving carry-forward, and refund policies are configured per club.',
    true,
    true
  ),
  (
    '11111111-1111-4111-8111-111111111103',
    'ai_disclaimer',
    'v1.0-draft',
    'AI Wellness Disclaimer (DRAFT — FOR PROFESSIONAL LEGAL REVIEW)',
    'DRAFT DISCLAIMER: AI Wellness insights and body composition explanations are educational only and do not constitute medical diagnosis, treatment, or prescription. Readings vary with hydration and device conditions. Consult a qualified doctor for diabetes, thyroid, hypertension, pregnancy, or other medical conditions.',
    true,
    true
  )
ON CONFLICT (policy_type, version) DO NOTHING;

INSERT INTO public.clubs (id, slug, name, status, city, state, contact_email, contact_phone)
VALUES
  (
    '22222222-2222-4222-8222-222222222201',
    'svh-hyderabad',
    'SVH Nutrition Centre — Hyderabad',
    'active',
    'Hyderabad',
    'Telangana',
    'hello@svh-demo.local',
    '+91-9000000001'
  ),
  (
    '22222222-2222-4222-8222-222222222202',
    'vitalgreen-vijayawada',
    'VitalGreen Wellness Club — Vijayawada',
    'active',
    'Vijayawada',
    'Andhra Pradesh',
    'hello@vitalgreen-demo.local',
    '+91-9000000002'
  )
ON CONFLICT (slug) DO NOTHING;

INSERT INTO public.club_settings (club_id)
VALUES
  ('22222222-2222-4222-8222-222222222201'),
  ('22222222-2222-4222-8222-222222222202')
ON CONFLICT (club_id) DO NOTHING;
