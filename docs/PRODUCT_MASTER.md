# SVH 360 / NutriClub — Central Product Master (`V2.1`)

> **Source Verification Status**: **VERIFIED & IMPORTED (2026-12-23)** from both owner-supplied reference documents:
> - `product specification.pdf` (**260 pages**, 34 product families / **55 individual SKUs**)
> - `vritilife.pdf` (**43 pages**, 4 Vritilife Skincare SKUs enriched with directions & botanical ingredients)
>
> **Zero Invented Data**: Commercial purchase/selling prices and MRPs are **not** stored or hardcoded on `product_master`; record actual invoice values per purchase under `Purchases & Investment`. Dinoshake SKUs `1279` and `1236` are listed together on `product specification.pdf` p.123 (`"Chocolate & Strawberry"` on p.127 without SKU-to-flavour pairing), so their flavour explicitly reads `"Chocolate / Strawberry (see pack)"`.

## 1. Schema & Code Sources
- **SQL Tables / Migrations**: `public.product_master` in [0018_v21_container_inventory_and_product_master.sql](file:///c:/Users/swara/OneDrive/Desktop/SNC/supabase/migrations/0018_v21_container_inventory_and_product_master.sql) + full 55-SKU metadata upsert in [0019_v21_full_pdf_product_master.sql](file:///c:/Users/swara/OneDrive/Desktop/SNC/supabase/migrations/0019_v21_full_pdf_product_master.sql) *(preserves immutable `0001`–`0018`)*
- **Frontend Seed**: `VERIFIED_PRODUCT_MASTER` (55 SKUs) & `V21_DEFAULT_CATEGORIES` (12 categories) in [productMasterData.ts](file:///c:/Users/swara/OneDrive/Desktop/SNC/src/services/v21/productMasterData.ts)
- **UI Console**: `Product Master (55 SKUs)` tab in [ContainerInventoryHubPage.tsx](file:///c:/Users/swara/OneDrive/Desktop/SNC/src/features/v21/ContainerInventoryHubPage.tsx) (`/admin/container-inventory`) with category filter and expandable **Details** panel (Description, Key Ingredients, Usage/Prep, Allergens, Precautions, FAQs, Source PDF & Page Citation, Last Verified Date).

### Strict SKU Storage Rule
- `sku` is stored strictly as **`TEXT` (`UNIQUE`)** to preserve leading zeros (`082K`, `080K`, `0111`, `0077`, `0006`, `0065`, `0020`, `0064`) and alphanumeric suffixes (`183K`, `287K`, `406K`–`409K`, `025K`, `051K`, `046K`, `316K`, `127K`, `175K`, `426K`, `031K`, `507K`, `186K`, `109K`, `115K`, `275K`–`277K`, `315K`).

## 2. All 55 Verified SKUs (34 Product Families)

### Formula 1 — 500 g & 750 g (13 SKUs • `product specification.pdf` p.25)
- **500 g (9)**: `1239` Strawberry, `1247` Vanilla, `082K` Banana Caramel, `1248` Dutch Chocolate, `4114` Kulfi, `1249` Mango, `1269` Orange Cream, `287K` Paan, `154K` Rose Kheer
- **750 g (4)**: `406K` Mango, `407K` Vanilla, `408K` Rose Kheer, `409K` Kulfi

### Afresh Energy Drink Mix — 50 g (7 SKUs • `product specification.pdf` p.199)
`230K` Kashmiri Kahwa, `1295` Lemon, `1291` Ginger, `080K` Tulsi, `1294` Elaichi, `1238` Cinnamon, `1296` Peach

### Personalized Protein Powder & ShakeMate (3 SKUs)
- `1233` Personalized Protein Powder 200 g (p.33)
- `1569` Personalized Protein Powder 400 g (p.33)
- `183K` ShakeMate 500 g (p.40)

### Weight Management (4 SKUs)
- `1232` Formula 2 Multivitamin, Mineral & Herbal Tablets Plus — 90 Tablets (p.46)
- `0111` Cell-U-Loss — 90 Tablets (p.53)
- `3123` Cell Activator — 60 Tablets (p.59)
- `0077` Herbal Control — 90 Tablets (p.65)

### Targeted Nutrition (16 SKUs)
- **Digestive**: `025K` Simply Probiotic 1 g × 30 Sachets (p.72), `0006` Herbal Aloe Concentrate 500 ml (p.78), `1293` Aloe Plus 60 Capsules (p.84), `2865` Active Fiber Complex 200 g (p.90), `1278` Activated Fibre 90 Tablets (p.97)
- **Cardiovascular**: `051K` Beta Heart 15 g × 15 Sachets (p.104), `2637` Niteworks 300 g (p.110), `0065` Herbalifeline 60 Softgels (p.116)
- **Skin Health**: `046K` HN - Skin Booster 10 g × 30 Sachets (p.131), `316K` HN - Skin Booster 300 g Canister (p.131)
- **Bone & Joint**: `0555` Joint Support 90 Tablets (p.139), `0020` Herbalife Calcium Tablets 60 Tablets (p.146)
- **Women's / Men's / Eye / Sleep**: `127K` Woman's Choice 30 Tablets (p.153), `175K` Male Factor+ 60 Tablets (p.161), `0064` Ocular Defense 30 Tablets (p.168), `426K` Sleep Enhance 30 g (p.176)

### Children's Nutrition (2 SKUs)
- `1279` Dinoshake 200 g (p.123 — `"Chocolate / Strawberry (see pack)"`)
- `1236` Dinoshake 200 g (p.123 — `"Chocolate / Strawberry (see pack)"`)

### Sports Nutrition & Energy (3 SKUs)
- `031K` H24 Rebuild Strength 50 g × 10 Sachets (p.184)
- `1458` H24 Hydrate 5 g × 20 Sachets (p.191)
- `507K` Liftoff 5 g × 30 Sachets (p.207)

### Ayurvedic Nutrition (3 SKUs)
- `186K` vritilife Triphala 60 Tablets (p.216)
- `109K` vritilife Brain Health 60 Tablets (p.223)
- `115K` vritilife Immune Health 60 Tablets (p.229)

### Vritilife Skincare (4 SKUs • enriched from `vritilife.pdf`)
- `275K` vritilife Facial Cleanser 100 ml (`vritilife.pdf` p.13)
- `315K` vritilife Facial Toner 100 ml (`vritilife.pdf` p.19)
- `276K` vritilife Facial Serum 30 ml (`vritilife.pdf` p.25)
- `277K` vritilife Moisturizer 100 ml (`vritilife.pdf` p.31)

## 3. Access Control (RLS)
- `product_master`: read-only for `authenticated` users (contains zero private purchase prices or margins); write/import restricted to `is_super_admin()`.
