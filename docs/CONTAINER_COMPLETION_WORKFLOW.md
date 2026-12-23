# SVH 360 / NutriClub — Container Completion Workflow (`V2.1`)

## 1. Objective
Allow a non-technical nutrition centre owner to record an empty product container in **2–3 taps** without counting stock, weighing powder, or re-entering purchase prices.

## 2. Primary Action: `Empty Container` / `Completed +1`
Route: **`/admin/container-inventory`** → Tab **`Empty Container (+1)`** (also linked directly from the Owner Dashboard quick-action strip and Command Palette).

### Workflow Steps
1. Open **Empty Container** (frequently completed & pinned products appear first).
2. Search or filter by category / flavour / SKU.
3. Tap **`Completed +1`** (`పూర్తయింది +1` / `पूरा हुआ +1`).
4. System automatically resolves:
   - Club & branch
   - Product, SKU, flavour, pack size
   - Selected batch (with automatic **FEFO** earliest-expiry suggestion and **FIFO** earliest-purchase fallback via `suggestBatchFefoFifo`)
   - Actual historical batch `unit_cost_paise` (zero re-entry!)
   - Quantity completed (default `1`; multi-container completion supported via the `Inventory & 10 Actions` tab)
   - Timestamp, actor user ID, idempotency key
5. Reduces `quantity_remaining` by `1` (blocking zero/negative stock).
6. Inserts immutable `CONTAINER_COMPLETED` movement + `container_completions` record.
7. Updates recognised completed container cost, monthly consumption, remaining inventory value, and `"Estimated Operating Profit — Container Completion Basis"`.
8. Shows an immediate **Undo** button / Recently Completed History reversal action.

## 3. Immediate Undo / Reversal Flow
- Clicking **Undo** calls `reverseMovement` (or RPC `reverse_inventory_movement_atomic`).
- Atomically restores `quantity_remaining`, marks the original completion with `reversed_at` / `reversedByMovementId`, and appends a permanent **`REVERSAL`** movement row.
- Double-reversal is blocked (`Movement already reversed`).
- Prevents reversing a `PURCHASE`/`CUSTOMER_RETURN` if doing so would push stock negative.

## 4. Duplicate & Offline Sync Safety
- Every completion request carries a unique `idempotencyKey`.
- Replaying the same request (double-click, network retry, repeated offline sync) returns the **existing movement ID** without deducting stock a second time.

## 5. All 10 Quick Actions on Every Product Card
1. `Mark Completed` (`CONTAINER_COMPLETED`)
2. `Add Stock` (`PURCHASE`)
3. `Retail Sale` (`RETAIL_SALE`)
4. `Complimentary` (`COMPLIMENTARY`)
5. `Damaged` (`DAMAGED`)
6. `Expired` (`EXPIRED`)
7. `Missing` (`MISSING` — reason required)
8. `Return Supplier` (`SUPPLIER_RETURN`)
9. `Correction` (`STOCK_ADJUSTMENT` — reason required)
10. `View History` (shows filtered movements for that batch)
