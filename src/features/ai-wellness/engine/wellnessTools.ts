import type { AppLanguage } from '@/types/domain';

export interface KnowledgeEntry {
  id: string;
  topic: string;
  title: string;
  summary: string;
  sourceReference: string;
  sourceVersion: string;
  reviewedAt: string;
  language: AppLanguage;
  approvalStatus: 'approved';
}

export const VERIFIED_KNOWLEDGE_BASE: KnowledgeEntry[] = [
  {
    id: 'kb-1',
    topic: 'Formula 1 Shake Mix',
    title: 'Formula 1 Nutritional Shake Mix — Verified Serving Overview',
    summary:
      'Designed as a portion-controlled meal replacement when prepared per physical label directions (typically 25 g powder with skimmed milk or water). Contains soy protein isolate, dietary fibre, and micronutrients. Always check the physical container for flavour-specific values and allergen advisories.',
    sourceReference: 'Authorised Product Pack Label (India)',
    sourceVersion: 'v2026.1',
    reviewedAt: '2026-11-01',
    language: 'en',
    approvalStatus: 'approved',
  },
  {
    id: 'kb-2',
    topic: 'Afresh Energy Drink Mix',
    title: 'Afresh Beverage — Caffeine & Usage Guidance',
    summary:
      'A refreshing herbal tea extract beverage containing approximately 40 mg caffeine per 1 g serving. Not recommended for children, pregnant or lactating women, or caffeine-sensitive individuals.',
    sourceReference: 'Authorised Product Pack Label (India)',
    sourceVersion: 'v2026.1',
    reviewedAt: '2026-11-01',
    language: 'en',
    approvalStatus: 'approved',
  },
  {
    id: 'kb-3',
    topic: 'Balanced Indian Food Plate',
    title: 'ICMR-NIN Balanced Plate Principles (General Wellness)',
    summary:
      'General balanced Indian meals aim to fill roughly half the plate with non-starchy vegetables, one-quarter with protein sources (dal, paneer, curd, sprouts, eggs, or lean meat), and one-quarter with whole grains/millets (jowar, ragi, brown rice, or phulka).',
    sourceReference: 'ICMR-NIN Dietary Guidelines for Indians (2024 Summary)',
    sourceVersion: '2024',
    reviewedAt: '2026-11-01',
    language: 'en',
    approvalStatus: 'approved',
  },
];

export type FoodGroupKey =
  | 'vegetables'
  | 'protein'
  | 'whole_grains'
  | 'healthy_fats'
  | 'added_sugar_fried';

export interface FoodPlateItem {
  id: string;
  name: string;
  group: FoodGroupKey;
  kcalMin: number;
  kcalMax: number;
  proteinMinG: number;
  proteinMaxG: number;
  carbsMinG: number;
  carbsMaxG: number;
  fatMinG: number;
  fatMaxG: number;
  fibreMinG: number;
  fibreMaxG: number;
}

