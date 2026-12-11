# SVH 360 — Open Business & Legal Decisions

> **Policy**: Per `plan.txt` Section 24, do **not** hardcode or invent final legal/business policies for the items below. Keep all parameters configurable in `club_settings`, `membership_plans`, `commission_rules`, and `saas_plans` until confirmed by the business owner and qualified legal/tax advisors.

| ID | Decision Area | Current Configurable Default | Status | Notes / Impact |
|---|---|---|---|---|
| OD-01 | Membership calendar validity | 4 days (Trial) / 30 days (Monthly) | Pending confirmation | Configurable per `membership_plans.duration_days` |
| OD-02 | Serving carry-forward rules | Disabled (`allow_carry_forward = false`) | Pending confirmation | Needs owner rule for unused servings after calendar expiry |
| OD-03 | Missed attendance policies | No auto-deduction on missed days | Pending confirmation | Tracked via `club_settings.attendance_policies_json` |
| OD-04 | Coach commission formulas | 0% / Disabled until configured | Pending confirmation | Must apply only to genuine sales; zero recruitment-based pay |
| OD-05 | Permitted coach downline depth | Default depth = 1 | Pending confirmation | Configurable in `club_settings` |
| OD-06 | Refund policies | Configurable policy text + admin manual refund | Pending confirmation | Needs owner terms & partial-serving refund math |
| OD-07 | Body analysis device model | Generic BIA + configurable extra metrics | Pending confirmation | Needed to tune OCR label mapping patterns |
| OD-08 | Actual report image format | JPEG/PNG/WebP OCR + manual entry | Pending confirmation | Sample printed/PDF device slips needed for OCR templates |
| OD-09 | Online product sales permissions | Disabled (`online_product_sales_enabled = false`) | Pending legal/distributor review | Verify Herbalife distributor & club rules before enabling |
| OD-10 | Customer age restrictions & guardian consent | Adults ≥ 18 for AI wellness; minor lock enabled | Pending legal review | Guardian consent workflow required before minor onboarding |
| OD-11 | Final SaaS pricing & limits | Provisional Starter ₹499 / Pro ₹999 / Business ₹1,999 | Pending confirmation | Stored in `saas_plans` & `plan_entitlements` |
| OD-12 | Final brand logo & domain | SVG typographic mark; free `.pages.dev` subdomain | Pending confirmation | Student Developer Pack domain eligibility check |
| OD-13 | Local AI hardware capabilities | Rule-based default + optional Ollama | Pending confirmation | Depends on club/developer hardware specs |
| OD-14 | Legal documentation approval | Clearly marked **DRAFT** Privacy, Terms & AI Disclaimers | Pending professional review | Must be reviewed by Indian legal/DPDP counsel before launch |
