/**
 * SVH 360 / NutriClub — V2.1 Central Product Master Database
 * Extracted verbatim from uploaded owner reference documents:
 *  - `product specification.pdf` (260 pages, 34 product families / 55 verified SKUs)
 *  - `vritilife.pdf` (43 pages, 4 Vritilife Skincare SKUs enriched with directions & botanicals)
 * SKUs are stored strictly as strings to preserve leading zeros and alphanumeric suffixes.
 * Zero invented commercial purchase prices, selling prices, or MRP values.
 * Last verified on: 2026-12-23.
 */

export const V21_DEFAULT_CATEGORIES = [
  'Formula 1',
  'ShakeMate',
  'Personalized Protein Powder',
  'Afresh',
  'Weight management',
  'Sports nutrition',
  'Energy and hydration',
  'Targeted nutrition',
  'Ayurvedic nutrition',
  'Skin care',
  "Children's nutrition",
  'Other products',
] as const;

export interface ProductFaqItem {
  q: string;
  a: string;
}

export interface ProductMasterItem {
  sku: string; // Stored strictly as text to preserve leading zeros / alphanumeric suffixes
  productName: string;
  brand: string;
  category: string;
  subcategory: string;
  variant: string;
  flavour: string;
  packSize: string;
  measurementUnit: 'g' | 'ml' | 'units';
  imageUrl: string;
  description: string;
  ingredientsText: string;
  preparationInstructions: string;
  usageInstructions: string;
  precautionsText: string;
  allergensText: string;
  faqs: ProductFaqItem[];
  sourceDocument: string;
  sourcePageNumber: number | null;
  lastVerifiedOn: string | null;
  isActive: boolean;
}

