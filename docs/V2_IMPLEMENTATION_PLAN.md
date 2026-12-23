# SVH 360 / NutriClub — V2 Implementation Plan (`V2.0` → `V2.27`)

- **Strategy**: Extend existing `0001`–`0014` via 3 backward-compatible incremental migrations (`0015`, `0016`, `0017`), modular TypeScript services (`src/services/v2/`), clean domain pages/widgets, expanded `en`/`te`/`hi` i18n, and comprehensive unit + SQL + Playwright E2E tests.
- **No-Touch Guarantees**: Migrations `0001`–`0014` stay immutable; historical `commissions` preserved; core SaaS plans untouched; zero AI subscription/monetisation tables; Customer primary nav stays exactly 3 items (`Progress | Reports | Attendance`).
- **Execution Batches**:
  1. `V2.0`: Gap Analysis, Plan, Progress Tracker, Open Decisions.
  2. `V2.1`–`V2.7`: Migration `0015`, `src/types/v2.ts`, `src/services/v2/v2BusinessService.ts` (disable 5% auto-commission, permanent coach link, circular-safe hierarchy, ₹250 Daily Combo, dues/instalments/follow-ups, milestone-based reward engine), update `p1Financials.ts` & `p1SyntheticData.ts`.
  3. `V2.8`–`V2.12`: Migration `0016`, `src/services/v2/v2InventoryFinanceService.ts` (categories, 10 F1 flavours, multi-batch costs, opened/unopened/grams, recipe versions with missing-scoop guard, separate retail sales, asset-vs-COGS accounting, private supporting slip attachments).
  4. `V2.13`–`V2.15`: Owner 4-section Action Dashboard + Coach Personal/Coach Mode + Reward Widget + Customer eligibility-filtered Promotional Carousel & SmartServe wording alignment.
  5. `V2.16`–`V2.22`: Migration `0017`, `src/services/v2/v2AiService.ts` (Customer AI + Coach AI, EN/TE/Tenglish/HI, ephemeral session-only chat memory cleared on refresh/logout/account/role switch, Owner-triggered progress report generator, 4-scan food plate limiter, emergency AI kill switch, updated `supabase/functions/ai-gateway/index.ts`).
  6. `V2.23`–`V2.24`: Complete `en`/`te`/`hi` translation additions + UI/UX polish (`V2BusinessHubPage.tsx`, `V2AiStudioPanel.tsx`, `OwnerNetworkCard.tsx`, `CoachModeSwitch.tsx`).
  7. `V2.25`–`V2.27`: Final SQL DB integrity verification (`0001`–`0017` + ALL SQL suites incl. `08_v2_business_rewards_recipes_ai.sql`), comprehensive `tests/unit/v2BusinessAndAi.test.ts`, Playwright E2E across 8 viewports (`320px`–`1920px`), secret scan, lint, typecheck, production build, and ALL 23 docs!
