/**
 * SVH 360 / NutriClub — V2.1 Container-Completion Inventory, Investment & Profit Engine
 *
 * Supersedes scoop-based / gram-based / ingredient-level inventory deductions.
 * Customer serving balances and physical container inventory are STRICTLY INDEPENDENT.
 * `inventory_movements` is the single authoritative ledger.
 */
import { assertDemoAllowed } from '@/lib/supabase';
import { CLUB_A_ID } from '@/services/p0/syntheticStore';
import { getIstDateString, getIstMonthString } from '@/services/v2/v2BusinessService';
import { V21_DEFAULT_CATEGORIES, VERIFIED_PRODUCT_MASTER, type ProductMasterItem } from '@/services/v21/productMasterData';
import type { AppRole } from '@/types/domain';

export type MovementType =
  | 'OPENING_STOCK'
  | 'PURCHASE'
  | 'CONTAINER_COMPLETED'
  | 'RETAIL_SALE'
  | 'COMPLIMENTARY'
  | 'DAMAGED'
  | 'EXPIRED'
  | 'MISSING'
  | 'SUPPLIER_RETURN'
  | 'CUSTOMER_RETURN'
  | 'STOCK_ADJUSTMENT'
  | 'REVERSAL';

export interface V21Batch {
  id: string;
  clubId: string;
  branchId: string;
  sku: string;
  productName: string;
  category: string;
  flavour: string;
  packSize: string;
  batchNumber: string;
  expiryDate: string;
  unitCostPaise: number;
  quantityPurchased: number;
  quantityRemaining: number;
  purchasedOn: string;
  minStockThreshold: number;
}

export interface PurchaseInvoiceItem {
  sku: string;
  productName: string;
  category: string;
  flavour: string;
  packSize: string;
  batchNumber: string;
  expiryDate: string;
  quantity: number;
  mrpPerUnitPaise: number;
  actualUnitCostPaise: number;
  discountPct: number;
  additionalDiscountPaise: number;
}

export interface PurchaseInvoice {
  id: string;
  clubId: string;
  supplierName: string;
  invoiceNumber: string;
  purchaseDate: string;
  items: PurchaseInvoiceItem[];
  additionalChargesPaise: number;
  totalInvestmentPaise: number;
  amountPaidPaise: number;
  supplierDuePaise: number;
  paymentMethod: 'cash' | 'upi' | 'bank_transfer' | 'credit' | 'other';
  paymentStatus: 'paid' | 'partially_paid' | 'pending';
  notes: string;
}

export interface InventoryMovement {
  id: string;
  clubId: string;
  branchId: string;
  batchId: string;
  sku: string;
  productName: string;
  flavour: string;
  packSize: string;
  movementType: MovementType;
  quantityDelta: number;
  unitCostPaise: number;
  totalCostPaise: number;
  retailRevenuePaise: number;
  customerId?: string | null;
  customerName?: string;
  originalCoachId?: string | null;
  reason: string;
  idempotencyKey?: string;
  reversesMovementId?: string;
  reversedByMovementId?: string;
  recordedBy: string;
  occurredAt: string;
}

export interface MonthlyCarryForwardSummary {
  periodMonth: string;
  openingContainers: number;
  openingValuePaise: number;
  purchasedContainers: number;
  purchasedValuePaise: number;
  completedContainers: number;
  completedCostPaise: number;
  retailSoldContainers: number;
  retailCostPaise: number;
  retailRevenuePaise: number;
  lossContainers: number;
  lossValuePaise: number;
  complimentaryCostPaise: number;
  closingContainers: number;
  closingValuePaise: number;
}

export interface V21ProfitSummary {
  label: 'Estimated Operating Profit — Container Completion Basis';
  totalPurchaseInvestmentPaise: number;
  totalPaidForPurchasesPaise: number;
  supplierDuesPaise: number;
  remainingInventoryValuePaise: number;
  remainingContainers: number;
  completedContainerCostPaise: number;
  completedContainersCount: number;
  retailProductCostPaise: number;
  retailSoldCount: number;
  retailRevenuePaise: number;
  damagedExpiredLossPaise: number;
  missingLossPaise: number;
  complimentaryCostPaise: number;
  clubRevenuePaise: number;
  operatingExpensesPaise: number;
  coachRewardExpensesPaise: number;
  clubGrossProfitEstimatePaise: number;
  retailGrossProfitPaise: number;
  totalGrossProfitEstimatePaise: number;
  netOperatingProfitEstimatePaise: number;
  netOperatingMarginPct: number;
  reconciliationBalanced: boolean;
}

export interface V21InventoryAlert {
  id: string;
  alertType: 'low_stock' | 'out_of_stock' | 'expiring_soon' | 'expired' | 'cost_increase' | 'slow_moving' | 'negative_attempt' | 'duplicate_attempt';
  sku: string;
  message: string;
  severity: 'info' | 'warning' | 'critical';
}

export const V21_REPORT_CATALOG = [
  '1. Product Investment Report',
  '2. Monthly Purchase Report',
  '3. Container Completion Report',
  '4. Product-Wise Consumption Report',
  '5. Remaining Inventory Valuation',
  '6. Retail Sales Report',
  '7. Customer-Wise Product Purchase Report',
  '8. Flavour-Wise Consumption Report',
  '9. Missing & Damaged Stock Report',
  '10. Expiry Report',
  '11. Supplier Payment Report',
  '12. Customer Dues Report',
  '13. Business Expense Report',
  '14. Monthly Estimated P&L (Container Basis)',
  '15. Cash-Flow Report',
  '16. Yearly Business Performance Report',
  '17. Coach Reward Expense Report',
  '18. Month-on-Month Comparison Report',
] as const;

interface V21Store {
  categories: string[];
  pinnedSkus: string[];
  invoices: PurchaseInvoice[];
  batches: V21Batch[];
  movements: InventoryMovement[];
  alerts: V21InventoryAlert[];
}

