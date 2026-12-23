# SVH 360 / NutriClub — Product Investment Tracking (`V2.1`)

## 1. Multi-Item Purchase Invoices
Owners record purchases in **`/admin/container-inventory` → `Purchases & Investment`** backed by `purchase_invoices`, `purchase_invoice_items`, and `v21_inventory_batches` (`0018`).

### Captured Fields
- Supplier name & optional `supplier_id`
- Invoice number (`UNIQUE (club_id, invoice_number)` prevents duplicate entry)
- Purchase date (`Asia/Kolkata`)
- Multi-item product lines: SKU (text), product name, category, flavour, pack size, batch number, expiry date, quantity purchased, MRP per unit (optional reference), **optional discount % calculator**, additional line discount, and **directly editable actual final purchase price per container**
- Additional purchase charges (transport/packing)
- Amount paid, calculated `supplier_due_paise`, payment method (`cash`, `upi`, `bank_transfer`, `credit`, `other`), derived payment status (`paid`, `partially_paid`, `pending`)
- Optional invoice photograph path & notes

## 2. No Fixed 50% Discount Assumption
Owners may purchase different SKUs or months at different discounts. The platform **always preserves actual final invoice prices** (`actual_unit_cost_paise` in integer `paise`), never overwriting prior batches. An optional discount % helper computes `mrp * (1 - pct/100)` only when explicitly applied, leaving final unit cost editable.

## 3. Illustrative Multi-Batch Example
| Batch | Product | Qty | Unit Cost | Investment |
|---|---|---|---|---|
| `B1` | Formula 1 Vanilla 500 g | 10 | ₹1,200 | ₹12,000 |
| `B2` | Formula 1 Vanilla 500 g | 5 | ₹1,400 | ₹7,000 |
| Total | — | 15 | Preserved separately | ₹19,000 |

When `B2` costs more than `B1` for the same SKU, V2.1 emits an informational **`cost_increase` alert**.

## 4. Cash Flow vs Inventory Asset
- Saving a purchase increases **remaining inventory value** (`v21_inventory_batches`) and **total purchase investment** (`PURCHASE` movement).
- **Amount paid** reduces cash flow; **unpaid balance** tracks `supplier_due_paise`.
- Purchasing stock does **not** immediately count as an operating loss; cost is recognised only when a container is completed, sold retail, given complimentary, damaged, expired, or marked missing.
