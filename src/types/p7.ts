export interface ProductRecipe {
  id: string;
  clubId: string;
  beverageType: 'f1' | 'afresh';
  recipeName: string;
  servingsPerUnit: number;
  unitCostPaise: number;
  costPerServingPaise: number;
  isActive: boolean;
}

export interface SupplierRecord {
  id: string;
  clubId: string;
  name: string;
  contactPhone: string;
  email: string;
  leadTimeDays: number;
}

export interface PurchaseOrderRecord {
  id: string;
  clubId: string;
  supplierId: string;
  supplierName: string;
  poNumber: string;
  status: 'draft' | 'ordered' | 'received' | 'cancelled';
  totalPaise: number;
  expectedOn: string;
}

export interface WastageLog {
  id: string;
  clubId: string;
  productId: string;
  productName: string;
  quantity: number;
  reason: string;
  costPaise: number;
  loggedAt: string;
}

export interface StockAuditRecord {
  id: string;
  clubId: string;
  batchId: string;
  batchCode: string;
  systemQty: number;
  physicalQty: number;
  discrepancy: number;
  notes: string;
  auditedAt: string;
}

export interface DailyCashRegister {
  businessDate: string;
  openingCashPaise: number;
  cashSalesPaise: number;
  upiSalesPaise: number;
  expensesPaise: number;
  closingCashPaise: number | null;
  status: 'open' | 'closed';
}

export interface ReorderRecommendation {
  batchId: string;
  productId: string;
  productName: string;
  batchCode: string;
  quantityOnHand: number;
  lowStockThreshold: number;
  daysUntilStockout: number;
  recommendedOrderQty: number;
  expiryDate: string;
}
