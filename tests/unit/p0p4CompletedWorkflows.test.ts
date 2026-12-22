import { beforeEach, describe, expect, it } from 'vitest';
import { p0Service } from '@/services/p0/p0Service';
import { CLUB_A_ID, resetSyntheticDb } from '@/services/p0/syntheticStore';
import { p1Service } from '@/services/p1/p1Service';
import { resetP1Store } from '@/services/p1/p1SyntheticData';
import { p3Service, resetP3Store } from '@/services/p3/p3Service';
import { p4Service, resetP4Store } from '@/services/p4/p4Service';
import { listAiAssessments, persistAiAssessment } from '@/features/ai-wellness/providers/aiProvider';

describe('Completed P0-P4 UI Service Workflows', () => {
  beforeEach(() => {
    resetSyntheticDb();
    resetP1Store();
    resetP3Store();
    resetP4Store();
  });

  it('allows Club Admin to resolve member DPDP data requests with audit trail', async () => {
    const req = await p0Service.submitDataRequest(CLUB_A_ID, 'u-cust-a', {
      requestType: 'deletion',
      reason: 'Moving cities',
    });
    await expect(p0Service.resolveDataRequest(CLUB_A_ID, 'customer', req.id, 'completed')).rejects.toThrow(
      /Access denied/,
    );
    const resolved = await p0Service.resolveDataRequest(CLUB_A_ID, 'club_admin', req.id, 'completed');
    expect(resolved.status).toBe('completed');
  });

  it('voids attendance and restores membership servings atomically', async () => {
    const att = await p1Service.recordAttendance(
      CLUB_A_ID,
      'u-cust-a',
      'customer',
      'cust-a-1',
      'qr',
      1,
      1,
      '2026-12-12',
    );
    const afterCheckIn = (await p1Service.listMemberships(CLUB_A_ID, 'u-cust-a', 'customer', 'cust-a-1'))[0]!;
    const f1AfterCheckIn = afterCheckIn.f1Remaining;

    const voided = await p1Service.correctAttendance(
      CLUB_A_ID,
      'u-admin-a',
      'club_admin',
      att.id,
      'voided',
      'Accidental scan',
    );
    expect(voided.status).toBe('voided');

    const afterVoid = (await p1Service.listMemberships(CLUB_A_ID, 'u-cust-a', 'customer', 'cust-a-1'))[0]!;
    expect(afterVoid.f1Remaining).toBe(f1AfterCheckIn + 1);
  });

  it('supports coach permission toggles, follow-ups, product/batch creation', async () => {
    const toggled = await p1Service.toggleCoachPermission(CLUB_A_ID, 'club_admin', 'coach-a-1', 'canAddReports');
    expect(toggled.canAddReports).toBe(false);

    // Blocked when canAddReports is disabled
    await expect(
      p1Service.createBodyReport(CLUB_A_ID, 'u-coach-a', 'Priya', 'coach', {
        customerId: 'cust-a-1',
        reportType: 'weekly',
        deviceModel: 'Omron HBF-375',
        weightKg: 79,
        heightCm: 174,
        bodyFatPct: 25,
        visceralFat: 10,
        subcutaneousFatPct: 20,
        bmrKcal: 1700,
        metabolicAge: 34,
        skeletalMusclePct: 31,
      }),
    ).rejects.toThrow(/not authorised/);

    const fu = await p1Service.addCoachFollowUp(CLUB_A_ID, 'u-coach-a', 'coach', 'cust-a-1', '2026-12-20', 'Check hydration');
    expect(fu.completed).toBe(false);

    const prod = await p1Service.createProduct(CLUB_A_ID, 'club_admin', {
      sku: 'HL-TEST-01',
      category: 'Daily Nutrition Shakes',
      name: 'Formula 1 Mango (500 g)',
      description: 'Mango flavour shake mix',
      mrpRupees: 2445,
      ingredientsText: 'Soy protein isolate',
      usageInstructions: 'Prepare per label',
      allergensText: 'Soy',
    });
    const batch = await p1Service.createBatch(CLUB_A_ID, 'club_admin', {
      productId: prod.id,
      batchCode: 'B26-MNG',
      expiryDate: '2027-09-30',
      quantityOnHand: 12,
      lowStockThreshold: 4,
      unitCostRupees: 1650,
    });
    expect(batch.quantityOnHand).toBe(12);
    const toggledProd = await p1Service.toggleProductAvailability(CLUB_A_ID, 'club_admin', prod.id);
    expect(toggledProd.isAvailable).toBe(false);
  });

  it('enforces before-after photo consent on Result Stories and tracks challenge progress', async () => {
    await expect(
      p3Service.submitResultStory({
        clubId: CLUB_A_ID,
        clubName: 'SVH Nutrition Centre',
        userId: 'u-cust-a',
        authorDisplayName: 'Aarav',
        title: 'My journey',
        storyText: 'Consistent daily nutrition habits.',
        rating: 5,
        beforePhotoDataUrl: 'data:image/webp;base64,AAA',
      }),
    ).rejects.toThrow(/Before-and-After Photographs consent/);

    const progress = await p3Service.updateChallengeProgress(CLUB_A_ID, 'chal-a-1', 'u-cust-a', 100);
    expect(progress.completed).toBe(true);

    const offerOff = await p3Service.toggleOfferActive(CLUB_A_ID, 'club_admin', 'off-a-1');
    expect(offerOff.isActive).toBe(false);
    const chalOff = await p3Service.toggleChallengeActive(CLUB_A_ID, 'club_admin', 'chal-a-1');
    expect(chalOff.isActive).toBe(false);
  });

  it('gates entitlements cleanly by SaaS subscription tier & updates full plan config', async () => {
    await p4Service.changeSubscriptionPlan(CLUB_A_ID, 'club_admin', 'saas-starter');
    const starterEnt = await p4Service.getClubEntitlements(CLUB_A_ID);
    expect(starterEnt.entitlements.aiExplanations).toBe(false);
    expect(starterEnt.entitlements.coachManagement).toBe(false);

    const updated = await p4Service.updatePlanConfig('super_admin', 'saas-starter', {
      monthlyPricePaise: 59900,
      customerLimit: 40,
      storageLimitMb: 200,
      aiMonthlyLimit: 150,
      graceDays: 10,
      entitlements: { aiExplanations: true },
    });
    expect(updated.monthlyPricePaise).toBe(59900);
    expect(updated.storageLimitMb).toBe(200);
    expect(updated.graceDays).toBe(10);
    expect(updated.entitlements.aiExplanations).toBe(true);
  });

  it('blocks new customer creation when SaaS customer limit is reached', async () => {
    await p4Service.changeSubscriptionPlan(CLUB_A_ID, 'club_admin', 'saas-starter');
    await p4Service.updatePlanConfig('super_admin', 'saas-starter', {
      monthlyPricePaise: 49900,
      customerLimit: 2, // Club A already has 2 synthetic customers
      aiMonthlyLimit: 100,
    });
    await expect(
      p1Service.createCustomer(CLUB_A_ID, 'club_admin', {
        fullName: 'Overflow Member',
        email: 'overflow@demo.svh360.local',
        phone: '+91-9000009999',
        preferredLanguage: 'en',
        gender: 'female',
        birthYear: 1994,
        heightCm: 160,
        wellnessGoal: 'general_wellness',
        dietaryPreference: 'Vegetarian',
      }),
    ).rejects.toThrow(/Customer limit reached/);
  });

  it('supports membership adjustments, AI assessment persistence, and support ticket triage', async () => {
    const plan = await p1Service.toggleMembershipPlanActive(CLUB_A_ID, 'club_admin', 'plan-a-trial');
    expect(plan.isActive).toBe(false);

    const adjusted = await p1Service.adjustMembership(CLUB_A_ID, 'u-admin-a', 'club_admin', 'mem-a-1', {
      f1Delta: 2,
      afreshDelta: 2,
      daysDelta: 2,
      reason: 'Festival closure extension',
    });
    expect(adjusted.f1Remaining).toBe(23);

    await persistAiAssessment({
      clubId: CLUB_A_ID,
      customerId: 'cust-a-1',
      userId: 'u-cust-a',
      assessmentType: 'report_explanation',
      language: 'en',
      providerUsed: 'rule_based',
      explanationText: 'Deterministic test explanation.',
      safetyFlags: [],
    });
    const history = await listAiAssessments(CLUB_A_ID, 'cust-a-1');
    expect(history.length).toBeGreaterThan(0);

    const ticket = await p0Service.createSupportTicket(CLUB_A_ID, 'u-cust-a', {
      category: 'technical',
      priority: 'normal',
      subject: 'Test ticket triage',
      message: 'Need assistance checking in.',
    });
    const resolvedTicket = await p0Service.updateSupportTicketStatus('super_admin', ticket.id, 'resolved');
    expect(resolvedTicket.status).toBe('resolved');
  });
});