export const INDIAN_FOOD_ITEMS: FoodPlateItem[] = [
  { id: 'roti-2', name: '2 Whole Wheat Phulkas', group: 'whole_grains', kcalMin: 150, kcalMax: 210, proteinMinG: 5, proteinMaxG: 7, carbsMinG: 28, carbsMaxG: 38, fatMinG: 1, fatMaxG: 4, fibreMinG: 4, fibreMaxG: 6 },
  { id: 'rice-1c', name: '1 Cup Cooked Rice', group: 'whole_grains', kcalMin: 170, kcalMax: 230, proteinMinG: 3, proteinMaxG: 5, carbsMinG: 36, carbsMaxG: 48, fatMinG: 0, fatMaxG: 2, fibreMinG: 1, fibreMaxG: 2 },
  { id: 'millet-1c', name: '1 Millet / Jowar Bhakri', group: 'whole_grains', kcalMin: 160, kcalMax: 220, proteinMinG: 4, proteinMaxG: 6, carbsMinG: 30, carbsMaxG: 40, fatMinG: 1, fatMaxG: 3, fibreMinG: 4, fibreMaxG: 6 },
  { id: 'idli-3', name: '3 Steamed Idlis', group: 'whole_grains', kcalMin: 170, kcalMax: 230, proteinMinG: 5, proteinMaxG: 7, carbsMinG: 34, carbsMaxG: 44, fatMinG: 1, fatMaxG: 2, fibreMinG: 2, fibreMaxG: 3 },
  { id: 'dosa-1', name: '1 Plain Dosa', group: 'whole_grains', kcalMin: 140, kcalMax: 210, proteinMinG: 3, proteinMaxG: 5, carbsMinG: 24, carbsMaxG: 32, fatMinG: 3, fatMaxG: 7, fibreMinG: 1, fibreMaxG: 2 },
  { id: 'poha-1b', name: '1 Bowl Vegetable Poha / Upma', group: 'whole_grains', kcalMin: 180, kcalMax: 260, proteinMinG: 4, proteinMaxG: 6, carbsMinG: 30, carbsMaxG: 40, fatMinG: 4, fatMaxG: 9, fibreMinG: 2, fibreMaxG: 4 },
  { id: 'dal-1b', name: '1 Bowl Cooked Dal / Sambar', group: 'protein', kcalMin: 120, kcalMax: 170, proteinMinG: 7, proteinMaxG: 10, carbsMinG: 16, carbsMaxG: 22, fatMinG: 2, fatMaxG: 5, fibreMinG: 4, fibreMaxG: 6 },
  { id: 'chilla-2', name: '2 Moong Dal Chillas', group: 'protein', kcalMin: 190, kcalMax: 260, proteinMinG: 11, proteinMaxG: 15, carbsMinG: 22, carbsMaxG: 30, fatMinG: 4, fatMaxG: 8, fibreMinG: 4, fibreMaxG: 6 },
  { id: 'sprouts-1b', name: '1 Bowl Mixed Sprouts Chaat', group: 'protein', kcalMin: 110, kcalMax: 160, proteinMinG: 8, proteinMaxG: 12, carbsMinG: 16, carbsMaxG: 22, fatMinG: 1, fatMaxG: 3, fibreMinG: 5, fibreMaxG: 7 },
  { id: 'paneer-75g', name: 'Paneer / Tofu Stir-Fry (75 g)', group: 'protein', kcalMin: 170, kcalMax: 240, proteinMinG: 12, proteinMaxG: 16, carbsMinG: 4, carbsMaxG: 8, fatMinG: 11, fatMaxG: 17, fibreMinG: 0, fibreMaxG: 2 },
  { id: 'eggs-2', name: '2 Boiled Eggs', group: 'protein', kcalMin: 140, kcalMax: 165, proteinMinG: 12, proteinMaxG: 13, carbsMinG: 1, carbsMaxG: 2, fatMinG: 9, fatMaxG: 11, fibreMinG: 0, fibreMaxG: 0 },
  { id: 'chicken-100g', name: 'Grilled Chicken / Fish (100 g)', group: 'protein', kcalMin: 150, kcalMax: 220, proteinMinG: 20, proteinMaxG: 26, carbsMinG: 0, carbsMaxG: 4, fatMinG: 5, fatMaxG: 11, fibreMinG: 0, fibreMaxG: 1 },
  { id: 'curd-1b', name: '1 Bowl Plain Curd / Buttermilk', group: 'protein', kcalMin: 70, kcalMax: 110, proteinMinG: 4, proteinMaxG: 6, carbsMinG: 5, carbsMaxG: 8, fatMinG: 3, fatMaxG: 5, fibreMinG: 0, fibreMaxG: 0 },
  { id: 'veg-sabzi', name: 'Mixed Seasonal Vegetable Sabzi', group: 'vegetables', kcalMin: 80, kcalMax: 140, proteinMinG: 2, proteinMaxG: 4, carbsMinG: 8, carbsMaxG: 14, fatMinG: 3, fatMaxG: 8, fibreMinG: 3, fibreMaxG: 6 },
  { id: 'kachumber', name: 'Fresh Cucumber-Tomato-Carrot Salad', group: 'vegetables', kcalMin: 30, kcalMax: 55, proteinMinG: 1, proteinMaxG: 2, carbsMinG: 5, carbsMaxG: 9, fatMinG: 0, fatMaxG: 1, fibreMinG: 2, fibreMaxG: 4 },
  { id: 'fruit-1', name: '1 Fresh Seasonal Fruit (Apple/Guava/Papaya)', group: 'vegetables', kcalMin: 55, kcalMax: 95, proteinMinG: 1, proteinMaxG: 2, carbsMinG: 12, carbsMaxG: 22, fatMinG: 0, fatMaxG: 1, fibreMinG: 3, fibreMaxG: 5 },
  { id: 'nuts-10g', name: 'Almonds / Walnuts (10 g)', group: 'healthy_fats', kcalMin: 55, kcalMax: 70, proteinMinG: 2, proteinMaxG: 3, carbsMinG: 2, carbsMaxG: 3, fatMinG: 5, fatMaxG: 6, fibreMinG: 1, fibreMaxG: 2 },
  { id: 'ghee-1t', name: '1 Tsp Ghee / Cooking Oil Topping', group: 'healthy_fats', kcalMin: 40, kcalMax: 50, proteinMinG: 0, proteinMaxG: 0, carbsMinG: 0, carbsMaxG: 0, fatMinG: 4, fatMaxG: 5, fibreMinG: 0, fibreMaxG: 0 },
  { id: 'fried-snack', name: 'Fried Snack / Sweet Side', group: 'added_sugar_fried', kcalMin: 180, kcalMax: 320, proteinMinG: 2, proteinMaxG: 4, carbsMinG: 22, carbsMaxG: 36, fatMinG: 9, fatMaxG: 18, fibreMinG: 1, fibreMaxG: 2 },
];

