# SVH 360 / NutriClub — V2 Advanced Inventory Management

- **Product Scale**: Supports 30–40+ club products and 10+ Formula 1 flavours across 11 default customizable categories (`Formula 1`, `Shake Mate`, `Protein`, `Afresh`, `Skin Care`, `Children's Nutrition`, `General Nutrition`, `Heart Health`, `Bone Health`, `Eye Health`, `Other Products`).
- **Multi-Batch Cost Preservation**: Every stock purchase creates an independent `product_batches` row preserving its own `unit_cost_paise`, `purchase_discount_bps`, `mfg_date`, `expiry_date`, `container_state` (`unopened` | `opened`), `remaining_grams`, and `supplier_id` — historical prices are never overwritten.
- **Consumption & Controls**: Expiry-first (FEFO) batch selection, wastage tracking, physical stock verification/discrepancies, low-stock and expiry alerts via Action Centre & `InventoryFinancialsPage.tsx`.
