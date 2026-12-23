import { assertDemoAllowed } from '@/lib/supabase';
import { CLUB_A_ID } from '@/services/p0/syntheticStore';
import { getP1Store } from '@/services/p1/p1SyntheticData';
import { getIstDateString } from '@/services/v2/v2BusinessService';
import type { AppRole } from '@/types/domain';
import type { RecipeVersion, RetailSaleRecord, V2FinancialSummary } from '@/types/v2';

export const DEFAULT_PRODUCT_CATEGORIES = [
  'Formula 1',
  'Shake Mate',
  'Protein',
  'Afresh',
  'Skin Care',
  "Children's Nutrition",
  'General Nutrition',
  'Heart Health',
  'Bone Health',
  'Eye Health',
  'Other Products',
];

export const FORMULA_1_DEFAULT_FLAVOURS = [
  'French Vanilla',
  'Dutch Chocolate',
  'Mango',
  'Strawberry',
  'Kulfi',
  'Orange Cream',
  'Rose Kheer',
  'Paan',
  'Banana Caramel',
  'Mint Chocolate',
];

interface V2InventoryFinanceStore {
  categories: string[];
  recipeVersions: RecipeVersion[];
  retailSales: RetailSaleRecord[];
  businessExpenses: Array<{ id: string; clubId: string; category: string; description: string; amountPaise: number; isRecurring: boolean; incurredOn: string; dedupKey?: string }>;
  inventoryLossesPaise: number;
  deferredAdvancesPaise: number;
}

function createInitialV2InvStore(): V2InventoryFinanceStore {
  return {
    categories: [...DEFAULT_PRODUCT_CATEGORIES],
    recipeVersions: [
      {
        id: 'rv-f1-v1',
        clubId: CLUB_A_ID,
        beverageType: 'f1',
        versionNo: 1,
        label: 'SVH Default Shake Recipe v1 (3 F1 + 2 Shake Mate + 1 Protein)',
        effectiveFrom: '2026-12-01',
        isActive: true,
        ingredients: [
          // gramsPerScoop starts NULL until owner verifies physical scoop weight!
          { id: 'ing-f1', ingredientRole: 'formula1', productId: 'prod-a-f1', label: 'Formula 1 (500 g)', scoops: 3, gramsPerScoop: null, fixedGrams: 0, defaultPackGrams: 500, batchCostPaise: 120000 },
          { id: 'ing-sm', ingredientRole: 'shake_mate', productId: null, label: 'Shake Mate (500 g)', scoops: 2, gramsPerScoop: null, fixedGrams: 0, defaultPackGrams: 500, batchCostPaise: 65000 },
          { id: 'ing-pr', ingredientRole: 'protein', productId: 'prod-a-prot', label: 'Protein Powder (200 g)', scoops: 1, gramsPerScoop: null, fixedGrams: 0, defaultPackGrams: 200, batchCostPaise: 110000 },
        ],
      },
      {
        id: 'rv-af-v1',
        clubId: CLUB_A_ID,
        beverageType: 'afresh',
        versionNo: 1,
        label: 'SVH Default Afresh Recipe v1 (1 g serving)',
        effectiveFrom: '2026-12-01',
        isActive: true,
        ingredients: [
          { id: 'ing-af', ingredientRole: 'afresh', productId: 'prod-a-afresh', label: 'Afresh Energy Drink Mix (~40 g)', scoops: 0, gramsPerScoop: null, fixedGrams: 1, defaultPackGrams: 40, batchCostPaise: 58000 },
        ],
      },
    ],
    retailSales: [],
    businessExpenses: [
      { id: 'bexp-1', clubId: CLUB_A_ID, category: 'rent', description: 'Centre rent (December)', amountPaise: 1500000, isRecurring: true, incurredOn: '2026-12-01', dedupKey: 'rent-2026-12' },
      { id: 'bexp-2', clubId: CLUB_A_ID, category: 'electricity', description: 'Electricity bill', amountPaise: 220000, isRecurring: true, incurredOn: '2026-12-05', dedupKey: 'elec-2026-12' },
      { id: 'bexp-3', clubId: CLUB_A_ID, category: 'water', description: 'Drinking water cans', amountPaise: 80000, isRecurring: true, incurredOn: '2026-12-06', dedupKey: 'water-2026-12' },
    ],
    inventoryLossesPaise: 0,
    deferredAdvancesPaise: 0,
  };
}

