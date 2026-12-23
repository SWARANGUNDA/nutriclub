# SVH 360 / NutriClub — V2 Membership Management

- **Supported Plan Types**: `daily_combo` (`₹250`, 1 F1 + 1 Afresh), `trial` (`₹1,000`, 4 days), `monthly` (`₹6,500`, 30 F1 + 30 Afresh), and `custom`.
- **Separate Operational Entities**: Membership purchase, activation, attendance, Shake consumption, Afresh consumption, payment instalments, inventory deduction, renewal, cancellation, and adjustments remain independently auditable.
- **Deferred Deduction**: QR/manual attendance records arrival only; `SERVED` order confirmation deducts exact quantities once.
- **Unresolved Policies Preserved Configurable**: Carry-forward (`allow_carry_forward = false`), freeze duration limits, and trial conversion discounts remain configurable rather than hardcoded (see `docs/V2_OPEN_DECISIONS.md`).
