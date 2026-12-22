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
      monthlyPricePaise: 49900,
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
      monthlyPricePaise: 99900,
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
      monthlyPricePaise: 199900,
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

function mapPlanRow(p: Record<string, unknown>): SaasPlan {
  const entRaw = p.plan_entitlements as unknown;
  const ent = Array.isArray(entRaw) ? entRaw[0] : (entRaw as Record<string, unknown> | null);
  return {
    id: p.id as string,
    code: p.code as string,
    name: p.name as string,
    monthlyPricePaise: Number(p.monthly_price_paise),
    customerLimit: Number(p.customer_limit),
    storageLimitMb: Number(p.storage_limit_mb),
    aiMonthlyLimit: Number(p.ai_monthly_limit),
    graceDays: Number(p.grace_days),
    isProvisional: Boolean(p.is_provisional),
    isActive: Boolean(p.is_active),
    entitlements: {
      aiExplanations: Boolean(ent?.ai_explanations_enabled),
      coachManagement: Boolean(ent?.coach_management_enabled),
      communityTools: Boolean(ent?.community_tools_enabled),
      customBranding: Boolean(ent?.custom_branding_enabled),
      businessAnalytics: Boolean(ent?.business_analytics_enabled),
    },
  };
}

export interface SaasPlanPatch {
  monthlyPricePaise: number;
  customerLimit: number;
  storageLimitMb?: number;
  aiMonthlyLimit: number;
  graceDays?: number;
  entitlements?: Partial<SaasPlan['entitlements']>;
}

