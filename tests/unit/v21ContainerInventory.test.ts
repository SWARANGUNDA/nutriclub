import { beforeEach, describe, expect, it } from 'vitest';
import {
  answerOwnerInventoryQuery,
  buildV21PrintableReportHtml,
  computeMonthlyCompletionsHistory,
  forecastContainerReorder,
  resetV21Store,
  v21InventoryService,
} from '@/services/v21/v21InventoryService';
import { VERIFIED_PRODUCT_MASTER } from '@/services/v21/productMasterData';
import { p1Service } from '@/services/p1/p1Service';
import { resetP1Store } from '@/services/p1/p1SyntheticData';
import { p5Service } from '@/services/p5/p5Service';
import { resetP5Store } from '@/services/p5/p5SyntheticData';
import { CLUB_A_ID } from '@/services/p0/syntheticStore';

describe('SVH 360 V2.1 Container-Completion Inventory — ALL 14 Mandatory Business Tests', () => {
  beforeEach(() => {
    resetV21Store(true);
    resetP1Store();
    resetP5Store();
  });

  it('Product Master contains all 55 PDF-verified official SKUs stored strictly as text with source citations', () => {
    expect(VERIFIED_PRODUCT_MASTER).toHaveLength(55);
    const banana = VERIFIED_PRODUCT_MASTER.find((p) => p.sku === '082K');
    expect(banana?.flavour).toBe('Banana Caramel');
    expect(banana?.sourceDocument).toBe('product specification.pdf');
    expect(banana?.sourcePageNumber).toBe(25);
    expect(VERIFIED_PRODUCT_MASTER.find((p) => p.sku === '080K')?.flavour).toBe('Tulsi');
    expect(VERIFIED_PRODUCT_MASTER.find((p) => p.sku === '183K')?.productName).toBe('ShakeMate');
    const cleanser = VERIFIED_PRODUCT_MASTER.find((p) => p.sku === '275K');
    expect(cleanser?.sourceDocument).toBe('vritilife.pdf');
    expect(cleanser?.ingredientsText).toContain('Neem');
    expect(VERIFIED_PRODUCT_MASTER.find((p) => p.sku === '277K')?.category).toBe('Skin care');
    expect(VERIFIED_PRODUCT_MASTER.find((p) => p.sku === '0065')?.allergensText.toLowerCase()).toContain('fish');
    expect(VERIFIED_PRODUCT_MASTER.find((p) => p.sku === '186K')?.productName).toContain('Triphala');
  });

  it('TESTS 1–12: Purchase → Complete 3 → Attendance/Serving Independence → Retail Sale → Carry-Forward → Diff Price → Undo → Missing → Duplicate → Empty Stock → Reconciliation', async () => {
    // TEST 1 — PURCHASE: 10 Formula 1 Vanilla @ ₹1,200 = ₹12,000
    v21InventoryService.recordPurchaseInvoice(CLUB_A_ID, 'club_admin', 'u-admin-a', {
      supplierName: 'Distributor A',
      invoiceNumber: 'INV-T1',
      items: [{ sku: '1247', productName: 'Formula 1 Nutritional Shake Mix', category: 'Formula 1', flavour: 'Vanilla', packSize: '500', batchNumber: 'B1', expiryDate: '2027-08-01', quantity: 10, mrpPerUnitPaise: 244500, actualUnitCostPaise: 120000, discountPct: 0, additionalDiscountPaise: 0 }],
      amountPaidPaise: 1200000,
      paymentMethod: 'upi',
    });
    const s1 = v21InventoryService.getProfitSummary(CLUB_A_ID, 'club_admin', 0, 0, 0);
    expect(s1.totalPurchaseInvestmentPaise).toBe(1200000);
    expect(s1.remainingContainers).toBe(10);
    expect(s1.completedContainerCostPaise).toBe(0);

    // TEST 2 — CONTAINER COMPLETION: Complete 3 containers → remaining 7, cost ₹3,600, value ₹8,400
    const b1 = v21InventoryService.listBatches(CLUB_A_ID, 'club_admin')[0]!;
    v21InventoryService.markContainerCompleted(CLUB_A_ID, 'club_admin', 'u-admin-a', { batchId: b1.id, quantity: 3, idempotencyKey: 't2-c3' });
    const s2 = v21InventoryService.getProfitSummary(CLUB_A_ID, 'club_admin', 0, 0, 0);
    expect(s2.remainingContainers).toBe(7);
    expect(s2.completedContainerCostPaise).toBe(360000);
    expect(s2.remainingInventoryValuePaise).toBe(840000);

    // TEST 3 & 4 — CUSTOMER ATTENDANCE & SERVING: 20 check-ins + shake/Afresh serve DO NOT change physical inventory!
    const walletsBefore = await p5Service.listWallets(CLUB_A_ID, 'u-admin-a', 'club_admin');
    const aarav = walletsBefore.find((w) => w.membershipCode === 'MEM-AARAV01')!;
    const f1Before = aarav.f1Remaining;
    const ord = await p5Service.createServingOrder(CLUB_A_ID, 'u-admin-a', 'club_admin', {
      customerId: aarav.customerId, orderType: 'dine_in', sessionSlot: 'morning', f1Servings: 1, afreshServings: 1, shakeFlavour: 'Vanilla', afreshFlavour: 'Lemon', specialInstructions: '',
    }, 't4-serve-1');
    await p5Service.advanceOrderStatus(CLUB_A_ID, 'club_admin', ord.id, 'SERVED');
    const f1After = (await p5Service.listWallets(CLUB_A_ID, 'u-admin-a', 'club_admin')).find((w) => w.membershipCode === 'MEM-AARAV01')!.f1Remaining;
    expect(f1After).toBe(f1Before - 1);
    expect(v21InventoryService.listBatches(CLUB_A_ID, 'club_admin')[0]!.quantityRemaining).toBe(7); // UNCHANGED!

    // Check legacy p1 attendance also leaves physical v21 container stock unchanged
    await p1Service.recordAttendance(CLUB_A_ID, 'u-admin-a', 'club_admin', aarav.customerId, 'manual', 0, 0);
    expect(v21InventoryService.listBatches(CLUB_A_ID, 'club_admin')[0]!.quantityRemaining).toBe(7);

    // TEST 5 — RETAIL SALE: Sell 2 @ ₹1,800 → rev ₹3,600, cost ₹2,400, GP ₹1,200, rem 5, value ₹6,000
    v21InventoryService.recordMovement(CLUB_A_ID, 'club_admin', 'u-admin-a', {
      batchId: b1.id, movementType: 'RETAIL_SALE', quantity: 2, retailSellingUnitPaise: 180000, reason: 'Customer retail purchase',
    });
    const s5 = v21InventoryService.getProfitSummary(CLUB_A_ID, 'club_admin', 6500000, 1800000, 0);
    expect(s5.retailRevenuePaise).toBe(360000);
    expect(s5.retailProductCostPaise).toBe(240000);
    expect(s5.retailGrossProfitPaise).toBe(120000);
    expect(s5.remainingContainers).toBe(5);
    expect(s5.remainingInventoryValuePaise).toBe(600000);

    // TEST 12 — FINANCIAL RECONCILIATION: ₹12,000 = ₹3,600 + ₹2,400 + ₹6,000
    expect(s5.reconciliationBalanced).toBe(true);
    expect(s5.completedContainerCostPaise + s5.retailProductCostPaise + s5.remainingInventoryValuePaise).toBe(1200000);

    // TEST 6 — MONTHLY CARRY-FORWARD: 5 containers, ₹6,000 carried forward
    const cf = v21InventoryService.generateMonthlyCarryForward(CLUB_A_ID, 'club_admin');
    expect(cf.closingContainers).toBe(5);
    expect(cf.closingValuePaise).toBe(600000);

    // TEST 7 — DIFFERENT PURCHASE PRICE: 5 more @ ₹1,400 → total 10, value ₹13,000 (both costs preserved!)
    v21InventoryService.recordPurchaseInvoice(CLUB_A_ID, 'club_admin', 'u-admin-a', {
      supplierName: 'Distributor B',
      invoiceNumber: 'INV-T7',
      items: [{ sku: '1247', productName: 'Formula 1 Nutritional Shake Mix', category: 'Formula 1', flavour: 'Vanilla', packSize: '500', batchNumber: 'B2', expiryDate: '2027-10-01', quantity: 5, mrpPerUnitPaise: 244500, actualUnitCostPaise: 140000, discountPct: 0, additionalDiscountPaise: 0 }],
      amountPaidPaise: 700000,
      paymentMethod: 'upi',
    });
    const s7 = v21InventoryService.getProfitSummary(CLUB_A_ID, 'club_admin', 0, 0, 0);
    expect(s7.remainingContainers).toBe(10);
    expect(s7.remainingInventoryValuePaise).toBe(1300000);

    // TEST 8 — COMPLETION REVERSAL / UNDO
    const accidental = v21InventoryService.markContainerCompleted(CLUB_A_ID, 'club_admin', 'u-admin-a', { batchId: b1.id, quantity: 1, idempotencyKey: 't8-undo' });
    expect(v21InventoryService.getProfitSummary(CLUB_A_ID, 'club_admin', 0, 0, 0).remainingContainers).toBe(9);
    v21InventoryService.reverseMovement(CLUB_A_ID, 'club_admin', 'u-admin-a', accidental.id, 'Accidental click');
    expect(v21InventoryService.getProfitSummary(CLUB_A_ID, 'club_admin', 0, 0, 0).remainingContainers).toBe(10);

    // TEST 9 — MISSING PRODUCT: reduces stock, logs inventory loss, zero retail revenue
    v21InventoryService.recordMovement(CLUB_A_ID, 'club_admin', 'u-admin-a', {
      batchId: b1.id, movementType: 'MISSING', quantity: 1, reason: 'Container misplaced',
    });
    const s9 = v21InventoryService.getProfitSummary(CLUB_A_ID, 'club_admin', 0, 0, 0);
    expect(s9.missingLossPaise).toBe(120000);
    expect(s9.retailRevenuePaise).toBe(360000); // unchanged!

    // TEST 10 & 13 — DUPLICATE / REPEATED OFFLINE SYNC IDEMPOTENCY
    const m1 = v21InventoryService.markContainerCompleted(CLUB_A_ID, 'club_admin', 'u-admin-a', { batchId: b1.id, quantity: 1, idempotencyKey: 'offline-sync-dup-1' });
    const m2 = v21InventoryService.markContainerCompleted(CLUB_A_ID, 'club_admin', 'u-admin-a', { batchId: b1.id, quantity: 1, idempotencyKey: 'offline-sync-dup-1' });
    expect(m2.id).toBe(m1.id);
    expect(v21InventoryService.getProfitSummary(CLUB_A_ID, 'club_admin', 0, 0, 0).remainingContainers).toBe(8);

    // TEST 11 — EMPTY STOCK BLOCK
    expect(() => v21InventoryService.markContainerCompleted(CLUB_A_ID, 'club_admin', 'u-admin-a', { sku: '183K', quantity: 1 })).toThrow(/No stock remaining/i);
  });

  it('TEST 14 & Forecasting/BI: role permissions, Telugu/Tenglish answers & completion-frequency forecast', () => {
    expect(() => v21InventoryService.listBatches(CLUB_A_ID, 'customer')).toThrow(/Confidential access denied/i);
    expect(() => v21InventoryService.getProfitSummary(CLUB_A_ID, 'coach')).toThrow(/Confidential access denied/i);

    const fc = forecastContainerReorder({ monthlyCompletionsHistory: [12, 15, 18], currentRemaining: 5 });
    expect(fc.avgMonthlyConsumption).toBe(15);
    expect(fc.estimatedOrderQty).toBe(10);

    const summary = v21InventoryService.getProfitSummary(CLUB_A_ID, 'club_admin', 6500000, 1800000, 0);
    expect(answerOwnerInventoryQuery({ query: 'ఈ నెలలో ఎంత పెట్టుబడి పెట్టాను?', summary, batches: [], movements: [], customerDuesPaise: 0 })).toContain('పెట్టుబడి');
    expect(answerOwnerInventoryQuery({ query: 'Ee month profit entha vachindi?', summary, batches: [], movements: [], customerDuesPaise: 0 })).toContain('Estimated Operating Profit');

    // Verify seeded demo store reconciles cleanly out of the box (₹22,700 = ₹8,800 + ₹13,900)
    resetV21Store(false);
    const seededSummary = v21InventoryService.getProfitSummary(CLUB_A_ID, 'club_admin', 0, 0, 0);
    expect(seededSummary.totalPurchaseInvestmentPaise).toBe(2270000);
    expect(seededSummary.completedContainerCostPaise).toBe(880000);
    expect(seededSummary.remainingInventoryValuePaise).toBe(1390000);
    expect(seededSummary.reconciliationBalanced).toBe(true);
    const seededMovs = v21InventoryService.listMovements(CLUB_A_ID, 'club_admin');
    expect(computeMonthlyCompletionsHistory(seededMovs)).toEqual([11]);
    const pdfHtml = buildV21PrintableReportHtml({ reportTitle: 'Monthly Estimated P&L', summary: seededSummary, movements: seededMovs, language: 'te' });
    expect(pdfHtml).toContain('SVH Nutrition Centre');
    expect(pdfHtml).toContain('కంటైనర్ పూర్తి ఆధారంగా');
  });
});
