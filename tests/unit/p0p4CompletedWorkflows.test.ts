import { describe, expect, it } from 'vitest';
import { p0Service } from '@/services/p0/p0Service';
import { CLUB_A_ID } from '@/services/p0/syntheticStore';
import { p1Service } from '@/services/p1/p1Service';
import { p3Service } from '@/services/p3/p3Service';
import { p4Service } from '@/services/p4/p4Service';

describe('Completed P0-P4 UI Service Workflows', () => {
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
  });

  it('gates entitlements cleanly by SaaS subscription tier & expiry', async () => {
    await p4Service.changeSubscriptionPlan(CLUB_A_ID, 'club_admin', 'saas-starter');
    const starterEnt = await p4Service.getClubEntitlements(CLUB_A_ID);
    expect(starterEnt.entitlements.aiExplanations).toBe(false);
    expect(starterEnt.entitlements.coachManagement).toBe(false);
  });
});
