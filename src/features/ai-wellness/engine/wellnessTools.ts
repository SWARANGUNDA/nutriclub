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

export interface FoodPlateItem {
  id: string;
  name: string;
  group: 'vegetables' | 'protein' | 'whole_grains' | 'healthy_fats' | 'added_sugar_fried';
  kcalMin: number;
  kcalMax: number;
  proteinMinG: number;
  proteinMaxG: number;
}

export const INDIAN_FOOD_ITEMS: FoodPlateItem[] = [
  { id: 'roti-2', name: '2 Whole Wheat Phulkas', group: 'whole_grains', kcalMin: 150, kcalMax: 210, proteinMinG: 5, proteinMaxG: 7 },
  { id: 'rice-1c', name: '1 Cup Cooked Rice', group: 'whole_grains', kcalMin: 170, kcalMax: 230, proteinMinG: 3, proteinMaxG: 5 },
  { id: 'millet-1c', name: '1 Cup Millet / Jowar Bhakri', group: 'whole_grains', kcalMin: 160, kcalMax: 220, proteinMinG: 4, proteinMaxG: 6 },
  { id: 'dal-1b', name: '1 Bowl Cooked Dal / Sambar', group: 'protein', kcalMin: 120, kcalMax: 170, proteinMinG: 7, proteinMaxG: 10 },
  { id: 'paneer-75g', name: 'Paneer / Tofu Stir-Fry (75 g)', group: 'protein', kcalMin: 170, kcalMax: 240, proteinMinG: 12, proteinMaxG: 16 },
  { id: 'eggs-2', name: '2 Boiled Eggs', group: 'protein', kcalMin: 140, kcalMax: 165, proteinMinG: 12, proteinMaxG: 13 },
  { id: 'curd-1b', name: '1 Bowl Plain Curd / Buttermilk', group: 'protein', kcalMin: 70, kcalMax: 110, proteinMinG: 4, proteinMaxG: 6 },
  { id: 'veg-sabzi', name: 'Mixed Seasonal Vegetable Sabzi', group: 'vegetables', kcalMin: 80, kcalMax: 140, proteinMinG: 2, proteinMaxG: 4 },
  { id: 'kachumber', name: 'Fresh Cucumber-Tomato-Carrot Salad', group: 'vegetables', kcalMin: 30, kcalMax: 55, proteinMinG: 1, proteinMaxG: 2 },
  { id: 'nuts-10g', name: 'Almonds / Walnuts (10 g)', group: 'healthy_fats', kcalMin: 55, kcalMax: 70, proteinMinG: 2, proteinMaxG: 3 },
  { id: 'fried-snack', name: 'Fried Snack / Sweet Side', group: 'added_sugar_fried', kcalMin: 180, kcalMax: 320, proteinMinG: 2, proteinMaxG: 4 },
];

export interface FoodPlateAnalysis {
  visionModelAvailable: boolean;
  itemsCount: number;
  estimatedKcalRange: [number, number];
  estimatedProteinRangeG: [number, number];
  hasVegetables: boolean;
  hasProtein: boolean;
  hasWholeGrains: boolean;
  recommendations: string[];
  uncertaintyNotice: string;
}

export function analyseIndianFoodPlate(itemIds: string[]): FoodPlateAnalysis {
  const selected = INDIAN_FOOD_ITEMS.filter((i) => itemIds.includes(i.id));
  const kcalMin = selected.reduce((s, i) => s + i.kcalMin, 0);
  const kcalMax = selected.reduce((s, i) => s + i.kcalMax, 0);
  const proteinMin = selected.reduce((s, i) => s + i.proteinMinG, 0);
  const proteinMax = selected.reduce((s, i) => s + i.proteinMaxG, 0);

  const hasVegetables = selected.some((i) => i.group === 'vegetables');
  const hasProtein = selected.some((i) => i.group === 'protein');
  const hasWholeGrains = selected.some((i) => i.group === 'whole_grains');
  const hasFried = selected.some((i) => i.group === 'added_sugar_fried');

  const recommendations: string[] = [];
  if (!hasVegetables) recommendations.push('Add a generous portion of non-starchy vegetables or fresh salad for fibre and micronutrients.');
  if (!hasProtein) recommendations.push('Include a protein source such as dal, sprouts, curd, paneer, or eggs for better satiety.');
  if (hasFried) recommendations.push('Consider swapping fried or sugary sides with roasted chana, buttermilk, or fresh fruit.');
  if (recommendations.length === 0 && selected.length > 0) {
    recommendations.push('Good food-group balance across vegetables, protein, and grains.');
  }

  return {
    visionModelAvailable: false,
    itemsCount: selected.length,
    estimatedKcalRange: [kcalMin, kcalMax],
    estimatedProteinRangeG: [proteinMin, proteinMax],
    hasVegetables,
    hasProtein,
    hasWholeGrains,
    recommendations,
    uncertaintyNotice:
      'Automated photo-vision recognition is unavailable in zero-cost mode; approximate calorie and protein ranges are estimated from standard household portions and vary significantly with cooking oil and serving size.',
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
