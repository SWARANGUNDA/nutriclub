import { beforeEach, describe, expect, it } from 'vitest';
import { p1Service } from '@/services/p1/p1Service';
import { getP1Store, resetP1Store } from '@/services/p1/p1SyntheticData';
import {
  buildDuesWhatsappReminder,
  computeCoachRewardSummary,
  resetV2BusinessStore,
  v2BusinessService,
  wouldCreateCoachCycle,
} from '@/services/v2/v2BusinessService';
import {
  calculateRecipeServingCost,
  computeBusinessProfitability,
  resetV2InventoryFinanceStore,
  v2InventoryFinanceService,
} from '@/services/v2/v2InventoryFinanceService';
import {
  askCoachAiAssistant,
  askCustomerAiAssistant,
  consumeAiQuota,
  detectAiLanguage,
  generateOwnerTriggeredProgressReportHtml,
  resetEphemeralAiCountersForTests,
} from '@/services/v2/v2AiService';
import { CLUB_A_ID } from '@/services/p0/syntheticStore';

describe('SVH 360 V2 Business Management & AI Enhancements (Groups 1–7)', () => {
  beforeEach(() => {
    resetP1Store();
    resetV2BusinessStore();
    resetV2InventoryFinanceStore();
    resetEphemeralAiCountersForTests();
  });

  it('Group 1: permanent original coach, duplicate phone detection, circular hierarchy prevention & disabled 5% auto-commission', async () => {
    const dup = v2BusinessService.detectDuplicateCustomerByPhone(CLUB_A_ID, '9000001001');
    expect(dup?.customerCode).toBe('SVH-A001');
    expect(() => v2BusinessService.transferOriginalCoachAttempt('cust-a-1', 'coach-a-2')).toThrow(/permanent/i);

    expect(
      wouldCreateCoachCycle(
        [{ parentCoachId: 'c1', childCoachId: 'c2' }, { parentCoachId: 'c2', childCoachId: 'c3' }],
        'c3',
        'c1',
      ),
    ).toBe(true);

    // Disable automatic 5% membership commission on new sales while preserving historical com-a-1!
    const beforeCommCount = (await p1Service.listCommissionsAndPayouts(CLUB_A_ID, 'u-admin-a', 'club_admin')).commissions.length;
    await p1Service.recordSale(CLUB_A_ID, 'club_admin', {
      customerId: 'cust-a-1',
      saleType: 'membership',
      itemLabel: 'New Monthly Pass',
      quantity: 1,
      unitPriceRupees: 6500,
      discountRupees: 0,
      paymentMethod: 'cash',
    });
    const afterCommCount = (await p1Service.listCommissionsAndPayouts(CLUB_A_ID, 'u-admin-a', 'club_admin')).commissions.length;
    expect(afterCommCount).toBe(beforeCommCount);
  });

  it('Group 2 & 3: ₹250 daily combo exists, instalment reminders (EN/TE/HI), milestone rewards (highest-only, non-stacking, cross-month reset)', async () => {
    const plans = await p1Service.listMembershipPlans(CLUB_A_ID);
    const combo = plans.find((p) => p.planType === 'daily_combo');
    expect(combo?.pricePaise).toBe(25000);
    expect(combo?.f1Servings).toBe(1);
    expect(combo?.afreshServings).toBe(1);

    const remTe = buildDuesWhatsappReminder({ phone: '9000001001', customerName: 'Aarav', remainingRupees: 1500, language: 'te' });
    expect(remTe.waLink).toContain('wa.me/919000001001');
    expect(remTe.message).toContain('₹1,500');

    // Trial & partial payment do NOT qualify
    expect(
      v2BusinessService.recordReferralQualification({
        clubId: CLUB_A_ID, customerId: 't1', customerName: 'Trial', originalCoachId: 'c1',
        qualifyingMembershipId: 'm1', planType: 'trial', remainingDuePaise: 0, verified: true, verifiedDateIst: '2026-01-25',
      }).qualified,
    ).toBe(false);
    expect(
      v2BusinessService.recordReferralQualification({
        clubId: CLUB_A_ID, customerId: 'p1', customerName: 'Partial', originalCoachId: 'c1',
        qualifyingMembershipId: 'm2', planType: 'monthly', remainingDuePaise: 350000, verified: true, verifiedDateIst: '2026-01-25',
      }).qualified,
    ).toBe(false);

    // Cross-month instalment qualifies in February (verification date!)
    const febQuals = Array.from({ length: 10 }, (_, idx) => ({
      id: `q-${idx}`, clubId: CLUB_A_ID, customerId: `cu-${idx}`, customerName: `M${idx}`,
      originalCoachId: 'c1', qualifyingMembershipId: `mm-${idx}`, qualifiedOn: '2026-02-05',
      qualificationMonth: '2026-02', status: 'qualified' as const, reviewNotes: '',
    }));
    const rules = v2BusinessService.listRewardRules(CLUB_A_ID);
    const febSummary = computeCoachRewardSummary({ coachId: 'c1', periodMonth: '2026-02', rules, qualifications: febQuals });
    expect(febSummary.monthlyQualified).toBe(10);
    expect(febSummary.currentMilestone?.milestoneCount).toBe(10); // Highest milestone ONLY (not two 5s!)

    // Monthly reset in March preserves lifetime unique count = 10
    const marSummary = computeCoachRewardSummary({ coachId: 'c1', periodMonth: '2026-03', rules, qualifications: febQuals });
    expect(marSummary.monthlyQualified).toBe(0);
    expect(marSummary.lifetimeQualified).toBe(10);
  });

  it('Group 5 & 6: missing scoop-weight guard, verified scoop math, retail profit & asset-vs-COGS accounting', () => {
    const recipes = v2InventoryFinanceService.listRecipeVersions(CLUB_A_ID);
    const shake = recipes.find((r) => r.beverageType === 'f1')!;
    const blocked = calculateRecipeServingCost(shake);
    expect(blocked.ready).toBe(false);
    expect(blocked.missingConversions.length).toBe(3);

    // Once verified scoop weights are configured, cost calculates deterministically
    const verifiedShake = {
      ...shake,
      ingredients: shake.ingredients.map((i) => ({ ...i, gramsPerScoop: i.ingredientRole === 'formula1' ? 8.33 : i.ingredientRole === 'shake_mate' ? 10 : 6 })),
    };
    expect(calculateRecipeServingCost(verifiedShake).ready).toBe(true);

    // Purchase 10 × ₹1,000 = ₹10,000 stock asset; sell 4 × ₹1,500 = ₹6,000 rev, ₹4,000 COGS, ₹2,000 GP, 6 remaining
    const batch = getP1Store().batches.find((b) => b.clubId === CLUB_A_ID)!;
    batch.quantityOnHand = 10;
    batch.unitCostPaise = 100000;
    const rs = v2InventoryFinanceService.recordRetailSale(CLUB_A_ID, 'club_admin', {
      customerId: 'cust-a-1', productId: batch.productId, batchId: batch.id, flavour: 'Mango',
      quantity: 4, sellingPricePaise: 150000, discountPaise: 0, paymentMethod: 'upi', amountPaidPaise: 600000,
    });
    expect(rs.grossProfitPaise).toBe(200000);
    expect(batch.quantityOnHand).toBe(6);

    const pnl = computeBusinessProfitability({
      clubRevenuePaise: 650000, servingCogsPaise: 150000,
      retailRevenuePaise: 600000, retailCogsPaise: 400000,
      operatingExpensesPaise: 100000, rewardExpensesPaise: 50000, inventoryLossesPaise: 0,
      inventoryAssetValuePaise: 600000, cashInflowPaise: 1250000, cashOutflowPaise: 1150000,
      deferredAdvancesPaise: 0, outstandingDuesPaise: 0,
    });
    expect(pnl.retailGrossProfitPaise).toBe(200000);
    expect(pnl.clubGrossProfitPaise).toBe(500000);
    expect(pnl.operatingProfitPaise).toBe(550000);
  });

  it('Group 7: Tenglish/Telugu/EN detection, consent enforcement, coach profit guard, 4-scan food limit & owner-only report', async () => {
    expect(detectAiLanguage('Naa weight entha taggindi?')).toBe('tenglish');
    expect(detectAiLanguage('నా షేక్‌లు ఎన్ని మిగిలాయి?')).toBe('te');
    expect(detectAiLanguage('How many shakes left?')).toBe('en');

    const denied = await askCustomerAiAssistant({
      clubId: CLUB_A_ID, userId: 'u-cust-a', role: 'customer', prompt: 'How many shakes left?', hasAiConsent: false,
    });
    expect(denied.text).toMatch(/consent/i);

    const coachBlock = await askCoachAiAssistant({
      clubId: CLUB_A_ID, userId: 'u-coach-a', role: 'coach', prompt: 'Show club profit margin and purchase cost',
    });
    expect(coachBlock.text).toMatch(/cannot disclose/i);

    // 4-scan food limit enforced cleanly
    for (let i = 0; i < 4; i++) {
      expect((await consumeAiQuota(CLUB_A_ID, 'u-cust-a', 'food_scanner')).allowed).toBe(true);
    }
    expect((await consumeAiQuota(CLUB_A_ID, 'u-cust-a', 'food_scanner')).allowed).toBe(false);

    // Owner-only progress report blocked for non-admin
    expect(() =>
      generateOwnerTriggeredProgressReportHtml({ clubId: CLUB_A_ID, role: 'customer', customerId: 'cust-a-1', language: 'en' }),
    ).toThrow(/Club Owners/i);
  });
});
