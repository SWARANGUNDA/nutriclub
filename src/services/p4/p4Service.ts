import { getSupabaseClient } from '@/lib/supabase';
import { CLUB_A_ID, CLUB_B_ID, getSyntheticDb } from '@/services/p0/syntheticStore';
import { getP1Store } from '@/services/p1/p1SyntheticData';
import { activePaymentGateway } from '@/services/p4/paymentGateway';
import type { AppRole, Club } from '@/types/domain';
import type {
  ClubUsageRecord,
  PlatformAnnouncement,
  PlatformAnalytics,
  SaasPayment,
  SaasPlan,
  SaasSubscription,
} from '@/types/p4';

export interface P4SyntheticStore {
  plans: SaasPlan[];
  subscriptions: SaasSubscription[];
  payments: SaasPayment[];
  usageRecords: ClubUsageRecord[];
  announcements: PlatformAnnouncement[];
}

function createInitialP4Store(): P4SyntheticStore {
  const plans: SaasPlan[] = [
    {
      id: 'saas-starter',
      code: 'starter',
      name: 'Starter (Provisional)',
      monthlyPricePaise: 49900, // ₹499/mo
      customerLimit: 30,
      storageLimitMb: 150,
      aiMonthlyLimit: 100,
      graceDays: 7,
      isProvisional: true,
      isActive: true,
      entitlements: {
        aiExplanations: false,
        coachManagement: false,
        communityTools: false,
        customBranding: false,
        businessAnalytics: false,
      },
    },
    {
      id: 'saas-pro',
      code: 'professional',
      name: 'Professional (Provisional)',
      monthlyPricePaise: 99900, // ₹999/mo
      customerLimit: 100,
      storageLimitMb: 400,
      aiMonthlyLimit: 500,
      graceDays: 7,
      isProvisional: true,
      isActive: true,
      entitlements: {
        aiExplanations: true,
        coachManagement: true,
        communityTools: true,
        customBranding: false,
        businessAnalytics: false,
      },
    },
    {
      id: 'saas-biz',
      code: 'business',
      name: 'Business (Provisional)',
      monthlyPricePaise: 199900, // ₹1,999/mo
      customerLimit: 500,
      storageLimitMb: 800,
      aiMonthlyLimit: 2000,
      graceDays: 14,
      isProvisional: true,
      isActive: true,
      entitlements: {
        aiExplanations: true,
        coachManagement: true,
        communityTools: true,
        customBranding: true,
        businessAnalytics: true,
      },
    },
  ];

  const subscriptions: SaasSubscription[] = [
    {
      id: 'sub-a',
      clubId: CLUB_A_ID,
      clubName: 'SVH Nutrition Centre — Hyderabad',
      planId: 'saas-biz',
      planName: 'Business (Provisional)',
      status: 'active',
      periodStart: '2026-12-01',
      periodEnd: '2026-12-31',
      graceUntil: '2027-01-14',
    },
    {
      id: 'sub-b',
      clubId: CLUB_B_ID,
      clubName: 'VitalGreen Wellness Club — Vijayawada',
      planId: 'saas-pro',
      planName: 'Professional (Provisional)',
      status: 'active',
      periodStart: '2026-12-01',
      periodEnd: '2026-12-31',
      graceUntil: '2027-01-07',
    },
  ];

  const payments: SaasPayment[] = [
    {
      id: 'spay-1',
      subscriptionId: 'sub-a',
      clubId: CLUB_A_ID,
      clubName: 'SVH Nutrition Centre — Hyderabad',
      planId: 'saas-biz',
      planName: 'Business (Provisional)',
      amountPaise: 199900,
      method: 'upi_manual',
      upiReference: 'UTR-SAAS-900112',
      verificationStatus: 'verified',
      paidAt: '2026-12-01T09:00:00.000Z',
    },
    {
      id: 'spay-2',
      subscriptionId: 'sub-b',
      clubId: CLUB_B_ID,
      clubName: 'VitalGreen Wellness Club — Vijayawada',
      planId: 'saas-pro',
      planName: 'Professional (Provisional)',
      amountPaise: 99900,
      method: 'upi_manual',
      upiReference: 'UTR-SAAS-900245',
      verificationStatus: 'pending',
      paidAt: '2026-12-10T11:30:00.000Z',
    },
  ];

  const usageRecords: ClubUsageRecord[] = [
    { clubId: CLUB_A_ID, customersCount: 2, storageUsedMb: 12.4, aiCallsMonth: 18 },
    { clubId: CLUB_B_ID, customersCount: 1, storageUsedMb: 4.2, aiCallsMonth: 3 },
  ];

  const announcements: PlatformAnnouncement[] = [
    {
      id: 'ann-1',
      title: 'Zero-Cost Free-Tier Quota Monitoring Active',
      body: 'Club admins receive soft warnings at 75% and 90% storage or customer plan limits.',
      publishedAt: '2026-12-10T08:00:00.000Z',
    },
  ];

  return { plans, subscriptions, payments, usageRecords, announcements };
}

