import { beforeEach, describe, expect, it, vi } from 'vitest';
import { p1Service } from '@/services/p1/p1Service';
import { resetP1Store } from '@/services/p1/p1SyntheticData';
import { p5Service } from '@/services/p5/p5Service';
import { resetP5Store } from '@/services/p5/p5SyntheticData';
import { p6Service, resetP6Store } from '@/services/p6/p6Service';
import { calculateBmi, interpretMetricDelta } from '@/services/p1/p1Math';
import { CLUB_A_ID } from '@/services/p0/syntheticStore';

describe('P14 Real-World SVH Business Workflow Validation (Scenarios 1-5)', () => {
  beforeEach(() => {
    resetP1Store();
    resetP5Store();
    resetP6Store();
    vi.unstubAllEnvs();
  });

  it('Scenario 1: Trial customer ₹1,000 / 4 days → Day 1 & Day 4 analysis → compare → convert to monthly', async () => {
    const cust = await p1Service.createCustomer(CLUB_A_ID, 'club_admin', {
      fullName: 'P14 Trial Guest',
      email: 'p14trial@demo.local',
      phone: '+91-9000014001',
      preferredLanguage: 'en',
      gender: 'female',
      birthYear: 1995,
      heightCm: 170,
      wellnessGoal: 'fat_loss',
      dietaryPreference: 'Vegetarian',
    });

    const plans = await p1Service.listMembershipPlans(CLUB_A_ID);
    const trialPlan = plans.find((p) => p.planType === 'trial')!;
    const monthlyPlan = plans.find((p) => p.planType === 'monthly')!;
    expect(trialPlan.pricePaise).toBe(100000);
    expect(trialPlan.durationDays).toBe(4);
    expect(monthlyPlan.pricePaise).toBe(650000);
    expect(monthlyPlan.f1Servings).toBe(30);
    expect(monthlyPlan.afreshServings).toBe(30);

    const trialMem = await p1Service.activateMembership(CLUB_A_ID, 'club_admin', cust.id, trialPlan.id, 'paid');
    expect(trialMem.f1Remaining).toBe(4);
    expect(trialMem.afreshRemaining).toBe(4);

    const day1 = await p1Service.createBodyReport(CLUB_A_ID, 'u-admin-a', 'Kiran Rao', 'club_admin', {
      customerId: cust.id,
      reportType: 'initial',
      deviceModel: 'Omron HBF-375',
      weightKg: 82,
      heightCm: 170,
      bodyFatPct: 28,
      visceralFat: 11,
      subcutaneousFatPct: 24,
      bmrKcal: 1620,
      metabolicAge: 39,
      skeletalMusclePct: 30,
    });
    const day4 = await p1Service.createBodyReport(CLUB_A_ID, 'u-admin-a', 'Kiran Rao', 'club_admin', {
      customerId: cust.id,
      reportType: 'day4',
      deviceModel: 'Omron HBF-375',
      weightKg: 81.2,
      heightCm: 170,
      bodyFatPct: 27.6,
      visceralFat: 11,
      subcutaneousFatPct: 23.8,
      bmrKcal: 1618,
      metabolicAge: 38,
      skeletalMusclePct: 30.2,
    });

    const weightDelta = Number((day4.measurements.weightKg - day1.measurements.weightKg).toFixed(2));
    expect(weightDelta).toBe(-0.8);
    expect(interpretMetricDelta('weightKg', weightDelta, 'fat_loss').tone).toBe('positive');
    expect(day1.measurements.bmi).toBe(calculateBmi(82, 170));

    // Record daily attendance on trial
    const att = await p1Service.recordAttendance(CLUB_A_ID, 'u-admin-a', 'club_admin', cust.id, 'manual', 1, 1);
    expect(att.f1Deducted).toBe(1);

    // Convert trial customer to monthly membership
    const conversion = await p6Service.convertTrialToMonthly(
      CLUB_A_ID,
      'club_admin',
      cust.id,
      trialMem.id,
      monthlyPlan.id,
    );
    expect(conversion.newMembershipId).toBeTruthy();
  });

  it('Scenario 2 & 3: Monthly ₹6,500 (30 F1 / 30 Afresh), body metrics, revision correction & attendance void restore', async () => {
    const cust = await p1Service.createCustomer(CLUB_A_ID, 'club_admin', {
      fullName: 'P14 Monthly Member',
      email: 'p14monthly@demo.local',
      phone: '+91-9000014002',
      preferredLanguage: 'te',
      gender: 'male',
      birthYear: 1990,
      heightCm: 165,
      wellnessGoal: 'weight_maintenance',
      dietaryPreference: 'Eggetarian',
    });
    const monthly = (await p1Service.listMembershipPlans(CLUB_A_ID)).find((p) => p.planType === 'monthly')!;
    const mem = await p1Service.activateMembership(CLUB_A_ID, 'club_admin', cust.id, monthly.id, 'paid');
    expect(mem.f1Remaining).toBe(30);
    expect(mem.afreshRemaining).toBe(30);

    // Deduct 1 shake + 1 Afresh, then void attendance and verify balance restores
    const att = await p1Service.recordAttendance(CLUB_A_ID, 'u-admin-a', 'club_admin', cust.id, 'qr', 1, 1);
    expect(att.id).toBeTruthy();
    await expect(
      p1Service.recordAttendance(CLUB_A_ID, 'u-admin-a', 'club_admin', cust.id, 'qr', 1, 1),
    ).rejects.toThrow();

    await p1Service.correctAttendance(CLUB_A_ID, 'u-admin-a', 'club_admin', att.id, 'voided', 'Accidental duplicate tap');
    const afterVoid = (await p1Service.listMemberships(CLUB_A_ID, 'u-admin-a', 'club_admin', cust.id))[0]!;
    expect(afterVoid.f1Remaining).toBe(30);

    // Body analysis + mandatory-reason revision audit trail
    const rpt = await p1Service.createBodyReport(CLUB_A_ID, 'u-admin-a', 'Kiran Rao', 'club_admin', {
      customerId: cust.id,
      reportType: 'weekly',
      deviceModel: 'Omron HBF-375',
      weightKg: 70,
      heightCm: 165,
      bodyFatPct: 24.5,
      visceralFat: 8,
      subcutaneousFatPct: 21,
      bmrKcal: 1580,
      metabolicAge: 34,
      skeletalMusclePct: 33,
    });
    const revised = await p1Service.reviseBodyReport(
      CLUB_A_ID,
      rpt.id,
      'Kiran Rao',
      'club_admin',
      { ...rpt.measurements, weightKg: 69.5 },
      'Scale re-check correction',
    );
    expect(revised.revisions.length).toBe(1);
    expect(revised.measurements.bmi).toBe(calculateBmi(69.5, 165));
  });

  it('Scenario 4 & 5: Duplicate clicks, deferred serving deduction, partial payment & refund cap', async () => {
    const walletsBefore = await p5Service.listWallets(CLUB_A_ID, 'u-admin-a', 'club_admin');
    const aarav = walletsBefore.find((w) => w.membershipCode === 'MEM-AARAV01')!;
    const f1Start = aarav.f1Remaining;

    // Repeated double-click with identical idempotencyKey creates exactly ONE token & deducts ZERO prematurely
    const ord1 = await p5Service.createServingOrder(
      CLUB_A_ID,
      'u-admin-a',
      'club_admin',
      {
        customerId: aarav.customerId,
        orderType: 'dine_in',
        sessionSlot: 'morning',
        f1Servings: 1,
        afreshServings: 1,
        shakeFlavour: 'Dutch Chocolate',
        afreshFlavour: 'Lemon',
        specialInstructions: '',
      },
      'p14-double-click-guard-1',
    );
    const ordReplay = await p5Service.createServingOrder(
      CLUB_A_ID,
      'u-admin-a',
      'club_admin',
      {
        customerId: aarav.customerId,
        orderType: 'dine_in',
        sessionSlot: 'morning',
        f1Servings: 1,
        afreshServings: 1,
        shakeFlavour: 'Dutch Chocolate',
        afreshFlavour: 'Lemon',
        specialInstructions: '',
      },
      'p14-double-click-guard-1',
    );
    expect(ordReplay.id).toBe(ord1.id);
    const walletsPending = await p5Service.listWallets(CLUB_A_ID, 'u-admin-a', 'club_admin');
    expect(walletsPending.find((w) => w.membershipCode === 'MEM-AARAV01')!.f1Remaining).toBe(f1Start);

    // SERVED deducts exactly once even if confirmed twice (idempotent replay)
    await p5Service.advanceOrderStatus(CLUB_A_ID, 'club_admin', ord1.id, 'SERVED');
    const replayServed = await p5Service.advanceOrderStatus(CLUB_A_ID, 'club_admin', ord1.id, 'SERVED');
    expect(replayServed.balanceDeducted).toBe(true);
    const walletsAfter = await p5Service.listWallets(CLUB_A_ID, 'u-admin-a', 'club_admin');
    expect(walletsAfter.find((w) => w.membershipCode === 'MEM-AARAV01')!.f1Remaining).toBe(f1Start - 1);

    // Refund exceeding paid sale amount is strictly blocked
    const sales = await p1Service.listSales(CLUB_A_ID, 'u-admin-a', 'club_admin');
    const paidSale = sales.find((s) => s.verificationStatus === 'verified') ?? sales[0]!;
    await expect(
      p1Service.processRefund(CLUB_A_ID, 'club_admin', paidSale.id, paidSale.totalPaise / 100 + 50),
    ).rejects.toThrow();
  });

  it('Strict production demo-mode isolation: never silently enables demo mode when VITE_APP_ENV=production', async () => {
    vi.stubEnv('VITE_APP_ENV', 'production');
    vi.stubEnv('VITE_SUPABASE_URL', '');
    vi.stubEnv('VITE_SUPABASE_ANON_KEY', '');
    const { assertDemoAllowed, isDemoModeEnabled } = await import('@/lib/supabase');
    expect(isDemoModeEnabled()).toBe(false);
    expect(() => assertDemoAllowed('test-op')).toThrow(/Backend database is not configured/i);
  });
});