function createInitialV21Store(empty = false): V21Store {
  if (empty) {
    return { categories: [...V21_DEFAULT_CATEGORIES], pinnedSkus: ['1247', '1248', '183K', '1233', '1295'], invoices: [], batches: [], movements: [], alerts: [] };
  }
  const today = getIstDateString();
  const batches: V21Batch[] = [
    { id: 'vb-1', clubId: CLUB_A_ID, branchId: 'main', sku: '1247', productName: 'Formula 1 Nutritional Shake Mix', category: 'Formula 1', flavour: 'Vanilla', packSize: '500', batchNumber: 'DEMO-F1V-01', expiryDate: '2027-08-15', unitCostPaise: 120000, quantityPurchased: 10, quantityRemaining: 6, purchasedOn: today, minStockThreshold: 3 },
    { id: 'vb-2', clubId: CLUB_A_ID, branchId: 'main', sku: '183K', productName: 'ShakeMate', category: 'ShakeMate', flavour: '', packSize: '500', batchNumber: 'DEMO-SM-01', expiryDate: '2027-06-30', unitCostPaise: 60000, quantityPurchased: 8, quantityRemaining: 5, purchasedOn: today, minStockThreshold: 2 },
    { id: 'vb-3', clubId: CLUB_A_ID, branchId: 'main', sku: '1233', productName: 'Personalized Protein Powder', category: 'Personalized Protein Powder', flavour: '', packSize: '200', batchNumber: 'DEMO-PPP-01', expiryDate: '2027-09-20', unitCostPaise: 70000, quantityPurchased: 5, quantityRemaining: 3, purchasedOn: today, minStockThreshold: 2 },
    { id: 'vb-4', clubId: CLUB_A_ID, branchId: 'main', sku: '1295', productName: 'Afresh Energy Drink Mix', category: 'Afresh', flavour: 'Lemon', packSize: '50', batchNumber: 'DEMO-AFL-01', expiryDate: '2027-04-10', unitCostPaise: 40000, quantityPurchased: 6, quantityRemaining: 4, purchasedOn: today, minStockThreshold: 2 },
  ];
  // Reconciled seed ledger: ₹22,700 purchased = ₹8,800 completed + ₹13,900 remaining
  const movements: InventoryMovement[] = [
    { id: 'mv-seed-1', clubId: CLUB_A_ID, branchId: 'main', batchId: 'vb-1', sku: '1247', productName: 'Formula 1 Nutritional Shake Mix', flavour: 'Vanilla', packSize: '500', movementType: 'PURCHASE', quantityDelta: 10, unitCostPaise: 120000, totalCostPaise: 1200000, retailRevenuePaise: 0, reason: 'Synthetic demo opening purchase', recordedBy: 'u-admin-a', occurredAt: `${today}T07:00:00Z` },
    { id: 'mv-seed-2', clubId: CLUB_A_ID, branchId: 'main', batchId: 'vb-1', sku: '1247', productName: 'Formula 1 Nutritional Shake Mix', flavour: 'Vanilla', packSize: '500', movementType: 'CONTAINER_COMPLETED', quantityDelta: -4, unitCostPaise: 120000, totalCostPaise: 480000, retailRevenuePaise: 0, reason: 'Synthetic prior completions', recordedBy: 'u-admin-a', occurredAt: `${today}T08:00:00Z` },
    { id: 'mv-seed-3', clubId: CLUB_A_ID, branchId: 'main', batchId: 'vb-2', sku: '183K', productName: 'ShakeMate', flavour: '', packSize: '500', movementType: 'PURCHASE', quantityDelta: 8, unitCostPaise: 60000, totalCostPaise: 480000, retailRevenuePaise: 0, reason: 'Synthetic demo opening purchase', recordedBy: 'u-admin-a', occurredAt: `${today}T07:05:00Z` },
    { id: 'mv-seed-4', clubId: CLUB_A_ID, branchId: 'main', batchId: 'vb-2', sku: '183K', productName: 'ShakeMate', flavour: '', packSize: '500', movementType: 'CONTAINER_COMPLETED', quantityDelta: -3, unitCostPaise: 60000, totalCostPaise: 180000, retailRevenuePaise: 0, reason: 'Synthetic prior completions', recordedBy: 'u-admin-a', occurredAt: `${today}T08:05:00Z` },
    { id: 'mv-seed-5', clubId: CLUB_A_ID, branchId: 'main', batchId: 'vb-3', sku: '1233', productName: 'Personalized Protein Powder', flavour: '', packSize: '200', movementType: 'PURCHASE', quantityDelta: 5, unitCostPaise: 70000, totalCostPaise: 350000, retailRevenuePaise: 0, reason: 'Synthetic demo opening purchase', recordedBy: 'u-admin-a', occurredAt: `${today}T07:10:00Z` },
    { id: 'mv-seed-6', clubId: CLUB_A_ID, branchId: 'main', batchId: 'vb-3', sku: '1233', productName: 'Personalized Protein Powder', flavour: '', packSize: '200', movementType: 'CONTAINER_COMPLETED', quantityDelta: -2, unitCostPaise: 70000, totalCostPaise: 140000, retailRevenuePaise: 0, reason: 'Synthetic prior completions', recordedBy: 'u-admin-a', occurredAt: `${today}T08:10:00Z` },
    { id: 'mv-seed-7', clubId: CLUB_A_ID, branchId: 'main', batchId: 'vb-4', sku: '1295', productName: 'Afresh Energy Drink Mix', flavour: 'Lemon', packSize: '50', movementType: 'PURCHASE', quantityDelta: 6, unitCostPaise: 40000, totalCostPaise: 240000, retailRevenuePaise: 0, reason: 'Synthetic demo opening purchase', recordedBy: 'u-admin-a', occurredAt: `${today}T07:15:00Z` },
    { id: 'mv-seed-8', clubId: CLUB_A_ID, branchId: 'main', batchId: 'vb-4', sku: '1295', productName: 'Afresh Energy Drink Mix', flavour: 'Lemon', packSize: '50', movementType: 'CONTAINER_COMPLETED', quantityDelta: -2, unitCostPaise: 40000, totalCostPaise: 80000, retailRevenuePaise: 0, reason: 'Synthetic prior completions', recordedBy: 'u-admin-a', occurredAt: `${today}T08:15:00Z` },
  ];
  return {
    categories: [...V21_DEFAULT_CATEGORIES],
    pinnedSkus: ['1247', '183K', '1233', '1295'],
    invoices: [
      { id: 'pinv-demo-1', clubId: CLUB_A_ID, supplierName: 'Regional Authorized Distributor (Demo)', invoiceNumber: 'INV-DEMO-2026-01', purchaseDate: today, items: [], additionalChargesPaise: 0, totalInvestmentPaise: 2270000, amountPaidPaise: 2270000, supplierDuePaise: 0, paymentMethod: 'upi', paymentStatus: 'paid', notes: 'Illustrative demo purchase (₹22,700)' },
    ],
    batches,
    movements,
    alerts: [],
  };
}

