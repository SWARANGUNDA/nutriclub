# SVH 360 / NutriClub — Automatic Monthly Carry-Forward (`V2.1`)

## 1. Zero Mandatory Month-End Counting
Owners do **not** need to count shelves at the end of every month or manually reset stock quantities.

At calendar month boundaries (`YYYY-MM`, timezone `Asia/Kolkata`), `generateMonthlyCarryForward` (and SQL table `monthly_inventory_summaries`) derives:
- **Opening Containers & Value**: Net balance of active movements occurring **before** the start of `periodMonth` (`occurredAt.slice(0, 7) < periodMonth`), preserving original batch acquisition costs.
- **Period Purchases**: `PURCHASE` + `OPENING_STOCK` in `periodMonth`.
- **Period Completed**: `CONTAINER_COMPLETED` in `periodMonth`.
- **Period Retail Sold**: `RETAIL_SALE` in `periodMonth`.
- **Period Losses**: `DAMAGED`, `EXPIRED`, `MISSING` in `periodMonth`.
- **Period Complimentary**: `COMPLIMENTARY` in `periodMonth`.
- **Closing Containers & Value**: Carried forward automatically as next month's opening balance.

## 2. Worked Example (`TEST 6` + `TEST 7`)
- **January**: Purchased 20 F1 @ ₹1,200 → Completed 12 → Retail sold 3 → Closing: **5 containers (`₹6,000`)**.
- **February**: Opening automatically **5 containers (`₹6,000`)** + New purchase 5 @ ₹1,400 (`₹7,000`) → Total available: **10 containers (`₹13,000`)**. Both batch acquisition costs remain distinct and immutable.

## 3. Optional Reconciliation
Owners may run a physical check whenever desired and record discrepancies as explicit `MISSING` or `STOCK_ADJUSTMENT` movements with mandatory written reasons. Historical closing summaries are never silently rewritten.
