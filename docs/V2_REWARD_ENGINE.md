# SVH 360 / NutriClub — V2 Internal Coach Reward Engine

- **Replaces 5% Auto Commission**: Uses milestone-based internal club rewards configured in `coach_reward_rules` (`0015`).
- **Strict Qualification Criteria**:
  1. Genuinely new customer (`UNIQUE (club_id, customer_id)` in `referral_qualifications`).
  2. Original referring coach present (`original_referring_coach_id IS NOT NULL`).
  3. Qualifying membership (`monthly` or `custom` — NOT trials, daily combos, renewals, reactivations, or retail sales).
  4. **Full agreed payment received AND verified** (`amount_due_paise = 0`).
- **Qualification Date**: Uses the full-payment verification date in `Asia/Kolkata` timezone (cross-month instalments qualify in the month final payment completes).
- **Highest-Milestone-Only (Non-Stacking)**: Achieving 10 qualified customers awards Level 2 ONLY (never two Level 1s); enforced via `UNIQUE (club_id, coach_id, period_month)` on `coach_reward_issuances`.
- **Monthly Reset / Lifetime Accumulation**: Monthly active counts reset on the 1st of each month (`Asia/Kolkata`); lifetime count never resets.
- **Refund Handling**: `flag_referral_qualification_for_refund()` marks affected rows `flagged_refund_review` for owner decision without auto-clawback.
