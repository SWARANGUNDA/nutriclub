# SVH 360 / NutriClub — V2 Master Implementation Summary

Covers Phases `V2.0` through `V2.27` implementing finalised SVH Nutrition Centre owner business requirements on top of verified baseline commit `b8aea84`.

- **Architecture**: React 18 + Vite 6 + TypeScript strict + Tailwind + shadcn/Radix + TanStack Query + Supabase (PostgreSQL + RLS + Auth + Storage + Edge Functions) + Cloudflare Pages.
- **Zero-Cost Focus**: ₹0 fixed monthly infrastructure target; zero AI subscriptions/paywalls; integer paise (`BIGINT`) for currency; decimal-safe grams (`NUMERIC(12,3)`); `INR` + `Asia/Kolkata`.
- **Migrations**: Immutable `0001`–`0014`, extended additively by `0015_v2_business_model_coaches_dues_rewards.sql`, `0016_v2_inventory_recipes_retail_finance.sql`, and `0017_v2_ai_usage_controls_and_privacy.sql`.
- **Core Services**: `src/services/v2/v2BusinessService.ts`, `src/services/v2/v2InventoryFinanceService.ts`, `src/services/v2/v2AiService.ts`.
- **Core UI**: `src/features/v2/V2BusinessHubPage.tsx` (`/admin/v2-business`), `src/features/v2/V2AiChatPanel.tsx`, redesigned 4-section `ClubAdminDashboard.tsx`, Personal/Coach-Mode `CoachNetworkPage.tsx`, eligibility-filtered `PromotionalCarousel.tsx`, and expanded `src/locales/{en,te,hi}/translation.json`.