export const p4Service = {
  async listPlans(): Promise<SaasPlan[]> {
    const supabase = getSupabaseClient();
    if (supabase) {
      const { data, error } = await supabase
        .from('saas_plans')
        .select('*, plan_entitlements(*)')
        .order('monthly_price_paise', { ascending: true });
      if (error) throw new Error(error.message);
      return (data ?? []).map((p) => mapPlanRow(p as Record<string, unknown>));
    }
    return [...getP4Store().plans];
  },

  async updatePlanConfig(
    role: Exclude<AppRole, 'public'>,
    planId: string,
    patch: SaasPlanPatch,
  ): Promise<SaasPlan> {
    assertSuperAdmin(role);
    const supabase = getSupabaseClient();
    if (supabase) {
      const planUpdate: Record<string, unknown> = {
        monthly_price_paise: Math.max(0, Math.trunc(patch.monthlyPricePaise)),
        customer_limit: Math.max(1, Math.trunc(patch.customerLimit)),
        ai_monthly_limit: Math.max(0, Math.trunc(patch.aiMonthlyLimit)),
      };
      if (patch.storageLimitMb !== undefined) planUpdate.storage_limit_mb = Math.max(10, Math.trunc(patch.storageLimitMb));
      if (patch.graceDays !== undefined) planUpdate.grace_days = Math.max(0, Math.trunc(patch.graceDays));

      const { error } = await supabase.from('saas_plans').update(planUpdate).eq('id', planId);
      if (error) throw new Error(error.message);

      if (patch.entitlements) {
        const entPatch: Record<string, unknown> = {};
        if (patch.entitlements.aiExplanations !== undefined) entPatch.ai_explanations_enabled = patch.entitlements.aiExplanations;
        if (patch.entitlements.coachManagement !== undefined) entPatch.coach_management_enabled = patch.entitlements.coachManagement;
        if (patch.entitlements.communityTools !== undefined) entPatch.community_tools_enabled = patch.entitlements.communityTools;
        if (patch.entitlements.customBranding !== undefined) entPatch.custom_branding_enabled = patch.entitlements.customBranding;
        if (patch.entitlements.businessAnalytics !== undefined) entPatch.business_analytics_enabled = patch.entitlements.businessAnalytics;
        if (Object.keys(entPatch).length > 0) {
          const { error: eErr } = await supabase.from('plan_entitlements').update(entPatch).eq('plan_id', planId);
          if (eErr) throw new Error(eErr.message);
        }
      }

      const { data: refreshed, error: rErr } = await supabase
        .from('saas_plans')
        .select('*, plan_entitlements(*)')
        .eq('id', planId)
        .single();
      if (rErr || !refreshed) throw new Error(rErr?.message ?? 'Failed to reload plan');
      return mapPlanRow(refreshed as Record<string, unknown>);
    }

    const plan = getP4Store().plans.find((p) => p.id === planId);
    if (!plan) throw new Error('SaaS plan not found');
    plan.monthlyPricePaise = Math.max(0, Math.trunc(patch.monthlyPricePaise));
    plan.customerLimit = Math.max(1, Math.trunc(patch.customerLimit));
    plan.aiMonthlyLimit = Math.max(0, Math.trunc(patch.aiMonthlyLimit));
    if (patch.storageLimitMb !== undefined) plan.storageLimitMb = Math.max(10, Math.trunc(patch.storageLimitMb));
    if (patch.graceDays !== undefined) plan.graceDays = Math.max(0, Math.trunc(patch.graceDays));
    if (patch.entitlements) {
      plan.entitlements = { ...plan.entitlements, ...patch.entitlements };
    }
    return { ...plan, entitlements: { ...plan.entitlements } };
  },

  async listAllClubs(role: Exclude<AppRole, 'public'>): Promise<Club[]> {
    assertSuperAdmin(role);
    const supabase = getSupabaseClient();
    if (supabase) {
      const { data, error } = await supabase
        .from('clubs')
        .select('id, slug, name, status, city, state, contact_email, contact_phone, branding_json')
        .order('created_at', { ascending: false });
      if (error) throw new Error(error.message);
      return (data ?? []).map((c) => ({
        id: c.id as string,
        slug: c.slug as string,
        name: c.name as string,
        status: c.status as Club['status'],
        city: (c.city as string) ?? '',
        state: (c.state as string) ?? '',
        contactEmail: (c.contact_email as string) ?? '',
        contactPhone: (c.contact_phone as string) ?? '',
        tagline: ((c.branding_json as Record<string, string> | null)?.tagline as string) ?? '',
        onlineProductSalesEnabled: false,
      }));
    }
    return [...getSyntheticDb().clubs];
  },

  async setClubApprovalStatus(
    role: Exclude<AppRole, 'public'>,
    clubId: string,
    status: Club['status'],
  ): Promise<Club> {
    assertSuperAdmin(role);
    const supabase = getSupabaseClient();
    if (supabase) {
      const { data, error } = await supabase
        .from('clubs')
        .update({ status })
        .eq('id', clubId)
        .select('id, slug, name, status, city, state, contact_email, contact_phone, branding_json')
        .single();
      if (error || !data) throw new Error(error?.message ?? 'Failed to update club status');
      if (status === 'suspended') {
        await supabase.from('saas_subscriptions').update({ status: 'suspended' }).eq('club_id', clubId);
      } else if (status === 'active') {
        await supabase
          .from('saas_subscriptions')
          .update({ status: 'active' })
          .eq('club_id', clubId)
          .eq('status', 'suspended');
      }
      return {
        id: data.id as string,
        slug: data.slug as string,
        name: data.name as string,
        status: data.status as Club['status'],
        city: (data.city as string) ?? '',
        state: (data.state as string) ?? '',
        contactEmail: (data.contact_email as string) ?? '',
        contactPhone: (data.contact_phone as string) ?? '',
        tagline: ((data.branding_json as Record<string, string> | null)?.tagline as string) ?? '',
        onlineProductSalesEnabled: false,
      };
    }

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
    const supabase = getSupabaseClient();
    if (supabase) {
      let query = supabase.from('saas_subscriptions').select('*, clubs(name), saas_plans(name)');
      if (role === 'club_admin' && clubIdFilter) {
        query = query.eq('club_id', clubIdFilter);
      } else if (role !== 'super_admin') {
        throw new Error('Access denied');
      }
      const { data, error } = await query;
      if (error) throw new Error(error.message);
      return (data ?? []).map((s) => {
        const club = s.clubs as unknown as { name?: string } | null;
        const plan = s.saas_plans as unknown as { name?: string } | null;
        return {
          id: s.id as string,
          clubId: s.club_id as string,
          clubName: club?.name ?? 'Club',
          planId: s.plan_id as string,
          planName: plan?.name ?? 'Plan',
          status: s.status as SaasSubscription['status'],
          periodStart: s.period_start as string,
          periodEnd: s.period_end as string,
          graceUntil: (s.grace_until as string) ?? null,
        };
      });
    }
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
    const supabase = getSupabaseClient();
    if (supabase) {
      const [{ data: plan }, { data: existingSub }] = await Promise.all([
        supabase.from('saas_plans').select('*').eq('id', newPlanId).single(),
        supabase.from('saas_subscriptions').select('*, clubs(name)').eq('club_id', clubId).maybeSingle(),
      ]);
      if (!plan) throw new Error('Plan not found');

      let subId = existingSub?.id as string | undefined;
      if (!subId) {
        if (role !== 'super_admin') throw new Error('No subscription record exists for this club.');
        const { data: created, error: cErr } = await supabase
          .from('saas_subscriptions')
          .insert({
            club_id: clubId,
            plan_id: newPlanId,
            status: 'trial',
            period_start: new Date().toISOString().slice(0, 10),
            period_end: new Date(Date.now() + 30 * 86400_000).toISOString().slice(0, 10),
          })
          .select('id')
          .single();
        if (cErr || !created) throw new Error(cErr?.message ?? 'Failed to initialize subscription');
        subId = created.id as string;
      }

      if (upiReference && role === 'club_admin') {
        const checkout = await activePaymentGateway.initiatePayment({
          clubId,
          planId: newPlanId,
          amountPaise: Number(plan.monthly_price_paise),
          upiReference,
        });
        const { error: pErr } = await supabase.from('saas_payments').insert({
          subscription_id: subId,
          club_id: clubId,
          plan_id: newPlanId,
          amount_paise: Number(plan.monthly_price_paise),
          method: checkout.mode,
          upi_reference: checkout.reference,
          verification_status: 'pending',
        });
        if (pErr) throw new Error(pErr.message);
      } else if (role === 'super_admin') {
        await supabase.from('saas_subscriptions').update({ plan_id: newPlanId }).eq('id', subId);
      }

      const club = existingSub?.clubs as unknown as { name?: string } | null;
      return {
        id: subId,
        clubId,
        clubName: club?.name ?? 'Club',
        planId: newPlanId,
        planName: plan.name as string,
        status: (existingSub?.status as SaasSubscription['status']) ?? 'trial',
        periodStart: (existingSub?.period_start as string) ?? new Date().toISOString().slice(0, 10),
        periodEnd: (existingSub?.period_end as string) ?? new Date(Date.now() + 30 * 86400_000).toISOString().slice(0, 10),
        graceUntil: (existingSub?.grace_until as string) ?? null,
      };
    }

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
    const supabase = getSupabaseClient();
    if (supabase) {
      const { data, error } = await supabase
        .from('saas_subscriptions')
        .update({ status: 'expired' })
        .eq('club_id', clubId)
        .select('*, clubs(name), saas_plans(name)')
        .single();
      if (error || !data) throw new Error(error?.message ?? 'Subscription not found');
      const club = data.clubs as unknown as { name?: string } | null;
      const plan = data.saas_plans as unknown as { name?: string } | null;
      return {
        id: data.id as string,
        clubId: data.club_id as string,
        clubName: club?.name ?? 'Club',
        planId: data.plan_id as string,
        planName: plan?.name ?? 'Plan',
        status: 'expired',
        periodStart: data.period_start as string,
        periodEnd: data.period_end as string,
        graceUntil: (data.grace_until as string) ?? null,
      };
    }
    const sub = getP4Store().subscriptions.find((s) => s.clubId === clubId);
    if (!sub) throw new Error('Subscription not found');
    sub.status = 'expired';
    // Non-negotiable rule: Club & customer data remain preserved on subscription expiry!
    return { ...sub };
  },

  async listSaasPayments(role: Exclude<AppRole, 'public'>, clubIdFilter?: string): Promise<SaasPayment[]> {
    const supabase = getSupabaseClient();
    if (supabase) {
      let query = supabase
        .from('saas_payments')
        .select('*, clubs(name), saas_plans(name)')
        .order('paid_at', { ascending: false });
      if (role === 'club_admin' && clubIdFilter) {
        query = query.eq('club_id', clubIdFilter);
      } else if (role !== 'super_admin') {
        throw new Error('Access denied');
      }
      const { data, error } = await query;
      if (error) throw new Error(error.message);
      return (data ?? []).map((p) => {
        const club = p.clubs as unknown as { name?: string } | null;
        const plan = p.saas_plans as unknown as { name?: string } | null;
        return {
          id: p.id as string,
          subscriptionId: p.subscription_id as string,
          clubId: p.club_id as string,
          clubName: club?.name ?? 'Club',
          planId: p.plan_id as string,
          planName: plan?.name ?? 'Plan',
          amountPaise: Number(p.amount_paise),
          method: p.method as SaasPayment['method'],
          upiReference: (p.upi_reference as string) ?? '',
          verificationStatus: p.verification_status as SaasPayment['verificationStatus'],
          paidAt: p.paid_at as string,
        };
      });
    }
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
      const list = await this.listSaasPayments('super_admin');
      const matched = list.find((p) => p.id === paymentId);
      if (matched) return matched;
      throw new Error('Payment updated but could not reload.');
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
    const supabase = getSupabaseClient();
    if (supabase) {
      const [{ data: sub }, { count }] = await Promise.all([
        supabase.from('saas_subscriptions').select('saas_plans(customer_limit)').eq('club_id', clubId).maybeSingle(),
        supabase.from('customers').select('id', { count: 'exact', head: true }).eq('club_id', clubId),
      ]);
      const customerLimit =
        (sub?.saas_plans as unknown as { customer_limit?: number } | null)?.customer_limit ?? 30;
      const customersUsed = count ?? 0;
      const usagePct = Math.round((customersUsed / customerLimit) * 100);
      const warningLevel =
        customersUsed >= customerLimit
          ? 'exceeded'
          : usagePct >= 90
            ? 'critical_90'
            : usagePct >= 75
              ? 'warning_75'
              : 'ok';
      return { customersUsed, customerLimit, usagePct, warningLevel };
    }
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
    const supabase = getSupabaseClient();
    if (supabase) {
      const { data: sub } = await supabase
        .from('saas_subscriptions')
        .select('status, saas_plans(*, plan_entitlements(*))')
        .eq('club_id', clubId)
        .maybeSingle();
      if (sub?.saas_plans) {
        const plan = mapPlanRow(sub.saas_plans as unknown as Record<string, unknown>);
        const status = sub.status as SaasSubscription['status'];
        const activeOk = status === 'active' || status === 'trial' || status === 'grace_period';
        return {
          planName: plan.name,
          subscriptionStatus: status,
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
      }
      return {
        planName: 'Starter (Default)',
        subscriptionStatus: 'trial',
        entitlements: {
          aiExplanations: false,
          coachManagement: false,
          communityTools: false,
          customBranding: false,
          businessAnalytics: false,
        },
      };
    }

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
    const supabase = getSupabaseClient();
    if (supabase) {
      const [clubsRes, subsRes, usageRes, ticketsRes] = await Promise.all([
        supabase.from('clubs').select('id, status'),
        supabase.from('saas_subscriptions').select('status, saas_plans(name, monthly_price_paise)'),
        supabase.from('usage_records').select('storage_used_mb, ai_calls_month'),
        supabase.from('support_tickets').select('id', { count: 'exact', head: true }).eq('status', 'open'),
      ]);
      const clubs = clubsRes.data ?? [];
      const subs = subsRes.data ?? [];
      const usage = usageRes.data ?? [];

      const mrrPaise = subs
        .filter((s) => s.status === 'active')
        .reduce((sum, s) => {
          const plan = s.saas_plans as unknown as { monthly_price_paise?: number } | null;
          return sum + Number(plan?.monthly_price_paise ?? 0);
        }, 0);

      const distMap = new Map<string, number>();
      for (const s of subs) {
        const plan = s.saas_plans as unknown as { name?: string } | null;
        const pName = plan?.name ?? 'Unassigned';
        distMap.set(pName, (distMap.get(pName) ?? 0) + 1);
      }

      return {
        totalClubs: clubs.length,
        activeClubs: clubs.filter((c) => c.status === 'active').length,
        mrrPaise,
        arrPaise: mrrPaise * 12,
        totalStorageMb: Number(usage.reduce((s, u) => s + Number(u.storage_used_mb ?? 0), 0).toFixed(1)),
        totalAiCalls: usage.reduce((s, u) => s + Number(u.ai_calls_month ?? 0), 0),
        openSupportTickets: ticketsRes.count ?? 0,
        planDistribution: Array.from(distMap.entries()).map(([planName, count]) => ({ planName, count })),
      };
    }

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
    const supabase = getSupabaseClient();
    if (supabase) {
      const { data, error } = await supabase.from('usage_records').select('*');
      if (error) throw new Error(error.message);
      return (data ?? []).map((u) => ({
        clubId: u.club_id as string,
        customersCount: Number(u.customers_count ?? 0),
        storageUsedMb: Number(u.storage_used_mb ?? 0),
        aiCallsMonth: Number(u.ai_calls_month ?? 0),
      }));
    }
    return [...getP4Store().usageRecords];
  },

  async listAnnouncements(): Promise<PlatformAnnouncement[]> {
    const supabase = getSupabaseClient();
    if (supabase) {
      const { data, error } = await supabase
        .from('platform_announcements')
        .select('*')
        .order('published_at', { ascending: false });
      if (error) throw new Error(error.message);
      return (data ?? []).map((a) => ({
        id: a.id as string,
        title: a.title as string,
        body: a.body as string,
        publishedAt: a.published_at as string,
      }));
    }
    return [...getP4Store().announcements];
  },

  async publishAnnouncement(
    role: Exclude<AppRole, 'public'>,
    title: string,
    body: string,
  ): Promise<PlatformAnnouncement> {
    assertSuperAdmin(role);
    const supabase = getSupabaseClient();
    if (supabase) {
      const { data: userData } = await supabase.auth.getUser();
      const { data, error } = await supabase
        .from('platform_announcements')
        .insert({ title, body, published_by: userData.user?.id ?? null })
        .select('*')
        .single();
      if (error || !data) throw new Error(error?.message ?? 'Failed to publish announcement');
      return {
        id: data.id as string,
        title: data.title as string,
        body: data.body as string,
        publishedAt: data.published_at as string,
      };
    }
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