let v21Store: V21Store = createInitialV21Store(false);
export function resetV21Store(empty = false): void {
  v21Store = createInitialV21Store(empty);
}

function assertAdmin(role: Exclude<AppRole, 'public'>): void {
  if (role !== 'club_admin') {
    throw new Error('Confidential access denied: Club Owner/Admin role required to view costs, investments, or profit.');
  }
}

/** Suggest next batch using FEFO (earliest expiry first), falling back to FIFO (earliest purchased date). */
export function suggestBatchFefoFifo(batches: V21Batch[], sku: string): V21Batch | null {
  const candidates = batches.filter((b) => b.sku === sku && b.quantityRemaining > 0);
  if (candidates.length === 0) return null;
  return candidates.sort((a, b) => {
    if (a.expiryDate && b.expiryDate && a.expiryDate !== b.expiryDate) {
      return a.expiryDate.localeCompare(b.expiryDate);
    }
    return a.purchasedOn.localeCompare(b.purchasedOn);
  })[0]!;
}

/** Pure Container-Completion-Frequency Forecast (ZERO scoop math!). */
export function forecastContainerReorder(params: {
  monthlyCompletionsHistory: number[]; // e.g., [12, 15, 18]
  currentRemaining: number;
}): {
  avgMonthlyConsumption: number;
  estimatedOrderQty: number;
  sufficientHistory: boolean;
  note: string;
} {
  const clean = params.monthlyCompletionsHistory.filter((n) => Number.isFinite(n) && n >= 0);
  if (clean.length === 0) {
    return { avgMonthlyConsumption: 0, estimatedOrderQty: 0, sufficientHistory: false, note: 'Insufficient completion history — record empty containers to enable estimates.' };
  }
  const avg = Math.round((clean.reduce((s, n) => s + n, 0) / clean.length) * 100) / 100;
  const needed = Math.max(0, Math.ceil(avg - params.currentRemaining));
  return {
    avgMonthlyConsumption: avg,
    estimatedOrderQty: needed,
    sufficientHistory: clean.length >= 2,
    note: `Estimated from ${clean.length}-month container completion average (not scoop-based).`,
  };
}

/**
 * Pure Container-Completion-Basis Profit & Reconciliation Engine.
 * Prevents double counting: `Purchases = Completed + Retail COGS + Losses + Complimentary + Remaining`.
 */
export function computeV21ProfitSummary(params: {
  batches: V21Batch[];
  movements: InventoryMovement[];
  invoices: PurchaseInvoice[];
  clubRevenuePaise: number;
  operatingExpensesPaise: number;
  coachRewardExpensesPaise: number;
}): V21ProfitSummary {
  const activeMovs = params.movements.filter((m) => !m.reversedByMovementId && m.movementType !== 'REVERSAL');
  const sumCost = (types: MovementType[]) => activeMovs.filter((m) => types.includes(m.movementType)).reduce((s, m) => s + m.totalCostPaise, 0);
  const sumQty = (types: MovementType[]) => activeMovs.filter((m) => types.includes(m.movementType)).reduce((s, m) => s + Math.abs(m.quantityDelta), 0);

  const totalPurchaseInvestmentPaise = activeMovs.filter((m) => m.movementType === 'PURCHASE' || m.movementType === 'OPENING_STOCK').reduce((s, m) => s + m.totalCostPaise, 0);
  const totalPaidForPurchasesPaise = params.invoices.reduce((s, i) => s + i.amountPaidPaise, 0);
  const supplierDuesPaise = params.invoices.reduce((s, i) => s + i.supplierDuePaise, 0);
  const remainingContainers = params.batches.reduce((s, b) => s + b.quantityRemaining, 0);
  const remainingInventoryValuePaise = params.batches.reduce((s, b) => s + b.quantityRemaining * b.unitCostPaise, 0);

  const completedContainerCostPaise = sumCost(['CONTAINER_COMPLETED']);
  const completedContainersCount = sumQty(['CONTAINER_COMPLETED']);
  const retailProductCostPaise = sumCost(['RETAIL_SALE']);
  const retailSoldCount = sumQty(['RETAIL_SALE']);
  const retailRevenuePaise = activeMovs.filter((m) => m.movementType === 'RETAIL_SALE').reduce((s, m) => s + m.retailRevenuePaise, 0);
  const damagedExpiredLossPaise = sumCost(['DAMAGED', 'EXPIRED']);
  const missingLossPaise = sumCost(['MISSING']);
  const complimentaryCostPaise = sumCost(['COMPLIMENTARY']);

  const clubGrossProfitEstimatePaise = params.clubRevenuePaise - completedContainerCostPaise;
  const retailGrossProfitPaise = retailRevenuePaise - retailProductCostPaise;
  const totalGrossProfitEstimatePaise = clubGrossProfitEstimatePaise + retailGrossProfitPaise;
  const netOperatingProfitEstimatePaise =
    totalGrossProfitEstimatePaise -
    params.operatingExpensesPaise -
    params.coachRewardExpensesPaise -
    complimentaryCostPaise -
    damagedExpiredLossPaise -
    missingLossPaise;

  const totalRev = params.clubRevenuePaise + retailRevenuePaise;
  const netOperatingMarginPct = totalRev > 0 ? Number(((netOperatingProfitEstimatePaise / totalRev) * 100).toFixed(2)) : 0;

  const accountedOut = completedContainerCostPaise + retailProductCostPaise + damagedExpiredLossPaise + missingLossPaise + complimentaryCostPaise + remainingInventoryValuePaise;
  const reconciliationBalanced = totalPurchaseInvestmentPaise === accountedOut;

  return {
    label: 'Estimated Operating Profit — Container Completion Basis',
    totalPurchaseInvestmentPaise,
    totalPaidForPurchasesPaise,
    supplierDuesPaise,
    remainingInventoryValuePaise,
    remainingContainers,
    completedContainerCostPaise,
    completedContainersCount,
    retailProductCostPaise,
    retailSoldCount,
    retailRevenuePaise,
    damagedExpiredLossPaise,
    missingLossPaise,
    complimentaryCostPaise,
    clubRevenuePaise: params.clubRevenuePaise,
    operatingExpensesPaise: params.operatingExpensesPaise,
    coachRewardExpensesPaise: params.coachRewardExpensesPaise,
    clubGrossProfitEstimatePaise,
    retailGrossProfitPaise,
    totalGrossProfitEstimatePaise,
    netOperatingProfitEstimatePaise,
    netOperatingMarginPct,
    reconciliationBalanced,
  };
}

