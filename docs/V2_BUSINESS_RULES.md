# SVH 360 / NutriClub — V2 Business Rules

- **Excluded Official Company Compensation**: SVH 360 NEVER calculates official distributor commissions, bonuses, royalty checks, pin/VP/level qualifications, or automatic recruitment payouts.
- **Disabled 5% Auto Commission**: `commission_rules` (`applies_to = 'membership_sale'`) disabled in `0015` and `p1Financials.ts` / `p1SyntheticData.ts`; historical `commissions` records preserved intact for audit.
- **Default Plans (Independently Configurable per Club)**:
  - **Daily Combo**: `₹250` — 1 Formula 1 shake + 1 Afresh serving (recorded separately).
  - **Four-Day Trial**: `₹1,000` — 4 shakes + 4 Afresh + Day 1 & Day 4 analysis.
  - **Monthly Membership**: `₹6,500` — 30 shakes + 30 Afresh + weekly analysis.
  - **Custom Plans**: Owner-configured price, servings, validity, discounts & rewards.
- **Serving Deduction Rule**: Attendance check-in & token creation NEVER deduct servings; only confirmed `SERVED` orders deduct exact quantities once (idempotency-key protected). Cancelled unserved orders deduct zero. Discarded prepared drinks log as wastage.
- **Timezone & Currency**: `Asia/Kolkata` and `INR` integer `paise` (`BIGINT`).
- **AI Scope Rule**: Zero AI subscriptions, zero AI paywalls, zero ₹200 AI packages, zero persistent AI chat history.
