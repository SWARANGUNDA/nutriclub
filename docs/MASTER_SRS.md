# SVH 360 — Master Software Requirements Specification (SRS)

## 1. Purpose & Scope
**SVH 360** is a multi-tenant, AI-powered nutrition and wellness SaaS platform built initially to digitise **SVH Nutrition Centre** in India and scale to independent nutrition centres via recurring SaaS subscriptions.

- **In Scope**: Phases **P0** (Foundation & Compliance), **P1** (Core Club Operations), **P2** (AI Wellness Intelligence), **P3** (Growth & Community), **P4** (SaaS Monetisation).
- **Out of Scope (P5)**: Virtual clubs, consultation marketplaces, corporate wellness programmes, paid nutrition academies, advanced white-label licensing, native mobile apps.

## 2. User Roles
1. **Customer**: Views own progress, attendance/servings, body analysis reports, AI Wellness, verified product info, eligible offers/challenges (via dashboard carousel), result stories, profile/consent/data requests.
2. **Coach**: May also be a customer; views assigned customers (with health consent), authorised downline, records attendance/reports when permitted, manages follow-ups/leads, views personal earnings & payouts.
3. **Club Admin**: Full management of a single tenant club (`customers`, `coaches`, `memberships`, `attendance`, `reports`, `products`, `inventory`, `sales/payments/refunds/expenses`, `commissions/payouts`, `offers/challenges/stories`, `leads`, `settings`, `club SaaS subscription`).
4. **Super Admin**: Platform-level management (`club onboarding/approval`, `SaaS plans/entitlements/usage limits`, `manual UPI billing verification`, `platform analytics`, `support/announcements`). Cannot freely read individual customer health records or private club margins.

## 3. Functional Requirements by Phase
### P0 — Foundation, Security & Compliance
- Email/password authentication, password recovery, configurable email verification, session management, Admin MFA (TOTP via Supabase Auth).
- Multi-tenant club membership & RBAC enforcement via PostgreSQL RLS.
- Versioned Privacy Policy, Terms & Conditions, AI Wellness Disclaimers, granular opt-in/withdrawal consents (coach health access, AI processing, promotional comms, public result stories, before/after photos).
- Private file storage with signed URLs, immutable audit logs, data export (JSON/CSV), account deletion requests, configurable data retention, support/complaint workflow.

### P1 — Core Club Operations
- **Customers & Coaches**: Registration, assignment, language (`en`, `te`, `hi`), goals, dietary preferences, coach hierarchy (within configured depth).
- **Memberships**: Configurable plans (e.g., default 4-Day Trial ₹1,000 / 4 F1 + 4 Afresh servings; default 30-Day Monthly ₹6,500 / 30 F1 + 30 Afresh servings) tracking calendar validity and remaining servings independently.
- **Attendance**: Authenticated QR check-in & authorised manual check-in, duplicate check-in prevention, atomic PostgreSQL RPC deducting servings and logging audit record.
- **Body Analysis Reports**: Manual entry + OCR-assisted entry with mandatory human confirmation; tracks weight, height, BMI, body fat %, visceral fat, subcutaneous fat, BMR, metabolic age, skeletal muscle, and configurable fields; preserves immutable revision history on edits.
- **Products & Inventory**: Verified catalogue (F1, Afresh, authorised items without inventing nutritional claims), batch & expiry tracking, low-stock & expiry alerts, movement history. Online sales remain disabled until distributor permissions are confirmed.
- **Business Management**: Integer paise (`BIGINT`) ledger for sales, membership/product payments (Cash & UPI manual verification), downloadable receipts, expenses, refunds (with reversal), revenue/margin analytics, and genuine transaction-based configurable coach commissions & payouts.

### P2 — AI Wellness Intelligence
- **Deterministic Intelligence Engine**: All math (BMI, deltas, % change, trends, missing metrics, unit validation, consistency checks) computed deterministically in TypeScript—never by LLM.
- **Tesseract.js Browser OCR**: Extracts text from uploaded body analysis or nutrition label images; maps labels & normalises units; requires explicit human confirmation before saving.
- **Multilingual (`en`, `te`, `hi`)**: Full UI i18n + professionally reviewed report explanation templates + optional Web Speech API voice output.
- **AI Wellness Tools**: Report analyser/explanation/comparison, Food plate analyser (manual fallback when vision model unavailable; ranges & uncertainty clearly shown), Indian general wellness meal planner (budget/ingredients/dietary preferences), Nutrition label scanner, Verified product knowledge assistant, Multilingual wellness assistant.
- **AI Provider Abstraction & Safety**: Rule-based default + optional local Ollama + optional dev-only Gemini (synthetic data only). Strict prohibition on medical diagnosis, prescriptions, stopping medication, cure claims, or guaranteed weight loss; special medical flags route to qualified professional advice.

### P3 — Growth & Community
- **Public Marketing Website**: Home, About, Our Services, Result Stories, Book a Trial, Login, Legal docs.
- **Lead CRM & Referrals**: Enquiry capture, source, coach assignment, follow-ups, conversion tracking, unique referral links/codes/QR cards (no recruitment-based pay).
- **Dashboard Promotional Carousel**: Amazon-style auto-rotating (5–7s), swipeable, keyboard-accessible, reduced-motion-safe carousel for offers & challenges on Customer/Coach dashboards.
- **Result Stories, Notifications & Support**: Consent-verified stories with moderation & consent withdrawal; in-app notifications; support tickets.

### P4 — SaaS Monetisation
- **Club Onboarding & Plans**: Configurable plans (provisional Starter ₹499/mo 30 customers, Professional ₹999/mo 100 customers, Business ₹1,999/mo higher limits), entitlements, grace periods.
- **SaaS Billing & Metering**: Manual UPI verification + payment gateway abstraction; customer/storage/AI usage metering; data preserved on expiry.
- **Super Admin Analytics**: Real database metrics (total/active clubs, MRR/ARR, renewals, churn, storage/AI usage, support load).

## 4. Non-Functional Requirements
- **Cost**: ₹0 initial dev/deploy via Supabase free tier, Cloudflare Pages, GitHub, and browser-side OCR/deterministic logic.
- **Security & Privacy**: Zero trust frontend; RLS everywhere; no PHI in `localStorage`, PWA cache, or logs; WCAG 2.2 AA accessibility.