export const VERIFIED_PRODUCT_MASTER: ProductMasterItem[] = [
  {
    "sku": "1239",
    "productName": "Formula 1 Nutritional Shake Mix",
    "brand": "Herbalife (Reference PDF)",
    "category": "Formula 1",
    "subcategory": "Meal Replacement",
    "variant": "500 g",
    "flavour": "Strawberry",
    "packSize": "500",
    "measurementUnit": "g",
    "imageUrl": "/images/product-formula1.jpg",
    "description": "Formula 1 is a nutritious meal replacement that provides nutritionally-relevant amounts of macro and micronutrients in a single serving and is intended to support weight control and management as part of an overall lifestyle program, which includes a healthy, balanced diet and physical activity.",
    "ingredientsText": "Soy protein isolate, dietary fiber, 19 vitamins & minerals (see label for full list).",
    "preparationInstructions": "Gently shake the canister prior to each use as contents may settle. INSTRUCTION FOR USE: For meal replacement simply blend, shake or stir 25 g (3 scoops *) of Formula 1 with 300 ml of skimmed milk OR 25 g (3 scoops) of Formula 1 with 27g (2 scoops*) of ShakeMate with 300 ml water and enjoy. Not to exceed the recommended daily usage.",
    "usageInstructions": "Gently shake the canister prior to each use as contents may settle. INSTRUCTION FOR USE: For meal replacement simply blend, shake or stir 25 g (3 scoops *) of Formula 1 with 300 ml of skimmed milk OR 25 g (3 scoops) of Formula 1 with 27g (2 scoops*) of ShakeMate with 300 ml water and enjoy. Not to exceed the recommended daily usage. For Weight Control: Repla",
    "precautionsText": "This product is not for parenteral use. The product is not to be used by pregnant, nursing, and lactating women or children under 5 years, adolescents and elderly, except when medically advised by physician or certified dietician or nutrition professional.",
    "allergensText": "Formula 1 Nutritional Shake Mix contains MILK, SOY and OATS ingredients.",
    "faqs": [
      {
        "q": "What are the unique features and health benefits of Formula 1 Nutritional Shake Mix?",
        "a": "• Formula 1 Nutritional Shake Mix is a nutritious meal replacement • Formula 1 Nutritional Shake Mix is a delicious meal, packed with high quality protein, dietary fiber, vitamins and minerals • Formula 1 Nutritional Sha"
      },
      {
        "q": "Is Formula 1 Nutritional Shake Mix only for people trying to control/manage weight?",
        "a": "• No. Formula 1 Nutritional Shake Mix work as an excellent complement to other healthy diet elements, and they can also be an effective weight management tool together with a lifestyle which includes a healthy, balanced"
      }
    ],
    "sourceDocument": "product specification.pdf",
    "sourcePageNumber": 25,
    "lastVerifiedOn": "2026-12-23",
    "isActive": true
  },
  {
    "sku": "1247",
    "productName": "Formula 1 Nutritional Shake Mix",
    "brand": "Herbalife (Reference PDF)",
    "category": "Formula 1",
    "subcategory": "Meal Replacement",
    "variant": "500 g",
    "flavour": "Vanilla",
    "packSize": "500",
    "measurementUnit": "g",
    "imageUrl": "/images/product-formula1.jpg",
    "description": "Formula 1 is a nutritious meal replacement that provides nutritionally-relevant amounts of macro and micronutrients in a single serving and is intended to support weight control and management as part of an overall lifestyle program, which includes a healthy, balanced diet and physical activity.",
    "ingredientsText": "Soy protein isolate, dietary fiber, 19 vitamins & minerals (see label for full list).",
    "preparationInstructions": "Gently shake the canister prior to each use as contents may settle. INSTRUCTION FOR USE: For meal replacement simply blend, shake or stir 25 g (3 scoops *) of Formula 1 with 300 ml of skimmed milk OR 25 g (3 scoops) of Formula 1 with 27g (2 scoops*) of ShakeMate with 300 ml water and enjoy. Not to exceed the recommended daily usage.",
    "usageInstructions": "Gently shake the canister prior to each use as contents may settle. INSTRUCTION FOR USE: For meal replacement simply blend, shake or stir 25 g (3 scoops *) of Formula 1 with 300 ml of skimmed milk OR 25 g (3 scoops) of Formula 1 with 27g (2 scoops*) of ShakeMate with 300 ml water and enjoy. Not to exceed the recommended daily usage. For Weight Control: Repla",
    "precautionsText": "This product is not for parenteral use. The product is not to be used by pregnant, nursing, and lactating women or children under 5 years, adolescents and elderly, except when medically advised by physician or certified dietician or nutrition professional.",
    "allergensText": "Formula 1 Nutritional Shake Mix contains MILK, SOY and OATS ingredients.",
    "faqs": [
      {
        "q": "What are the unique features and health benefits of Formula 1 Nutritional Shake Mix?",
        "a": "• Formula 1 Nutritional Shake Mix is a nutritious meal replacement • Formula 1 Nutritional Shake Mix is a delicious meal, packed with high quality protein, dietary fiber, vitamins and minerals • Formula 1 Nutritional Sha"
      },
      {
        "q": "Is Formula 1 Nutritional Shake Mix only for people trying to control/manage weight?",
        "a": "• No. Formula 1 Nutritional Shake Mix work as an excellent complement to other healthy diet elements, and they can also be an effective weight management tool together with a lifestyle which includes a healthy, balanced"
      }
    ],
    "sourceDocument": "product specification.pdf",
    "sourcePageNumber": 25,
    "lastVerifiedOn": "2026-12-23",
    "isActive": true
  },
  {
    "sku": "082K",
    "productName": "Formula 1 Nutritional Shake Mix",
    "brand": "Herbalife (Reference PDF)",
    "category": "Formula 1",
    "subcategory": "Meal Replacement",
    "variant": "500 g",
    "flavour": "Banana Caramel",
    "packSize": "500",
    "measurementUnit": "g",
    "imageUrl": "/images/product-formula1.jpg",
    "description": "Formula 1 is a nutritious meal replacement that provides nutritionally-relevant amounts of macro and micronutrients in a single serving and is intended to support weight control and management as part of an overall lifestyle program, which includes a healthy, balanced diet and physical activity.",
    "ingredientsText": "Soy protein isolate, dietary fiber, 19 vitamins & minerals (see label for full list).",
    "preparationInstructions": "Gently shake the canister prior to each use as contents may settle. INSTRUCTION FOR USE: For meal replacement simply blend, shake or stir 25 g (3 scoops *) of Formula 1 with 300 ml of skimmed milk OR 25 g (3 scoops) of Formula 1 with 27g (2 scoops*) of ShakeMate with 300 ml water and enjoy. Not to exceed the recommended daily usage.",
    "usageInstructions": "Gently shake the canister prior to each use as contents may settle. INSTRUCTION FOR USE: For meal replacement simply blend, shake or stir 25 g (3 scoops *) of Formula 1 with 300 ml of skimmed milk OR 25 g (3 scoops) of Formula 1 with 27g (2 scoops*) of ShakeMate with 300 ml water and enjoy. Not to exceed the recommended daily usage. For Weight Control: Repla",
    "precautionsText": "This product is not for parenteral use. The product is not to be used by pregnant, nursing, and lactating women or children under 5 years, adolescents and elderly, except when medically advised by physician or certified dietician or nutrition professional.",
    "allergensText": "Formula 1 Nutritional Shake Mix contains MILK, SOY and OATS ingredients.",
    "faqs": [
      {
        "q": "What are the unique features and health benefits of Formula 1 Nutritional Shake Mix?",
        "a": "• Formula 1 Nutritional Shake Mix is a nutritious meal replacement • Formula 1 Nutritional Shake Mix is a delicious meal, packed with high quality protein, dietary fiber, vitamins and minerals • Formula 1 Nutritional Sha"
      },
      {
        "q": "Is Formula 1 Nutritional Shake Mix only for people trying to control/manage weight?",
        "a": "• No. Formula 1 Nutritional Shake Mix work as an excellent complement to other healthy diet elements, and they can also be an effective weight management tool together with a lifestyle which includes a healthy, balanced"
      }
    ],
    "sourceDocument": "product specification.pdf",
    "sourcePageNumber": 25,
    "lastVerifiedOn": "2026-12-23",
    "isActive": true
  },
  {
    "sku": "1248",
    "productName": "Formula 1 Nutritional Shake Mix",
    "brand": "Herbalife (Reference PDF)",
    "category": "Formula 1",
    "subcategory": "Meal Replacement",
    "variant": "500 g",
    "flavour": "Dutch Chocolate",
    "packSize": "500",
    "measurementUnit": "g",
    "imageUrl": "/images/product-formula1.jpg",
    "description": "Formula 1 is a nutritious meal replacement that provides nutritionally-relevant amounts of macro and micronutrients in a single serving and is intended to support weight control and management as part of an overall lifestyle program, which includes a healthy, balanced diet and physical activity.",
    "ingredientsText": "Soy protein isolate, dietary fiber, 19 vitamins & minerals (see label for full list).",
    "preparationInstructions": "Gently shake the canister prior to each use as contents may settle. INSTRUCTION FOR USE: For meal replacement simply blend, shake or stir 25 g (3 scoops *) of Formula 1 with 300 ml of skimmed milk OR 25 g (3 scoops) of Formula 1 with 27g (2 scoops*) of ShakeMate with 300 ml water and enjoy. Not to exceed the recommended daily usage.",
    "usageInstructions": "Gently shake the canister prior to each use as contents may settle. INSTRUCTION FOR USE: For meal replacement simply blend, shake or stir 25 g (3 scoops *) of Formula 1 with 300 ml of skimmed milk OR 25 g (3 scoops) of Formula 1 with 27g (2 scoops*) of ShakeMate with 300 ml water and enjoy. Not to exceed the recommended daily usage. For Weight Control: Repla",
    "precautionsText": "This product is not for parenteral use. The product is not to be used by pregnant, nursing, and lactating women or children under 5 years, adolescents and elderly, except when medically advised by physician or certified dietician or nutrition professional.",
    "allergensText": "Formula 1 Nutritional Shake Mix contains MILK, SOY and OATS ingredients.",
    "faqs": [
      {
        "q": "What are the unique features and health benefits of Formula 1 Nutritional Shake Mix?",
        "a": "• Formula 1 Nutritional Shake Mix is a nutritious meal replacement • Formula 1 Nutritional Shake Mix is a delicious meal, packed with high quality protein, dietary fiber, vitamins and minerals • Formula 1 Nutritional Sha"
      },
      {
        "q": "Is Formula 1 Nutritional Shake Mix only for people trying to control/manage weight?",
        "a": "• No. Formula 1 Nutritional Shake Mix work as an excellent complement to other healthy diet elements, and they can also be an effective weight management tool together with a lifestyle which includes a healthy, balanced"
      }
    ],
    "sourceDocument": "product specification.pdf",
    "sourcePageNumber": 25,
    "lastVerifiedOn": "2026-12-23",
    "isActive": true
  },
  {
    "sku": "4114",
    "productName": "Formula 1 Nutritional Shake Mix",
    "brand": "Herbalife (Reference PDF)",
    "category": "Formula 1",
    "subcategory": "Meal Replacement",
    "variant": "500 g",
    "flavour": "Kulfi",
    "packSize": "500",
    "measurementUnit": "g",
    "imageUrl": "/images/product-formula1.jpg",
    "description": "Formula 1 is a nutritious meal replacement that provides nutritionally-relevant amounts of macro and micronutrients in a single serving and is intended to support weight control and management as part of an overall lifestyle program, which includes a healthy, balanced diet and physical activity.",
    "ingredientsText": "Soy protein isolate, dietary fiber, 19 vitamins & minerals (see label for full list).",
    "preparationInstructions": "Gently shake the canister prior to each use as contents may settle. INSTRUCTION FOR USE: For meal replacement simply blend, shake or stir 25 g (3 scoops *) of Formula 1 with 300 ml of skimmed milk OR 25 g (3 scoops) of Formula 1 with 27g (2 scoops*) of ShakeMate with 300 ml water and enjoy. Not to exceed the recommended daily usage.",
    "usageInstructions": "Gently shake the canister prior to each use as contents may settle. INSTRUCTION FOR USE: For meal replacement simply blend, shake or stir 25 g (3 scoops *) of Formula 1 with 300 ml of skimmed milk OR 25 g (3 scoops) of Formula 1 with 27g (2 scoops*) of ShakeMate with 300 ml water and enjoy. Not to exceed the recommended daily usage. For Weight Control: Repla",
    "precautionsText": "This product is not for parenteral use. The product is not to be used by pregnant, nursing, and lactating women or children under 5 years, adolescents and elderly, except when medically advised by physician or certified dietician or nutrition professional.",
    "allergensText": "Formula 1 Nutritional Shake Mix contains MILK, SOY and OATS ingredients.",
    "faqs": [
      {
        "q": "What are the unique features and health benefits of Formula 1 Nutritional Shake Mix?",
        "a": "• Formula 1 Nutritional Shake Mix is a nutritious meal replacement • Formula 1 Nutritional Shake Mix is a delicious meal, packed with high quality protein, dietary fiber, vitamins and minerals • Formula 1 Nutritional Sha"
      },
      {
        "q": "Is Formula 1 Nutritional Shake Mix only for people trying to control/manage weight?",
        "a": "• No. Formula 1 Nutritional Shake Mix work as an excellent complement to other healthy diet elements, and they can also be an effective weight management tool together with a lifestyle which includes a healthy, balanced"
      }
    ],
    "sourceDocument": "product specification.pdf",
    "sourcePageNumber": 25,
    "lastVerifiedOn": "2026-12-23",
    "isActive": true
  },
  {
    "sku": "1249",
    "productName": "Formula 1 Nutritional Shake Mix",
    "brand": "Herbalife (Reference PDF)",
    "category": "Formula 1",
    "subcategory": "Meal Replacement",
    "variant": "500 g",
    "flavour": "Mango",
    "packSize": "500",
    "measurementUnit": "g",
    "imageUrl": "/images/product-formula1.jpg",
    "description": "Formula 1 is a nutritious meal replacement that provides nutritionally-relevant amounts of macro and micronutrients in a single serving and is intended to support weight control and management as part of an overall lifestyle program, which includes a healthy, balanced diet and physical activity.",
    "ingredientsText": "Soy protein isolate, dietary fiber, 19 vitamins & minerals (see label for full list).",
    "preparationInstructions": "Gently shake the canister prior to each use as contents may settle. INSTRUCTION FOR USE: For meal replacement simply blend, shake or stir 25 g (3 scoops *) of Formula 1 with 300 ml of skimmed milk OR 25 g (3 scoops) of Formula 1 with 27g (2 scoops*) of ShakeMate with 300 ml water and enjoy. Not to exceed the recommended daily usage.",
    "usageInstructions": "Gently shake the canister prior to each use as contents may settle. INSTRUCTION FOR USE: For meal replacement simply blend, shake or stir 25 g (3 scoops *) of Formula 1 with 300 ml of skimmed milk OR 25 g (3 scoops) of Formula 1 with 27g (2 scoops*) of ShakeMate with 300 ml water and enjoy. Not to exceed the recommended daily usage. For Weight Control: Repla",
    "precautionsText": "This product is not for parenteral use. The product is not to be used by pregnant, nursing, and lactating women or children under 5 years, adolescents and elderly, except when medically advised by physician or certified dietician or nutrition professional.",
    "allergensText": "Formula 1 Nutritional Shake Mix contains MILK, SOY and OATS ingredients.",
    "faqs": [
      {
        "q": "What are the unique features and health benefits of Formula 1 Nutritional Shake Mix?",
        "a": "• Formula 1 Nutritional Shake Mix is a nutritious meal replacement • Formula 1 Nutritional Shake Mix is a delicious meal, packed with high quality protein, dietary fiber, vitamins and minerals • Formula 1 Nutritional Sha"
      },
      {
        "q": "Is Formula 1 Nutritional Shake Mix only for people trying to control/manage weight?",
        "a": "• No. Formula 1 Nutritional Shake Mix work as an excellent complement to other healthy diet elements, and they can also be an effective weight management tool together with a lifestyle which includes a healthy, balanced"
      }
    ],
    "sourceDocument": "product specification.pdf",
    "sourcePageNumber": 25,
    "lastVerifiedOn": "2026-12-23",
    "isActive": true
  },
  {
    "sku": "1269",
    "productName": "Formula 1 Nutritional Shake Mix",
    "brand": "Herbalife (Reference PDF)",
    "category": "Formula 1",
    "subcategory": "Meal Replacement",
    "variant": "500 g",
    "flavour": "Orange Cream",
    "packSize": "500",
    "measurementUnit": "g",
    "imageUrl": "/images/product-formula1.jpg",
    "description": "Formula 1 is a nutritious meal replacement that provides nutritionally-relevant amounts of macro and micronutrients in a single serving and is intended to support weight control and management as part of an overall lifestyle program, which includes a healthy, balanced diet and physical activity.",
    "ingredientsText": "Soy protein isolate, dietary fiber, 19 vitamins & minerals (see label for full list).",
    "preparationInstructions": "Gently shake the canister prior to each use as contents may settle. INSTRUCTION FOR USE: For meal replacement simply blend, shake or stir 25 g (3 scoops *) of Formula 1 with 300 ml of skimmed milk OR 25 g (3 scoops) of Formula 1 with 27g (2 scoops*) of ShakeMate with 300 ml water and enjoy. Not to exceed the recommended daily usage.",
    "usageInstructions": "Gently shake the canister prior to each use as contents may settle. INSTRUCTION FOR USE: For meal replacement simply blend, shake or stir 25 g (3 scoops *) of Formula 1 with 300 ml of skimmed milk OR 25 g (3 scoops) of Formula 1 with 27g (2 scoops*) of ShakeMate with 300 ml water and enjoy. Not to exceed the recommended daily usage. For Weight Control: Repla",
    "precautionsText": "This product is not for parenteral use. The product is not to be used by pregnant, nursing, and lactating women or children under 5 years, adolescents and elderly, except when medically advised by physician or certified dietician or nutrition professional.",
    "allergensText": "Formula 1 Nutritional Shake Mix contains MILK, SOY and OATS ingredients.",
    "faqs": [
      {
        "q": "What are the unique features and health benefits of Formula 1 Nutritional Shake Mix?",
        "a": "• Formula 1 Nutritional Shake Mix is a nutritious meal replacement • Formula 1 Nutritional Shake Mix is a delicious meal, packed with high quality protein, dietary fiber, vitamins and minerals • Formula 1 Nutritional Sha"
      },
      {
        "q": "Is Formula 1 Nutritional Shake Mix only for people trying to control/manage weight?",
        "a": "• No. Formula 1 Nutritional Shake Mix work as an excellent complement to other healthy diet elements, and they can also be an effective weight management tool together with a lifestyle which includes a healthy, balanced"
      }
    ],
    "sourceDocument": "product specification.pdf",
    "sourcePageNumber": 25,
    "lastVerifiedOn": "2026-12-23",
    "isActive": true
  },
  {
    "sku": "287K",
    "productName": "Formula 1 Nutritional Shake Mix",
    "brand": "Herbalife (Reference PDF)",
    "category": "Formula 1",
    "subcategory": "Meal Replacement",
    "variant": "500 g",
    "flavour": "Paan",
    "packSize": "500",
    "measurementUnit": "g",
    "imageUrl": "/images/product-formula1.jpg",
    "description": "Formula 1 is a nutritious meal replacement that provides nutritionally-relevant amounts of macro and micronutrients in a single serving and is intended to support weight control and management as part of an overall lifestyle program, which includes a healthy, balanced diet and physical activity.",
    "ingredientsText": "Soy protein isolate, dietary fiber, 19 vitamins & minerals (see label for full list).",
    "preparationInstructions": "Gently shake the canister prior to each use as contents may settle. INSTRUCTION FOR USE: For meal replacement simply blend, shake or stir 25 g (3 scoops *) of Formula 1 with 300 ml of skimmed milk OR 25 g (3 scoops) of Formula 1 with 27g (2 scoops*) of ShakeMate with 300 ml water and enjoy. Not to exceed the recommended daily usage.",
    "usageInstructions": "Gently shake the canister prior to each use as contents may settle. INSTRUCTION FOR USE: For meal replacement simply blend, shake or stir 25 g (3 scoops *) of Formula 1 with 300 ml of skimmed milk OR 25 g (3 scoops) of Formula 1 with 27g (2 scoops*) of ShakeMate with 300 ml water and enjoy. Not to exceed the recommended daily usage. For Weight Control: Repla",
    "precautionsText": "This product is not for parenteral use. The product is not to be used by pregnant, nursing, and lactating women or children under 5 years, adolescents and elderly, except when medically advised by physician or certified dietician or nutrition professional.",
    "allergensText": "Formula 1 Nutritional Shake Mix contains MILK, SOY and OATS ingredients.",
    "faqs": [
      {
        "q": "What are the unique features and health benefits of Formula 1 Nutritional Shake Mix?",
        "a": "• Formula 1 Nutritional Shake Mix is a nutritious meal replacement • Formula 1 Nutritional Shake Mix is a delicious meal, packed with high quality protein, dietary fiber, vitamins and minerals • Formula 1 Nutritional Sha"
      },
      {
        "q": "Is Formula 1 Nutritional Shake Mix only for people trying to control/manage weight?",
        "a": "• No. Formula 1 Nutritional Shake Mix work as an excellent complement to other healthy diet elements, and they can also be an effective weight management tool together with a lifestyle which includes a healthy, balanced"
      }
    ],
    "sourceDocument": "product specification.pdf",
    "sourcePageNumber": 25,
    "lastVerifiedOn": "2026-12-23",
    "isActive": true
  },
  {
    "sku": "154K",
    "productName": "Formula 1 Nutritional Shake Mix",
    "brand": "Herbalife (Reference PDF)",
    "category": "Formula 1",
    "subcategory": "Meal Replacement",
    "variant": "500 g",
    "flavour": "Rose Kheer",
    "packSize": "500",
    "measurementUnit": "g",
    "imageUrl": "/images/product-formula1.jpg",
    "description": "Formula 1 is a nutritious meal replacement that provides nutritionally-relevant amounts of macro and micronutrients in a single serving and is intended to support weight control and management as part of an overall lifestyle program, which includes a healthy, balanced diet and physical activity.",
    "ingredientsText": "Soy protein isolate, dietary fiber, 19 vitamins & minerals (see label for full list).",
    "preparationInstructions": "Gently shake the canister prior to each use as contents may settle. INSTRUCTION FOR USE: For meal replacement simply blend, shake or stir 25 g (3 scoops *) of Formula 1 with 300 ml of skimmed milk OR 25 g (3 scoops) of Formula 1 with 27g (2 scoops*) of ShakeMate with 300 ml water and enjoy. Not to exceed the recommended daily usage.",
    "usageInstructions": "Gently shake the canister prior to each use as contents may settle. INSTRUCTION FOR USE: For meal replacement simply blend, shake or stir 25 g (3 scoops *) of Formula 1 with 300 ml of skimmed milk OR 25 g (3 scoops) of Formula 1 with 27g (2 scoops*) of ShakeMate with 300 ml water and enjoy. Not to exceed the recommended daily usage. For Weight Control: Repla",
    "precautionsText": "This product is not for parenteral use. The product is not to be used by pregnant, nursing, and lactating women or children under 5 years, adolescents and elderly, except when medically advised by physician or certified dietician or nutrition professional.",
    "allergensText": "Formula 1 Nutritional Shake Mix contains MILK, SOY and OATS ingredients.",
    "faqs": [
      {
        "q": "What are the unique features and health benefits of Formula 1 Nutritional Shake Mix?",
        "a": "• Formula 1 Nutritional Shake Mix is a nutritious meal replacement • Formula 1 Nutritional Shake Mix is a delicious meal, packed with high quality protein, dietary fiber, vitamins and minerals • Formula 1 Nutritional Sha"
      },
      {
        "q": "Is Formula 1 Nutritional Shake Mix only for people trying to control/manage weight?",
        "a": "• No. Formula 1 Nutritional Shake Mix work as an excellent complement to other healthy diet elements, and they can also be an effective weight management tool together with a lifestyle which includes a healthy, balanced"
      }
    ],
    "sourceDocument": "product specification.pdf",
    "sourcePageNumber": 25,
    "lastVerifiedOn": "2026-12-23",
    "isActive": true
  },
  {
    "sku": "406K",
    "productName": "Formula 1 Nutritional Shake Mix",
    "brand": "Herbalife (Reference PDF)",
    "category": "Formula 1",
    "subcategory": "Meal Replacement",
    "variant": "750 g",
    "flavour": "Mango",
    "packSize": "750",
    "measurementUnit": "g",
    "imageUrl": "/images/product-formula1.jpg",
    "description": "Formula 1 is a nutritious meal replacement that provides nutritionally-relevant amounts of macro and micronutrients in a single serving and is intended to support weight control and management as part of an overall lifestyle program, which includes a healthy, balanced diet and physical activity.",
    "ingredientsText": "Soy protein isolate, dietary fiber, 19 vitamins & minerals (see label for full list).",
    "preparationInstructions": "Gently shake the canister prior to each use as contents may settle. INSTRUCTION FOR USE: For meal replacement simply blend, shake or stir 25 g (3 scoops *) of Formula 1 with 300 ml of skimmed milk OR 25 g (3 scoops) of Formula 1 with 27g (2 scoops*) of ShakeMate with 300 ml water and enjoy. Not to exceed the recommended daily usage.",
    "usageInstructions": "Gently shake the canister prior to each use as contents may settle. INSTRUCTION FOR USE: For meal replacement simply blend, shake or stir 25 g (3 scoops *) of Formula 1 with 300 ml of skimmed milk OR 25 g (3 scoops) of Formula 1 with 27g (2 scoops*) of ShakeMate with 300 ml water and enjoy. Not to exceed the recommended daily usage. For Weight Control: Repla",
    "precautionsText": "This product is not for parenteral use. The product is not to be used by pregnant, nursing, and lactating women or children under 5 years, adolescents and elderly, except when medically advised by physician or certified dietician or nutrition professional.",
    "allergensText": "Formula 1 Nutritional Shake Mix contains MILK, SOY and OATS ingredients.",
    "faqs": [
      {
        "q": "What are the unique features and health benefits of Formula 1 Nutritional Shake Mix?",
        "a": "• Formula 1 Nutritional Shake Mix is a nutritious meal replacement • Formula 1 Nutritional Shake Mix is a delicious meal, packed with high quality protein, dietary fiber, vitamins and minerals • Formula 1 Nutritional Sha"
      },
      {
        "q": "Is Formula 1 Nutritional Shake Mix only for people trying to control/manage weight?",
        "a": "• No. Formula 1 Nutritional Shake Mix work as an excellent complement to other healthy diet elements, and they can also be an effective weight management tool together with a lifestyle which includes a healthy, balanced"
      }
    ],
    "sourceDocument": "product specification.pdf",
    "sourcePageNumber": 25,
    "lastVerifiedOn": "2026-12-23",
    "isActive": true
  },
  {
    "sku": "407K",
    "productName": "Formula 1 Nutritional Shake Mix",
    "brand": "Herbalife (Reference PDF)",
    "category": "Formula 1",
    "subcategory": "Meal Replacement",
    "variant": "750 g",
    "flavour": "Vanilla",
    "packSize": "750",
    "measurementUnit": "g",
    "imageUrl": "/images/product-formula1.jpg",
    "description": "Formula 1 is a nutritious meal replacement that provides nutritionally-relevant amounts of macro and micronutrients in a single serving and is intended to support weight control and management as part of an overall lifestyle program, which includes a healthy, balanced diet and physical activity.",
    "ingredientsText": "Soy protein isolate, dietary fiber, 19 vitamins & minerals (see label for full list).",
    "preparationInstructions": "Gently shake the canister prior to each use as contents may settle. INSTRUCTION FOR USE: For meal replacement simply blend, shake or stir 25 g (3 scoops *) of Formula 1 with 300 ml of skimmed milk OR 25 g (3 scoops) of Formula 1 with 27g (2 scoops*) of ShakeMate with 300 ml water and enjoy. Not to exceed the recommended daily usage.",
    "usageInstructions": "Gently shake the canister prior to each use as contents may settle. INSTRUCTION FOR USE: For meal replacement simply blend, shake or stir 25 g (3 scoops *) of Formula 1 with 300 ml of skimmed milk OR 25 g (3 scoops) of Formula 1 with 27g (2 scoops*) of ShakeMate with 300 ml water and enjoy. Not to exceed the recommended daily usage. For Weight Control: Repla",
    "precautionsText": "This product is not for parenteral use. The product is not to be used by pregnant, nursing, and lactating women or children under 5 years, adolescents and elderly, except when medically advised by physician or certified dietician or nutrition professional.",
    "allergensText": "Formula 1 Nutritional Shake Mix contains MILK, SOY and OATS ingredients.",
    "faqs": [
      {
        "q": "What are the unique features and health benefits of Formula 1 Nutritional Shake Mix?",
        "a": "• Formula 1 Nutritional Shake Mix is a nutritious meal replacement • Formula 1 Nutritional Shake Mix is a delicious meal, packed with high quality protein, dietary fiber, vitamins and minerals • Formula 1 Nutritional Sha"
      },
      {
        "q": "Is Formula 1 Nutritional Shake Mix only for people trying to control/manage weight?",
        "a": "• No. Formula 1 Nutritional Shake Mix work as an excellent complement to other healthy diet elements, and they can also be an effective weight management tool together with a lifestyle which includes a healthy, balanced"
      }
    ],
    "sourceDocument": "product specification.pdf",
    "sourcePageNumber": 25,
    "lastVerifiedOn": "2026-12-23",
    "isActive": true
  },
  {
    "sku": "408K",
    "productName": "Formula 1 Nutritional Shake Mix",
    "brand": "Herbalife (Reference PDF)",
    "category": "Formula 1",
    "subcategory": "Meal Replacement",
    "variant": "750 g",
    "flavour": "Rose Kheer",
    "packSize": "750",
    "measurementUnit": "g",
    "imageUrl": "/images/product-formula1.jpg",
    "description": "Formula 1 is a nutritious meal replacement that provides nutritionally-relevant amounts of macro and micronutrients in a single serving and is intended to support weight control and management as part of an overall lifestyle program, which includes a healthy, balanced diet and physical activity.",
    "ingredientsText": "Soy protein isolate, dietary fiber, 19 vitamins & minerals (see label for full list).",
    "preparationInstructions": "Gently shake the canister prior to each use as contents may settle. INSTRUCTION FOR USE: For meal replacement simply blend, shake or stir 25 g (3 scoops *) of Formula 1 with 300 ml of skimmed milk OR 25 g (3 scoops) of Formula 1 with 27g (2 scoops*) of ShakeMate with 300 ml water and enjoy. Not to exceed the recommended daily usage.",
    "usageInstructions": "Gently shake the canister prior to each use as contents may settle. INSTRUCTION FOR USE: For meal replacement simply blend, shake or stir 25 g (3 scoops *) of Formula 1 with 300 ml of skimmed milk OR 25 g (3 scoops) of Formula 1 with 27g (2 scoops*) of ShakeMate with 300 ml water and enjoy. Not to exceed the recommended daily usage. For Weight Control: Repla",
    "precautionsText": "This product is not for parenteral use. The product is not to be used by pregnant, nursing, and lactating women or children under 5 years, adolescents and elderly, except when medically advised by physician or certified dietician or nutrition professional.",
    "allergensText": "Formula 1 Nutritional Shake Mix contains MILK, SOY and OATS ingredients.",
    "faqs": [
      {
        "q": "What are the unique features and health benefits of Formula 1 Nutritional Shake Mix?",
        "a": "• Formula 1 Nutritional Shake Mix is a nutritious meal replacement • Formula 1 Nutritional Shake Mix is a delicious meal, packed with high quality protein, dietary fiber, vitamins and minerals • Formula 1 Nutritional Sha"
      },
      {
        "q": "Is Formula 1 Nutritional Shake Mix only for people trying to control/manage weight?",
        "a": "• No. Formula 1 Nutritional Shake Mix work as an excellent complement to other healthy diet elements, and they can also be an effective weight management tool together with a lifestyle which includes a healthy, balanced"
      }
    ],
    "sourceDocument": "product specification.pdf",
    "sourcePageNumber": 25,
    "lastVerifiedOn": "2026-12-23",
    "isActive": true
  },
  {
    "sku": "409K",
    "productName": "Formula 1 Nutritional Shake Mix",
    "brand": "Herbalife (Reference PDF)",
    "category": "Formula 1",
    "subcategory": "Meal Replacement",
    "variant": "750 g",
    "flavour": "Kulfi",
    "packSize": "750",
    "measurementUnit": "g",
    "imageUrl": "/images/product-formula1.jpg",
    "description": "Formula 1 is a nutritious meal replacement that provides nutritionally-relevant amounts of macro and micronutrients in a single serving and is intended to support weight control and management as part of an overall lifestyle program, which includes a healthy, balanced diet and physical activity.",
    "ingredientsText": "Soy protein isolate, dietary fiber, 19 vitamins & minerals (see label for full list).",
    "preparationInstructions": "Gently shake the canister prior to each use as contents may settle. INSTRUCTION FOR USE: For meal replacement simply blend, shake or stir 25 g (3 scoops *) of Formula 1 with 300 ml of skimmed milk OR 25 g (3 scoops) of Formula 1 with 27g (2 scoops*) of ShakeMate with 300 ml water and enjoy. Not to exceed the recommended daily usage.",
    "usageInstructions": "Gently shake the canister prior to each use as contents may settle. INSTRUCTION FOR USE: For meal replacement simply blend, shake or stir 25 g (3 scoops *) of Formula 1 with 300 ml of skimmed milk OR 25 g (3 scoops) of Formula 1 with 27g (2 scoops*) of ShakeMate with 300 ml water and enjoy. Not to exceed the recommended daily usage. For Weight Control: Repla",
    "precautionsText": "This product is not for parenteral use. The product is not to be used by pregnant, nursing, and lactating women or children under 5 years, adolescents and elderly, except when medically advised by physician or certified dietician or nutrition professional.",
    "allergensText": "Formula 1 Nutritional Shake Mix contains MILK, SOY and OATS ingredients.",
    "faqs": [
      {
        "q": "What are the unique features and health benefits of Formula 1 Nutritional Shake Mix?",
        "a": "• Formula 1 Nutritional Shake Mix is a nutritious meal replacement • Formula 1 Nutritional Shake Mix is a delicious meal, packed with high quality protein, dietary fiber, vitamins and minerals • Formula 1 Nutritional Sha"
      },
      {
        "q": "Is Formula 1 Nutritional Shake Mix only for people trying to control/manage weight?",
        "a": "• No. Formula 1 Nutritional Shake Mix work as an excellent complement to other healthy diet elements, and they can also be an effective weight management tool together with a lifestyle which includes a healthy, balanced"
      }
    ],
    "sourceDocument": "product specification.pdf",
    "sourcePageNumber": 25,
    "lastVerifiedOn": "2026-12-23",
    "isActive": true
  },
  {
    "sku": "1233",
    "productName": "Personalized Protein Powder",
    "brand": "Herbalife (Reference PDF)",
    "category": "Personalized Protein Powder",
    "subcategory": "Weight management",
    "variant": "200 g",
    "flavour": "",
    "packSize": "200",
    "measurementUnit": "g",
    "imageUrl": "/images/product-protein.jpg",
    "description": "Personalized Protein Powder is formulated with high-quality* soy protein isolate and whey protein concentrate. Personalized Protein Powder is a convenient way to increase your protein consumption to help support your health and fitness goals, maintenance of energy between meals and helps to maintain lean muscle mass.",
    "ingredientsText": "Soy Protein Isolate, Whey Protein Concentrate.",
    "preparationInstructions": "Simply mix ^^one to ##three scoops of Personalized Protein Powder with your favourite beverage, with soup or gravies to get high quality protein** from soy and whey. Take it two times a day. Not to exceed the stated recommended daily usage.",
    "usageInstructions": "Simply mix ^^one to ##three scoops of Personalized Protein Powder with your favourite beverage, with soup or gravies to get high quality protein** from soy and whey. Take it two times a day. Not to exceed the stated recommended daily usage. With Formula 1 Nutritional Shake Mix you can enjoy High Protein Meal Replacement (as per your requirements): HPMR- High",
    "precautionsText": "Product is required to be stored out of reach of children. Pregnant or lactating women should consult their physician prior to use of this product. This product is not intended to diagnose, cure, treat or prevent any disease. This product is not to be used as a substitute for a varied diet.",
    "allergensText": "contains Soy Protein Isolate as a source of protein.",
    "faqs": [
      {
        "q": "What is the main source of protein in Personalized Protein Powder?",
        "a": "Soy Protein Isolate and Whey Protein Concentrate are the two main sources of protein in Personalized Protein Powder. Both whey and soy are considered as complete proteins since they contain all the essential amino acids"
      },
      {
        "q": "What are the unique features of Personalized Protein Powder?",
        "a": "Herbalife Personalized Protein Powder contains Soy Protein Isolate as a source of protein. Soy protein isolate is an excellent quality protein from vegetarian source; it has a Protein Digestibility Corrected Amino Acid S"
      }
    ],
    "sourceDocument": "product specification.pdf",
    "sourcePageNumber": 33,
    "lastVerifiedOn": "2026-12-23",
    "isActive": true
  },
  {
    "sku": "1569",
    "productName": "Personalized Protein Powder",
    "brand": "Herbalife (Reference PDF)",
    "category": "Personalized Protein Powder",
    "subcategory": "Weight management",
    "variant": "400 g",
    "flavour": "",
    "packSize": "400",
    "measurementUnit": "g",
    "imageUrl": "/images/product-protein.jpg",
    "description": "Personalized Protein Powder is formulated with high-quality* soy protein isolate and whey protein concentrate. Personalized Protein Powder is a convenient way to increase your protein consumption to help support your health and fitness goals, maintenance of energy between meals and helps to maintain lean muscle mass.",
    "ingredientsText": "Soy Protein Isolate, Whey Protein Concentrate.",
    "preparationInstructions": "Simply mix ^^one to ##three scoops of Personalized Protein Powder with your favourite beverage, with soup or gravies to get high quality protein** from soy and whey. Take it two times a day. Not to exceed the stated recommended daily usage.",
    "usageInstructions": "Simply mix ^^one to ##three scoops of Personalized Protein Powder with your favourite beverage, with soup or gravies to get high quality protein** from soy and whey. Take it two times a day. Not to exceed the stated recommended daily usage. With Formula 1 Nutritional Shake Mix you can enjoy High Protein Meal Replacement (as per your requirements): HPMR- High",
    "precautionsText": "Product is required to be stored out of reach of children. Pregnant or lactating women should consult their physician prior to use of this product. This product is not intended to diagnose, cure, treat or prevent any disease. This product is not to be used as a substitute for a varied diet.",
    "allergensText": "contains Soy Protein Isolate as a source of protein.",
    "faqs": [
      {
        "q": "What is the main source of protein in Personalized Protein Powder?",
        "a": "Soy Protein Isolate and Whey Protein Concentrate are the two main sources of protein in Personalized Protein Powder. Both whey and soy are considered as complete proteins since they contain all the essential amino acids"
      },
      {
        "q": "What are the unique features of Personalized Protein Powder?",
        "a": "Herbalife Personalized Protein Powder contains Soy Protein Isolate as a source of protein. Soy protein isolate is an excellent quality protein from vegetarian source; it has a Protein Digestibility Corrected Amino Acid S"
      }
    ],
    "sourceDocument": "product specification.pdf",
    "sourcePageNumber": 33,
    "lastVerifiedOn": "2026-12-23",
    "isActive": true
  },
  {
    "sku": "183K",
    "productName": "ShakeMate",
    "brand": "Herbalife (Reference PDF)",
    "category": "ShakeMate",
    "subcategory": "Weight management",
    "variant": "500 g",
    "flavour": "",
    "packSize": "500",
    "measurementUnit": "g",
    "imageUrl": "/images/product-protein.jpg",
    "description": "ShakeMate is a high-quality* protein drink mix. It is a perfect partner for your Formula 1 shake. It makes your shake taste great while helping you boost your daily intake of protein, vitamin D, and calcium. This protein drink mix can also be consumed as a healthy drink.",
    "ingredientsText": "",
    "preparationInstructions": "ShakeMate is designed for use by adults (18 years & above). Who Can Consume *To prepare High Protein Meal Replacement (HPMR): Add 27 g (2 scoops) of ShakeMate + 25 g (3 scoops) of Formula 1 Nutritional Shake Mix + 12 g (2 scoops) of PPP with 300 ml of water and blend.",
    "usageInstructions": "ShakeMate is designed for use by adults (18 years & above). Who Can Consume *To prepare High Protein Meal Replacement (HPMR): Add 27 g (2 scoops) of ShakeMate + 25 g (3 scoops) of Formula 1 Nutritional Shake Mix + 12 g (2 scoops) of PPP with 300 ml of water and blend. *To prepare Meal Replacement: Add 27 g (2 scoops) of ShakeMate + 25g (3 scoops) of Formula",
    "precautionsText": "Please see individual product label for detailed information. Images are for representation purposes only. Pregnant or lactating women should consult their physician prior to use of this product. This product is not intended to diagnose, treat, cure or prevent any disease.",
    "allergensText": "",
    "faqs": [
      {
        "q": "Can I use ShakeMate in different recipes?",
        "a": "Yes, ShakeMate can be used in different recipes, even as an Alternative for SoyMilk/Skimmed Milk. Do be careful to not expose it to Extreme Hot dishes suddenly as it would destroy the proteins. Do mix the ShakeMate with"
      },
      {
        "q": "What is the shelf life of ShakeMate?",
        "a": "Shakemate comes with the shelf life of 24months/ 2 years (Please see individual product label for detailed information) 03 Can ShakeMate be consumed Hot or Cold"
      }
    ],
    "sourceDocument": "product specification.pdf",
    "sourcePageNumber": 40,
    "lastVerifiedOn": "2026-12-23",
    "isActive": true
  },
  {
    "sku": "1232",
    "productName": "Formula 2 Multivitamin, Mineral & Herbal Tablets Plus",
    "brand": "Herbalife (Reference PDF)",
    "category": "Weight management",
    "subcategory": "Vitamins & Minerals",
    "variant": "90 Tablets",
    "flavour": "",
    "packSize": "90",
    "measurementUnit": "units",
    "imageUrl": "/images/carousel-plate.jpg",
    "description": "Formula 2 Multivitamin Mineral & Herbal Tablets Plus provides a unique blend of 22 essential vitamins, minerals, and herbs. It includes the antioxidant Vitamins C, E, and Beta Carotene, plus B Vitamins. C E B 22 essential vitamins & minerals Antioxidants",
    "ingredientsText": "",
    "preparationInstructions": "Target consumer group is Adults. Individuals who want to maintain a healthy lifestyle and older adults. Please see individual product label for detailed information. Who Can Consume Take 1 tablet 3 times a day with your meals. Do make sure to stick to the recommended daily usage. Please see individual product label for detailed information.",
    "usageInstructions": "Target consumer group is Adults. Individuals who want to maintain a healthy lifestyle and older adults. Please see individual product label for detailed information. Who Can Consume Take 1 tablet 3 times a day with your meals. Do make sure to stick to the recommended daily usage. Please see individual product label for detailed information.",
    "precautionsText": "Pregnant or lactating women should consult their physician prior to use of this product. This product is not intended to diagnose, treat, cure, or prevent any disease. Product is required to be stored out of reach of children. This product is not to be used as a substitute for a varied diet.",
    "allergensText": "",
    "faqs": [
      {
        "q": "How many tablets are there in each bottle?",
        "a": "There are 90 tablets in each bottle of Formula 2 Multivitamin, Mineral & Herbal Tablets Plus (Please see individual product label for detailed information). 02 Why should a person consume Formula 2 Multivitamin, Mineral"
      },
      {
        "q": "Does it contain all the multivitamins & minerals ?",
        "a": "No, Formula 2 Multivitamin Mineral and Herbal Tablets Plus contains blend of 22 vitamins & minerals such as: 1. Vitamins: Vitamin A, Vitamin C, Vitamin D2, Vitamin E, Vitamin B3, Vitamin B5, Vitamin B12, Vitamin B1, Vita"
      }
    ],
    "sourceDocument": "product specification.pdf",
    "sourcePageNumber": 46,
    "lastVerifiedOn": "2026-12-23",
    "isActive": true
  },
  {
    "sku": "0111",
    "productName": "Cell-U-Loss",
    "brand": "Herbalife (Reference PDF)",
    "category": "Weight management",
    "subcategory": "Weight management",
    "variant": "90 Tablets",
    "flavour": "",
    "packSize": "90",
    "measurementUnit": "units",
    "imageUrl": "/images/carousel-plate.jpg",
    "description": "Cell-U-Loss is formulated with corn silk. It is traditionally used to support healthy fluid balance.",
    "ingredientsText": "Corn silk (see product label for full list).",
    "preparationInstructions": "Target consumer group is Adults. Please see individual product label for detailed information. Who Can Consume 1 tablet of Cell-U-Loss should be taken 3 times a day with meals. Do make sure to stick to the recommended daily usage. Please see individual product label for detailed information.",
    "usageInstructions": "Target consumer group is Adults. Please see individual product label for detailed information. Who Can Consume 1 tablet of Cell-U-Loss should be taken 3 times a day with meals. Do make sure to stick to the recommended daily usage. Please see individual product label for detailed information.",
    "precautionsText": "Pregnant or lactating women should consult their physician prior to use of this product. This product is not intended to diagnose, treat, cure, or prevent any disease. Product is required to be stored out of reach of children. This product is not to be used as a substitute for a varied diet.",
    "allergensText": "contains wheat and soya.",
    "faqs": [
      {
        "q": "What is the main ingredient of Cell-U-Loss?",
        "a": "The key ingredient of Cell-U-Loss is corn silk which is scientifically called as Zea mays. 01 What is the benefit of Cell-U-Loss"
      },
      {
        "q": "What are the allergens present in Cell-U-Loss?",
        "a": "Cell-U-Loss contains wheat and soya. 03 Can Cell-U-Loss be taken by pregnant/ lactating mothers and by someone who has medical issues"
      }
    ],
    "sourceDocument": "product specification.pdf",
    "sourcePageNumber": 53,
    "lastVerifiedOn": "2026-12-23",
    "isActive": true
  },
  {
    "sku": "3123",
    "productName": "Cell Activator",
    "brand": "Herbalife (Reference PDF)",
    "category": "Weight management",
    "subcategory": "Weight management",
    "variant": "60 Tablets",
    "flavour": "",
    "packSize": "60",
    "measurementUnit": "units",
    "imageUrl": "/images/carousel-plate.jpg",
    "description": "Cell Activator is packed with select botanicals and nutrients. Contains alpha-lipoic acid (ALA), a known antioxidant. Antioxidants help support general well-being and healthy aging. Antioxidants Healthy Aging",
    "ingredientsText": "ALA (Alpha lipoic acid) (see product label for full list).",
    "preparationInstructions": "Target consumer group is Adults. Please see individual product label for detailed information. Who Can Consume Take two tablets a day with shakes or meals. Do make sure to stick to the recommended daily usage. Please see individual product label for detailed information.",
    "usageInstructions": "Target consumer group is Adults. Please see individual product label for detailed information. Who Can Consume Take two tablets a day with shakes or meals. Do make sure to stick to the recommended daily usage. Please see individual product label for detailed information.",
    "precautionsText": "Pregnant or lactating women should consult their physician prior to use of this product. This product is not intended to diagnose, treat, cure, or prevent any disease. Product is required to be stored out of reach of children. This product is not to be used as a substitute for a varied diet.",
    "allergensText": "contains Soya and Wheat.",
    "faqs": [
      {
        "q": "What are the ingredients of Cell Activator?",
        "a": "The key ingredients are ALA (Alpha lipoic acid), Pomegranate Extract Powder and Aloe Vera Leaf Extract. 01 What are the allergens present in Cell Activator"
      }
    ],
    "sourceDocument": "product specification.pdf",
    "sourcePageNumber": 59,
    "lastVerifiedOn": "2026-12-23",
    "isActive": true
  },
  {
    "sku": "0077",
    "productName": "Herbal Control",
    "brand": "Herbalife (Reference PDF)",
    "category": "Weight management",
    "subcategory": "Weight management",
    "variant": "90 Tablets",
    "flavour": "",
    "packSize": "90",
    "measurementUnit": "units",
    "imageUrl": "/images/carousel-plate.jpg",
    "description": "Herbal Control is a blend of green, black and oolong teas, ginger, pomegranate extracts and contains caffeine that stimulates your metabolism, helps you feel energized, and supports alertness. Stimulates MetabolismContains 82mg Caffeine Supports AlertnessFeel Energized Net Quantity: 90 Number",
    "ingredientsText": "",
    "preparationInstructions": "Target consumer group is Adults. Please see individual product label for detailed information. Who Can Consume Take one tablet two times a day. Do make sure to stick to the recommended daily usage. Please see individual product label for detailed information.",
    "usageInstructions": "Target consumer group is Adults. Please see individual product label for detailed information. Who Can Consume Take one tablet two times a day. Do make sure to stick to the recommended daily usage. Please see individual product label for detailed information.",
    "precautionsText": "CONTAINS CAFFEINE. Not recommended for children, Pregnant or lactating women persons sensitive to caffeine. This product is not intended to diagnose, treat, cure, or prevent any disease. Each tablet contains 82 mg of caffeine, which is approximately the amount in a single cup of coffee.",
    "allergensText": "contains soya & wheat.",
    "faqs": [
      {
        "q": "What are the benefits of Herbal Control?",
        "a": "Contains 82 mg caffeine per tablet. Caffeine helps to stimulate body's metabolism, provides an energetic sensation and increases alertness.1-3 01 What are the ingredients of Herbal Control"
      },
      {
        "q": "What are the allergens present in Herbal Control?",
        "a": "Herbal Control contains soya & wheat. 03 Can Herbal Control be taken by pregnant/lactating mothers and by someone who has medical issues"
      }
    ],
    "sourceDocument": "product specification.pdf",
    "sourcePageNumber": 65,
    "lastVerifiedOn": "2026-12-23",
    "isActive": true
  },
  {
    "sku": "025K",
    "productName": "Simply Probiotic",
    "brand": "Herbalife (Reference PDF)",
    "category": "Targeted nutrition",
    "subcategory": "Digestive Health",
    "variant": "1 g x 30 Sachets",
    "flavour": "",
    "packSize": "30",
    "measurementUnit": "units",
    "imageUrl": "/images/carousel-plate.jpg",
    "description": "Simply Probiotic is a science-backed probiotic that supports the growth of friendly bacteria in your system. It contains clinically studied proprietary Unique IS-2 Bacillus coagulans* probiotic cultures that can survive the stomach's acidic environment and reach the intestine where they promote the growth of beneficial bacteria** and maintain microbiome balance.",
    "ingredientsText": "",
    "preparationInstructions": "Individuals who wants to improve or support their gut health can take this product. Pregnant or lactating women should consult their physician prior to use of this product. Not recommended for children below 5 years of age. Who Can Consume • Mix content of one sachet (1 g) with 350 ml of water or your favourite Herbalife shake, tea or aloe drink. Take daily.",
    "usageInstructions": "Individuals who wants to improve or support their gut health can take this product. Pregnant or lactating women should consult their physician prior to use of this product. Not recommended for children below 5 years of age. Who Can Consume • Mix content of one sachet (1 g) with 350 ml of water or your favourite Herbalife shake, tea or aloe drink. Take daily.",
    "precautionsText": "Pregnant or lactating women should consult their physician prior to use of this product. Not recommended for children below 5 years. This product is not intended to diagnose, treat, cure, or prevent any disease. This product is not to be used as a substitute for varied diet.",
    "allergensText": "",
    "faqs": [
      {
        "q": "Why do we need probiotics?",
        "a": "To promote the balance of beneficial and harmful bacteria, incorporating probiotics into your daily diet through supplements or probiotic-rich foods and beverages is recommended. 01 What type of strain is used in Simply"
      },
      {
        "q": "How much Simply probiotic do I need?",
        "a": "• One serving of Simply Probiotic provides 2 billion CFU. • Recommended Usage: For adults: Consume one to two servings per day. For children (above age of 5 years): Consume one serving per day. Not to exceed the recommen"
      }
    ],
    "sourceDocument": "product specification.pdf",
    "sourcePageNumber": 72,
    "lastVerifiedOn": "2026-12-23",
    "isActive": true
  },
  {
    "sku": "0006",
    "productName": "Herbal Aloe Concentrate",
    "brand": "Herbalife (Reference PDF)",
    "category": "Targeted nutrition",
    "subcategory": "Digestive Health",
    "variant": "500 ml",
    "flavour": "",
    "packSize": "500",
    "measurementUnit": "ml",
    "imageUrl": "/images/carousel-plate.jpg",
    "description": "Herbal Aloe Concentrate, contains aloe. Aloe vera helps soothes the stomach1 and supports nutrient absorption2-3 and intestinal health with aloe. It can be used as a refreshing drink when mixed with water daily and can serve as a healthy replacement for soft drinks or high sugar juices (as Herbal Aloe Concentrate is low in calories).",
    "ingredientsText": "",
    "preparationInstructions": "The target group recommended for consumption are adults. Who Can Consume Mix 15 ml (1½ cap full) with 120 ml of water. Enjoy 1-2 servings per day. Do not exceed the stated recommended daily usage. Enjoy Herbal Aloe Concentrate by itself or in combination with other Herbalife nutritional products. Please see individual product label for detailed information.",
    "usageInstructions": "The target group recommended for consumption are adults. Who Can Consume Mix 15 ml (1½ cap full) with 120 ml of water. Enjoy 1-2 servings per day. Do not exceed the stated recommended daily usage. Enjoy Herbal Aloe Concentrate by itself or in combination with other Herbalife nutritional products. Please see individual product label for detailed information.",
    "precautionsText": "This Contains Sucralose. CONTAINS NON-CALORIC SWEETENER. Pregnant or lactating women should consult their physician prior to use of this product. This product is not intended to diagnose, cure, treat or prevent any disease. This product is not to be used as a substitute for a varied diet.",
    "allergensText": "",
    "faqs": [
      {
        "q": "What are the health benefits of Herbal Aloe Concentrate?",
        "a": "• It helps soothes the stomach1 • It helps support intestinal health2,3 • It helps support nutrient absorption2,3 01 Can this be taken directly"
      },
      {
        "q": "Does our Herbal Aloe Concentrate contain aloin or aloe latex?",
        "a": "The purified aloe vera whole leaf concentrate in Herbal Aloe Concentrate is free of aloin. 03 Can Herbal Aloe Concentrate be applied on the skin"
      }
    ],
    "sourceDocument": "product specification.pdf",
    "sourcePageNumber": 78,
    "lastVerifiedOn": "2026-12-23",
    "isActive": true
  },
  {
    "sku": "1293",
    "productName": "Aloe Plus",
    "brand": "Herbalife (Reference PDF)",
    "category": "Targeted nutrition",
    "subcategory": "Digestive Health",
    "variant": "60 Capsules",
    "flavour": "",
    "packSize": "60",
    "measurementUnit": "units",
    "imageUrl": "/images/carousel-plate.jpg",
    "description": "Aloe Plus contains purified aloe vera leaf concentrate. Aloe vera is well-known worldwide for its traditional use as a food. Aloe vera gel is traditionally used to help soothe irritation/inflammation of the gastrointestinal tract 1 and for the general wellbeing.",
    "ingredientsText": "",
    "preparationInstructions": "It is recommended for consumption by adults. Who Can Consume Take one capsule twice a day. Please see individual product label for detailed information.",
    "usageInstructions": "It is recommended for consumption by adults. Who Can Consume Take one capsule twice a day. Please see individual product label for detailed information.",
    "precautionsText": "This product is required to be stored out of reach of children. Pregnant or lactating women should consult their physician prior to use of this product. Not recommended during skin ailments. This product is not intended to diagnose, cure, treat or prevent any disease.",
    "allergensText": "",
    "faqs": [
      {
        "q": "What's the difference between Herbal Aloe Concentrate & Aloe Plus?",
        "a": "Both the products contain aloe as key ingredient. Convenience is a key. Consumers can choose the products based on their needs. Aloe plus can be a perfect choice when you are on the road as its compact in size and easy t"
      },
      {
        "q": "How should the product be stored?",
        "a": "Store with lid tightly closed in a cool, dry place and away from sunlight. Product is required to be stored out of reach of children. Please see individual product label for detailed information. 03  JOB INFORMATI"
      }
    ],
    "sourceDocument": "product specification.pdf",
    "sourcePageNumber": 84,
    "lastVerifiedOn": "2026-12-23",
    "isActive": true
  },
  {
    "sku": "2865",
    "productName": "Active Fiber Complex",
    "brand": "Herbalife (Reference PDF)",
    "category": "Targeted nutrition",
    "subcategory": "Digestive Health",
    "variant": "200 g",
    "flavour": "",
    "packSize": "200",
    "measurementUnit": "g",
    "imageUrl": "/images/carousel-plate.jpg",
    "description": "Active Fiber Complex contains combination of soluble and insoluble fiber. Adequate amount of fiber in daily diet helps improve intestinal regularity and support regular bowel function. One serving provides 5 grams of soluble and insoluble fiber. High Fiber Support Bowel Function",
    "ingredientsText": "",
    "preparationInstructions": "It is recommended for consumption by adults. Please see individual product label for detailed information. Who Can Consume • Mix 1 scoop (6.7 g) with 240 ml of water. Enjoy it in water or add to your favourite Formula 1 shake, juice or tea, 2 times a day.",
    "usageInstructions": "It is recommended for consumption by adults. Please see individual product label for detailed information. Who Can Consume • Mix 1 scoop (6.7 g) with 240 ml of water. Enjoy it in water or add to your favourite Formula 1 shake, juice or tea, 2 times a day. • This is an unflavored dietary fiber supplement so it can easily be added to soups, juices, it can also",
    "precautionsText": "This product is required to be stored out of reach of children. Pregnant or lactating women should consult their physician prior to use of this product. This product is not intended to diagnose, cure, treat or prevent any disease. Please see individual product label for detailed information.",
    "allergensText": "",
    "faqs": [
      {
        "q": "What are the health benefits of dietary fiber?",
        "a": "Dietary fiber provides several digestive health benefits, including promotion of intestinal regularity, support for regular bowel function, maintenance of gastrointestinal health, and even potential benefits for weight m"
      },
      {
        "q": "What are the types of dietary fiber?",
        "a": "Dietary Fiber is commonly classified by its solubility in water (i.e., soluble and insoluble fiber). Soluble fiber dissolves in water. It changes as it goes through the digestive tract of our body, where it is fermented"
      }
    ],
    "sourceDocument": "product specification.pdf",
    "sourcePageNumber": 90,
    "lastVerifiedOn": "2026-12-23",
    "isActive": true
  },
  {
    "sku": "1278",
    "productName": "Activated Fibre",
    "brand": "Herbalife (Reference PDF)",
    "category": "Targeted nutrition",
    "subcategory": "Digestive Health",
    "variant": "90 Tablets",
    "flavour": "",
    "packSize": "90",
    "measurementUnit": "units",
    "imageUrl": "/images/carousel-plate.jpg",
    "description": "Activated Fibre tablet is a dietary fiber supplement which includes fiber from oats and pea to increase your fiber intake. Fiber from oats & pea +",
    "ingredientsText": "",
    "preparationInstructions": "It is recommended for consumption by adults (18 years above). Who Can Consume Take 1 to 2 tablets with a meal, 3 times per day. Please see individual product label for detailed information.",
    "usageInstructions": "It is recommended for consumption by adults (18 years above). Who Can Consume Take 1 to 2 tablets with a meal, 3 times per day. Please see individual product label for detailed information.",
    "precautionsText": "This product is required to be stored out of reach of children. Pregnant or lactating women should consult their physician prior to use of this product. This product is not intended to diagnose, cure, treat or prevent any disease. Please see individual product label for detailed information.",
    "allergensText": "",
    "faqs": [
      {
        "q": "What is dietary fiber and what are their uses ?",
        "a": "Dietary fiber, also known as roughage, is the part of plant foods that our body cannot digest. Instead, it passes through our digestive system, absorbing water as it goes. This process helps to soften our stool and promo"
      },
      {
        "q": "RDA) for dietary fiber?",
        "a": "As per Indian RDA by Indian Council of Medical Research (ICMR), the recommendations for dietary fiber intake are around 25 g fiber / 2000 kcal daily energy intake. 02 Who should avoid this product"
      }
    ],
    "sourceDocument": "product specification.pdf",
    "sourcePageNumber": 97,
    "lastVerifiedOn": "2026-12-23",
    "isActive": true
  },
  {
    "sku": "051K",
    "productName": "Beta Heart",
    "brand": "Herbalife (Reference PDF)",
    "category": "Targeted nutrition",
    "subcategory": "Cardiovascular Health",
    "variant": "15 g x 15 Sachets",
    "flavour": "",
    "packSize": "15",
    "measurementUnit": "units",
    "imageUrl": "/images/carousel-plate.jpg",
    "description": "Beta Heart is a nutritious powder containing oat beta-glucan as key ingredient. Daily intake of 3g of soluble dietary fiber taken as part of a diet may help in the maintenance of healthy blood cholesterol 1 levels. Beta Heart provides 3g of oat beta glucan, a soluble dietary fiber per serve.",
    "ingredientsText": "Oat beta-glucan (see product label for full list).",
    "preparationInstructions": "This product contains oat beta-glucan which can be consumed by any adult who wants to maintain a healthy blood cholesterol levels. Product is required to be stored out of reach of children. Please see individual product label for detailed information. Who Can Consume Mix the content of 1 sachet (15g) with your favourite F1 or with 250 ml of water.",
    "usageInstructions": "This product contains oat beta-glucan which can be consumed by any adult who wants to maintain a healthy blood cholesterol levels. Product is required to be stored out of reach of children. Please see individual product label for detailed information. Who Can Consume Mix the content of 1 sachet (15g) with your favourite F1 or with 250 ml of water. Use 1 serv",
    "precautionsText": "Not recommended for children. Pregnant or lactating women should consult their physician prior to use of this product. This product is not intended to diagnose, treat, cure or prevent any disease. Please see individual product label for detailed information. Images are for representation purposes only.",
    "allergensText": "",
    "faqs": [
      {
        "q": "What is Beta Heart?",
        "a": "Beta Heart is a nutritious health mix containing oat β-glucan (Oat Beta Glucan). 1 serving of Beta heart comprises of 3g of oat β-glucan which is a dietary soluble fiber. Daily intake of 3g of oat β-glucan helps in maint"
      },
      {
        "q": "How does Beta Glucan work?",
        "a": "When β-glucan of the oats is digested it forms a gel like net inside the small intestine. This net then traps the cholesterol related particles and prevent them from being absorbed into the bloodstream 2,3. They are then"
      }
    ],
    "sourceDocument": "product specification.pdf",
    "sourcePageNumber": 104,
    "lastVerifiedOn": "2026-12-23",
    "isActive": true
  },
  {
    "sku": "2637",
    "productName": "Niteworks",
    "brand": "Herbalife (Reference PDF)",
    "category": "Targeted nutrition",
    "subcategory": "Cardiovascular Health",
    "variant": "300 g",
    "flavour": "",
    "packSize": "300",
    "measurementUnit": "g",
    "imageUrl": "/images/carousel-plate.jpg",
    "description": "Niteworks is a refreshing powder mix containing L-Arginine which helps create more nitric oxide. Research indicates that the L-Arginine helps produce nitric oxide, which can help your cardiovascular and circulatory system to stay healthy. Contains L Arginine, Vitamin C, E and Folic acid Helps to maintain a healthy vascular and circulatory system1",
    "ingredientsText": "Blend of L-Arginine and L-Citrulline (see product label for full list).",
    "preparationInstructions": "• Niteworks can be beneficial for adults of all ages who would like to support their cardiovascular health. • We recommend usage by adults who are 30+, as the body's natural production of Nitric Oxide may begin to decline around this age. • Younger adults also can benefit as this product can help support and maintain healthy blood pressure.",
    "usageInstructions": "• Niteworks can be beneficial for adults of all ages who would like to support their cardiovascular health. • We recommend usage by adults who are 30+, as the body's natural production of Nitric Oxide may begin to decline around this age. • Younger adults also can benefit as this product can help support and maintain healthy blood pressure. This can be an im",
    "precautionsText": "This Contains Sucralose. CONTAIN NON-CALORIC SWEETENER. Pregnant or lactating women should consult their physician prior to use of this product. This product is not intended to diagnose, treat, cure, or prevent any disease. Product is required to be stored out of reach of children.",
    "allergensText": "",
    "faqs": [
      {
        "q": "What is Niteworks?",
        "a": "Niteworks is an exclusive formulation containing a blend of two amino acids, L-Arginine and L-Taurine, designed to help your body naturally boost the production of Nitric Oxide. Nitric Oxide (NO) is a compound naturally"
      },
      {
        "q": "Why is Niteworks important for our health?",
        "a": "Niteworks contains special ingredient (L-Arginine) which work together with the body's own mechanism to produce Nitric Oxide which assures normal circulatory function1. By supplying the body with Niteworks containing L-A"
      }
    ],
    "sourceDocument": "product specification.pdf",
    "sourcePageNumber": 110,
    "lastVerifiedOn": "2026-12-23",
    "isActive": true
  },
  {
    "sku": "0065",
    "productName": "Herbalifeline",
    "brand": "Herbalife (Reference PDF)",
    "category": "Targeted nutrition",
    "subcategory": "Cardiovascular Health",
    "variant": "60 Softgels",
    "flavour": "",
    "packSize": "60",
    "measurementUnit": "units",
    "imageUrl": "/images/carousel-plate.jpg",
    "description": "Herbalifeline is a blend of highly purified marine lipids containing Omega-3 fatty acids, such as Eicosapentaenoic Acid (EPA) and Docosahexaenoic Acid (DHA). Omega-3 fatty acids from marine source/fish with Docosahexaenoic Acid (DHA) and Eicosapentaenoic Acid (EPA). Net Quantity: 60 Number",
    "ingredientsText": "Fish oil — Omega-3 fatty acids (EPA & DHA) (see product label for full list).",
    "preparationInstructions": "An adult above 18 years old can take. Please see individual product label for detailed information Who Can Consume Take 1 soft gel, 2 times per day, preferably with a meal. Not to exceed the stated recommended daily usage. Please see individual product label for detailed information.",
    "usageInstructions": "An adult above 18 years old can take. Please see individual product label for detailed information Who Can Consume Take 1 soft gel, 2 times per day, preferably with a meal. Not to exceed the stated recommended daily usage. Please see individual product label for detailed information.",
    "precautionsText": "Not recommended for children. Pregnant or lactating women should consult their physician prior to use of this product. This product is not intended to diagnose, treat, cure or prevent any disease. Product is required to be stored out of reach of children. Please see individual product label for detailed information.",
    "allergensText": "contains soy &fish ingredients which are the common allergens.",
    "faqs": [
      {
        "q": "What is the main ingredient of Herbalifeline?",
        "a": "The key ingredient of Herbalifeline is fish oil. Please see individual product label for detailed information. 01 What is the benefit of Herbalifeline"
      },
      {
        "q": "What are the allergens present in Herbalifeline?",
        "a": "Herbalifeline contains soy &fish ingredients which are the common allergens. 03 Source: 1. Balk, E.M., Lichtenstein, A.H., Chung, M., Kupelnick, B., Chew, P., & Lau, J. (2006). Atherosclerosis, 189(1), 19-30. doi: 10.101"
      }
    ],
    "sourceDocument": "product specification.pdf",
    "sourcePageNumber": 116,
    "lastVerifiedOn": "2026-12-23",
    "isActive": true
  },
  {
    "sku": "1279",
    "productName": "Dinoshake",
    "brand": "Herbalife (Reference PDF)",
    "category": "Children's nutrition",
    "subcategory": "Children Health",
    "variant": "200 g",
    "flavour": "Chocolate / Strawberry (see pack)",
    "packSize": "200",
    "measurementUnit": "g",
    "imageUrl": "/images/carousel-plate.jpg",
    "description": "Dinoshake a nutritious drink to support your child's daily needs. Packed with protein, essential vitamins and minerals. • Contains 13 essential vitamins & 5 minerals • Contains B vitamins • Contains essential vitamins like B-vitamins, vitamin A, C E, D and calcium that children need every day • Contains Soy Protein Isolate and Whey Protein Concentrate which provides high protei",
    "ingredientsText": "Calcium Caseinate, Whey Powder, Malted Milk Powder, Soy Protein Isolate.",
    "preparationInstructions": "Children 2 years and above. Please see individual product label for detailed information. Who Can Consume 1. Gently shake the canister prior to each use as contents may settle. 2. For age above 2 to 6 years: Simply beat, stir or shake one scoop of Dinoshake with 100 ml of milk/water. 3.",
    "usageInstructions": "Children 2 years and above. Please see individual product label for detailed information. Who Can Consume 1. Gently shake the canister prior to each use as contents may settle. 2. For age above 2 to 6 years: Simply beat, stir or shake one scoop of Dinoshake with 100 ml of milk/water. 3. For age 7 years & above: Simply beat, stir or shake two scoops of Dinosh",
    "precautionsText": "Herbalife products are not intended to diagnose, treat, prevent or cure any disease. Take one shake per day for children two years and above. Please see individual product label for detailed information. Images are for representation purposes only. Dinoshake",
    "allergensText": "Dinoshake contains MILK, WHEAT, BARLEY and SOY ingredients.",
    "faqs": [
      {
        "q": "What are the flavours available in Dinoshake?",
        "a": "Dinoshake is available in two flavours – Chocolate & Strawberry 05 Frequently Asked Questions Dinoshake Why do I choose Dinoshake"
      },
      {
        "q": "Does Dinoshake replace my child's regular meal?",
        "a": "No, Dinoshake is a nutritional drink mix which will help bridge the gap in your child's daily diet. It should not be used to replace regular diet/meals. 02 Does Dinoshake contain any common allergens"
      }
    ],
    "sourceDocument": "product specification.pdf",
    "sourcePageNumber": 123,
    "lastVerifiedOn": "2026-12-23",
    "isActive": true
  },
  {
    "sku": "1236",
    "productName": "Dinoshake",
    "brand": "Herbalife (Reference PDF)",
    "category": "Children's nutrition",
    "subcategory": "Children Health",
    "variant": "200 g",
    "flavour": "Chocolate / Strawberry (see pack)",
    "packSize": "200",
    "measurementUnit": "g",
    "imageUrl": "/images/carousel-plate.jpg",
    "description": "Dinoshake a nutritious drink to support your child's daily needs. Packed with protein, essential vitamins and minerals. • Contains 13 essential vitamins & 5 minerals • Contains B vitamins • Contains essential vitamins like B-vitamins, vitamin A, C E, D and calcium that children need every day • Contains Soy Protein Isolate and Whey Protein Concentrate which provides high protei",
    "ingredientsText": "Calcium Caseinate, Whey Powder, Malted Milk Powder, Soy Protein Isolate.",
    "preparationInstructions": "Children 2 years and above. Please see individual product label for detailed information. Who Can Consume 1. Gently shake the canister prior to each use as contents may settle. 2. For age above 2 to 6 years: Simply beat, stir or shake one scoop of Dinoshake with 100 ml of milk/water. 3.",
    "usageInstructions": "Children 2 years and above. Please see individual product label for detailed information. Who Can Consume 1. Gently shake the canister prior to each use as contents may settle. 2. For age above 2 to 6 years: Simply beat, stir or shake one scoop of Dinoshake with 100 ml of milk/water. 3. For age 7 years & above: Simply beat, stir or shake two scoops of Dinosh",
    "precautionsText": "Herbalife products are not intended to diagnose, treat, prevent or cure any disease. Take one shake per day for children two years and above. Please see individual product label for detailed information. Images are for representation purposes only. Dinoshake",
    "allergensText": "Dinoshake contains MILK, WHEAT, BARLEY and SOY ingredients.",
    "faqs": [
      {
        "q": "What are the flavours available in Dinoshake?",
        "a": "Dinoshake is available in two flavours – Chocolate & Strawberry 05 Frequently Asked Questions Dinoshake Why do I choose Dinoshake"
      },
      {
        "q": "Does Dinoshake replace my child's regular meal?",
        "a": "No, Dinoshake is a nutritional drink mix which will help bridge the gap in your child's daily diet. It should not be used to replace regular diet/meals. 02 Does Dinoshake contain any common allergens"
      }
    ],
    "sourceDocument": "product specification.pdf",
    "sourcePageNumber": 123,
    "lastVerifiedOn": "2026-12-23",
    "isActive": true
  },
  {
    "sku": "046K",
    "productName": "HN - Skin Booster",
    "brand": "Herbalife (Reference PDF)",
    "category": "Targeted nutrition",
    "subcategory": "Skin Health",
    "variant": "10 g x 30 Sachets",
    "flavour": "",
    "packSize": "30",
    "measurementUnit": "units",
    "imageUrl": "/images/carousel-plate.jpg",
    "description": "HN-Skin Booster is designed to nourish your skin from within and provides the nutrients to maintain healthy skin. • It's formulated with hydrolyzed fish collagen and vitamins that required for healthy skin. • HN - Skin Booster contains hydrolyzed fish collagen and rich source of Vitamin C, B2, B6, Niacin and Biotin.",
    "ingredientsText": "",
    "preparationInstructions": "• This product contains hydrolyzed fish collagen, recommended for consumption by anyone who wants to maintain their skin health/healthy collagen levels in body. • This product is suitable for adults. However anyone with age of or above 25 may prefer consuming as at the age of 25 collagen production begins to decrease. Anyone with age of or above 25.",
    "usageInstructions": "• This product contains hydrolyzed fish collagen, recommended for consumption by anyone who wants to maintain their skin health/healthy collagen levels in body. • This product is suitable for adults. However anyone with age of or above 25 may prefer consuming as at the age of 25 collagen production begins to decrease. Anyone with age of or above 25. Please s",
    "precautionsText": "This contains Steviol Glycoside, CONTAIN NON-CALORIC SWEETENER. Pregnant or lactating women should consult their physician prior to use of this product. This product is not intended to diagnose, treat, cure, or prevent any disease. This product is not to be used as a substitute for a varied diet.",
    "allergensText": "",
    "faqs": [
      {
        "q": "What is Collagen?",
        "a": "Is the most abundant protein in the skin and forms 30% of the total proteins in your body. It is the glue that holds tissue together, ensuring the integrity, elasticity, and regeneration of bodies' connective tissues, an"
      },
      {
        "q": "What are the function of collagen in the human body?",
        "a": "Collagen protects structures like the skin, hair and nail by preventing absorption and spreading of pathogenic substances, environmental toxins, microorganisms2,3. Collagen gives the skin its strength, waterproofing, and"
      }
    ],
    "sourceDocument": "product specification.pdf",
    "sourcePageNumber": 131,
    "lastVerifiedOn": "2026-12-23",
    "isActive": true
  },
  {
    "sku": "316K",
    "productName": "HN - Skin Booster",
    "brand": "Herbalife (Reference PDF)",
    "category": "Targeted nutrition",
    "subcategory": "Skin Health",
    "variant": "300 g Canister",
    "flavour": "",
    "packSize": "300",
    "measurementUnit": "g",
    "imageUrl": "/images/carousel-plate.jpg",
    "description": "HN-Skin Booster is designed to nourish your skin from within and provides the nutrients to maintain healthy skin. • It's formulated with hydrolyzed fish collagen and vitamins that required for healthy skin. • HN - Skin Booster contains hydrolyzed fish collagen and rich source of Vitamin C, B2, B6, Niacin and Biotin.",
    "ingredientsText": "",
    "preparationInstructions": "• This product contains hydrolyzed fish collagen, recommended for consumption by anyone who wants to maintain their skin health/healthy collagen levels in body. • This product is suitable for adults. However anyone with age of or above 25 may prefer consuming as at the age of 25 collagen production begins to decrease. Anyone with age of or above 25.",
    "usageInstructions": "• This product contains hydrolyzed fish collagen, recommended for consumption by anyone who wants to maintain their skin health/healthy collagen levels in body. • This product is suitable for adults. However anyone with age of or above 25 may prefer consuming as at the age of 25 collagen production begins to decrease. Anyone with age of or above 25. Please s",
    "precautionsText": "This contains Steviol Glycoside, CONTAIN NON-CALORIC SWEETENER. Pregnant or lactating women should consult their physician prior to use of this product. This product is not intended to diagnose, treat, cure, or prevent any disease. This product is not to be used as a substitute for a varied diet.",
    "allergensText": "",
    "faqs": [
      {
        "q": "What is Collagen?",
        "a": "Is the most abundant protein in the skin and forms 30% of the total proteins in your body. It is the glue that holds tissue together, ensuring the integrity, elasticity, and regeneration of bodies' connective tissues, an"
      },
      {
        "q": "What are the function of collagen in the human body?",
        "a": "Collagen protects structures like the skin, hair and nail by preventing absorption and spreading of pathogenic substances, environmental toxins, microorganisms2,3. Collagen gives the skin its strength, waterproofing, and"
      }
    ],
    "sourceDocument": "product specification.pdf",
    "sourcePageNumber": 131,
    "lastVerifiedOn": "2026-12-23",
    "isActive": true
  },
  {
    "sku": "0555",
    "productName": "Joint Support",
    "brand": "Herbalife (Reference PDF)",
    "category": "Targeted nutrition",
    "subcategory": "Bone & Joint Health",
    "variant": "90 Tablets",
    "flavour": "",
    "packSize": "90",
    "measurementUnit": "units",
    "imageUrl": "/images/carousel-plate.jpg",
    "description": "Joint Support contains Glucosamine, Scutellaria Root Extract and minerals such as manganese and copper. Glucosamine and Scutellaria help maintain healthy joint function and flexibility. Maintain healthy joint function",
    "ingredientsText": "",
    "preparationInstructions": "Joint Support can be used by anyone who is possibly interested in maintaining the health of their joints like as, housewives, aging people, travelers, etc. Please see individual product label for detailed information. Who Can Consume Take one tablet three times a day with meals. Not to exceed the recommended daily usage.",
    "usageInstructions": "Joint Support can be used by anyone who is possibly interested in maintaining the health of their joints like as, housewives, aging people, travelers, etc. Please see individual product label for detailed information. Who Can Consume Take one tablet three times a day with meals. Not to exceed the recommended daily usage. All adults above the age of 18 can op",
    "precautionsText": "Not recommended for children. Pregnant or lactating women should consult their physician prior to use of this product. This product is not intended to diagnose, treat, cure or prevent any disease. Please see individual product label for detailed information. Images are for representation purposes only.",
    "allergensText": "",
    "faqs": [
      {
        "q": "What is Scutelleria root extract and their benefits?",
        "a": "• Scutelleria also known as chinese skullcap/baical skullcap is a known herb used in traditional chinese medicine having a history of safe use over 2000 years. • Scutellaria contains flavonoids which contributes to its j"
      },
      {
        "q": "What are joints and what are they made of?",
        "a": "Joints are the strong connections or area where two bones are attached for the purpose of permitting body parts to move. Commonly: wrists, elbows, knees, ankles, etc. They are formed of fibrous connective tissue and cart"
      }
    ],
    "sourceDocument": "product specification.pdf",
    "sourcePageNumber": 139,
    "lastVerifiedOn": "2026-12-23",
    "isActive": true
  },
  {
    "sku": "0020",
    "productName": "Herbalife Calcium Tablets",
    "brand": "Herbalife (Reference PDF)",
    "category": "Targeted nutrition",
    "subcategory": "Bone & Joint Health",
    "variant": "60 Tablets",
    "flavour": "",
    "packSize": "60",
    "measurementUnit": "units",
    "imageUrl": "/images/carousel-plate.jpg",
    "description": "Herbalife Calcium Tablets is a product that contains calcium, Vitamin D and magnesium. Calcium is needed for strong, healthy bones. Magnesium & Vitamin D are essential for calcium absorption. Strong and healthy bones High in calcium",
    "ingredientsText": "",
    "preparationInstructions": "All adults above the age of 18 can opt for Herbalife Calcium Tablets. Please see individual product label for detailed information. Who Can Consume Take one tablet per day. Not to exceed the recommended daily usage. All adults above the age of 18 can opt for Herbalife Calcium Tablets . Please see individual product label for detailed information.",
    "usageInstructions": "All adults above the age of 18 can opt for Herbalife Calcium Tablets. Please see individual product label for detailed information. Who Can Consume Take one tablet per day. Not to exceed the recommended daily usage. All adults above the age of 18 can opt for Herbalife Calcium Tablets . Please see individual product label for detailed information.",
    "precautionsText": "Pregnant or lactating women should consult their physician prior to use of this product. This product is not intended to diagnose, treat, cure, or prevent any disease. Product is required to be stored out of reach of children. This product is not to be used as a substitute for a varied diet.",
    "allergensText": "contains MILK which can be an allergen to those who are lactose intolerance.",
    "faqs": [
      {
        "q": "Is the Herbalife Calcium Tablet vegetarian?",
        "a": "The tablet is vegetarian but not a vegan supplement. 01 Does it contain any allergen"
      }
    ],
    "sourceDocument": "product specification.pdf",
    "sourcePageNumber": 146,
    "lastVerifiedOn": "2026-12-23",
    "isActive": true
  },
  {
    "sku": "127K",
    "productName": "Woman's Choice",
    "brand": "Herbalife (Reference PDF)",
    "category": "Targeted nutrition",
    "subcategory": "Women's Health",
    "variant": "30 Tablets",
    "flavour": "",
    "packSize": "30",
    "measurementUnit": "units",
    "imageUrl": "/images/carousel-plate.jpg",
    "description": "Woman's Choice is formulated with a blend of Soy Isoflavones and Chasteberry (Vitex agnus-castus L). Soy isoflavones and Chasteberry help support comfort and well-being during monthly hormonal fluctuation. Healthy mood*Support hormonal balance*",
    "ingredientsText": "",
    "preparationInstructions": "This product is not recommended for use by children, women who are pregnant, lactating, or have an estrogen sensitive condition. This product is for adult use only. Please see individual product label for detailed information. Who Can Consume Take one tablet a day. Please see individual product label for detailed information.",
    "usageInstructions": "This product is not recommended for use by children, women who are pregnant, lactating, or have an estrogen sensitive condition. This product is for adult use only. Please see individual product label for detailed information. Who Can Consume Take one tablet a day. Please see individual product label for detailed information.",
    "precautionsText": "Product is required to be stored out of reach of children. This product is not recommended for woman who are pregnant, lactating or have an Estrogen – sensitive condition. This product is not intended to diagnose, treat, cure, or prevent any disease. This product is not to be used as a substitute for a varied diet.",
    "allergensText": "",
    "faqs": [
      {
        "q": "What are the key ingredients of Women's Choice?",
        "a": "Women's Choice contains the following: i. Soy Isoflavones: ▪ The Isoflavones are part of a group of plant-based chemicals called phytoestrogens. These chemicals act like a weaker form of estrogen in the body 1. ▪ Woman's"
      },
      {
        "q": "What are the benefits of Woman's Choice?",
        "a": "• Soy Isoflavones and Chasteberry help to support comfort & general well-being during monthly hormonal fluctuation in women. • Soy Isoflavones may help manage menopause-related mental fatigue, stress and irritability. •"
      }
    ],
    "sourceDocument": "product specification.pdf",
    "sourcePageNumber": 153,
    "lastVerifiedOn": "2026-12-23",
    "isActive": true
  },
  {
    "sku": "175K",
    "productName": "Male Factor+",
    "brand": "Herbalife (Reference PDF)",
    "category": "Targeted nutrition",
    "subcategory": "Men's Health",
    "variant": "60 Tablets",
    "flavour": "",
    "packSize": "60",
    "measurementUnit": "units",
    "imageUrl": "/images/carousel-plate.jpg",
    "description": "Male Factor+ is designed to support men's health. It contains a blend of standardized Fenugreek Extract, Pine Bark (Pinus Gerardiana) Extract, and L-Citrulline. Male Sexual Health*1 Male Libido*1Male Sexual Arousal*1 *Effect observed against baseline, not compared to control group.",
    "ingredientsText": "",
    "preparationInstructions": "Male Factor+ is designed specifically for men. Ideally for men above the age of 25 years are recommended. Strictly avoided by children. Please see individual product label for detailed information Who Can Consume Take 2 tablets a day. Please see individual product label for detailed information",
    "usageInstructions": "Male Factor+ is designed specifically for men. Ideally for men above the age of 25 years are recommended. Strictly avoided by children. Please see individual product label for detailed information Who Can Consume Take 2 tablets a day. Please see individual product label for detailed information",
    "precautionsText": "This product is not intended to diagnose, treat, cure, or prevent any disease. Product is required to be stored out of reach of children. This product is not to be used as a substitute for a varied diet. Please see individual product label for detailed information. Images are for representation purposes only.",
    "allergensText": "",
    "faqs": [
      {
        "q": "What are the key ingredients of Male Factor+?",
        "a": "Male Factor+ contains the following: 1. Standardized Fenugreek seed extract: It helps support the following ▪ Male sexual arousal *1 ▪ Male sexual health*1 ▪ Male libido*1 2. Pine bark (Pinus gerardiana) extract: • It is"
      },
      {
        "q": "Can it be consumed by vegetarians?",
        "a": "Male Factor+ is made out of all vegetable ingredients and can safely be consumed by all vegetarians. 03 *Effect observed against baseline, not compared to control group. Source: 1. Rao, A et al., (2016). Aging Male, 19(2"
      }
    ],
    "sourceDocument": "product specification.pdf",
    "sourcePageNumber": 161,
    "lastVerifiedOn": "2026-12-23",
    "isActive": true
  },
  {
    "sku": "0064",
    "productName": "Ocular Defense",
    "brand": "Herbalife (Reference PDF)",
    "category": "Targeted nutrition",
    "subcategory": "Eye Health",
    "variant": "30 Tablets",
    "flavour": "",
    "packSize": "30",
    "measurementUnit": "units",
    "imageUrl": "/images/carousel-plate.jpg",
    "description": "Ocular Defense is a scientifically designed formula; developed to support eye health^. Provides nutrients that help maintain normal vision. Contains Lutein. Lutein helps filter blue light. It helps in maintenance of normal vision and helps improve Macular Pigment Optical Density (MPOD). Support eye health^ Lutein helps filter blue light Lutein",
    "ingredientsText": "",
    "preparationInstructions": "This product is for adult use only. Not recommended for children. Please see individual product label for detailed information. Who Can Consume Take one capsule a day with meal. Please see individual product label for detailed information.",
    "usageInstructions": "This product is for adult use only. Not recommended for children. Please see individual product label for detailed information. Who Can Consume Take one capsule a day with meal. Please see individual product label for detailed information.",
    "precautionsText": "Product is required to be stored out of reach of children. This product is not to be used as a substitute for a varied diet. Pregnant or lactating women should consult their physician prior to use of this product. This product is not intended to diagnose, treat, cure, or prevent any disease.",
    "allergensText": "",
    "faqs": [
      {
        "q": "What are the key ingredients and their benefits of Ocular Defense?",
        "a": "Ocular defense contains the following: i. A combination of Lutein and Zeaxanthin: * • Clinically proven to support macular health • Improves Macular Pigment Optical Density (MPOD) ii. Ocular defense contains a combinatio"
      },
      {
        "q": "What is Macular Pigment Optical Density (MPOD) & what does it indicate?",
        "a": "• MPOD is a measure of concentration of the Carotenoids (Lutein, Zeaxanthin) in the macular pigment of the eye. In simple words, it is the thickness of the macular pigment1. • It indicates that macular pigment thickness2"
      }
    ],
    "sourceDocument": "product specification.pdf",
    "sourcePageNumber": 168,
    "lastVerifiedOn": "2026-12-23",
    "isActive": true
  },
  {
    "sku": "426K",
    "productName": "Sleep Enhance",
    "brand": "Herbalife (Reference PDF)",
    "category": "Targeted nutrition",
    "subcategory": "Sleep Support",
    "variant": "30 g",
    "flavour": "",
    "packSize": "30",
    "measurementUnit": "g",
    "imageUrl": "/images/carousel-plate.jpg",
    "description": "*Sleep EnhanceTM is a health supplement containing a plant-based ingredient and is designed to help individuals improve Sleep quality^ and wake up feeling calm and enhanced mood **.",
    "ingredientsText": "",
    "preparationInstructions": "This product is for adult use only. Not recommended for children. Please see individual product label for detailed information. *Sleep EnhanceTM contains Affron that has been clinically studied in adults with unsatisfactory sleep1.",
    "usageInstructions": "This product is for adult use only. Not recommended for children. Please see individual product label for detailed information. *Sleep EnhanceTM contains Affron that has been clinically studied in adults with unsatisfactory sleep1. One should also note that many factors including diet, exercise, work schedules and sleep habits can have an influence on one's",
    "precautionsText": "Product is required to be stored out of reach of children. This product is not to be used as a substitute for a varied diet. Pregnant or lactating women should consult their physician prior to use of this product. This product is not intended to diagnose, treat, cure, or prevent any disease.",
    "allergensText": "",
    "faqs": [
      {
        "q": "What is Sleep Quality?",
        "a": "Sleep quality is defined as an individual's self-satisfaction with all aspects of the sleep experience. Sleep quality has four attributes: Sleep efficiency, sleep latency, sleep duration and wake after sleep onset 3. Ant"
      },
      {
        "q": "What is the flavor used in *Sleep EnhanceTM?",
        "a": "*Sleep EnhanceTM can be relished with a nature identical flavor of hibiscus. 02 Does *Sleep EnhanceTM contain caffeine"
      }
    ],
    "sourceDocument": "product specification.pdf",
    "sourcePageNumber": 176,
    "lastVerifiedOn": "2026-12-23",
    "isActive": true
  },
  {
    "sku": "031K",
    "productName": "H24 Rebuild Strength",
    "brand": "Herbalife (Reference PDF)",
    "category": "Sports nutrition",
    "subcategory": "Sports Nutrition",
    "variant": "50 g x 10 Sachets",
    "flavour": "",
    "packSize": "10",
    "measurementUnit": "units",
    "imageUrl": "/images/product-protein.jpg",
    "description": "H24 Rebuild Strength is a recovery shake mix that delivers a tri-core protein-amino blend of free amino acids. A blend of amino acids, carbohydrate, and protein help support lean muscle mass. Every batch is tested for banned substances by Informed Sports. It is developed by experts in Sports Nutrition.",
    "ingredientsText": "",
    "preparationInstructions": "Anyone who does strength/high-intensity training or in need of high protein supplements can consume H24 Rebuild strength. Consume one serving per day, as recommended on label. Please see individual product label for detailed information. Who Can Consume Mix content of 1 sachet (50 g) with 240 ml of water and shake vigorously.",
    "usageInstructions": "Anyone who does strength/high-intensity training or in need of high protein supplements can consume H24 Rebuild strength. Consume one serving per day, as recommended on label. Please see individual product label for detailed information. Who Can Consume Mix content of 1 sachet (50 g) with 240 ml of water and shake vigorously. Consume one serving per day with",
    "precautionsText": "Product is required to be stored out of reach of children. Pregnant or lactating women should consult their physician prior to use of this product. This product is not intended to diagnose, cure, treat or prevent any disease. This product is not to be used as a substitute for a varied diet.",
    "allergensText": "",
    "faqs": [
      {
        "q": "H24 Rebuild strength contains 24 grams of protein. Is that too much?",
        "a": "In fact, the International Olympic Committee issued a consensus statement on supplements, urging athletes participating in high-intensity training to consume 15 g to 25 g of protein following exercise to maximize the pro"
      },
      {
        "q": "Isn't sugar bad?",
        "a": "Muscle growth relies on insulin, which is typically released when we consume carbohydrates 3. H24 Rebuild Strength is specifically formulated to provide a balanced combination of fast and slow-metabolizing carbohydrates."
      }
    ],
    "sourceDocument": "product specification.pdf",
    "sourcePageNumber": 184,
    "lastVerifiedOn": "2026-12-23",
    "isActive": true
  },
  {
    "sku": "1458",
    "productName": "H24 Hydrate",
    "brand": "Herbalife (Reference PDF)",
    "category": "Sports nutrition",
    "subcategory": "Sports Nutrition",
    "variant": "5 g x 20 Sachets",
    "flavour": "",
    "packSize": "20",
    "measurementUnit": "units",
    "imageUrl": "/images/product-protein.jpg",
    "description": "Replenish your body with bioavailable electrolytes. It has five essential vitamins (B1, B2, B5, B12 and C) and five essential electrolytes (Calcium, Magnesium, Phosphorus, Potassium and Sodium). Provides essential Vitamins Bioavailable Electrolytes Vitamins",
    "ingredientsText": "",
    "preparationInstructions": "Adults (18 years & above). Who Can Consume Mix the content of one sachet (5 g) with 500 ml of water. Use 1 serving per day. Please see individual product label for detailed information.",
    "usageInstructions": "Adults (18 years & above). Who Can Consume Mix the content of one sachet (5 g) with 500 ml of water. Use 1 serving per day. Please see individual product label for detailed information.",
    "precautionsText": "Not recommended for children. Pregnant or lactating women should consult their physician prior to use of this product. This product is not intended to diagnose, treat, cure or prevent any disease. Banned substance tested. This product is certified with Informed-Sport.",
    "allergensText": "",
    "faqs": [
      {
        "q": "How long after mixing H24 Hydrate with water, can it be consumed?",
        "a": "For best taste and results, we recommend consuming H24 Hydrate as soon as possible after mixing the one sachet of powder into water. 01 How can H24 Hydrate help you in your day-to-day routine"
      },
      {
        "q": "Who should not use H24 Hydrate?",
        "a": "People with water restrictions, heart or kidney problems should consult a physician before taking H24 Hydrate. H24 Hydrate is not recommended for those with sedentary lifestyles unless they suffer from mild to moderate d"
      }
    ],
    "sourceDocument": "product specification.pdf",
    "sourcePageNumber": 191,
    "lastVerifiedOn": "2026-12-23",
    "isActive": true
  },
  {
    "sku": "230K",
    "productName": "Afresh Energy Drink Mix",
    "brand": "Herbalife (Reference PDF)",
    "category": "Afresh",
    "subcategory": "Energy",
    "variant": "50 g",
    "flavour": "Kashmiri Kahwa",
    "packSize": "50",
    "measurementUnit": "g",
    "imageUrl": "/images/product-afresh.jpg",
    "description": "Afresh Energy Drink Mix contains Orange Pekoe Extract, Green Tea Extract and Natural Caffeine Powder. Caffeine helps you feel energized, supports alertness. Enjoy as a refreshing beverage at any time of the day. • Provides 40 mg of caffeine per serving. • Provides less than 4 kcal of energy per serving • Caffeine provides a gentle boost.",
    "ingredientsText": "Orange Pekoe Extract, Green Tea Extract, Natural Caffeine Powder (40 mg caffeine per serving).",
    "preparationInstructions": "Adults of 18 years & above. Who Can Consume Mix 1 g of Afresh Energy Drink Mix with 160 ml hot or cold water for a refreshing drink. Replace your tea/coffee with Afresh Energy Drink Mix. Not to consume more than three servings per day. Consume not more than 500 ml per day. Please see individual product label for detailed information.",
    "usageInstructions": "Adults of 18 years & above. Who Can Consume Mix 1 g of Afresh Energy Drink Mix with 160 ml hot or cold water for a refreshing drink. Replace your tea/coffee with Afresh Energy Drink Mix. Not to consume more than three servings per day. Consume not more than 500 ml per day. Please see individual product label for detailed information.",
    "precautionsText": "CONTAINS CAFFEINE. High Caffeine \"40 mg/ 160 ml\". Not to consume more than three servings per day. Consume not more than 500 ml per day. Not recommended for children, Pregnant or lactating women persons sensitive to caffeine. Herbalife products are not intended to diagnose, treat, prevent or cure any disease.",
    "allergensText": "",
    "faqs": [
      {
        "q": "Who should not consume this product?",
        "a": "Although caffeine is one of the most commonly consumed in the form or tea/coffee; few individuals may be caffeine sensitive who may show some temporary symptoms post consumption of caffeine, and thus they should avoid ca"
      },
      {
        "q": "Can this product be taken before sleep?",
        "a": "Afresh Energy Drink Mix contains caffeine, which helps you feel energized, and supports alertness4. Caffeine can affect your sleep quality, and duration if you consume it before going to bed. Afresh Energy Drink Mix can"
      }
    ],
    "sourceDocument": "product specification.pdf",
    "sourcePageNumber": 199,
    "lastVerifiedOn": "2026-12-23",
    "isActive": true
  },
  {
    "sku": "1295",
    "productName": "Afresh Energy Drink Mix",
    "brand": "Herbalife (Reference PDF)",
    "category": "Afresh",
    "subcategory": "Energy",
    "variant": "50 g",
    "flavour": "Lemon",
    "packSize": "50",
    "measurementUnit": "g",
    "imageUrl": "/images/product-afresh.jpg",
    "description": "Afresh Energy Drink Mix contains Orange Pekoe Extract, Green Tea Extract and Natural Caffeine Powder. Caffeine helps you feel energized, supports alertness. Enjoy as a refreshing beverage at any time of the day. • Provides 40 mg of caffeine per serving. • Provides less than 4 kcal of energy per serving • Caffeine provides a gentle boost.",
    "ingredientsText": "Orange Pekoe Extract, Green Tea Extract, Natural Caffeine Powder (40 mg caffeine per serving).",
    "preparationInstructions": "Adults of 18 years & above. Who Can Consume Mix 1 g of Afresh Energy Drink Mix with 160 ml hot or cold water for a refreshing drink. Replace your tea/coffee with Afresh Energy Drink Mix. Not to consume more than three servings per day. Consume not more than 500 ml per day. Please see individual product label for detailed information.",
    "usageInstructions": "Adults of 18 years & above. Who Can Consume Mix 1 g of Afresh Energy Drink Mix with 160 ml hot or cold water for a refreshing drink. Replace your tea/coffee with Afresh Energy Drink Mix. Not to consume more than three servings per day. Consume not more than 500 ml per day. Please see individual product label for detailed information.",
    "precautionsText": "CONTAINS CAFFEINE. High Caffeine \"40 mg/ 160 ml\". Not to consume more than three servings per day. Consume not more than 500 ml per day. Not recommended for children, Pregnant or lactating women persons sensitive to caffeine. Herbalife products are not intended to diagnose, treat, prevent or cure any disease.",
    "allergensText": "",
    "faqs": [
      {
        "q": "Who should not consume this product?",
        "a": "Although caffeine is one of the most commonly consumed in the form or tea/coffee; few individuals may be caffeine sensitive who may show some temporary symptoms post consumption of caffeine, and thus they should avoid ca"
      },
      {
        "q": "Can this product be taken before sleep?",
        "a": "Afresh Energy Drink Mix contains caffeine, which helps you feel energized, and supports alertness4. Caffeine can affect your sleep quality, and duration if you consume it before going to bed. Afresh Energy Drink Mix can"
      }
    ],
    "sourceDocument": "product specification.pdf",
    "sourcePageNumber": 199,
    "lastVerifiedOn": "2026-12-23",
    "isActive": true
  },
  {
    "sku": "1291",
    "productName": "Afresh Energy Drink Mix",
    "brand": "Herbalife (Reference PDF)",
    "category": "Afresh",
    "subcategory": "Energy",
    "variant": "50 g",
    "flavour": "Ginger",
    "packSize": "50",
    "measurementUnit": "g",
    "imageUrl": "/images/product-afresh.jpg",
    "description": "Afresh Energy Drink Mix contains Orange Pekoe Extract, Green Tea Extract and Natural Caffeine Powder. Caffeine helps you feel energized, supports alertness. Enjoy as a refreshing beverage at any time of the day. • Provides 40 mg of caffeine per serving. • Provides less than 4 kcal of energy per serving • Caffeine provides a gentle boost.",
    "ingredientsText": "Orange Pekoe Extract, Green Tea Extract, Natural Caffeine Powder (40 mg caffeine per serving).",
    "preparationInstructions": "Adults of 18 years & above. Who Can Consume Mix 1 g of Afresh Energy Drink Mix with 160 ml hot or cold water for a refreshing drink. Replace your tea/coffee with Afresh Energy Drink Mix. Not to consume more than three servings per day. Consume not more than 500 ml per day. Please see individual product label for detailed information.",
    "usageInstructions": "Adults of 18 years & above. Who Can Consume Mix 1 g of Afresh Energy Drink Mix with 160 ml hot or cold water for a refreshing drink. Replace your tea/coffee with Afresh Energy Drink Mix. Not to consume more than three servings per day. Consume not more than 500 ml per day. Please see individual product label for detailed information.",
    "precautionsText": "CONTAINS CAFFEINE. High Caffeine \"40 mg/ 160 ml\". Not to consume more than three servings per day. Consume not more than 500 ml per day. Not recommended for children, Pregnant or lactating women persons sensitive to caffeine. Herbalife products are not intended to diagnose, treat, prevent or cure any disease.",
    "allergensText": "",
    "faqs": [
      {
        "q": "Who should not consume this product?",
        "a": "Although caffeine is one of the most commonly consumed in the form or tea/coffee; few individuals may be caffeine sensitive who may show some temporary symptoms post consumption of caffeine, and thus they should avoid ca"
      },
      {
        "q": "Can this product be taken before sleep?",
        "a": "Afresh Energy Drink Mix contains caffeine, which helps you feel energized, and supports alertness4. Caffeine can affect your sleep quality, and duration if you consume it before going to bed. Afresh Energy Drink Mix can"
      }
    ],
    "sourceDocument": "product specification.pdf",
    "sourcePageNumber": 199,
    "lastVerifiedOn": "2026-12-23",
    "isActive": true
  },
  {
    "sku": "080K",
    "productName": "Afresh Energy Drink Mix",
    "brand": "Herbalife (Reference PDF)",
    "category": "Afresh",
    "subcategory": "Energy",
    "variant": "50 g",
    "flavour": "Tulsi",
    "packSize": "50",
    "measurementUnit": "g",
    "imageUrl": "/images/product-afresh.jpg",
    "description": "Afresh Energy Drink Mix contains Orange Pekoe Extract, Green Tea Extract and Natural Caffeine Powder. Caffeine helps you feel energized, supports alertness. Enjoy as a refreshing beverage at any time of the day. • Provides 40 mg of caffeine per serving. • Provides less than 4 kcal of energy per serving • Caffeine provides a gentle boost.",
    "ingredientsText": "Orange Pekoe Extract, Green Tea Extract, Natural Caffeine Powder (40 mg caffeine per serving).",
    "preparationInstructions": "Adults of 18 years & above. Who Can Consume Mix 1 g of Afresh Energy Drink Mix with 160 ml hot or cold water for a refreshing drink. Replace your tea/coffee with Afresh Energy Drink Mix. Not to consume more than three servings per day. Consume not more than 500 ml per day. Please see individual product label for detailed information.",
    "usageInstructions": "Adults of 18 years & above. Who Can Consume Mix 1 g of Afresh Energy Drink Mix with 160 ml hot or cold water for a refreshing drink. Replace your tea/coffee with Afresh Energy Drink Mix. Not to consume more than three servings per day. Consume not more than 500 ml per day. Please see individual product label for detailed information.",
    "precautionsText": "CONTAINS CAFFEINE. High Caffeine \"40 mg/ 160 ml\". Not to consume more than three servings per day. Consume not more than 500 ml per day. Not recommended for children, Pregnant or lactating women persons sensitive to caffeine. Herbalife products are not intended to diagnose, treat, prevent or cure any disease.",
    "allergensText": "",
    "faqs": [
      {
        "q": "Who should not consume this product?",
        "a": "Although caffeine is one of the most commonly consumed in the form or tea/coffee; few individuals may be caffeine sensitive who may show some temporary symptoms post consumption of caffeine, and thus they should avoid ca"
      },
      {
        "q": "Can this product be taken before sleep?",
        "a": "Afresh Energy Drink Mix contains caffeine, which helps you feel energized, and supports alertness4. Caffeine can affect your sleep quality, and duration if you consume it before going to bed. Afresh Energy Drink Mix can"
      }
    ],
    "sourceDocument": "product specification.pdf",
    "sourcePageNumber": 199,
    "lastVerifiedOn": "2026-12-23",
    "isActive": true
  },
  {
    "sku": "1294",
    "productName": "Afresh Energy Drink Mix",
    "brand": "Herbalife (Reference PDF)",
    "category": "Afresh",
    "subcategory": "Energy",
    "variant": "50 g",
    "flavour": "Elaichi",
    "packSize": "50",
    "measurementUnit": "g",
    "imageUrl": "/images/product-afresh.jpg",
    "description": "Afresh Energy Drink Mix contains Orange Pekoe Extract, Green Tea Extract and Natural Caffeine Powder. Caffeine helps you feel energized, supports alertness. Enjoy as a refreshing beverage at any time of the day. • Provides 40 mg of caffeine per serving. • Provides less than 4 kcal of energy per serving • Caffeine provides a gentle boost.",
    "ingredientsText": "Orange Pekoe Extract, Green Tea Extract, Natural Caffeine Powder (40 mg caffeine per serving).",
    "preparationInstructions": "Adults of 18 years & above. Who Can Consume Mix 1 g of Afresh Energy Drink Mix with 160 ml hot or cold water for a refreshing drink. Replace your tea/coffee with Afresh Energy Drink Mix. Not to consume more than three servings per day. Consume not more than 500 ml per day. Please see individual product label for detailed information.",
    "usageInstructions": "Adults of 18 years & above. Who Can Consume Mix 1 g of Afresh Energy Drink Mix with 160 ml hot or cold water for a refreshing drink. Replace your tea/coffee with Afresh Energy Drink Mix. Not to consume more than three servings per day. Consume not more than 500 ml per day. Please see individual product label for detailed information.",
    "precautionsText": "CONTAINS CAFFEINE. High Caffeine \"40 mg/ 160 ml\". Not to consume more than three servings per day. Consume not more than 500 ml per day. Not recommended for children, Pregnant or lactating women persons sensitive to caffeine. Herbalife products are not intended to diagnose, treat, prevent or cure any disease.",
    "allergensText": "",
    "faqs": [
      {
        "q": "Who should not consume this product?",
        "a": "Although caffeine is one of the most commonly consumed in the form or tea/coffee; few individuals may be caffeine sensitive who may show some temporary symptoms post consumption of caffeine, and thus they should avoid ca"
      },
      {
        "q": "Can this product be taken before sleep?",
        "a": "Afresh Energy Drink Mix contains caffeine, which helps you feel energized, and supports alertness4. Caffeine can affect your sleep quality, and duration if you consume it before going to bed. Afresh Energy Drink Mix can"
      }
    ],
    "sourceDocument": "product specification.pdf",
    "sourcePageNumber": 199,
    "lastVerifiedOn": "2026-12-23",
    "isActive": true
  },
  {
    "sku": "1238",
    "productName": "Afresh Energy Drink Mix",
    "brand": "Herbalife (Reference PDF)",
    "category": "Afresh",
    "subcategory": "Energy",
    "variant": "50 g",
    "flavour": "Cinnamon",
    "packSize": "50",
    "measurementUnit": "g",
    "imageUrl": "/images/product-afresh.jpg",
    "description": "Afresh Energy Drink Mix contains Orange Pekoe Extract, Green Tea Extract and Natural Caffeine Powder. Caffeine helps you feel energized, supports alertness. Enjoy as a refreshing beverage at any time of the day. • Provides 40 mg of caffeine per serving. • Provides less than 4 kcal of energy per serving • Caffeine provides a gentle boost.",
    "ingredientsText": "Orange Pekoe Extract, Green Tea Extract, Natural Caffeine Powder (40 mg caffeine per serving).",
    "preparationInstructions": "Adults of 18 years & above. Who Can Consume Mix 1 g of Afresh Energy Drink Mix with 160 ml hot or cold water for a refreshing drink. Replace your tea/coffee with Afresh Energy Drink Mix. Not to consume more than three servings per day. Consume not more than 500 ml per day. Please see individual product label for detailed information.",
    "usageInstructions": "Adults of 18 years & above. Who Can Consume Mix 1 g of Afresh Energy Drink Mix with 160 ml hot or cold water for a refreshing drink. Replace your tea/coffee with Afresh Energy Drink Mix. Not to consume more than three servings per day. Consume not more than 500 ml per day. Please see individual product label for detailed information.",
    "precautionsText": "CONTAINS CAFFEINE. High Caffeine \"40 mg/ 160 ml\". Not to consume more than three servings per day. Consume not more than 500 ml per day. Not recommended for children, Pregnant or lactating women persons sensitive to caffeine. Herbalife products are not intended to diagnose, treat, prevent or cure any disease.",
    "allergensText": "",
    "faqs": [
      {
        "q": "Who should not consume this product?",
        "a": "Although caffeine is one of the most commonly consumed in the form or tea/coffee; few individuals may be caffeine sensitive who may show some temporary symptoms post consumption of caffeine, and thus they should avoid ca"
      },
      {
        "q": "Can this product be taken before sleep?",
        "a": "Afresh Energy Drink Mix contains caffeine, which helps you feel energized, and supports alertness4. Caffeine can affect your sleep quality, and duration if you consume it before going to bed. Afresh Energy Drink Mix can"
      }
    ],
    "sourceDocument": "product specification.pdf",
    "sourcePageNumber": 199,
    "lastVerifiedOn": "2026-12-23",
    "isActive": true
  },
  {
    "sku": "1296",
    "productName": "Afresh Energy Drink Mix",
    "brand": "Herbalife (Reference PDF)",
    "category": "Afresh",
    "subcategory": "Energy",
    "variant": "50 g",
    "flavour": "Peach",
    "packSize": "50",
    "measurementUnit": "g",
    "imageUrl": "/images/product-afresh.jpg",
    "description": "Afresh Energy Drink Mix contains Orange Pekoe Extract, Green Tea Extract and Natural Caffeine Powder. Caffeine helps you feel energized, supports alertness. Enjoy as a refreshing beverage at any time of the day. • Provides 40 mg of caffeine per serving. • Provides less than 4 kcal of energy per serving • Caffeine provides a gentle boost.",
    "ingredientsText": "Orange Pekoe Extract, Green Tea Extract, Natural Caffeine Powder (40 mg caffeine per serving).",
    "preparationInstructions": "Adults of 18 years & above. Who Can Consume Mix 1 g of Afresh Energy Drink Mix with 160 ml hot or cold water for a refreshing drink. Replace your tea/coffee with Afresh Energy Drink Mix. Not to consume more than three servings per day. Consume not more than 500 ml per day. Please see individual product label for detailed information.",
    "usageInstructions": "Adults of 18 years & above. Who Can Consume Mix 1 g of Afresh Energy Drink Mix with 160 ml hot or cold water for a refreshing drink. Replace your tea/coffee with Afresh Energy Drink Mix. Not to consume more than three servings per day. Consume not more than 500 ml per day. Please see individual product label for detailed information.",
    "precautionsText": "CONTAINS CAFFEINE. High Caffeine \"40 mg/ 160 ml\". Not to consume more than three servings per day. Consume not more than 500 ml per day. Not recommended for children, Pregnant or lactating women persons sensitive to caffeine. Herbalife products are not intended to diagnose, treat, prevent or cure any disease.",
    "allergensText": "",
    "faqs": [
      {
        "q": "Who should not consume this product?",
        "a": "Although caffeine is one of the most commonly consumed in the form or tea/coffee; few individuals may be caffeine sensitive who may show some temporary symptoms post consumption of caffeine, and thus they should avoid ca"
      },
      {
        "q": "Can this product be taken before sleep?",
        "a": "Afresh Energy Drink Mix contains caffeine, which helps you feel energized, and supports alertness4. Caffeine can affect your sleep quality, and duration if you consume it before going to bed. Afresh Energy Drink Mix can"
      }
    ],
    "sourceDocument": "product specification.pdf",
    "sourcePageNumber": 199,
    "lastVerifiedOn": "2026-12-23",
    "isActive": true
  },
  {
    "sku": "507K",
    "productName": "Liftoff",
    "brand": "Herbalife (Reference PDF)",
    "category": "Energy and hydration",
    "subcategory": "Energy",
    "variant": "5 g x 30 Sachets",
    "flavour": "",
    "packSize": "30",
    "measurementUnit": "units",
    "imageUrl": "/images/carousel-plate.jpg",
    "description": "Contains Caffeine, Proprietary extract of Alpinia galanga, B-vitamins & vitamin C which gives: 1. Pick this up whenever you need a gentle boost * in a day 2. Supports concentration*, helps you feel calm & alert # 3. Formulated with B-vitamins (B1 a, B2b, B3c, B5d, B6e, B7f, B12g) that contributes to reduction of tiredness and fatigue, 4. Is a flavor-forward pick-me-up 5.",
    "ingredientsText": "Caffeine (80 mg/serve), Proprietary extract of Alpinia galanga, B-vitamins & Vitamin C.",
    "preparationInstructions": "It can be consumed by adults (18 years and above). Please see individual product label for detailed information. Who Can Consume Pour the contents in one sachet (5 g ) of Liftoff into a glass and add 240 ml of cold water. Enjoy 1 serving per day.",
    "usageInstructions": "It can be consumed by adults (18 years and above). Please see individual product label for detailed information. Who Can Consume Pour the contents in one sachet (5 g ) of Liftoff into a glass and add 240 ml of cold water. Enjoy 1 serving per day.",
    "precautionsText": "Not recommended for pregnant or lactating women, persons sensitive to caffeine. This product is not intended to diagnose, cure, treat or prevent disease. This product is not to be used as a substitute for a varied diet. Product is required to be stored out of reach of children CONTAINS CAFFEINE .",
    "allergensText": "",
    "faqs": [
      {
        "q": "Why Choose Liftoff?",
        "a": "▪ Contains Caffeine, Proprietary extract of Alpinia galanga, B-vitamins & vitamin C which gives: ▪ Pick this up whenever you need a gentle boost* in a day ▪ Supports concentration*, helps you feel calm & alert# ▪ Formula"
      },
      {
        "q": "When is the best time to use Liftoff ?",
        "a": "• It is best to take the product in the first half of the day. 02 How does Liftoff help you in everyday life"
      }
    ],
    "sourceDocument": "product specification.pdf",
    "sourcePageNumber": 207,
    "lastVerifiedOn": "2026-12-23",
    "isActive": true
  },
  {
    "sku": "186K",
    "productName": "vritilife Triphala",
    "brand": "Vritilife (Reference PDF)",
    "category": "Ayurvedic nutrition",
    "subcategory": "Ayurvedic Nutrition",
    "variant": "60 Tablets",
    "flavour": "",
    "packSize": "60",
    "measurementUnit": "units",
    "imageUrl": "/images/carousel-plate.jpg",
    "description": "Triphala (Sanskrit name Tri=Three, phala=fruits) is a combination of three fruits: Terminalia chebula, Terminalia belerica and Emblica officinalis in 1:1:1 ratio each. This is a classical Ayurveda polyherbal formula quoted in ancient text books 5000 years ago. vritilife TM Triphala has 5X concentrated extracts standardized to 50% Tannin and 5-6% Gallic acid.",
    "ingredientsText": "Triphala (see product label for full list).",
    "preparationInstructions": "? It can be consumed by adults (18 years and above). Please see individual product label for detailed information. Who Can Consume? vritilifeTM Triphala recommended dose is one tablet two times a day and not to exceed the recommended dose. Please see individual product label for detailed information.",
    "usageInstructions": "? It can be consumed by adults (18 years and above). Please see individual product label for detailed information. Who Can Consume? vritilifeTM Triphala recommended dose is one tablet two times a day and not to exceed the recommended dose. Please see individual product label for detailed information.",
    "precautionsText": "Product is required to be stored out of reach of children. This product is not to be used as a substitute for a varied diet. Pregnant or lactating women should consult their physician prior to use of this product. This product is not intended to diagnose, treat, cure, or prevent any disease.",
    "allergensText": "",
    "faqs": [
      {
        "q": "What are the benefits of consuming Triphala?",
        "a": "Triphala supports digestive system, helps in relieving constipation1. It is also a known antioxidant2. As per Ayurveda texts Triphala is known as Rasayana. \"Rasayana\" in Ayurveda is that which manages the revitalization"
      },
      {
        "q": "How is vritilifeTM Triphala unique?",
        "a": "vritilife Triphala is a combination of 5X concentrated Triphala extract and Triphala powder. The vritilife Triphala extract is standardized to have 50% tannins and 5 - 6% gallic acid. 02 What are the benefits of tannins"
      }
    ],
    "sourceDocument": "product specification.pdf",
    "sourcePageNumber": 216,
    "lastVerifiedOn": "2026-12-23",
    "isActive": true
  },
  {
    "sku": "109K",
    "productName": "vritilife Brain Health",
    "brand": "Vritilife (Reference PDF)",
    "category": "Ayurvedic nutrition",
    "subcategory": "Ayurvedic Nutrition",
    "variant": "60 Tablets",
    "flavour": "",
    "packSize": "60",
    "measurementUnit": "units",
    "imageUrl": "/images/carousel-plate.jpg",
    "description": "vritilife Brain Health tablet is formulated with ancient Ayurvedic knowledge with established research and technology. It contains a highly researched and clinically tested standardised extract of Brahmi which helps improve memory and learning and promotes mental alertness and focus.",
    "ingredientsText": "Bacopa monnieri (Brahmi) (see product label for full list).",
    "preparationInstructions": "? It can be consumed by adults (18 years and above). Please see individual product label for detailed information. Who Can Consume? Take one tablet two times a day.",
    "usageInstructions": "? It can be consumed by adults (18 years and above). Please see individual product label for detailed information. Who Can Consume? Take one tablet two times a day.",
    "precautionsText": "Pregnant or lactating women should consult their physician prior to use of this product. This product is not intended to diagnose, treat, cure, or prevent any disease. Product is required to be stored out of reach of children. This product is not to be used as a substitute for a varied diet.",
    "allergensText": "",
    "faqs": [
      {
        "q": "What is Brahmi?",
        "a": "Bacopa, also known as brahmi, is a plant that has been used in traditional Indian medicine (Ayurveda). Bacopa is commonly used for memory and thinking skills (cognitive function), anxiety, but there is limited scientific"
      },
      {
        "q": "Brahmi available in market?",
        "a": "vritilife Brain Health contains clinically well studied Brahmi extract. Contains patented Brahmi extract with unique phytochemical composition. 02 When is the best time to have vritilife Brain Health"
      }
    ],
    "sourceDocument": "product specification.pdf",
    "sourcePageNumber": 223,
    "lastVerifiedOn": "2026-12-23",
    "isActive": true
  },
  {
    "sku": "115K",
    "productName": "vritilife Immune Health",
    "brand": "Vritilife (Reference PDF)",
    "category": "Ayurvedic nutrition",
    "subcategory": "Ayurvedic Nutrition",
    "variant": "60 Tablets",
    "flavour": "",
    "packSize": "60",
    "measurementUnit": "units",
    "imageUrl": "/images/carousel-plate.jpg",
    "description": "Vritilife Immue Health is carefully crafted with extracts of highly researched and clinically tested traditional ingredients Kalmegh, Tulasi and Kutaki. Grounded in tradition and supported by modern-day clinical research, this special formula is designed to support your immune system. • Is formulated with 100% pure standardised extracts of Kalmegh * and Tulasi.",
    "ingredientsText": "",
    "preparationInstructions": "? Adult (18 years & above). Please see individual product label for detailed information. Who Can Consume? Take one tablet two times a day. Not to exceed the stated recommended daily usage. Consume at your own discretion and per labelled recommended usage. Please see individual product label for detailed information.",
    "usageInstructions": "? Adult (18 years & above). Please see individual product label for detailed information. Who Can Consume? Take one tablet two times a day. Not to exceed the stated recommended daily usage. Consume at your own discretion and per labelled recommended usage. Please see individual product label for detailed information.",
    "precautionsText": "Pregnant or lactating women should consult their physician prior to use of this product. This product is not intended to diagnose, treat, cure, or prevent any disease. This product is not to be used as a substitute for a varied diet. Product is required to be stored out of reach of children.",
    "allergensText": "",
    "faqs": [
      {
        "q": "When will I be able to notice effect of vritilife Immune Health?",
        "a": "Immunity is a everyday process. Effect of vritilifeTM Immune Health may start from day one of consumption due to the clinically studied ingredients Kalmegh and Tulsi. However it may take 12 weeks for any measurable resul"
      },
      {
        "q": "Will vritilife Immune Health help in seasonal changes?",
        "a": "This product contains highly researched and clinically tested Kalmegh helps to manage signs of common cold. 03 What is the mode of action of vritilife Immune Health"
      }
    ],
    "sourceDocument": "product specification.pdf",
    "sourcePageNumber": 229,
    "lastVerifiedOn": "2026-12-23",
    "isActive": true
  },
  {
    "sku": "275K",
    "productName": "vritilife Facial Cleanser",
    "brand": "Vritilife (Reference PDF)",
    "category": "Skin care",
    "subcategory": "Facial Skin Care",
    "variant": "100 ml",
    "flavour": "",
    "packSize": "100",
    "measurementUnit": "ml",
    "imageUrl": "/images/carousel-plate.jpg",
    "description": "It is crafted for soft and supple cleanse with Neem, Turmeric and Camphor Oil. Offers clean and smoother skin. Feel fresh on every wash. Prepares* skin for the next step of moisturizing. *Rid face of dirt, oil, pollutants, oil soluble impurities.",
    "ingredientsText": "Neem, Turmeric, Camphor Leaf Oil",
    "preparationInstructions": "Take a 1-2 pumps of cleanser and apply on wet skin, lather up gently, rinse with water and pat dry. Can use 2-3 times day.",
    "usageInstructions": "Take a 1-2 pumps of cleanser and apply on wet skin, lather up gently, rinse with water and pat dry. Can use 2-3 times day.",
    "precautionsText": "Inspired by classic Ayurveda text which use primary ingredients derived from nature. Normal, dry, oily and combination skin types. Store in a cool, dry place and away from sunlight. This product contains herbs and tend to change color over time may not affect the benefits. Do not keep the bottle in open condition.",
    "allergensText": "",
    "faqs": [
      {
        "q": "Why do we need vritilife Facial Cleanser?",
        "a": "Most of the environmental impurities that our skin encounters are not water soluble, so washing the face with water may not be enough to remove them. vritilife Facial Cleanser is a dermatologically safe^ and clinically p"
      },
      {
        "q": "What are the benefits of vritilife Facial Cleanser?",
        "a": "The vritilife Facial Cleanser is clinically proven for the following benefits: • Gently deep cleanse the skin by removing impurities and making it refresh • It leaves skin feeling soft & supple • Purifies and adds a natu"
      }
    ],
    "sourceDocument": "vritilife.pdf",
    "sourcePageNumber": 13,
    "lastVerifiedOn": "2026-12-23",
    "isActive": true
  },
  {
    "sku": "315K",
    "productName": "vritilife Facial Toner",
    "brand": "Vritilife (Reference PDF)",
    "category": "Skin care",
    "subcategory": "Facial Skin Care",
    "variant": "100 ml",
    "flavour": "",
    "packSize": "100",
    "measurementUnit": "ml",
    "imageUrl": "/images/carousel-plate.jpg",
    "description": "It is an on-the-go skin freshener* that gently conditions the skin. With instant absorption being similar to skin pH, splash the goodness of Aloe and Cucumber that makes your skin feel cool and smooth. By using vritilife Toner after cleansing the face, it not only boosts hydration but also makes skin feel clear and supple. *Sapana Mhaske, V. W.et al.,IJARSCT",
    "ingredientsText": "Alum, Cucumber, Aloe Vera",
    "preparationInstructions": "After Wash with Vritilife Facial cleanser and pat dry, spray the toner throughout the face or apply with the cotton ball. Follow with Serum/Moisturizer. Use it 2-3 times a day.",
    "usageInstructions": "After Wash with Vritilife Facial cleanser and pat dry, spray the toner throughout the face or apply with the cotton ball. Follow with Serum/Moisturizer. Use it 2-3 times a day.",
    "precautionsText": "Inspired by classic Ayurveda text which use primary ingredients derived from nature. Normal, dry, oily and combination skin types. Store in a cool, dry place and away from sunlight. This product contains herbs and tend to change color over time may not affect the benefits. Do not keep the bottle in open condition.",
    "allergensText": "",
    "faqs": [
      {
        "q": "Why should you use vritilife Facial Toner?",
        "a": "vritilife Facial Toner is a dermatologically safe* formula that boosts hydration, cools, and soothes skin and helps retain moisture on skin. Gets set for next steps of beauty ritual! 01 How long should the vritilife Faci"
      },
      {
        "q": "Does vritilife Facial Toner contain fragrance?",
        "a": "Yes, vritilife Facial Toner is with the refreshing feel of mandarin splash. 03 What are the benefits of using vritilife Facial Toner"
      }
    ],
    "sourceDocument": "vritilife.pdf",
    "sourcePageNumber": 19,
    "lastVerifiedOn": "2026-12-23",
    "isActive": true
  },
  {
    "sku": "276K",
    "productName": "vritilife Facial Serum",
    "brand": "Vritilife (Reference PDF)",
    "category": "Skin care",
    "subcategory": "Facial Skin Care",
    "variant": "30 ml",
    "flavour": "",
    "packSize": "30",
    "measurementUnit": "ml",
    "imageUrl": "/images/carousel-plate.jpg",
    "description": "It is a unique blend of Ayurveda beauty oils to reduce discoloration, dullness and fine lines. Indulge yourself and make your skin smile while pampering with Vritilife Serum.",
    "ingredientsText": "Olive Oil, Kunkumadi Oil, Almond Oil",
    "preparationInstructions": "After cleansing, take a few drops of serum on your palm and give a gentle massage throughout neck and face. Use twice daily.",
    "usageInstructions": "After cleansing, take a few drops of serum on your palm and give a gentle massage throughout neck and face. Use twice daily.",
    "precautionsText": "Herbalife products are exclusively available through its network of Independent Associates and not through any unauthorized sellers selling on e-commerce platforms. Herbalife recommends to buy products and avail services only from authorized Independent Associates.",
    "allergensText": "",
    "faqs": [
      {
        "q": "Is vritilife Facial Serum oil/water/gel based?",
        "a": "vritilife Facial Serum is an oil-based product. 01 Why should the vritilife Facial Serum be gently massaged throughout face & neck"
      },
      {
        "q": "Why should I use vritilife Facial Serum?",
        "a": "vritilife Facial Serum is a blend of natural oils, dermatologically safe* and clinically proven formula which improves facial skin elasticity and firmness. 03 What are the benefits of using the vritilife Facial Serum"
      }
    ],
    "sourceDocument": "vritilife.pdf",
    "sourcePageNumber": 25,
    "lastVerifiedOn": "2026-12-23",
    "isActive": true
  },
  {
    "sku": "277K",
    "productName": "vritilife Moisturizer",
    "brand": "Vritilife (Reference PDF)",
    "category": "Skin care",
    "subcategory": "Facial Skin Care",
    "variant": "100 ml",
    "flavour": "",
    "packSize": "100",
    "measurementUnit": "ml",
    "imageUrl": "/images/carousel-plate.jpg",
    "description": "It consists of skin friendly ingredients which retains moisture at least for 12 hours that advance towards clearer skin and lightens blemishes. It contains natural oils and improves skin expression lines*. Enhance your skin tone with an Elite Moisturizer. *wrinkles- crow's feet, nasolabial lines, and frown lines",
    "ingredientsText": "Kanaka Oil, Almond Oil, Aloe Vera",
    "preparationInstructions": "Take few pumps of moisturizer on your palm /finger tip and apply on face with gentle massage. Use twice daily for results.",
    "usageInstructions": "Take few pumps of moisturizer on your palm /finger tip and apply on face with gentle massage. Use twice daily for results.",
    "precautionsText": "Inspired by classic Ayurveda text which use primary ingredients derived from nature. Normal, dry, oily and combination skin types. Store in a cool, dry place and away from sunlight. This product contains herbs and tend to change color over time may not affect the benefits. Do not keep the bottle in open condition.",
    "allergensText": "",
    "faqs": [
      {
        "q": "Can I use vritilife Moisturizer without using vritilife Facial Serum?",
        "a": "The products usage steps are left to user's' discretion as each product has its unique benefits. For detailed information please refer to the individual product label. 01 When should I use a vritilife Moisturizer"
      },
      {
        "q": "Why should I use a vritilife Moisturizer?",
        "a": "vritilife Moisturizers are intended to improve skin hydration and provide a soothing effect, lightens blemishes, and improves skin expression lines*. It is also clinically proven that it retains moisture at least for"
      }
    ],
    "sourceDocument": "vritilife.pdf",
    "sourcePageNumber": 31,
    "lastVerifiedOn": "2026-12-23",
    "isActive": true
  }
];
