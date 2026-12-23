# SVH 360 / NutriClub — V2 Recipe Configuration & Automatic Deduction

- **Default Configurable References**:
  - Shake: **3 scoops Formula 1** (500 g ref) + **2 scoops Shake Mate** (500 g ref) + **1 scoop Protein** (200 g ref).
  - Afresh: **1 g per serving** (~40 g ref).
- **Missing Scoop-Weight Guard**: `recipe_version_ingredients.grams_per_scoop` defaults to `NULL`. `calculateRecipeServingCost()` **refuses inaccurate automatic gram deduction** until the owner verifies physical scoop weights!
- **Historical Versioning**: `recipe_versions` stores `version_no`, `effective_from`, and `is_active`; changing a recipe creates a new version so historical `serving_consumption` cost records never shift.
- **Formula**: `Ingredient usage = scoops × verified grams_per_scoop`, `Cost/g = batch_cost / pack_grams`, decimal-safe rounding to 3 decimal places.