export interface FoodPlateSelection {
  id: string;
  multiplier?: number;
}

export interface FoodPlateAnalysis {
  visionModelAvailable: boolean;
  itemsCount: number;
  estimatedKcalRange: [number, number];
  estimatedProteinRangeG: [number, number];
  estimatedCarbsRangeG: [number, number];
  estimatedFatRangeG: [number, number];
  estimatedFibreRangeG: [number, number];
  groupCounts: Record<FoodGroupKey, number>;
  hasVegetables: boolean;
  hasProtein: boolean;
  hasWholeGrains: boolean;
  recommendations: string[];
  uncertaintyNotice: string;
}

export function analyseIndianFoodPlate(
  selections: Array<string | FoodPlateSelection>,
  visionActive = false,
): FoodPlateAnalysis {
  const normalized = selections.map((s) =>
    typeof s === 'string' ? { id: s, multiplier: 1 } : { id: s.id, multiplier: s.multiplier ?? 1 },
  );

  const selectedPairs = normalized
    .map((sel) => {
      const item = INDIAN_FOOD_ITEMS.find((i) => i.id === sel.id);
      return item ? { item, mult: sel.multiplier } : null;
    })
    .filter((x): x is { item: FoodPlateItem; mult: number } => Boolean(x));

  const sumRange = (minKey: keyof FoodPlateItem, maxKey: keyof FoodPlateItem): [number, number] => [
    Math.round(selectedPairs.reduce((s, { item, mult }) => s + Number(item[minKey]) * mult, 0)),
    Math.round(selectedPairs.reduce((s, { item, mult }) => s + Number(item[maxKey]) * mult, 0)),
  ];

  const groupCounts: Record<FoodGroupKey, number> = {
    vegetables: 0,
    protein: 0,
    whole_grains: 0,
    healthy_fats: 0,
    added_sugar_fried: 0,
  };
  for (const { item } of selectedPairs) {
    groupCounts[item.group] += 1;
  }

  const hasVegetables = groupCounts.vegetables > 0;
  const hasProtein = groupCounts.protein > 0;
  const hasWholeGrains = groupCounts.whole_grains > 0;
  const hasFried = groupCounts.added_sugar_fried > 0;

  const recommendations: string[] = [];
  if (!hasVegetables && selectedPairs.length > 0) {
    recommendations.push('Add non-starchy vegetables or fresh kachumber salad (aim for ~half your plate) for fibre and micronutrients.');
  }
  if (!hasProtein && selectedPairs.length > 0) {
    recommendations.push('Include a protein source such as dal, sprouts, curd, paneer, or boiled eggs for better satiety.');
  }
  if (hasFried) {
    recommendations.push('Consider swapping fried or sugary sides with roasted chana, buttermilk, or seasonal fruit.');
  }
  if (recommendations.length === 0 && selectedPairs.length > 0) {
    recommendations.push('Good food-group balance across vegetables, protein, and whole grains.');
  }

  return {
    visionModelAvailable: visionActive,
    itemsCount: selectedPairs.length,
    estimatedKcalRange: sumRange('kcalMin', 'kcalMax'),
    estimatedProteinRangeG: sumRange('proteinMinG', 'proteinMaxG'),
    estimatedCarbsRangeG: sumRange('carbsMinG', 'carbsMaxG'),
    estimatedFatRangeG: sumRange('fatMinG', 'fatMaxG'),
    estimatedFibreRangeG: sumRange('fibreMinG', 'fibreMaxG'),
    groupCounts,
    hasVegetables,
    hasProtein,
    hasWholeGrains,
    recommendations,
    uncertaintyNotice:
      'Approximate calorie and macro ranges are estimated from standard Indian household portions (ICMR-NIN reference style) and vary significantly with hidden cooking oil, ghee, and serving size.',
  };
}

