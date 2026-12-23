# SVH 360 / NutriClub — V2.1 Inventory Business Rules

> **Authoritative Policy**: V2.1 **supersedes** all prior scoop-based, gram-based, recipe-based, and estimated-shakes-per-container inventory deductions in active business workflows.

## 1. Two Strictly Independent Systems
| Concern | System | What Changes It |
|---|---|---|
| Customer serving entitlement (`f1Remaining`, `afreshRemaining`) | Membership Wallet / SmartServe | Confirmed `SERVED` order, authorised manual adjustment |
| Physical product container inventory (`quantity_remaining`) | Container-Completion Ledger (`inventory_movements`) | Explicit container events (`PURCHASE`, `CONTAINER_COMPLETED`, `RETAIL_SALE`, `COMPLIMENTARY`, `DAMAGED`, `EXPIRED`, `MISSING`, `SUPPLIER_RETURN`, `CUSTOMER_RETURN`, `STOCK_ADJUSTMENT`, `REVERSAL`) |

**Non-negotiable invariant**: Marking attendance, generating a SmartServe token, or serving a Formula 1 shake / Afresh **MUST NEVER deduct physical product inventory**. In PostgreSQL (`0018`), `public.deduct_order_inventory_fefo(...)` is preserved only as a safe backward-compatible no-op returning `0`.

## 2. Removed / Disabled Complexity in Active Workflows
- Scoop-to-gram conversions and grams-per-serving calculations.
- Automatic ingredient-level or recipe-based inventory deductions.
- Estimated shakes per container / estimated shakes per kit.
- Remaining powder weight tracking.
- Mandatory monthly physical stock counting or mandatory daily consumption forms.
- Deduction on merely **opening** a container (unfinished containers remain in tracked stock until marked completely empty).

Legacy database tables (`product_recipes`, `recipe_versions`, `recipe_ingredients`, `serving_consumption`) are preserved read-only so historical records remain intact without destructive drops.

## 3. Authoritative Movement Ledger (`inventory_movements`)
Every stock change emits exactly one immutable row in `inventory_movements` (12 movement types):
1. `OPENING_STOCK` (+)
2. `PURCHASE` (+)
3. `CONTAINER_COMPLETED` (-)
4. `RETAIL_SALE` (-)
5. `COMPLIMENTARY` (-)
6. `DAMAGED` (-)
7. `EXPIRED` (-)
8. `MISSING` (-) — requires written reason
9. `SUPPLIER_RETURN` (-)
10. `CUSTOMER_RETURN` (+)
11. `STOCK_ADJUSTMENT` (+/-) — requires written reason
12. `REVERSAL` (negates original `quantity_delta`) — preserves original audit row

## 4. Safety & Confidentiality Rules
- **Zero negative stock**: `CHECK (quantity_remaining >= 0)` plus `FOR UPDATE` row locking in `mark_container_completed_atomic` and explicit check in `v21InventoryService`.
- **Idempotency**: `UNIQUE (club_id, idempotency_key)` prevents double-click and repeated offline-sync duplicates.
- **No silent overwrites**: Repeated purchases of the same SKU at different unit costs create distinct `v21_inventory_batches` rows so every historical acquisition cost is preserved.
- **Strict Confidentiality**: `purchase_invoices`, `purchase_invoice_items`, `v21_inventory_batches`, `inventory_movements`, `container_completions`, `monthly_inventory_summaries`, and `inventory_alerts` allow access strictly to `club_admin` via RLS (customers and unauthorized coaches see **0 rows**; `mark_container_completed_atomic` allows authorised staff to record an empty container without leaking purchase costs).

## 5. Alerts & Completion-Frequency Forecasting
- Alerts cover low stock, out of stock, expiring soon (≤ 45 days), expired, purchase cost increases vs prior batch, negative-stock attempts, and duplicate completion attempts.
- Reorder forecasting uses **average monthly completed containers** (`avgMonthlyConsumption - currentRemaining`), never scoop counts. Forecasts are clearly labeled as estimates and show an honest notice when historical months are insufficient.
