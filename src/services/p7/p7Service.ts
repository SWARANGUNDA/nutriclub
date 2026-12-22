import { assertDemoAllowed, getSupabaseClient } from '@/lib/supabase';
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
    const supabase = getSupabaseClient();
    if (supabase) {
      const { data, error } = await supabase.from('product_recipes').select('*').eq('club_id', clubId).order('created_at', { ascending: false });
      if (error) throw new Error(error.message);
      return (data ?? []).map((r) => ({
        id: r.id,
        clubId: r.club_id,
        beverageType: r.beverage_type,
        recipeName: r.recipe_name,
        servingsPerUnit: Number(r.servings_per_unit),
        unitCostPaise: 0,
        costPerServingPaise: 0,
        isActive: Boolean(r.is_active),
      }));
    }
    assertDemoAllowed('p7.listRecipes');
    return p7Store.recipes.filter((r) => r.clubId === clubId).map((r) => ({ ...r }));
  },
  async listSuppliers(clubId: string, role: Exclude<AppRole, 'public'>): Promise<SupplierRecord[]> {
    assertAdmin(role);
    const supabase = getSupabaseClient();
    if (supabase) {
      const { data, error } = await supabase.from('suppliers').select('*').eq('club_id', clubId).order('created_at', { ascending: false });
      if (error) throw new Error(error.message);
      return (data ?? []).map((s) => ({
        id: s.id,
        clubId: s.club_id,
        name: s.name,
        contactPhone: s.contact_phone,
        email: s.email,
        leadTimeDays: Number(s.lead_time_days),
      }));
    }
    assertDemoAllowed('p7.listSuppliers');
    return p7Store.suppliers.filter((s) => s.clubId === clubId).map((s) => ({ ...s }));
  },
  async addSupplier(clubId: string, role: Exclude<AppRole, 'public'>, input: Omit<SupplierRecord, 'id' | 'clubId'>): Promise<SupplierRecord> {
    assertAdmin(role);
    const supabase = getSupabaseClient();
    if (supabase) {
      const { data, error } = await supabase
        .from('suppliers')
        .insert({
          club_id: clubId,
          name: input.name.trim(),
          contact_phone: input.contactPhone.trim(),
          email: input.email.trim(),
          lead_time_days: Math.max(0, Math.trunc(input.leadTimeDays)),
        })
        .select('*')
        .single();
      if (error) throw new Error(error.message);
      return { id: data.id, clubId: data.club_id, name: data.name, contactPhone: data.contact_phone, email: data.email, leadTimeDays: Number(data.lead_time_days) };
    }
    assertDemoAllowed('p7.addSupplier');
    const created: SupplierRecord = { ...input, id: `sup-${crypto.randomUUID().slice(0, 8)}`, clubId };
    p7Store.suppliers.unshift(created);
    return { ...created };
  },
  async listPurchaseOrders(clubId: string, role: Exclude<AppRole, 'public'>): Promise<PurchaseOrderRecord[]> {
    assertAdmin(role);
    const supabase = getSupabaseClient();
    if (supabase) {
      const { data, error } = await supabase.from('purchase_orders').select('*, suppliers(name)').eq('club_id', clubId).order('created_at', { ascending: false });
      if (error) throw new Error(error.message);
      return (data ?? []).map((p) => ({
        id: p.id,
        clubId: p.club_id,
        supplierId: p.supplier_id,
        supplierName: (p.suppliers as { name?: string } | null)?.name ?? p.supplier_id,
        poNumber: p.po_number,
        status: p.status,
        totalPaise: Number(p.total_paise),
        expectedOn: p.expected_on ?? '',
      }));
    }
    assertDemoAllowed('p7.listPurchaseOrders');
    return p7Store.purchaseOrders.filter((p) => p.clubId === clubId).map((p) => ({ ...p }));
  },
  async createPurchaseOrder(clubId: string, role: Exclude<AppRole, 'public'>, supplierId: string, totalPaise: number, expectedOn: string): Promise<PurchaseOrderRecord> {
    assertAdmin(role);
    const supabase = getSupabaseClient();
    if (supabase) {
      const { data: userRes } = await supabase.auth.getUser();
      const poNumber = `PO-${new Date().getFullYear()}-${crypto.randomUUID().slice(0, 6).toUpperCase()}`;
      const { data, error } = await supabase
        .from('purchase_orders')
        .insert({
          club_id: clubId,
          supplier_id: supplierId,
          po_number: poNumber,
          status: 'ordered',
          total_paise: Math.max(0, Math.trunc(totalPaise)),
          expected_on: expectedOn || null,
          created_by: userRes.user?.id,
        })
        .select('*, suppliers(name)')
        .single();
      if (error) throw new Error(error.message);
      return {
        id: data.id,
        clubId: data.club_id,
        supplierId: data.supplier_id,
        supplierName: (data.suppliers as { name?: string } | null)?.name ?? data.supplier_id,
        poNumber: data.po_number,
        status: data.status,
        totalPaise: Number(data.total_paise),
        expectedOn: data.expected_on ?? '',
      };
    }
    assertDemoAllowed('p7.createPurchaseOrder');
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
    return { ...po };
  },
  async recordWastage(clubId: string, role: Exclude<AppRole, 'public'>, batchId: string, quantity: number, reason: string): Promise<WastageLog> {
    assertAdmin(role);
    const supabase = getSupabaseClient();
    if (supabase) {
      const { data: userRes } = await supabase.auth.getUser();
      const { data: batch, error: bErr } = await supabase.from('product_batches').select('*').eq('club_id', clubId).eq('id', batchId).single();
      if (bErr || !batch) throw new Error(bErr?.message ?? 'Batch not found');
      if (quantity <= 0 || quantity > Number(batch.quantity_on_hand)) throw new Error('Invalid wastage quantity.');
      const costPaise = quantity * Number(batch.unit_cost_paise);
      const { error: updErr } = await supabase.from('product_batches').update({ quantity_on_hand: Number(batch.quantity_on_hand) - quantity }).eq('id', batchId);
      if (updErr) throw new Error(updErr.message);
      const { data, error } = await supabase
        .from('wastage_logs')
        .insert({ club_id: clubId, product_id: batch.product_id, batch_id: batchId, quantity, reason, cost_paise: costPaise, logged_by: userRes.user?.id })
        .select('*')
        .single();
      if (error) throw new Error(error.message);
      return { id: data.id, clubId: data.club_id, productId: data.product_id, productName: batch.batch_code, quantity: Number(data.quantity), reason: data.reason, costPaise: Number(data.cost_paise), loggedAt: data.logged_at };
    }
    assertDemoAllowed('p7.recordWastage');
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
    return { ...log };
  },
  async listWastage(clubId: string, role: Exclude<AppRole, 'public'>): Promise<WastageLog[]> {
    assertAdmin(role);
    const supabase = getSupabaseClient();
    if (supabase) {
      const { data, error } = await supabase.from('wastage_logs').select('*, products(name)').eq('club_id', clubId).order('logged_at', { ascending: false });
      if (error) throw new Error(error.message);
      return (data ?? []).map((w) => ({
        id: w.id,
        clubId: w.club_id,
        productId: w.product_id,
        productName: (w.products as { name?: string } | null)?.name ?? w.product_id,
        quantity: Number(w.quantity),
        reason: w.reason,
        costPaise: Number(w.cost_paise),
        loggedAt: w.logged_at,
      }));
    }
    assertDemoAllowed('p7.listWastage');
    return p7Store.wastageLogs.filter((w) => w.clubId === clubId).map((w) => ({ ...w }));
  },
  async recordStockAudit(clubId: string, role: Exclude<AppRole, 'public'>, batchId: string, physicalQty: number, notes: string): Promise<StockAuditRecord> {
    assertAdmin(role);
    const supabase = getSupabaseClient();
    if (supabase) {
      const { data: userRes } = await supabase.auth.getUser();
      const { data: batch, error: bErr } = await supabase.from('product_batches').select('*').eq('club_id', clubId).eq('id', batchId).single();
      if (bErr || !batch) throw new Error(bErr?.message ?? 'Batch not found');
      const systemQty = Number(batch.quantity_on_hand);
      const discrepancy = physicalQty - systemQty;
      const { data, error } = await supabase
        .from('stock_audits')
        .insert({ club_id: clubId, batch_id: batchId, system_qty: systemQty, physical_qty: physicalQty, discrepancy, notes, audited_by: userRes.user?.id })
        .select('*')
        .single();
      if (error) throw new Error(error.message);
      await supabase.from('product_batches').update({ quantity_on_hand: physicalQty }).eq('id', batchId);
      return { id: data.id, clubId: data.club_id, batchId: data.batch_id, batchCode: batch.batch_code, systemQty, physicalQty, discrepancy, notes, auditedAt: data.audited_at };
    }
    assertDemoAllowed('p7.recordStockAudit');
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
    return { ...audit };
  },
  async listStockAudits(clubId: string, role: Exclude<AppRole, 'public'>): Promise<StockAuditRecord[]> {
    assertAdmin(role);
    const supabase = getSupabaseClient();
    if (supabase) {
      const { data, error } = await supabase.from('stock_audits').select('*, product_batches(batch_code)').eq('club_id', clubId).order('audited_at', { ascending: false });
      if (error) throw new Error(error.message);
      return (data ?? []).map((a) => ({
        id: a.id,
        clubId: a.club_id,
        batchId: a.batch_id,
        batchCode: (a.product_batches as { batch_code?: string } | null)?.batch_code ?? a.batch_id,
        systemQty: Number(a.system_qty),
        physicalQty: Number(a.physical_qty),
        discrepancy: Number(a.discrepancy),
        notes: a.notes,
        auditedAt: a.audited_at,
      }));
    }
    assertDemoAllowed('p7.listStockAudits');
    return p7Store.stockAudits.filter((a) => a.clubId === clubId).map((a) => ({ ...a }));
  },
  async getCashRegister(clubId: string, role: Exclude<AppRole, 'public'>): Promise<DailyCashRegister> {
    assertAdmin(role);
    const today = new Date().toISOString().slice(0, 10);
    const supabase = getSupabaseClient();
    if (supabase) {
      const { data, error } = await supabase.from('cash_registers').select('*').eq('club_id', clubId).eq('business_date', today).maybeSingle();
      if (error) throw new Error(error.message);
      if (data) {
        return {
          businessDate: data.business_date,
          openingCashPaise: Number(data.opening_cash_paise),
          cashSalesPaise: Number(data.cash_sales_paise),
          upiSalesPaise: Number(data.upi_sales_paise),
          expensesPaise: Number(data.expenses_paise),
          closingCashPaise: data.closing_cash_paise === null ? null : Number(data.closing_cash_paise),
          status: data.status,
        };
      }
      return { businessDate: today, openingCashPaise: 0, cashSalesPaise: 0, upiSalesPaise: 0, expensesPaise: 0, closingCashPaise: null, status: 'open' };
    }
    assertDemoAllowed('p7.getCashRegister');
    return { ...p7Store.cashRegister };
  },
  async closeCashRegister(clubId: string, role: Exclude<AppRole, 'public'>, actualClosingPaise: number): Promise<DailyCashRegister> {
    assertAdmin(role);
    const today = new Date().toISOString().slice(0, 10);
    const supabase = getSupabaseClient();
    if (supabase) {
      const { data: userRes } = await supabase.auth.getUser();
      const { data, error } = await supabase
        .from('cash_registers')
        .upsert(
          {
            club_id: clubId,
            business_date: today,
            closing_cash_paise: Math.max(0, Math.trunc(actualClosingPaise)),
            status: 'closed',
            closed_by: userRes.user?.id,
            closed_at: new Date().toISOString(),
          },
          { onConflict: 'club_id,business_date' },
        )
        .select('*')
        .single();
      if (error) throw new Error(error.message);
      return {
        businessDate: data.business_date,
        openingCashPaise: Number(data.opening_cash_paise),
        cashSalesPaise: Number(data.cash_sales_paise),
        upiSalesPaise: Number(data.upi_sales_paise),
        expensesPaise: Number(data.expenses_paise),
        closingCashPaise: Number(data.closing_cash_paise),
        status: data.status,
      };
    }
    assertDemoAllowed('p7.closeCashRegister');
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
    assertDemoAllowed('p7.deductOrderInventoryFefo');
    return 0;
  },
};