/** Deterministic Owner Business Intelligence (English, Telugu, Tenglish — zero invented figures!). */
export function answerOwnerInventoryQuery(params: {
  query: string;
  summary: V21ProfitSummary;
  batches: V21Batch[];
  movements: InventoryMovement[];
  customerDuesPaise: number;
}): string {
  const q = params.query.toLowerCase();
  const fmt = (p: number) => `₹${(p / 100).toLocaleString('en-IN')}`;
  const isTe = /[\u0C00-\u0C7F]/.test(params.query);
  const isTenglish = /\b(entha|enni|vachindi|pettanu|ayyayi|unna|daggara)\b/i.test(params.query);

  if (/invest|purchase|పెట్టుబడి/.test(q)) {
    return isTe
      ? `మొత్తం ఉత్పత్తి పెట్టుబడి: ${fmt(params.summary.totalPurchaseInvestmentPaise)} (మిగిలిన స్టాక్ విలువ: ${fmt(params.summary.remainingInventoryValuePaise)}).`
      : isTenglish
        ? `Total product investment: ${fmt(params.summary.totalPurchaseInvestmentPaise)} (remaining stock value: ${fmt(params.summary.remainingInventoryValuePaise)}).`
        : `Total product investment: ${fmt(params.summary.totalPurchaseInvestmentPaise)}. Remaining stock value: ${fmt(params.summary.remainingInventoryValuePaise)}.`;
  }
  if (/profit|లాభం/.test(q)) {
    return isTe
      ? `అంచనా నిర్వహణ లాభం (కంటైనర్ పూర్తి ఆధారంగా): ${fmt(params.summary.netOperatingProfitEstimatePaise)} (${params.summary.netOperatingMarginPct}% మార్జిన్).`
      : isTenglish
        ? `Estimated Operating Profit (Container Completion Basis): ${fmt(params.summary.netOperatingProfitEstimatePaise)} (${params.summary.netOperatingMarginPct}% margin).`
        : `Estimated Operating Profit (Container Completion Basis): ${fmt(params.summary.netOperatingProfitEstimatePaise)} (margin: ${params.summary.netOperatingMarginPct}%).`;
  }
  if (/stock|remaining|స్టాక్/.test(q)) {
    return `Remaining tracked containers: ${params.summary.remainingContainers} worth ${fmt(params.summary.remainingInventoryValuePaise)}.`;
  }
  if (/f1|formula 1|boxes|డబ్బాలు|complete/.test(q)) {
    const f1Done = params.movements
      .filter((m) => !m.reversedByMovementId && m.movementType === 'CONTAINER_COMPLETED' && /formula 1/i.test(m.productName))
      .reduce((s, m) => s + Math.abs(m.quantityDelta), 0);
    return isTe
      ? `పూర్తయిన Formula 1 డబ్బాలు: ${f1Done} (మొత్తం పూర్తయిన కంటైనర్లు: ${params.summary.completedContainersCount}).`
      : `Formula 1 containers completed: ${f1Done} (total completed containers: ${params.summary.completedContainersCount}).`;
  }
  if (/due|రావాలి|pending/.test(q)) {
    return isTe
      ? `కస్టమర్ల నుంచి రావాల్సిన బకాయిలు: ${fmt(params.customerDuesPaise)}.`
      : `Outstanding customer dues: ${fmt(params.customerDuesPaise)}.`;
  }
  if (/reorder|expiry|expire/.test(q)) {
    const low = params.batches.filter((b) => b.quantityRemaining <= b.minStockThreshold);
    return low.length === 0 ? 'All active products are above configured minimum stock levels.' : `Low-stock items to consider reordering: ${low.map((b) => `${b.productName} ${b.flavour} (${b.quantityRemaining} left)`).join(', ')}.`;
  }
  return `Investment: ${fmt(params.summary.totalPurchaseInvestmentPaise)} • Completed cost: ${fmt(params.summary.completedContainerCostPaise)} • Remaining stock: ${fmt(params.summary.remainingInventoryValuePaise)} • Est. Operating Profit: ${fmt(params.summary.netOperatingProfitEstimatePaise)}.`;
}