export interface MealPlanRequest {
  dietaryPreference: 'vegetarian' | 'eggetarian' | 'non_vegetarian';
  budget: 'low_cost' | 'moderate';
  allergies: string[];
  medicalFlags: string[];
  availableIngredients: string;
}

export interface MealPlanSuggestion {
  blockedForMedicalCondition: boolean;
  disclaimer: string;
  meals: Array<{ slot: string; suggestion: string; estimatedCostNote: string }>;
}

export function generateIndianWellnessMealPlan(req: MealPlanRequest): MealPlanSuggestion {
  if (req.medicalFlags.length > 0) {
    return {
      blockedForMedicalCondition: true,
      disclaimer:
        `Medical condition flags detected (${req.medicalFlags.join(', ')}). SVH 360 does not generate therapeutic diets for medical conditions without qualified doctor or registered dietitian involvement.`,
      meals: [],
    };
  }

  const allergenLower = req.allergies.map((a) => a.toLowerCase());
  const avoidDairy = allergenLower.some((a) => a.includes('milk') || a.includes('dairy'));
  const avoidPeanut = allergenLower.some((a) => a.includes('peanut'));

  const proteinLunch =
    req.dietaryPreference === 'non_vegetarian'
      ? 'Grilled chicken / fish + moong dal + 2 phulkas + cucumber salad'
      : req.dietaryPreference === 'eggetarian'
        ? '2 boiled egg bhurji + dal + 2 jowar/wheat phulkas + vegetable sabzi'
        : avoidDairy
          ? 'Rajma or chana masala + brown rice/phulka + mixed vegetable sabzi'
          : 'Moong dal + curd + 2 whole wheat phulkas + seasonal vegetable sabzi';

  const eveningSnack = avoidPeanut
    ? 'Roasted chana (30 g) + lemon-mint water or Afresh'
    : 'Sprouts chaat or handful of roasted chana / peanuts (if tolerated)';

  return {
    blockedForMedicalCondition: false,
    disclaimer:
      'General wellness meal ideas for healthy adults. Adjust portions to hunger cues and consult a professional for therapeutic needs.',
    meals: [
      {
        slot: 'Morning Club Nutrition',
        suggestion: 'Formula 1 shake (club serving) + Afresh + 1 glass plain water',
        estimatedCostNote: 'Included in active club membership',
      },
      {
        slot: 'Mid-Morning',
        suggestion: '1 seasonal fruit (guava, papaya, or apple) + soaked seeds',
        estimatedCostNote: req.budget === 'low_cost' ? '₹15–₹25 approx.' : '₹25–₹40 approx.',
      },
      {
        slot: 'Balanced Lunch',
        suggestion: `${proteinLunch}${req.availableIngredients ? ` (incorporating ${req.availableIngredients})` : ''}`,
        estimatedCostNote: req.budget === 'low_cost' ? '₹40–₹65 home-cooked' : '₹65–₹110 home-cooked',
      },
      {
        slot: 'Evening Snack',
        suggestion: eveningSnack,
        estimatedCostNote: '₹10–₹25 approx.',
      },
      {
        slot: 'Light Dinner',
        suggestion: 'Vegetable khichdi / dalia with sautéed greens or clear veg soup + besan chilla',
        estimatedCostNote: '₹35–₹60 home-cooked',
      },
    ],
  };
}
