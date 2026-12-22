# SVH 360 — P14 Pending Business & External Decisions

Items intentionally NOT invented by engineering — require owner, legal, or tax sign-off before general commercial launch (see also `docs/OPEN_DECISIONS.md`):

1. **Membership Cancellation & Refund Proration Policy**: Exact rules for partial refunds when a monthly member cancels mid-cycle (per-serving deduction vs. flat admin fee vs. non-refundable).
2. **Carry-Forward Limits**: Maximum number of unused Shake/Afresh servings allowed to roll over into a renewed monthly pass, and expiry deadline.
3. **Freeze Duration Limits**: Maximum days a membership can remain frozen per year and whether expiry extends automatically during freeze.
4. **Optional vs. Mandatory Body Analysis Metrics**: Currently `bodyReportSchema` requires all 8 metrics (Weight, Height, Body Fat, Visceral Fat, Subcutaneous Fat, BMR, Metabolic Age, Skeletal Muscle). Confirm whether basic scales without BMR/Subcutaneous Fat should be accepted.
5. **Multi-Branch Accounting Isolation**: Confirm whether branches share one club ledger/staff pool or require strict per-branch RLS isolation (`branch_id` foreign keys across sales/batches/attendance).
6. **GST Registration & Invoice Tax Rates**: Exact HSN/SAC codes and GST basis points (`gst_rate_bps`) for SaaS subscriptions and club nutrition plans.
7. **DPDP Legal Policies & Statutory Retention**: Qualified counsel review of draft Privacy Notice, Terms & Conditions, AI Disclaimers, Grievance Officer details, and data retention durations.
8. **Hardware & Third-Party Partners**: Vendor model selection for physical Bluetooth smart scales (`0x181D`), webhook partner signing contracts, and whether/when to budget for official WhatsApp Business API vs. free assisted `wa.me`.
9. **Major Dependency Upgrade Window**: Dedicated branch to upgrade `i18next@27`, `zod@4`, `vitest@5`, and `jsdom@29` (clearing remaining `npm audit` advisories without breaking changes).
