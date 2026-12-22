-- SVH 360 — Synthetic Development Seed Data (NO real customer PII/PHI)
-- Two independent nutrition clubs + draft policy versions + provisional SaaS plans & KB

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

-- Provisional Configurable SaaS Plans & Entitlements (pricing pending owner approval in OPEN_DECISIONS.md)
INSERT INTO public.saas_plans (id, code, name, monthly_price_paise, customer_limit, storage_limit_mb, ai_monthly_limit, grace_days, is_provisional, is_active)
VALUES
  ('33333333-3333-4333-8333-333333333301', 'starter', 'Starter (Provisional)', 49900, 30, 150, 100, 7, true, true),
  ('33333333-3333-4333-8333-333333333302', 'professional', 'Professional (Provisional)', 99900, 100, 400, 500, 7, true, true),
  ('33333333-3333-4333-8333-333333333303', 'business', 'Business (Provisional)', 199900, 500, 800, 2000, 14, true, true)
ON CONFLICT (code) DO NOTHING;

INSERT INTO public.plan_entitlements (plan_id, ai_explanations_enabled, coach_management_enabled, community_tools_enabled, custom_branding_enabled, business_analytics_enabled)
VALUES
  ('33333333-3333-4333-8333-333333333301', false, false, false, false, false),
  ('33333333-3333-4333-8333-333333333302', true, true, true, false, false),
  ('33333333-3333-4333-8333-333333333303', true, true, true, true, true)
ON CONFLICT (plan_id) DO NOTHING;

INSERT INTO public.saas_subscriptions (club_id, plan_id, status, period_start, period_end, grace_until)
VALUES
  ('22222222-2222-4222-8222-222222222201', '33333333-3333-4333-8333-333333333303', 'active', CURRENT_DATE, CURRENT_DATE + 30, CURRENT_DATE + 44),
  ('22222222-2222-4222-8222-222222222202', '33333333-3333-4333-8333-333333333302', 'active', CURRENT_DATE, CURRENT_DATE + 30, CURRENT_DATE + 37)
ON CONFLICT (club_id) DO NOTHING;

INSERT INTO public.usage_records (club_id, customers_count, storage_used_mb, ai_calls_month)
VALUES
  ('22222222-2222-4222-8222-222222222201', 0, 0, 0),
  ('22222222-2222-4222-8222-222222222202', 0, 0, 0)
ON CONFLICT (club_id) DO NOTHING;

-- Default Configurable Membership Plans per Club
INSERT INTO public.membership_plans (id, club_id, name, plan_type, price_paise, duration_days, f1_servings, afresh_servings, allow_carry_forward, is_active)
VALUES
  ('44444444-4444-4444-8444-444444444401', '22222222-2222-4222-8222-222222222201', '4-Day Nutrition Trial', 'trial', 100000, 4, 4, 4, false, true),
  ('44444444-4444-4444-8444-444444444402', '22222222-2222-4222-8222-222222222201', '30-Day Monthly Club Membership', 'monthly', 650000, 30, 30, 30, false, true),
  ('44444444-4444-4444-8444-444444444403', '22222222-2222-4222-8222-222222222202', '4-Day Trial Pack', 'trial', 100000, 4, 4, 4, false, true)
ON CONFLICT (id) DO NOTHING;

-- Approved Global Knowledge Sources (P2)
INSERT INTO public.knowledge_sources (id, club_id, topic, title, summary, source_reference, source_version, reviewed_at, language, approval_status)
VALUES
  ('55555555-5555-4555-8555-555555555501', NULL, 'Formula 1 Shake Mix', 'Authorized Formula 1 Usage Overview', 'Meal-replacement nutritional shake mix prepared per physical pack label instructions; not intended to diagnose, treat, cure, or prevent any disease.', 'Official Product Label Summary', 'v1.0', '2026-12-01', 'en', 'approved'),
  ('55555555-5555-4555-8555-555555555502', NULL, 'Afresh Energy Drink Mix', 'Afresh Caffeine & Hydration Advisory', 'Refreshing beverage mix containing natural tea extract caffeine (~40 mg/serving). Refer to physical pack label; not recommended for children or pregnant women.', 'Official Product Label Summary', 'v1.0', '2026-12-01', 'en', 'approved'),
  ('55555555-5555-4555-8555-555555555503', NULL, 'Balanced Indian Plate', 'ICMR-NIN Balanced Plate Habit Guidance', 'Fill half your plate with seasonal vegetables/fruits, a quarter with protein sources (dal, paneer, eggs, sprouts), and a quarter with whole grains or millets.', 'ICMR-NIN Dietary Guidelines Summary', 'v1.0', '2026-12-01', 'en', 'approved')
ON CONFLICT (id) DO NOTHING;

-- Sample Active Campaigns (P3)
INSERT INTO public.offers (id, club_id, title, description, start_date, end_date, eligibility, redemption_limit, terms_text, is_active)
VALUES
  ('66666666-6666-4666-8666-666666666601', '22222222-2222-4222-8222-222222222201', '4-Day Morning Nutrition Trial', 'Includes 4 Formula 1 servings, 4 Afresh servings, and Day-1 & Day-4 body analysis.', CURRENT_DATE, CURRENT_DATE + 90, 'New guests & first-time visitors', 100, 'Configurable club terms apply.', true)
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.challenges (id, club_id, title, description, duration_days, rules_text, start_date, end_date, is_active)
VALUES
  ('77777777-7777-4777-8777-777777777701', '22222222-2222-4222-8222-222222222201', '21-Day Balanced Indian Plate Challenge', 'Fill half your lunch plate with seasonal vegetables and include protein daily.', 21, 'Log balanced meal habits 5 days/week. Educational habit consistency only.', CURRENT_DATE, CURRENT_DATE + 90, true)
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.platform_announcements (id, title, body)
VALUES
  ('88888888-8888-4888-8888-888888888801', 'Zero-Cost Free-Tier Quota Monitoring Active', 'Club admins receive soft warnings at 75% and 90% storage or customer plan limits.')
ON CONFLICT (id) DO NOTHING;
