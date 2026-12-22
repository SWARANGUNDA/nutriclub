import { beforeEach, describe, expect, it } from 'vitest';
import { CLUB_A_ID } from '@/services/p0/syntheticStore';
import { resetP1Store } from '@/services/p1/p1SyntheticData';
import {
  calculateBreakEvenMembers,
  computeReorderRecommendations,
  p7Service,
  resetP7Store,
  simulateMonthlyPnL,
} from '@/services/p7/p7Service';

describe('P7 — Inventory & Financial Intelligence', () => {
  beforeEach(() => {
    resetP1Store();
    resetP7Store();
  });

  it('computes exact integer-paise break-even members and what-if P&L', () => {
    const be = calculateBreakEvenMembers({
      fixedMonthlyCostsPaise: 2500000, // ₹25,000
      monthlyMembershipPricePaise: 650000, // ₹6,500
      variableServingCostPerMemberPaise: 300000, // ₹3,000
    });
    expect(be.profitable).toBe(true);
    expect(be.contributionMarginPaise).toBe(350000);
    expect(be.breakEvenMembers).toBe(8);

    const pnl = simulateMonthlyPnL({
      activeMembers: 10,
      pricePerMemberPaise: 650000,
      costPerShakePaise: 8250,
      costPerAfreshPaise: 1160,
      servingsPerMemberMonth: 30,
      fixedCostsPaise: 2500000,
    });
    expect(pnl.revenuePaise).toBe(6500000);
    expect(pnl.netProfitPaise).toBe(6500000 - 10 * 30 * 9410 - 2500000);
  });

  it('orders FEFO batches earliest-expiry first and flags low stock for reorder', () => {
    const recs = computeReorderRecommendations(CLUB_A_ID, 1);
    expect(recs.length).toBeGreaterThanOrEqual(2);
    expect(recs[0]!.expiryDate <= recs[1]!.expiryDate).toBe(true);
    expect(recs[0]!.recommendedOrderQty).toBeGreaterThan(0);
  });

  it('records wastage, stock audits, purchase orders, and daily cash register close', async () => {
    const w = await p7Service.recordWastage(CLUB_A_ID, 'club_admin', 'batch-a-1', 1, 'Damaged seal');
    expect(w.quantity).toBe(1);
    const audit = await p7Service.recordStockAudit(CLUB_A_ID, 'club_admin', 'batch-a-1', 16, 'Physical count');
    expect(audit.discrepancy).toBe(-1);
    const po = await p7Service.createPurchaseOrder(CLUB_A_ID, 'club_admin', 'sup-1', 500000, '2026-12-30');
    expect(po.poNumber).toMatch(/^PO-/);
    const closed = await p7Service.closeCashRegister(CLUB_A_ID, 'club_admin', 250000);
    expect(closed.status).toBe('closed');
  });
});
