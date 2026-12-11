import { describe, expect, it } from 'vitest';
import { CLUB_A_ID, CLUB_B_ID } from '@/services/p0/syntheticStore';
import { p1Service } from '@/services/p1/p1Service';
import { p4Service } from '@/services/p4/p4Service';

describe('P4 SaaS Monetisation, Entitlements, Manual UPI & Super Admin Boundaries', () => {
  it('computes real MRR & ARR in integer paise from active club subscriptions', async () => {
    const analytics = await p4Service.getPlatformAnalytics('super_admin');
    expect(analytics.totalClubs).toBe(2);
    expect(analytics.activeClubs).toBe(2);
    // Club A (₹1,999) + Club B (₹999) = ₹2,998 (299,800 paise)
    expect(analytics.mrrPaise).toBe(299800);
    expect(analytics.arrPaise).toBe(299800 * 12);
  });

  it('verifies manual UPI payments and updates subscription plan & status', async () => {
    await p4Service.changeSubscriptionPlan(CLUB_B_ID, 'club_admin', 'saas-biz', 'UTR-UPGRADE-7788');
    const payments = await p4Service.listSaasPayments('super_admin');
    const pending = payments.find((p) => p.upiReference === 'UTR-UPGRADE-7788');
    expect(pending?.verificationStatus).toBe('pending');

    await p4Service.verifySaasPayment('super_admin', pending!.id, true);
    const analytics = await p4Service.getPlatformAnalytics('super_admin');
    expect(analytics.mrrPaise).toBe(199900 * 2);
  });

  it('tracks quota thresholds and preserves club/customer records when a subscription expires', async () => {
    await p4Service.updatePlanConfig('super_admin', 'saas-biz', {
      monthlyPricePaise: 199900,
      customerLimit: 2,
      aiMonthlyLimit: 100,
    });

    const quota = await p4Service.checkClubQuotaStatus(CLUB_A_ID);
    expect(quota.warningLevel).toBe('exceeded');

    await p4Service.expireSubscriptionSafely('super_admin', CLUB_A_ID);
    const clubCustomers = await p1Service.listCustomers(CLUB_A_ID, 'u-admin-a', 'club_admin');
    expect(clubCustomers.length).toBeGreaterThan(0);
  });

  it('prevents non-super-admins from accessing platform analytics or approving clubs', async () => {
    await expect(p4Service.getPlatformAnalytics('club_admin')).rejects.toThrow(/Access denied/);
    await expect(p4Service.setClubApprovalStatus('customer', CLUB_A_ID, 'suspended')).rejects.toThrow(
      /Access denied/,
    );
  });
});