let p4Store = createInitialP4Store();

export function getP4Store(): P4SyntheticStore {
  return p4Store;
}

export function resetP4Store(): void {
  p4Store = createInitialP4Store();
}

function assertSuperAdmin(role: Exclude<AppRole, 'public'>): void {
  if (role !== 'super_admin') {
    throw new Error('Access denied: Platform SaaS controls require Super Admin role.');
  }
}

export const p4Service = {
  async listPlans(): Promise<SaasPlan[]> {
    return [...getP4Store().plans];
  },

  async updatePlanConfig(
    role: Exclude<AppRole, 'public'>,
    planId: string,
    patch: { monthlyPricePaise: number; customerLimit: number; aiMonthlyLimit: number },
  ): Promise<SaasPlan> {
    assertSuperAdmin(role);
    const plan = getP4Store().plans.find((p) => p.id === planId);
    if (!plan) throw new Error('SaaS plan not found');
    plan.monthlyPricePaise = Math.max(0, Math.trunc(patch.monthlyPricePaise));
    plan.customerLimit = Math.max(1, Math.trunc(patch.customerLimit));
    plan.aiMonthlyLimit = Math.max(0, Math.trunc(patch.aiMonthlyLimit));
    return { ...plan };
  },

  async listAllClubs(role: Exclude<AppRole, 'public'>): Promise<Club[]> {
    assertSuperAdmin(role);
    return [...getSyntheticDb().clubs];
  },

  async setClubApprovalStatus(
    role: Exclude<AppRole, 'public'>,
    clubId: string,
    status: Club['status'],
  ): Promise<Club> {
    assertSuperAdmin(role);
    const club = getSyntheticDb().clubs.find((c) => c.id === clubId);
    if (!club) throw new Error('Club not found');
    club.status = status;

    const sub = getP4Store().subscriptions.find((s) => s.clubId === clubId);
    if (sub && status === 'suspended') {
      sub.status = 'suspended';
    } else if (sub && status === 'active' && sub.status === 'suspended') {
      sub.status = 'active';
    }

    getSyntheticDb().auditLogs.unshift({
      id: `al-${crypto.randomUUID().slice(0, 8)}`,
      clubId: null,
      actorUserId: 'u-super',
      actorName: 'Super Admin',
      action: `platform.club.${status}`,
      entityType: 'clubs',
      entityId: clubId,
      metadata: { status },
      createdAt: new Date().toISOString(),
    });
    return { ...club };
  },

  async listSubscriptions(role: Exclude<AppRole, 'public'>, clubIdFilter?: string): Promise<SaasSubscription[]> {
    if (role === 'super_admin') {
      return [...getP4Store().subscriptions];
    }
    if (role === 'club_admin' && clubIdFilter) {
      return getP4Store().subscriptions.filter((s) => s.clubId === clubIdFilter);
    }
    throw new Error('Access denied');
  },

  async changeSubscriptionPlan(
    clubId: string,
    role: Exclude<AppRole, 'public'>,
    newPlanId: string,
    upiReference?: string,
  ): Promise<SaasSubscription> {
    if (role !== 'club_admin' && role !== 'super_admin') throw new Error('Access denied');
    const store = getP4Store();
    const plan = store.plans.find((p) => p.id === newPlanId);
    if (!plan) throw new Error('Plan not found');

    let sub = store.subscriptions.find((s) => s.clubId === clubId);
    const club = getSyntheticDb().clubs.find((c) => c.id === clubId);
    if (!club) throw new Error('Club not found');

    if (!sub) {
      sub = {
        id: `sub-${crypto.randomUUID().slice(0, 8)}`,
        clubId,
        clubName: club.name,
        planId: plan.id,
        planName: plan.name,
        status: 'trial',
        periodStart: new Date().toISOString().slice(0, 10),
        periodEnd: new Date(Date.now() + 30 * 86400_000).toISOString().slice(0, 10),
        graceUntil: null,
      };
      store.subscriptions.push(sub);
    }

    if (upiReference) {
      const checkout = await activePaymentGateway.initiatePayment({
        clubId,
        planId: plan.id,
        amountPaise: plan.monthlyPricePaise,
        upiReference,
      });
      store.payments.unshift({
        id: `spay-${crypto.randomUUID().slice(0, 8)}`,
        subscriptionId: sub.id,
        clubId,
        clubName: club.name,
        planId: plan.id,
        planName: plan.name,
        amountPaise: plan.monthlyPricePaise,
        method: checkout.mode,
        upiReference: checkout.reference,
        verificationStatus: 'pending',
        paidAt: new Date().toISOString(),
      });
    }

    sub.planId = plan.id;
    sub.planName = plan.name;
    return { ...sub };
  },

  async expireSubscriptionSafely(role: Exclude<AppRole, 'public'>, clubId: string): Promise<SaasSubscription> {
    assertSuperAdmin(role);
    const sub = getP4Store().subscriptions.find((s) => s.clubId === clubId);
    if (!sub) throw new Error('Subscription not found');
    sub.status = 'expired';
    // Non-negotiable rule: Club & customer data remain preserved on subscription expiry!
    return { ...sub };
  },

  async listSaasPayments(role: Exclude<AppRole, 'public'>, clubIdFilter?: string): Promise<SaasPayment[]> {
    if (role === 'super_admin') return [...getP4Store().payments];
    if (role === 'club_admin' && clubIdFilter) {
      return getP4Store().payments.filter((p) => p.clubId === clubIdFilter);
    }
    throw new Error('Access denied');
  },

  async verifySaasPayment(
    role: Exclude<AppRole, 'public'>,
    paymentId: string,
    approve: boolean,
  ): Promise<SaasPayment> {
    assertSuperAdmin(role);
    const supabase = getSupabaseClient();
    if (supabase) {
      const { error } = await supabase.rpc('verify_saas_upi_payment', {
        p_payment_id: paymentId,
        p_approved: approve,
      });
      if (error) throw new Error(error.message);
    }
    const store = getP4Store();
    const payment = store.payments.find((p) => p.id === paymentId);
    if (!payment) throw new Error('Payment not found');
    payment.verificationStatus = approve ? 'verified' : 'rejected';

    if (approve) {
      const sub = store.subscriptions.find((s) => s.id === payment.subscriptionId);
      if (sub) {
        sub.status = 'active';
        sub.planId = payment.planId;
        sub.planName = payment.planName;
        sub.periodStart = new Date().toISOString().slice(0, 10);
        sub.periodEnd = new Date(Date.now() + 30 * 86400_000).toISOString().slice(0, 10);
      }
    }
    return { ...payment };
  },

  async checkClubQuotaStatus(clubId: string): Promise<{
    customersUsed: number;
    customerLimit: number;
    usagePct: number;
    warningLevel: 'ok' | 'warning_75' | 'critical_90' | 'exceeded';
  }> {
    const store = getP4Store();
    const sub = store.subscriptions.find((s) => s.clubId === clubId);
    const plan = store.plans.find((p) => p.id === sub?.planId) ?? store.plans[0]!;
    const customersUsed = getP1Store().customers.filter((c) => c.clubId === clubId).length;
    const usagePct = Math.round((customersUsed / plan.customerLimit) * 100);
    const warningLevel =
      customersUsed >= plan.customerLimit
        ? 'exceeded'
        : usagePct >= 90
          ? 'critical_90'
          : usagePct >= 75
            ? 'warning_75'
            : 'ok';
    return { customersUsed, customerLimit: plan.customerLimit, usagePct, warningLevel };
  },

  async getClubEntitlements(clubId: string): Promise<{
    planName: string;
    subscriptionStatus: SaasSubscription['status'];
    entitlements: SaasPlan['entitlements'];
  }> {
    const store = getP4Store();
    const sub = store.subscriptions.find((s) => s.clubId === clubId);
    const plan = store.plans.find((p) => p.id === sub?.planId) ?? store.plans[0]!;
    const activeOk = !sub || sub.status === 'active' || sub.status === 'trial' || sub.status === 'grace_period';
    return {
      planName: plan.name,
      subscriptionStatus: sub?.status ?? 'trial',
      entitlements: activeOk
        ? plan.entitlements
        : {
            aiExplanations: false,
            coachManagement: false,
            communityTools: false,
            customBranding: false,
            businessAnalytics: false,
          },
    };
  },

  async getPlatformAnalytics(role: Exclude<AppRole, 'public'>): Promise<PlatformAnalytics> {
    assertSuperAdmin(role);
    const db = getSyntheticDb();
    const store = getP4Store();

    const activeSubs = store.subscriptions.filter((s) => s.status === 'active');
    const mrrPaise = activeSubs.reduce((sum, s) => {
      const plan = store.plans.find((p) => p.id === s.planId);
      return sum + (plan?.monthlyPricePaise ?? 0);
    }, 0);

    const distMap = new Map<string, number>();
    for (const s of store.subscriptions) {
      distMap.set(s.planName, (distMap.get(s.planName) ?? 0) + 1);
    }

    return {
      totalClubs: db.clubs.length,
      activeClubs: db.clubs.filter((c) => c.status === 'active').length,
      mrrPaise,
      arrPaise: mrrPaise * 12,
      totalStorageMb: Number(store.usageRecords.reduce((s, u) => s + u.storageUsedMb, 0).toFixed(1)),
      totalAiCalls: store.usageRecords.reduce((s, u) => s + u.aiCallsMonth, 0),
      openSupportTickets: db.supportTickets.filter((t) => t.status === 'open').length,
      planDistribution: Array.from(distMap.entries()).map(([planName, count]) => ({ planName, count })),
    };
  },

  async listUsageRecords(role: Exclude<AppRole, 'public'>): Promise<ClubUsageRecord[]> {
    assertSuperAdmin(role);
    return [...getP4Store().usageRecords];
  },

  async listAnnouncements(): Promise<PlatformAnnouncement[]> {
    return [...getP4Store().announcements];
  },

  async publishAnnouncement(
    role: Exclude<AppRole, 'public'>,
    title: string,
    body: string,
  ): Promise<PlatformAnnouncement> {
    assertSuperAdmin(role);
    const ann: PlatformAnnouncement = {
      id: `ann-${crypto.randomUUID().slice(0, 8)}`,
      title,
      body,
      publishedAt: new Date().toISOString(),
    };
    getP4Store().announcements.unshift(ann);
    return ann;
  },
};