/** Derive monthly container completion counts from real ledger movements (zero hardcoded history). */
export function computeMonthlyCompletionsHistory(movements: InventoryMovement[]): number[] {
  const byMonth = new Map<string, number>();
  for (const m of movements) {
    if (m.reversedByMovementId || m.movementType !== 'CONTAINER_COMPLETED') continue;
    const month = m.occurredAt.slice(0, 7);
    byMonth.set(month, (byMonth.get(month) ?? 0) + Math.abs(m.quantityDelta));
  }
  return [...byMonth.entries()].sort((a, b) => a[0].localeCompare(b[0])).map(([, qty]) => qty);
}

/** Build branded printable HTML/PDF report for any of the 18 V2.1 reports (EN / TE / HI header). */
export function buildV21PrintableReportHtml(params: {
  reportTitle: string;
  summary: V21ProfitSummary;
  movements: InventoryMovement[];
  language?: 'en' | 'te' | 'hi';
}): string {
  const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const fmt = (p: number) => `₹${(p / 100).toLocaleString('en-IN')}`;
  const lang = params.language ?? 'en';
  const subtitle =
    lang === 'te'
      ? 'అంచనా నిర్వహణ లాభం — కంటైనర్ పూర్తి ఆధారంగా (స్కూప్ గణన లేదు)'
      : lang === 'hi'
        ? 'अनुमानित परिचालन लाभ — कंटेनर पूर्णता आधार (स्कूप गणना नहीं)'
        : params.summary.label;
  const rowsHtml = params.movements
    .slice(0, 120)
    .map(
      (m) => `<tr><td>${esc(m.occurredAt.slice(0, 10))}</td><td>${esc(m.movementType)}</td><td>${esc(m.sku)}</td><td>${esc(`${m.productName} ${m.flavour}`.trim())}</td><td style="text-align:right">${m.quantityDelta}</td><td style="text-align:right">${fmt(m.totalCostPaise)}</td><td style="text-align:right">${fmt(m.retailRevenuePaise)}</td><td>${esc(m.reason)}</td></tr>`,
    )
    .join('');
  return `<!doctype html><html lang="${lang}"><head><meta charset="utf-8"/><title>${esc(params.reportTitle)} — SVH Nutrition Centre</title><style>body{font-family:Inter,system-ui,sans-serif;color:#17251F;margin:24px}h1{color:#153F32;margin:0 0 4px}p.sub{color:#4b5d56;margin:0 0 16px;font-size:12px}.grid{display:grid;grid-template-columns:repeat(4,1fr);gap:10px;margin-bottom:18px}.kpi{border:1px solid #CBE2D6;background:#EEF9F3;border-radius:10px;padding:10px}.kpi small{color:#4b5d56;font-size:11px}.kpi div{font-size:16px;font-weight:700;color:#153F32}table{width:100%;border-collapse:collapse;font-size:11px}th,td{border:1px solid #DCE7E0;padding:6px;text-align:left}th{background:#153F32;color:#fff}@media print{body{margin:10px}}</style></head><body><h1>SVH Nutrition Centre — ${esc(params.reportTitle)}</h1><p class="sub">${esc(subtitle)} • Generated ${esc(getIstDateString())} (Asia/Kolkata)</p><div class="grid"><div class="kpi"><small>Total Investment</small><div>${fmt(params.summary.totalPurchaseInvestmentPaise)}</div></div><div class="kpi"><small>Completed Cost</small><div>${fmt(params.summary.completedContainerCostPaise)}</div></div><div class="kpi"><small>Remaining Value</small><div>${fmt(params.summary.remainingInventoryValuePaise)}</div></div><div class="kpi"><small>Est. Operating Profit</small><div>${fmt(params.summary.netOperatingProfitEstimatePaise)}</div></div></div><table><thead><tr><th>Date</th><th>Type</th><th>SKU</th><th>Product</th><th>Qty</th><th>Cost</th><th>Retail Rev</th><th>Reason</th></tr></thead><tbody>${rowsHtml || '<tr><td colspan="8">No movements recorded yet.</td></tr>'}</tbody></table><p class="sub" style="margin-top:16px">Internal owner management report. Not an audited statutory statement. Customer servings and physical containers are independent systems.</p></body></html>`;
}

export function buildV21InventoryCsv(movements: InventoryMovement[]): string {
  const esc = (s: string) => `"${s.replace(/"/g, '""')}"`;
  const header = 'OccurredAt,Type,SKU,Product,Flavour,PackSize,QtyDelta,UnitCostINR,TotalCostINR,RetailRevenueINR,Reason';
  const rows = movements.map((m) =>
    [
      m.occurredAt,
      m.movementType,
      esc(m.sku),
      esc(m.productName),
      esc(m.flavour),
      esc(m.packSize),
      String(m.quantityDelta),
      (m.unitCostPaise / 100).toFixed(2),
      (m.totalCostPaise / 100).toFixed(2),
      (m.retailRevenuePaise / 100).toFixed(2),
      esc(m.reason),
    ].join(','),
  );
  return [header, ...rows].join('\n');
}

