# SVH 360 / NutriClub — Retail Product Management (`V2.1`)

> Complements [V2_RETAIL_MANAGEMENT.md](file:///c:/Users/swara/OneDrive/Desktop/SNC/docs/V2_RETAIL_MANAGEMENT.md) with V2.1 container-level movement integration (`RETAIL_SALE`).

## 1. Retail Sale Workflow
Selling a container to a customer for home consumption creates a **`RETAIL_SALE`** movement against the actual source batch — completely separate from **`CONTAINER_COMPLETED`** (club serving usage).

### Effects of Recording a Retail Sale
- Reduces `v21_inventory_batches.quantity_remaining` by the sold container count (zero negative stock).
- Captures `unit_cost_paise` (actual batch purchase cost — never flat estimated % cost).
- Captures `retail_revenue_paise` (final net selling price × quantity).
- Computes exact **`Retail Gross Profit = Retail Revenue - Retail Product Cost`**.
- Records optional `customerId`, `customerName`, and `originalCoachId` for customer purchase history and coach-associated retail reporting (no official distributor compensation/volume points/ranks!).
- **Does NOT** increment completed club container count.

## 2. Example (`TEST 5`)
- Source batch purchase cost: `₹1,200 / container`
- Customer selling price: `₹1,800 / container`
- Qty sold: `2`
- Retail revenue: `₹3,600` | Retail COGS: `₹2,400` | Retail Gross Profit: `₹1,200`
- Remaining containers decrease by `2` (exact single deduction).

## 3. Loss & Return Distinction
- `CUSTOMER_RETURN` restores stock (`+qty`) cleanly as a separate movement.
- `DAMAGED`, `EXPIRED`, and `MISSING` deduct stock and record inventory loss — **zero** retail revenue and **zero** normal club consumption.

## 4. Confidentiality
Customers and unauthorised coaches cannot view actual batch purchase costs, retail margins, or club profit summaries (enforced in both `v21InventoryService` role checks and `0018` RLS policies).
