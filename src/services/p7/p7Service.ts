import { getSupabaseClient } from '@/lib/supabase';
import { CLUB_A_ID } from '@/services/p0/syntheticStore';
import { getP1Store } from '@/services/p1/p1SyntheticData';
import type { AppRole } from '@/types/domain';
import type {
  DailyCashRegister,
  ProductRecipe,
  PurchaseOrderRecord,
  ReorderRecommendation,
  StockAuditRecord,
  SupplierRecord,
  WastageLog,
} from '@/types/p7';

export interface P7SyntheticStore {
  recipes: ProductRecipe[];
  suppliers: SupplierRecord[];
  purchaseOrders: PurchaseOrderRecord[];
  wastageLogs: WastageLog[];
  stockAudits: StockAuditRecord[];
  cashRegister: DailyCashRegister;
}

function createInitialP7Store(): P7SyntheticStore {
  return {
    recipes: [
      { id: 'rec-f1', clubId: CLUB_A_ID, beverageType: 'f1', recipeName: 'Standard Formula 1 Shake (25 g)', servingsPerUnit: 20, unitCostPaise: 165000, costPerServingPaise: Math.round(165000 / 20), isActive: true },
      { id: 'rec-af', clubId: CLUB_A_ID, beverageType: 'afresh', recipeName: 'Standard Afresh Serving (1 g)', servingsPerUnit: 50, unitCostPaise: 58000, costPerServingPaise: Math.round(58000 / 50), isActive: true },
    ],
    suppliers: [
      { id: 'sup-1', clubId: CLUB_A_ID, name: 'Authorized Regional Distributor (Demo)', contactPhone: '+91-9000005001', email: 'orders@dist-demo.local', leadTimeDays: 3 },
    ],
    purchaseOrders: [
      { id: 'po-1', clubId: CLUB_A_ID, supplierId: 'sup-1', supplierName: 'Authorized Regional Distributor (Demo)', poNumber: 'PO-2026-001', status: 'ordered', totalPaise: 1980000, expectedOn: '2026-12-26' },
    ],
    wastageLogs: [],
    stockAudits: [],
    cashRegister: {
      businessDate: new Date().toISOString().slice(0, 10),
      openingCashPaise: 200000,
      cashSalesPaise: 100000,
      upiSalesPaise: 650000,
      expensesPaise: 50000,
      closingCashPaise: null,
      status: 'open',
    },
  };
}

let p7Store = createInitialP7Store();
export function resetP7Store(): void {
  p7Store = createInitialP7Store();
}

function assertAdmin(role: Exclude<AppRole, 'public'>): void {
  if (role !== 'club_admin') throw new Error('Access denied: Club Admin role required.');
}

/** Deterministic Break-Even Calculator (integer paise — zero floats for currency) */
export function calculateBreakEvenMembers(params: {
  fixedMonthlyCostsPaise: number;
  monthlyMembershipPricePaise: number;
  variableServingCostPerMemberPaise: number;
}): { contributionMarginPaise: number; breakEvenMembers: number; profitable: boolean } {
  const contributionMarginPaise = params.monthlyMembershipPricePaise - params.variableServingCostPerMemberPaise;
  if (contributionMarginPaise <= 0) {
    return { contributionMarginPaise, breakEvenMembers: Infinity, profitable: false };
  }
  return {
    contributionMarginPaise,
    breakEvenMembers: Math.ceil(params.fixedMonthlyCostsPaise / contributionMarginPaise),
    profitable: true,
  };
}

/** Deterministic What-If Business Simulator */
export function simulateMonthlyPnL(params: {
  activeMembers: number;
  pricePerMemberPaise: number;
  costPerShakePaise: number;
  costPerAfreshPaise: number;
  servingsPerMemberMonth: number;
  fixedCostsPaise: number;
}): { revenuePaise: number; cogsPaise: number; netProfitPaise: number; marginPct: number } {
  const revenuePaise = params.activeMembers * params.pricePerMemberPaise;
  const cogsPaise = params.activeMembers * params.servingsPerMemberMonth * (params.costPerShakePaise + params.costPerAfreshPaise);
  const netProfitPaise = revenuePaise - cogsPaise - params.fixedCostsPaise;
  const marginPct = revenuePaise > 0 ? Number(((netProfitPaise / revenuePaise) * 100).toFixed(2)) : 0;
  return { revenuePaise, cogsPaise, netProfitPaise, marginPct };
}

/** Deterministic Expiry-First (FEFO) Reorder & Forecasting */
export function computeReorderRecommendations(clubId: string, avgDailyUnitsSold = 1): ReorderRecommendation[] {
  const p1 = getP1Store();
  return p1.batches
    .filter((b) => b.clubId === clubId)
    .sort((a, b) => a.expiryDate.localeCompare(b.expiryDate))
    .map((b) => {
      const prod = p1.products.find((p) => p.id === b.productId);
      const rate = Math.max(0.2, avgDailyUnitsSold);
      const daysUntilStockout = Math.floor(b.quantityOnHand / rate);
      const recommendedOrderQty = b.quantityOnHand <= b.lowStockThreshold ? Math.max(10, b.lowStockThreshold * 3 - b.quantityOnHand) : 0;
      return {
        batchId: b.id,
        productId: b.productId,
        productName: prod?.name ?? b.productId,
        batchCode: b.batchCode,
        quantityOnHand: b.quantityOnHand,
        lowStockThreshold: b.lowStockThreshold,
        daysUntilStockout,
        recommendedOrderQty,
        expiryDate: b.expiryDate,
      };
    });
}

