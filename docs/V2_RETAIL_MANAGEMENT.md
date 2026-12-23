# SVH 360 / NutriClub — V2 Retail Product Sales

- **Tables & RPC (`0016`)**: `retail_sales`, `retail_sale_items`, and atomic `record_retail_sale_atomic()` RPC.
- **Exact Batch Cost**: Every retail line item stores the selected batch's `unit_cost_paise`, `selling_price_paise`, `discount_paise` (supports e.g. 50% purchase discount vs 15% selling discount), `line_total_paise`, and exact `gross_profit_paise` (`net − cost`).
- **Zero Official Comp Logic**: Retail sales never compute distributor ranks, volume points, or official upline payouts.
- **Single Deduction**: Deducts `product_batches.quantity_on_hand` exactly once inside a `FOR UPDATE` row lock (rejecting insufficient stock).