let v2InvStore = createInitialV2InvStore();
export function resetV2InventoryFinanceStore(): void {
  v2InvStore = createInitialV2InvStore();
}

/**
 * Decimal-safe serving cost calculation using verified scoop weights.
 * Strictly blocks automatic gram deduction when a required scoop weight is missing (NULL)!
 */
export function calculateRecipeServingCost(recipe: RecipeVersion): {
  ready: boolean;
  missingConversions: string[];
  totalCostPaise: number;
  breakdown: Array<{ role: string; label: string; gramsUsed: number; costPaise: number }>;
} {
  const missingConversions: string[] = [];
  const breakdown: Array<{ role: string; label: string; gramsUsed: number; costPaise: number }> = [];
  let totalCostPaise = 0;

  for (const ing of recipe.ingredients) {
    let gramsUsed = 0;
    if (ing.fixedGrams > 0) {
      gramsUsed = ing.fixedGrams;
    } else if (ing.scoops > 0) {
      if (ing.gramsPerScoop === null || ing.gramsPerScoop <= 0) {
        missingConversions.push(ing.label);
        continue;
      }
      // Decimal-safe rounding to 3 decimal places
      gramsUsed = Math.round(ing.scoops * ing.gramsPerScoop * 1000) / 1000;
    }
    const costPerGramPaise = ing.batchCostPaise / ing.defaultPackGrams;
    const ingCostPaise = Math.round(gramsUsed * costPerGramPaise);
    totalCostPaise += ingCostPaise;
    breakdown.push({ role: ing.ingredientRole, label: ing.label, gramsUsed, costPaise: ingCostPaise });
  }

  return {
    ready: missingConversions.length === 0,
    missingConversions,
    totalCostPaise: missingConversions.length === 0 ? totalCostPaise : 0,
    breakdown,
  };
}

/**
 * Pure Asset-vs-COGS Financial Calculation Engine.
 * Purchasing stock = inventory asset & cash outflow (NEVER an immediate operating loss!).
 */
export function computeBusinessProfitability(params: {
  clubRevenuePaise: number;
  servingCogsPaise: number;
  retailRevenuePaise: number;
  retailCogsPaise: number;
  operatingExpensesPaise: number;
  rewardExpensesPaise: number;
  inventoryLossesPaise: number;
  inventoryAssetValuePaise: number;
  cashInflowPaise: number;
  cashOutflowPaise: number;
  deferredAdvancesPaise: number;
  outstandingDuesPaise: number;
}): V2FinancialSummary {
  const clubGrossProfitPaise = params.clubRevenuePaise - params.servingCogsPaise;
  const retailGrossProfitPaise = params.retailRevenuePaise - params.retailCogsPaise;
  const operatingProfitPaise =
    clubGrossProfitPaise +
    retailGrossProfitPaise -
    params.operatingExpensesPaise -
    params.rewardExpensesPaise -
    params.inventoryLossesPaise;
  const totalRevenue = params.clubRevenuePaise + params.retailRevenuePaise;
  const profitMarginPct = totalRevenue > 0 ? Number(((operatingProfitPaise / totalRevenue) * 100).toFixed(2)) : 0;
  return {
    ...params,
    clubGrossProfitPaise,
    retailGrossProfitPaise,
    operatingProfitPaise,
    profitMarginPct,
  };
}