export const v21InventoryService = {
  listProductMaster(category?: string, query?: string): ProductMasterItem[] {
    const q = (query ?? '').trim().toLowerCase();
    return VERIFIED_PRODUCT_MASTER.filter(
      (p) =>
        (!category || category === 'All' || p.category === category) &&
        (!q || p.sku.toLowerCase().includes(q) || p.productName.toLowerCase().includes(q) || p.flavour.toLowerCase().includes(q)),
    );
  },

  listCategories(): string[] {
    return [...v21Store.categories];
  },

  addCustomCategory(name: string): string[] {
    const clean = name.trim();
    if (!clean) throw new Error('Category name required.');
    if (!v21Store.categories.includes(clean)) v21Store.categories.push(clean);
    return [...v21Store.categories];
  },

  getPinnedSkus(): string[] {
    return [...v21Store.pinnedSkus];
  },

  togglePinSku(sku: string): string[] {
    if (v21Store.pinnedSkus.includes(sku)) v21Store.pinnedSkus = v21Store.pinnedSkus.filter((s) => s !== sku);
    else v21Store.pinnedSkus.unshift(sku);
    return [...v21Store.pinnedSkus];
  },

  listBatches(clubId: string, role: Exclude<AppRole, 'public'>): V21Batch[] {
    assertAdmin(role);
    assertDemoAllowed('v21.listBatches');
    return v21Store.batches.filter((b) => b.clubId === clubId).map((b) => ({ ...b }));
  },

  listInvoices(clubId: string, role: Exclude<AppRole, 'public'>): PurchaseInvoice[] {
    assertAdmin(role);
    assertDemoAllowed('v21.listInvoices');
    return v21Store.invoices.filter((i) => i.clubId === clubId).map((i) => ({ ...i }));
  },

  listMovements(clubId: string, role: Exclude<AppRole, 'public'>): InventoryMovement[] {
    assertAdmin(role);
    assertDemoAllowed('v21.listMovements');
    return v21Store.movements.filter((m) => m.clubId === clubId).map((m) => ({ ...m }));
  },

  listAlerts(clubId: string, role: Exclude<AppRole, 'public'>): V21InventoryAlert[] {
    assertAdmin(role);
    assertDemoAllowed('v21.listAlerts');
    const dynamic: V21InventoryAlert[] = [];
    const soon = new Date(Date.now() + 45 * 86400_000).toISOString().slice(0, 10);
    const today = getIstDateString();
    for (const b of v21Store.batches.filter((x) => x.clubId === clubId)) {
      if (b.quantityRemaining === 0) dynamic.push({ id: `oos-${b.id}`, alertType: 'out_of_stock', sku: b.sku, message: `${b.productName} ${b.flavour} is out of stock.`, severity: 'critical' });
      else if (b.quantityRemaining <= b.minStockThreshold) dynamic.push({ id: `low-${b.id}`, alertType: 'low_stock', sku: b.sku, message: `${b.productName} ${b.flavour} low stock (${b.quantityRemaining} remaining).`, severity: 'warning' });
      if (b.expiryDate && b.expiryDate < today) dynamic.push({ id: `exp-${b.id}`, alertType: 'expired', sku: b.sku, message: `${b.productName} batch ${b.batchNumber} expired (${b.expiryDate}).`, severity: 'critical' });
      else if (b.expiryDate && b.expiryDate <= soon) dynamic.push({ id: `expn-${b.id}`, alertType: 'expiring_soon', sku: b.sku, message: `${b.productName} batch ${b.batchNumber} expiring soon (${b.expiryDate}).`, severity: 'warning' });
    }
    return [...v21Store.alerts, ...dynamic];
  },

  /** Multi-item purchase invoice preserving independent batch costs forever! */
  recordPurchaseInvoice(
    clubId: string,
    role: Exclude<AppRole, 'public'>,
    recordedBy: string,
    input: {
      supplierName: string;
      invoiceNumber: string;
      purchaseDate?: string;
      items: PurchaseInvoiceItem[];
      additionalChargesPaise?: number;
      amountPaidPaise: number;
      paymentMethod: PurchaseInvoice['paymentMethod'];
      notes?: string;
    },
  ): PurchaseInvoice {
    assertAdmin(role);
    assertDemoAllowed('v21.recordPurchaseInvoice');
    if (input.items.length === 0) throw new Error('Add at least one product to the purchase invoice.');
    if (v21Store.invoices.some((i) => i.clubId === clubId && i.invoiceNumber === input.invoiceNumber)) {
      throw new Error(`Duplicate invoice number "${input.invoiceNumber}".`);
    }
    const pDate = input.purchaseDate ?? getIstDateString();
    let itemsTotal = 0;

    for (const item of input.items) {
      if (item.quantity <= 0 || item.actualUnitCostPaise < 0) throw new Error('Invalid purchase quantity or unit cost.');
      const lineTotal = item.quantity * Math.trunc(item.actualUnitCostPaise) - Math.trunc(item.additionalDiscountPaise ?? 0);
      itemsTotal += Math.max(0, lineTotal);

      // Alert on purchase cost increase compared to prior batch of same SKU
      const prior = v21Store.batches.find((b) => b.clubId === clubId && b.sku === item.sku);
      if (prior && item.actualUnitCostPaise > prior.unitCostPaise) {
        v21Store.alerts.unshift({
          id: `ci-${crypto.randomUUID().slice(0, 8)}`,
          alertType: 'cost_increase',
          sku: item.sku,
          message: `Purchase cost increased for ${item.productName} ${item.flavour}: ₹${(prior.unitCostPaise / 100).toFixed(0)} → ₹${(item.actualUnitCostPaise / 100).toFixed(0)}.`,
          severity: 'info',
        });
      }

      const batch: V21Batch = {
        id: `vb-${crypto.randomUUID().slice(0, 8)}`,
        clubId,
        branchId: 'main',
        sku: item.sku,
        productName: item.productName,
        category: item.category,
        flavour: item.flavour,
        packSize: item.packSize,
        batchNumber: item.batchNumber,
        expiryDate: item.expiryDate,
        unitCostPaise: Math.trunc(item.actualUnitCostPaise),
        quantityPurchased: item.quantity,
        quantityRemaining: item.quantity,
        purchasedOn: pDate,
        minStockThreshold: 2,
      };
      v21Store.batches.unshift(batch);

      v21Store.movements.unshift({
        id: `mv-${crypto.randomUUID().slice(0, 8)}`,
        clubId,
        branchId: 'main',
        batchId: batch.id,
        sku: item.sku,
        productName: item.productName,
        flavour: item.flavour,
        packSize: item.packSize,
        movementType: 'PURCHASE',
        quantityDelta: item.quantity,
        unitCostPaise: batch.unitCostPaise,
        totalCostPaise: Math.max(0, lineTotal),
        retailRevenuePaise: 0,
        reason: `Purchase invoice ${input.invoiceNumber}`,
        recordedBy,
        occurredAt: new Date().toISOString(),
      });
    }

    const totalInvestmentPaise = itemsTotal + Math.trunc(input.additionalChargesPaise ?? 0);
    const paid = Math.min(totalInvestmentPaise, Math.max(0, Math.trunc(input.amountPaidPaise)));
    const due = totalInvestmentPaise - paid;
    const invoice: PurchaseInvoice = {
      id: `pinv-${crypto.randomUUID().slice(0, 8)}`,
      clubId,
      supplierName: input.supplierName,
      invoiceNumber: input.invoiceNumber,
      purchaseDate: pDate,
      items: input.items,
      additionalChargesPaise: Math.trunc(input.additionalChargesPaise ?? 0),
      totalInvestmentPaise,
      amountPaidPaise: paid,
      supplierDuePaise: due,
      paymentMethod: input.paymentMethod,
      paymentStatus: due === 0 ? 'paid' : paid === 0 ? 'pending' : 'partially_paid',
      notes: input.notes ?? '',
    };
    v21Store.invoices.unshift(invoice);
    return { ...invoice };
  },

  /** Primary V2.1 Action: Mark Container Completed (default +1, FEFO/FIFO suggested, idempotent, zero negative stock!). */
  markContainerCompleted(
    clubId: string,
    role: Exclude<AppRole, 'public'>,
    recordedBy: string,
    input: { batchId?: string; sku?: string; quantity?: number; idempotencyKey?: string; note?: string },
  ): InventoryMovement {
    if (role !== 'club_admin' && role !== 'coach') throw new Error('Authorised staff role required.');
    assertDemoAllowed('v21.markContainerCompleted');

    if (input.idempotencyKey) {
      const existing = v21Store.movements.find((m) => m.clubId === clubId && m.idempotencyKey === input.idempotencyKey);
      if (existing) return { ...existing };
    }

    const qty = input.quantity ?? 1;
    if (qty <= 0) throw new Error('Completed quantity must be positive.');

    const batch = input.batchId
      ? v21Store.batches.find((b) => b.id === input.batchId && b.clubId === clubId)
      : input.sku
        ? suggestBatchFefoFifo(v21Store.batches.filter((b) => b.clubId === clubId), input.sku)
        : null;

    if (!batch) {
      v21Store.alerts.unshift({ id: `na-${crypto.randomUUID().slice(0, 6)}`, alertType: 'negative_attempt', sku: input.sku ?? '', message: 'No remaining containers available to mark completed.', severity: 'warning' });
      throw new Error('No stock remaining for this product (0 containers available).');
    }
    if (batch.quantityRemaining < qty) {
      v21Store.alerts.unshift({ id: `na-${crypto.randomUUID().slice(0, 6)}`, alertType: 'negative_attempt', sku: batch.sku, message: `Blocked completion of ${qty} — only ${batch.quantityRemaining} remaining.`, severity: 'warning' });
      throw new Error(`Insufficient container stock: only ${batch.quantityRemaining} remaining.`);
    }

    batch.quantityRemaining -= qty;
    const mov: InventoryMovement = {
      id: `mv-${crypto.randomUUID().slice(0, 8)}`,
      clubId,
      branchId: batch.branchId,
      batchId: batch.id,
      sku: batch.sku,
      productName: batch.productName,
      flavour: batch.flavour,
      packSize: batch.packSize,
      movementType: 'CONTAINER_COMPLETED',
      quantityDelta: -qty,
      unitCostPaise: batch.unitCostPaise,
      totalCostPaise: qty * batch.unitCostPaise,
      retailRevenuePaise: 0,
      reason: input.note?.trim() || 'Container marked completed',
      idempotencyKey: input.idempotencyKey,
      recordedBy,
      occurredAt: new Date().toISOString(),
    };
    v21Store.movements.unshift(mov);
    return { ...mov };
  },

  /** Record any of the other quick inventory movements (RETAIL_SALE, COMPLIMENTARY, DAMAGED, EXPIRED, MISSING, SUPPLIER_RETURN, CUSTOMER_RETURN, STOCK_ADJUSTMENT). */
  recordMovement(
    clubId: string,
    role: Exclude<AppRole, 'public'>,
    recordedBy: string,
    input: {
      batchId: string;
      movementType: Exclude<MovementType, 'PURCHASE' | 'REVERSAL'>;
      quantity: number;
      retailSellingUnitPaise?: number;
      customerId?: string | null;
      customerName?: string;
      originalCoachId?: string | null;
      reason: string;
    },
  ): InventoryMovement {
    assertAdmin(role);
    assertDemoAllowed('v21.recordMovement');
    if (input.quantity <= 0) throw new Error('Quantity must be greater than zero.');
    if ((input.movementType === 'MISSING' || input.movementType === 'STOCK_ADJUSTMENT') && input.reason.trim().length < 3) {
      throw new Error('A clear reason is required for missing or stock-adjustment movements.');
    }
    const batch = v21Store.batches.find((b) => b.id === input.batchId && b.clubId === clubId);
    if (!batch) throw new Error('Batch not found.');

    const addsStock = input.movementType === 'CUSTOMER_RETURN' || input.movementType === 'OPENING_STOCK';
    const delta = addsStock ? input.quantity : -input.quantity;
    if (!addsStock && batch.quantityRemaining < input.quantity) {
      throw new Error(`Insufficient stock (${batch.quantityRemaining} remaining).`);
    }

    batch.quantityRemaining += delta;
    const mov: InventoryMovement = {
      id: `mv-${crypto.randomUUID().slice(0, 8)}`,
      clubId,
      branchId: batch.branchId,
      batchId: batch.id,
      sku: batch.sku,
      productName: batch.productName,
      flavour: batch.flavour,
      packSize: batch.packSize,
      movementType: input.movementType,
      quantityDelta: delta,
      unitCostPaise: batch.unitCostPaise,
      totalCostPaise: input.quantity * batch.unitCostPaise,
      retailRevenuePaise: input.movementType === 'RETAIL_SALE' ? input.quantity * Math.trunc(input.retailSellingUnitPaise ?? 0) : 0,
      customerId: input.customerId,
      customerName: input.customerName,
      originalCoachId: input.originalCoachId,
      reason: input.reason.trim(),
      recordedBy,
      occurredAt: new Date().toISOString(),
    };
    v21Store.movements.unshift(mov);
    return { ...mov };
  },

  /** Immediate Undo / Reversal restoring original stock & cost while preserving permanent audit history. */
  reverseMovement(clubId: string, role: Exclude<AppRole, 'public'>, recordedBy: string, movementId: string, reason = 'Undo accidental entry'): InventoryMovement {
    assertAdmin(role);
    assertDemoAllowed('v21.reverseMovement');
    const orig = v21Store.movements.find((m) => m.id === movementId && m.clubId === clubId);
    if (!orig) throw new Error('Movement not found.');
    if (orig.reversedByMovementId) throw new Error('Movement already reversed.');
    const batch = v21Store.batches.find((b) => b.id === orig.batchId && b.clubId === clubId);
    if (!batch) throw new Error('Batch not found.');

    batch.quantityRemaining -= orig.quantityDelta;
    const rev: InventoryMovement = {
      id: `mv-${crypto.randomUUID().slice(0, 8)}`,
      clubId,
      branchId: orig.branchId,
      batchId: orig.batchId,
      sku: orig.sku,
      productName: orig.productName,
      flavour: orig.flavour,
      packSize: orig.packSize,
      movementType: 'REVERSAL',
      quantityDelta: -orig.quantityDelta,
      unitCostPaise: orig.unitCostPaise,
      totalCostPaise: orig.totalCostPaise,
      retailRevenuePaise: 0,
      reason,
      reversesMovementId: orig.id,
      recordedBy,
      occurredAt: new Date().toISOString(),
    };
    orig.reversedByMovementId = rev.id;
    v21Store.movements.unshift(rev);
    return { ...rev };
  },

  /** Automatic Monthly Carry-Forward Summary preserving original batch acquisition costs. */
  generateMonthlyCarryForward(clubId: string, role: Exclude<AppRole, 'public'>, periodMonth = getIstMonthString()): MonthlyCarryForwardSummary {
    assertAdmin(role);
    const activeAll = v21Store.movements.filter((m) => m.clubId === clubId && !m.reversedByMovementId && m.movementType !== 'REVERSAL');
    const prior = activeAll.filter((m) => m.occurredAt.slice(0, 7) < periodMonth);
    const curr = activeAll.filter((m) => m.occurredAt.slice(0, 7) === periodMonth);

    const priorSignedCost = (m: InventoryMovement) => (m.quantityDelta >= 0 ? m.totalCostPaise : -m.totalCostPaise);
    const openingContainers = prior.reduce((s, m) => s + m.quantityDelta, 0);
    const openingValuePaise = prior.reduce((s, m) => s + priorSignedCost(m), 0);

    const sumCost = (t: MovementType[]) => curr.filter((m) => t.includes(m.movementType)).reduce((s, m) => s + m.totalCostPaise, 0);
    const sumQty = (t: MovementType[]) => curr.filter((m) => t.includes(m.movementType)).reduce((s, m) => s + Math.abs(m.quantityDelta), 0);

    const purchasedContainers = sumQty(['PURCHASE', 'OPENING_STOCK']);
    const purchasedValuePaise = sumCost(['PURCHASE', 'OPENING_STOCK']);
    const completedContainers = sumQty(['CONTAINER_COMPLETED']);
    const completedCostPaise = sumCost(['CONTAINER_COMPLETED']);
    const retailSoldContainers = sumQty(['RETAIL_SALE']);
    const retailCostPaise = sumCost(['RETAIL_SALE']);
    const retailRevenuePaise = curr.filter((m) => m.movementType === 'RETAIL_SALE').reduce((s, m) => s + m.retailRevenuePaise, 0);
    const lossContainers = sumQty(['DAMAGED', 'EXPIRED', 'MISSING']);
    const lossValuePaise = sumCost(['DAMAGED', 'EXPIRED', 'MISSING']);
    const complimentaryCostPaise = sumCost(['COMPLIMENTARY']);
    const supplierReturnsQty = sumQty(['SUPPLIER_RETURN']);
    const supplierReturnsVal = sumCost(['SUPPLIER_RETURN']);
    const customerReturnsQty = sumQty(['CUSTOMER_RETURN']);
    const customerReturnsVal = sumCost(['CUSTOMER_RETURN']);

    const closingContainers = Math.max(
      0,
      openingContainers + purchasedContainers + customerReturnsQty - completedContainers - retailSoldContainers - lossContainers - sumQty(['COMPLIMENTARY']) - supplierReturnsQty,
    );
    const closingValuePaise = Math.max(
      0,
      openingValuePaise + purchasedValuePaise + customerReturnsVal - completedCostPaise - retailCostPaise - lossValuePaise - complimentaryCostPaise - supplierReturnsVal,
    );

    return {
      periodMonth,
      openingContainers,
      openingValuePaise,
      purchasedContainers,
      purchasedValuePaise,
      completedContainers,
      completedCostPaise,
      retailSoldContainers,
      retailCostPaise,
      retailRevenuePaise,
      lossContainers,
      lossValuePaise,
      complimentaryCostPaise,
      closingContainers,
      closingValuePaise,
    };
  },

  getProfitSummary(clubId: string, role: Exclude<AppRole, 'public'>, clubRevenuePaise = 0, operatingExpensesPaise = 0, coachRewardExpensesPaise = 0): V21ProfitSummary {
    assertAdmin(role);
    return computeV21ProfitSummary({
      batches: v21Store.batches.filter((b) => b.clubId === clubId),
      movements: v21Store.movements.filter((m) => m.clubId === clubId),
      invoices: v21Store.invoices.filter((i) => i.clubId === clubId),
      clubRevenuePaise,
      operatingExpensesPaise,
      coachRewardExpensesPaise,
    });
  },
};
