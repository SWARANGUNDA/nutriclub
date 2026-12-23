# SVH 360 / NutriClub — Financial Calculations (`V2.1`)

> **Mandatory Disclosure Label**: Monthly profitability computed from empty-container events is ALWAYS displayed as:  
> **`"Estimated Operating Profit — Container Completion Basis"`**  
> Partially consumed open containers shift recognised cost between periods. This is an internal owner management metric — **not** exact ingredient-level costing or audited statutory financial statements.

## 1. Exact Monetary Arithmetic
All monetary fields use **integer `paise` (`BIGINT` in PostgreSQL, integer values in TypeScript)**. Floating-point math is prohibited for money.

## 2. Core Formulas (`computeV21ProfitSummary`)
- **Total Purchase Investment** = `SUM(total_cost_paise)` for active `PURCHASE` + `OPENING_STOCK` movements
- **Remaining Inventory Value** = `SUM(batch.quantity_remaining * batch.unit_cost_paise)`
- **Completed Product Cost** = `SUM(total_cost_paise)` for active `CONTAINER_COMPLETED` movements
- **Retail Product Cost (COGS)** = `SUM(total_cost_paise)` for active `RETAIL_SALE` movements
- **Damaged & Expired Loss** = `SUM(total_cost_paise)` for active `DAMAGED` + `EXPIRED` movements
- **Missing Product Loss** = `SUM(total_cost_paise)` for active `MISSING` movements
- **Complimentary Product Cost** = `SUM(total_cost_paise)` for active `COMPLIMENTARY` movements
- **Club Gross Profit Estimate** = `Recognised Club Revenue - Completed Product Cost`
- **Retail Gross Profit** = `Net Retail Revenue - Retail Product Cost`
- **Total Gross Profit Estimate** = `Club Gross Profit Estimate + Retail Gross Profit`
- **Net Operating Profit Estimate** = `Total Gross Profit Estimate - Operating Expenses - Coach Reward Expenses - Complimentary Cost - Damaged/Expired Loss - Missing Loss`
- **Net Operating Margin (%)** = `Total Revenue > 0 ? (Net Operating Profit Estimate / Total Revenue) * 100 : 0` (safe zero-revenue guard)

## 3. Zero Double-Counting Reconciliation Identity
```text
Total Purchase Investment
  = Completed Container Cost
  + Retail Product Cost
  + Damaged / Expired Losses
  + Missing Losses
  + Complimentary Product Cost
  + Remaining Inventory Value
```
Verified example (`TEST 12`): `₹12,000 = ₹3,600 (3 completed) + ₹2,400 (2 retail sold) + ₹6,000 (5 remaining)`.

- **Never** subtract both `Total Purchase Investment` and `Completed Product Cost` from revenue.
- **Never** double-count coach rewards or inventory losses inside manual operating expenses.
- Reversed movements (`reversedByMovementId` set) and `REVERSAL` rows are excluded from active sums while remaining permanently visible in the audit ledger.

## 4. Revenue, Cash Flow & Dues Separation
- **Business Overview Dashboard** displays 5 distinct sections:
  - `A — Investment` (total purchases, stock value, supplier dues)
  - `B — Consumption` (completed containers & cost, retail COGS, losses)
  - `C — Earnings` (club revenue, retail revenue, pending customer dues)
  - `D — Profit` (`Estimated Operating Profit — Container Completion Basis` + margin %)
  - `E — Cash Flow` (amount paid for purchases vs collections & supplier dues)
- **Unpaid invoices are never counted as cash collected.** Advance membership collections remain separated from earned revenue pending final accountant policy sign-off (see `docs/V2_OPEN_DECISIONS.md`).