export const v2InventoryFinanceService = {
  listCategories(): string[] {
    return [...v2InvStore.categories];
  },

  addCustomCategory(name: string): string[] {
    const clean = name.trim();
    if (!clean) throw new Error('Category name required.');
    if (!v2InvStore.categories.includes(clean)) v2InvStore.categories.push(clean);
    return [...v2InvStore.categories];
  },

  listRecipeVersions(clubId: string): RecipeVersion[] {
    assertDemoAllowed('v2.listRecipeVersions');
    return v2InvStore.recipeVersions
      .filter((r) => r.clubId === clubId)
      .map((r) => ({ ...r, ingredients: r.ingredients.map((i) => ({ ...i })) }));
  },

  /** Creating a new recipe version preserves historical versions so past reports stay unchanged. */
  createNewRecipeVersion(
    clubId: string,
    role: Exclude<AppRole, 'public'>,
    beverageType: RecipeVersion['beverageType'],
    label: string,
    ingredients: RecipeVersion['ingredients'],
  ): RecipeVersion {
    if (role !== 'club_admin') throw new Error('Club Admin role required.');
    assertDemoAllowed('v2.createNewRecipeVersion');
    const existing = v2InvStore.recipeVersions.filter((r) => r.clubId === clubId && r.beverageType === beverageType);
    existing.forEach((r) => {
      r.isActive = false;
    });
    const nextVersionNo = Math.max(0, ...existing.map((r) => r.versionNo)) + 1;
    const created: RecipeVersion = {
      id: `rv-${crypto.randomUUID().slice(0, 8)}`,
      clubId,
      beverageType,
      versionNo: nextVersionNo,
      label: label.trim() || `${beverageType.toUpperCase()} Recipe v${nextVersionNo}`,
      effectiveFrom: getIstDateString(),
      isActive: true,
      ingredients: ingredients.map((i) => ({ ...i })),
    };
    v2InvStore.recipeVersions.unshift(created);
    return { ...created, ingredients: created.ingredients.map((i) => ({ ...i })) };
  },

  /** Record separate retail product sale with exact batch cost & zero official distributor comp math. */
  recordRetailSale(
    clubId: string,
    role: Exclude<AppRole, 'public'>,
    input: {
      customerId: string | null;
      productId: string;
      batchId: string;
      flavour: string;
      quantity: number;
      sellingPricePaise: number;
      discountPaise: number;
      paymentMethod: RetailSaleRecord['paymentMethod'];
      amountPaidPaise: number;
    },
  ): RetailSaleRecord {
    if (role !== 'club_admin') throw new Error('Club Admin role required.');
    assertDemoAllowed('v2.recordRetailSale');
    if (input.quantity <= 0 || input.sellingPricePaise < 0 || input.discountPaise < 0) {
      throw new Error('Invalid retail sale quantity, price, or discount.');
    }
    const p1 = getP1Store();
    const batch = p1.batches.find((b) => b.id === input.batchId && b.clubId === clubId && b.productId === input.productId);
    if (!batch) throw new Error('Product batch not found in this club.');
    if (batch.quantityOnHand < input.quantity) {
      throw new Error(`Insufficient batch stock (${batch.quantityOnHand} available, ${input.quantity} requested).`);
    }
    const product = p1.products.find((p) => p.id === input.productId);
    const customer = input.customerId ? p1.customers.find((c) => c.id === input.customerId && c.clubId === clubId) : null;

    // Deduct exact batch quantity ONCE
    batch.quantityOnHand -= input.quantity;

    const gross = input.quantity * Math.trunc(input.sellingPricePaise);
    const netAmountPaise = Math.max(0, gross - Math.trunc(input.discountPaise));
    const totalCostPaise = input.quantity * batch.unitCostPaise;
    const grossProfitPaise = netAmountPaise - totalCostPaise;
    const paid = Math.min(netAmountPaise, Math.max(0, Math.trunc(input.amountPaidPaise)));
    const outstandingPaise = netAmountPaise - paid;

    const rec: RetailSaleRecord = {
      id: `rs-${crypto.randomUUID().slice(0, 8)}`,
      clubId,
      customerId: input.customerId,
      customerName: customer?.fullName.split(' (')[0] ?? 'Walk-In Customer',
      originalCoachId: customer?.assignedCoachId ?? null,
      productId: input.productId,
      productName: product?.name ?? input.productId,
      flavour: input.flavour,
      batchId: input.batchId,
      quantity: input.quantity,
      unitCostPaise: batch.unitCostPaise,
      sellingPricePaise: Math.trunc(input.sellingPricePaise),
      discountPaise: Math.trunc(input.discountPaise),
      netAmountPaise,
      totalCostPaise,
      grossProfitPaise,
      paymentMethod: input.paymentMethod,
      paymentStatus: outstandingPaise === 0 ? 'fully_paid' : paid === 0 ? 'unpaid' : 'partially_paid',
      amountPaidPaise: paid,
      outstandingPaise,
      saleDate: getIstDateString(),
    };
    v2InvStore.retailSales.unshift(rec);
    return { ...rec };
  },

  listRetailSales(clubId: string, role: Exclude<AppRole, 'public'>): RetailSaleRecord[] {
    if (role !== 'club_admin') throw new Error('Club Admin role required.');
    assertDemoAllowed('v2.listRetailSales');
    return v2InvStore.retailSales.filter((r) => r.clubId === clubId).map((r) => ({ ...r }));
  },

  listBusinessExpenses(clubId: string, role: Exclude<AppRole, 'public'>) {
    if (role !== 'club_admin') throw new Error('Club Admin role required.');
    assertDemoAllowed('v2.listBusinessExpenses');
    return v2InvStore.businessExpenses.filter((e) => e.clubId === clubId).map((e) => ({ ...e }));
  },

  addBusinessExpense(
    clubId: string,
    role: Exclude<AppRole, 'public'>,
    input: { category: string; description: string; amountPaise: number; isRecurring: boolean; incurredOn: string; dedupKey?: string },
  ) {
    if (role !== 'club_admin') throw new Error('Club Admin role required.');
    assertDemoAllowed('v2.addBusinessExpense');
    if (input.dedupKey && v2InvStore.businessExpenses.some((e) => e.clubId === clubId && e.dedupKey === input.dedupKey)) {
      throw new Error('Duplicate expense prevented (matching deduplication key already recorded).');
    }
    const row = { id: `bexp-${crypto.randomUUID().slice(0, 8)}`, clubId, ...input };
    v2InvStore.businessExpenses.unshift(row);
    return { ...row };
  },

  getFinancialSummary(clubId: string, role: Exclude<AppRole, 'public'>, rewardExpensesPaise = 0, outstandingDuesPaise = 0): V2FinancialSummary {
    if (role !== 'club_admin') throw new Error('Club Admin role required.');
    assertDemoAllowed('v2.getFinancialSummary');
    const p1 = getP1Store();
    const clubSales = p1.sales.filter((s) => s.clubId === clubId && s.saleType === 'membership' && s.verificationStatus === 'verified');
    const retailSales = v2InvStore.retailSales.filter((r) => r.clubId === clubId);
    const inventoryAssetValuePaise = p1.batches.filter((b) => b.clubId === clubId).reduce((s, b) => s + b.quantityOnHand * b.unitCostPaise, 0);
    const clubRevenuePaise = clubSales.reduce((s, x) => s + (x.totalPaise - x.refundedPaise), 0);
    const retailRevenuePaise = retailSales.reduce((s, x) => s + x.netAmountPaise, 0);
    const retailCogsPaise = retailSales.reduce((s, x) => s + x.totalCostPaise, 0);
    const operatingExpensesPaise = v2InvStore.businessExpenses.filter((e) => e.clubId === clubId).reduce((s, e) => s + e.amountPaise, 0);
    const cashInflowPaise = clubRevenuePaise + retailSales.reduce((s, x) => s + x.amountPaidPaise, 0);
    const cashOutflowPaise = operatingExpensesPaise + rewardExpensesPaise;

    return computeBusinessProfitability({
      clubRevenuePaise,
      servingCogsPaise: 0,
      retailRevenuePaise,
      retailCogsPaise,
      operatingExpensesPaise,
      rewardExpensesPaise,
      inventoryLossesPaise: v2InvStore.inventoryLossesPaise,
      inventoryAssetValuePaise,
      cashInflowPaise,
      cashOutflowPaise,
      deferredAdvancesPaise: v2InvStore.deferredAdvancesPaise,
      outstandingDuesPaise,
    });
  },
};
