# SVH 360 / NutriClub — V2 Open Business Decisions

> Engineering never invents unconfirmed financial, reward, or operational policies. All parameters below remain **configurable in database tables** (`club_business_settings`, `coach_reward_rules`, `membership_plans`, `recipe_versions`) until confirmed by the SVH Nutrition Centre owner and qualified legal/tax advisors.

| # | Decision Area | Current Safe Configurable Default | Status |
|---|---|---|---|
| 1 | Exact 5-customer Level 1 reward (type & value) | Configurable placeholder label `"Level 1 Club Recognition (TBD by Owner)"`, cost `0 paise` | Business decision pending |
| 2 | Exact 10-customer Level 2 reward (type & value) | Configurable placeholder label `"Level 2 Couple/Outing Reward (TBD by Owner)"`, cost `0 paise` | Business decision pending |
| 3 | Higher reward milestones (15, 20, 25+) | Dynamic CRUD in `coach_reward_rules`; none auto-enabled beyond 5 & 10 | Business decision pending |
| 4 | Membership calendar validity vs. visit validity | Trial: 4 days; Monthly: 30 days; Daily Combo: 1 day (`membership_plans.duration_days`) | Business decision pending |
| 5 | Unused membership serving carry-forward | Disabled (`allow_carry_forward = false`) | Business decision pending |
| 6 | Membership freeze duration & auto-extension policy | Owner-triggered manual freeze/resume; no max-day cap hardcoded | Business decision pending |
| 7 | Trial ₹1,000 adjustment during conversion to Monthly | No automatic discount applied on conversion; owner chooses price | Business decision pending |
| 8 | Support arrangements when original referring coach is inactive | Original coach attribution preserved permanently; reassigning active support requires owner policy | Business decision pending |
| 9 | Refund-related reward adjustments (after qualification) | Automatically flags qualification as `flagged_refund_review` for owner review — zero auto-clawback | Business decision pending |
| 10 | Renewal reward policies | Disabled (0 qualifications on renewals) | Business decision pending |
| 11 | Reactivation reward policies | Disabled (0 qualifications on reactivations) | Business decision pending |
| 12 | Verified grams per scoop for F1, Shake Mate, Protein | **Superseded by V2.1 Container-Completion Inventory** — zero scoop/gram/estimated-serving deductions in active workflows; legacy `recipe_versions` retained read-only with `NULL` guard | Superseded (V2.1) |
| 13 | General AI chat request limits (customer & coach) | Configurable in `club_business_settings` (default 20/day customer, 30/day coach) | Business decision pending |
| 14 | Food scanner limit reset interval | Default 4 scans per `monthly` period (configurable: `daily`/`weekly`/`monthly`) | Business decision pending |
| 15 | Final membership revenue recognition policy | Advance collections tracked separately from earned revenue (`deferred_advance` vs `earned_revenue` ledger entries); owner accountant decides exact recognition schedule | Business decision pending |
| 16 | External AI provider data retention | Gemini API terms/paid tier vs free-tier synthetic dev data restriction — do not send live PHI/PII until verified | External legal/provider review |
| 17 | Optional vs. mandatory body-analysis fields for basic scales | Support notes & optional skeletal muscle %; confirm final minimum set per device model | Business decision pending |
| 18 | Official product PDFs (`product specification.pdf`, `vritilife.pdf`) | **Imported 2026-12-23**: All 55 verified SKUs extracted verbatim with page citations into `productMasterData.ts` & `0019`. Dinoshake `1279` vs `1236` flavour pairing not separated in PDF p.123 — owner to confirm on physical canister | Resolved (verify `1279`/`1236` canister label) |
| 19 | Container-completion batch cost selection when physical label is unreadable | Defaults to FEFO suggestion (earliest expiry) with FIFO fallback and explicit batch selector; owner confirms physical container match | Operational decision |
| 20 | Live Supabase PostgREST wiring for `v21InventoryService` | SQL schema & atomic RPCs (`0018`: `mark_container_completed_atomic`, `reverse_inventory_movement_atomic`) are ready; client currently runs strictly behind `assertDemoAllowed()` pending staging/Supabase credentials | External env pending |
