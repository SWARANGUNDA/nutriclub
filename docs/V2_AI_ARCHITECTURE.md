# SVH 360 / NutriClub — V2 Two-Sided AI Architecture

- **Two Dedicated Assistants**:
  1. **Customer AI** (`askCustomerAiAssistant` / `V2AiChatPanel mode="customer"`): Scoped strictly to the authenticated customer's own reports, attendance, remaining balances, and next check-up.
  2. **Coach AI** (`askCoachAiAssistant` / `V2AiChatPanel mode="coach"`): Scoped strictly to the coach's assigned customers, inactive 5-day reminders, monthly/lifetime referral milestones, and manual draft follow-up text. Blocks club profit/cost queries.
- **Language Support**: Telugu script (`te`), English (`en`), **Tenglish** (`tenglish` keyword detection), and Hindi (`hi`).
- **Gateway & Provider**: `supabase/functions/ai-gateway/index.ts` keeps `GEMINI_API_KEY` server-side only; supports deterministic zero-cost local answers for balances/math/rewards so AI quota stays minimal.
- **Owner-Triggered Progress Reports**: `generateOwnerTriggeredProgressReportHtml()` runs ONLY on explicit Club Admin click — never on dashboard load, login, or attendance.
- **Single-Meal Food Plate Scanner**: Local TF.js MobileNet scanner with configurable **4-scan limit** (`club_business_settings.food_scan_limit`) — no meal history or calorie diary.
- **NO AI Monetisation**: Zero AI subscription plans, zero ₹200 AI packages, zero AI paywalls, zero AI billing tables.
