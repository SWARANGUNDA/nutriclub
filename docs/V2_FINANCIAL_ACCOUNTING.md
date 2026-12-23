# SVH 360 / NutriClub — V2 Financial Accounting & Profitability

- **Separated Views**:
  1. Club membership business (`earned_club_revenue` vs `deferred_advance`)
  2. Retail product business (`earned_retail_revenue` vs `retail_cogs`)
  3. Inventory asset valuation (`inventory_asset_purchase` — purchasing stock does **NOT** immediately reduce profit!)
  4. Operating expenses (`business_expenses` with `UNIQUE (club_id, dedup_key)` duplicate guard)
  5. Coach reward expenses (`reward_expense`)
  6. Cash & bank movements (`cash_inflow` / `cash_outflow`)
  7. Customer dues (`outstandingDuesPaise`)
- **Formulas (Integer Paise)**:
  - `Retail Gross Profit = Net Retail Revenue − Retail COGS`
  - `Club Gross Profit = Recognised Club Revenue − Serving COGS`
  - `Operating Profit = Club GP + Retail GP − OpEx − Reward Expenses − Inventory Losses`
- **Verified Example**: Buy `10 × ₹1,000 = ₹10,000` (Inventory Asset / Cash Outflow). Sell `4 × ₹1,500 = ₹6,000` rev, `4 × ₹1,000 = ₹4,000` COGS → **`₹2,000` Retail Gross Profit**, **`6 × ₹1,000 = ₹6,000` Remaining Inventory Asset**.