export const p7Service = {
  async listRecipes(clubId: string, role: Exclude<AppRole, 'public'>): Promise<ProductRecipe[]> {
    assertAdmin(role);
    return p7Store.recipes.filter((r) => r.clubId === clubId);
  },
  async listSuppliers(clubId: string, role: Exclude<AppRole, 'public'>): Promise<SupplierRecord[]> {
    assertAdmin(role);
    return p7Store.suppliers.filter((s) => s.clubId === clubId);
  },
  async addSupplier(clubId: string, role: Exclude<AppRole, 'public'>, input: Omit<SupplierRecord, 'id' | 'clubId'>): Promise<SupplierRecord> {
    assertAdmin(role);
    const created: SupplierRecord = { ...input, id: `sup-${crypto.randomUUID().slice(0, 8)}`, clubId };
    p7Store.suppliers.unshift(created);
    return created;
  },
  async listPurchaseOrders(clubId: string, role: Exclude<AppRole, 'public'>): Promise<PurchaseOrderRecord[]> {
    assertAdmin(role);
    return p7Store.purchaseOrders.filter((p) => p.clubId === clubId);
  },
  async createPurchaseOrder(clubId: string, role: Exclude<AppRole, 'public'>, supplierId: string, totalPaise: number, expectedOn: string): Promise<PurchaseOrderRecord> {
    assertAdmin(role);
    const sup = p7Store.suppliers.find((s) => s.id === supplierId && s.clubId === clubId);
    if (!sup) throw new Error('Supplier not found');
    const po: PurchaseOrderRecord = {
      id: `po-${crypto.randomUUID().slice(0, 8)}`,
      clubId,
      supplierId,
      supplierName: sup.name,
      poNumber: `PO-${new Date().getFullYear()}-${String(p7Store.purchaseOrders.length + 1).padStart(3, '0')}`,
      status: 'ordered',
      totalPaise: Math.max(0, Math.trunc(totalPaise)),
      expectedOn,
    };
    p7Store.purchaseOrders.unshift(po);
    return po;
  },
  async recordWastage(clubId: string, role: Exclude<AppRole, 'public'>, batchId: string, quantity: number, reason: string): Promise<WastageLog> {
    assertAdmin(role);
    const p1 = getP1Store();
    const batch = p1.batches.find((b) => b.id === batchId && b.clubId === clubId);
    if (!batch) throw new Error('Batch not found');
    if (quantity <= 0 || quantity > batch.quantityOnHand) throw new Error('Invalid wastage quantity.');
    batch.quantityOnHand -= quantity;
    const prod = p1.products.find((p) => p.id === batch.productId);
    const log: WastageLog = {
      id: `wst-${crypto.randomUUID().slice(0, 8)}`,
      clubId,
      productId: batch.productId,
      productName: prod?.name ?? batch.productId,
      quantity,
      reason,
      costPaise: quantity * batch.unitCostPaise,
      loggedAt: new Date().toISOString(),
    };
    p7Store.wastageLogs.unshift(log);
    return log;
  },
  async listWastage(clubId: string, role: Exclude<AppRole, 'public'>): Promise<WastageLog[]> {
    assertAdmin(role);
    return p7Store.wastageLogs.filter((w) => w.clubId === clubId);
  },
  async recordStockAudit(clubId: string, role: Exclude<AppRole, 'public'>, batchId: string, physicalQty: number, notes: string): Promise<StockAuditRecord> {
    assertAdmin(role);
    const batch = getP1Store().batches.find((b) => b.id === batchId && b.clubId === clubId);
    if (!batch) throw new Error('Batch not found');
    const discrepancy = physicalQty - batch.quantityOnHand;
    const audit: StockAuditRecord = {
      id: `aud-${crypto.randomUUID().slice(0, 8)}`,
      clubId,
      batchId,
      batchCode: batch.batchCode,
      systemQty: batch.quantityOnHand,
      physicalQty,
      discrepancy,
      notes,
      auditedAt: new Date().toISOString(),
    };
    batch.quantityOnHand = physicalQty;
    p7Store.stockAudits.unshift(audit);
    return audit;
  },
  async listStockAudits(clubId: string, role: Exclude<AppRole, 'public'>): Promise<StockAuditRecord[]> {
    assertAdmin(role);
    return p7Store.stockAudits.filter((a) => a.clubId === clubId);
  },
  async getCashRegister(clubId: string, role: Exclude<AppRole, 'public'>): Promise<DailyCashRegister> {
    assertAdmin(role);
    void clubId;
    return { ...p7Store.cashRegister };
  },
  async closeCashRegister(clubId: string, role: Exclude<AppRole, 'public'>, actualClosingPaise: number): Promise<DailyCashRegister> {
    assertAdmin(role);
    void clubId;
    p7Store.cashRegister.closingCashPaise = Math.max(0, Math.trunc(actualClosingPaise));
    p7Store.cashRegister.status = 'closed';
    return { ...p7Store.cashRegister };
  },
  async deductOrderInventoryFefo(clubId: string, orderId: string): Promise<number> {
    const supabase = getSupabaseClient();
    if (supabase) {
      const { data, error } = await supabase.rpc('deduct_order_inventory_fefo', { p_club_id: clubId, p_order_id: orderId });
      if (error) throw new Error(error.message);
      return Number(data ?? 0);
    }
    return 0;
  },
};
