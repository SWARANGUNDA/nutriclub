import { assertDemoAllowed, getSupabaseClient } from '@/lib/supabase';
import { CLUB_A_ID } from '@/services/p0/syntheticStore';
import { getP1Store } from '@/services/p1/p1SyntheticData';
import { buildWhatsappDeepLink } from '@/services/p10/p10Service';
import type { AppLanguage, AppRole } from '@/types/domain';
import type {
  AcquisitionSource,
  ClubBusinessSettings,
  CoachHierarchyNode,
  CoachRewardIssuance,
  CoachRewardRule,
  CoachRewardSummary,
  InstalmentDueItem,
  PermanentCustomerCoachLink,
  ReferralQualification,
} from '@/types/v2';

/** Return current calendar date/month in Asia/Kolkata timezone (YYYY-MM-DD / YYYY-MM). */
export function getIstDateString(date = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit' }).format(date);
}

export function getIstMonthString(date = new Date()): string {
  return getIstDateString(date).slice(0, 7);
}

export function normalizeIndianPhone(phone: string): string {
  return phone.replace(/[^\d]/g, '').slice(-10);
}

interface V2BusinessStore {
  settings: ClubBusinessSettings;
  coachLinks: PermanentCustomerCoachLink[];
  hierarchyEdges: Array<{ parentCoachId: string; childCoachId: string }>;
  associatedClubs: Array<{ id: string; clubName: string; sponsorCoachId: string | null; city: string; establishedOn: string; status: 'active' | 'inactive' | 'pending' }>;
  rewardRules: CoachRewardRule[];
  qualifications: ReferralQualification[];
  issuances: CoachRewardIssuance[];
  promisedDates: Record<string, string>;
  followUpStatuses: Record<string, 'open' | 'promised' | 'cleared' | 'overdue'>;
}

function createInitialV2BusinessStore(): V2BusinessStore {
  const month = getIstMonthString();
  return {
    settings: {
      clubId: CLUB_A_ID,
      timezone: 'Asia/Kolkata',
      currency: 'INR',
      legacyAutoCommissionEnabled: false,
      revenueRecognitionPolicy: 'deferred_until_confirmed_serving_or_owner_review',
      aiEnabled: true,
      aiCustomerDailyLimit: 20,
      aiCoachDailyLimit: 30,
      foodScanLimit: 4,
      foodScanResetPeriod: 'monthly',
    },
    coachLinks: [
      { customerId: 'cust-a-1', customerCode: 'SVH-A001', fullName: 'Aarav Reddy (Demo Customer)', phone: '+91-9000001001', originalReferringCoachId: 'coach-a-1', acquisitionSource: 'coach_referral', joiningDate: '2026-11-28', lifecycleStatus: 'active' },
      { customerId: 'cust-a-2', customerCode: 'SVH-A002', fullName: 'Sneha Rao (Demo Trial)', phone: '+91-9000001004', originalReferringCoachId: 'coach-a-1', acquisitionSource: 'coach_referral', joiningDate: '2026-12-09', lifecycleStatus: 'trial' },
    ],
    hierarchyEdges: [],
    associatedClubs: [
      { id: 'asc-1', clubName: 'SVH East Wellness Hub (Associated Demo)', sponsorCoachId: 'coach-a-1', city: 'Hyderabad', establishedOn: '2026-08-15', status: 'active' },
    ],
    rewardRules: [
      {
        id: 'rr-5',
        clubId: CLUB_A_ID,
        milestoneCount: 5,
        rewardLevel: 1,
        rewardType: 'outing',
        rewardTitle: 'Level 1 Club Recognition (TBD by Owner)',
        rewardDescription: '5 fully paid & verified new customers in one calendar month (Asia/Kolkata).',
        rewardCostPaise: 0,
        eligiblePlanTypes: ['monthly', 'custom'],
        isActive: true,
      },
      {
        id: 'rr-10',
        clubId: CLUB_A_ID,
        milestoneCount: 10,
        rewardLevel: 2,
        rewardType: 'couple_experience',
        rewardTitle: 'Level 2 Outing / Couple Experience (TBD by Owner)',
        rewardDescription: '10 fully paid & verified new customers — highest milestone ONLY (non-stacking).',
        rewardCostPaise: 0,
        eligiblePlanTypes: ['monthly', 'custom'],
        isActive: true,
      },
    ],
    qualifications: [
      {
        id: 'qual-a-1',
        clubId: CLUB_A_ID,
        customerId: 'cust-a-1',
        customerName: 'Aarav Reddy',
        originalCoachId: 'coach-a-1',
        qualifyingMembershipId: 'mem-a-1',
        qualifiedOn: `${month}-01`,
        qualificationMonth: month,
        status: 'qualified',
        reviewNotes: '',
      },
    ],
    issuances: [],
    promisedDates: { 'mem-a-1': '2026-12-28' },
    followUpStatuses: {},
  };
}

let v2BizStore = createInitialV2BusinessStore();
export function resetV2BusinessStore(): void {
  v2BizStore = createInitialV2BusinessStore();
}

/** Check if adding edge parent -> child introduces a cycle in coach hierarchy. */
export function wouldCreateCoachCycle(
  edges: Array<{ parentCoachId: string; childCoachId: string }>,
  parentCoachId: string,
  childCoachId: string,
): boolean {
  if (parentCoachId === childCoachId) return true;
  let current: string | undefined = parentCoachId;
  const visited = new Set<string>();
  while (current) {
    if (current === childCoachId) return true;
    if (visited.has(current)) return true;
    visited.add(current);
    current = edges.find((e) => e.childCoachId === current)?.parentCoachId;
  }
  return false;
}

/** Build highest-milestone-only non-stacking reward summary for a coach in a given YYYY-MM period. */
export function computeCoachRewardSummary(params: {
  coachId: string;
  periodMonth: string;
  rules: CoachRewardRule[];
  qualifications: ReferralQualification[];
  pendingFullPayment?: number;
}): CoachRewardSummary {
  const activeRules = params.rules.filter((r) => r.isActive).sort((a, b) => a.milestoneCount - b.milestoneCount);
  const validQuals = params.qualifications.filter((q) => q.originalCoachId === params.coachId && q.status === 'qualified');
  const monthlyQualified = validQuals.filter((q) => q.qualificationMonth === params.periodMonth).length;
  const lifetimeQualified = validQuals.length;

  // Strictly highest achieved milestone ONLY (e.g., 10 achieves Level 2 only — never two Level 1s!)
  const achieved = activeRules.filter((r) => monthlyQualified >= r.milestoneCount);
  const currentMilestone = achieved.length > 0 ? achieved[achieved.length - 1]! : null;
  const nextMilestone = activeRules.find((r) => r.milestoneCount > monthlyQualified) ?? null;
  const customersRemaining = nextMilestone ? nextMilestone.milestoneCount - monthlyQualified : 0;
  const progressPct = nextMilestone
    ? Math.min(100, Math.round((monthlyQualified / nextMilestone.milestoneCount) * 100))
    : currentMilestone
      ? 100
      : 0;

  return {
    coachId: params.coachId,
    periodMonth: params.periodMonth,
    monthlyQualified,
    pendingFullPayment: params.pendingFullPayment ?? 0,
    lifetimeQualified,
    currentMilestone,
    nextMilestone,
    customersRemaining,
    progressPct,
    status: currentMilestone ? 'provisionally_eligible' : 'in_progress',
  };
}

/** Manual EN / TE / HI WhatsApp payment reminder builder (zero auto-send!). */
export function buildDuesWhatsappReminder(params: {
  phone: string;
  customerName: string;
  remainingRupees: number;
  language: AppLanguage;
  promisedDate?: string | null;
}): { message: string; waLink: string } {
  const firstName = params.customerName.split(' (')[0] ?? params.customerName;
  const dueStr = `₹${params.remainingRupees.toLocaleString('en-IN')}`;
  const when = params.promisedDate ? ` (promised: ${params.promisedDate})` : '';
  const message =
    params.language === 'te'
      ? `నమస్కారం ${firstName}! SVH న్యూట్రిషన్ సెంటర్ సభ్యత్వంలో మీకు ${dueStr} బకాయి ఉంది${when}. దయచేసి మీ సౌకర్యం మేరకు చెల్లించండి. ధన్యవాదాలు!`
      : params.language === 'hi'
        ? `नमस्ते ${firstName}! SVH न्यूट्रिशन सेंटर सदस्यता में आपका ${dueStr} शेष है${when}। कृपया सुविधा अनुसार भुगतान करें। धन्यवाद!`
        : `Namaste ${firstName}! A friendly reminder from SVH Nutrition Centre that your membership has a pending balance of ${dueStr}${when}. Thank you!`;
  return { message, waLink: buildWhatsappDeepLink(params.phone, message) };
}

export const v2BusinessService = {
  async getSettings(clubId: string): Promise<ClubBusinessSettings> {
    const supabase = getSupabaseClient();
    if (supabase) {
      const { data, error } = await supabase.from('club_business_settings').select('*').eq('club_id', clubId).maybeSingle();
      if (error) throw new Error(error.message);
      if (data) {
        return {
          clubId: data.club_id,
          timezone: data.timezone,
          currency: data.currency,
          legacyAutoCommissionEnabled: Boolean(data.legacy_auto_commission_enabled),
          revenueRecognitionPolicy: data.revenue_recognition_policy,
          aiEnabled: Boolean(data.ai_enabled),
          aiCustomerDailyLimit: Number(data.ai_customer_daily_limit),
          aiCoachDailyLimit: Number(data.ai_coach_daily_limit),
          foodScanLimit: Number(data.food_scan_limit),
          foodScanResetPeriod: data.food_scan_reset_period,
        };
      }
      return { ...v2BizStore.settings, clubId };
    }
    assertDemoAllowed('v2.getSettings');
    return { ...v2BizStore.settings, clubId };
  },

  async updateSettings(clubId: string, role: Exclude<AppRole, 'public'>, patch: Partial<ClubBusinessSettings>): Promise<ClubBusinessSettings> {
    if (role !== 'club_admin') throw new Error('Club Admin role required.');
    const current = await this.getSettings(clubId);
    const next: ClubBusinessSettings = { ...current, ...patch, clubId, legacyAutoCommissionEnabled: false };
    const supabase = getSupabaseClient();
    if (supabase) {
      const { error } = await supabase.from('club_business_settings').upsert({
        club_id: clubId,
        timezone: next.timezone,
        currency: next.currency,
        legacy_auto_commission_enabled: false,
        revenue_recognition_policy: next.revenueRecognitionPolicy,
        ai_enabled: next.aiEnabled,
        ai_customer_daily_limit: next.aiCustomerDailyLimit,
        ai_coach_daily_limit: next.aiCoachDailyLimit,
        food_scan_limit: next.foodScanLimit,
        food_scan_reset_period: next.foodScanResetPeriod,
        updated_at: new Date().toISOString(),
      }, { onConflict: 'club_id' });
      if (error) throw new Error(error.message);
      return next;
    }
    assertDemoAllowed('v2.updateSettings');
    v2BizStore.settings = next;
    return { ...next };
  },

  detectDuplicateCustomerByPhone(clubId: string, phone: string): PermanentCustomerCoachLink | null {
    const target = normalizeIndianPhone(phone);
    if (target.length < 10) return null;
    const matchLink = v2BizStore.coachLinks.find((l) => normalizeIndianPhone(l.phone) === target);
    if (matchLink) return matchLink;
    const p1Match = getP1Store().customers.find((c) => c.clubId === clubId && normalizeIndianPhone(c.phone) === target);
    if (!p1Match) return null;
    return {
      customerId: p1Match.id,
      customerCode: p1Match.customerCode,
      fullName: p1Match.fullName,
      phone: p1Match.phone,
      originalReferringCoachId: p1Match.assignedCoachId,
      acquisitionSource: p1Match.assignedCoachId ? 'coach_referral' : 'walk_in',
      joiningDate: getIstDateString(),
      lifecycleStatus: 'active',
    };
  },

  registerOriginalCoachLink(input: {
    customerId: string;
    customerCode: string;
    fullName: string;
    phone: string;
    originalReferringCoachId: string | null;
    acquisitionSource: AcquisitionSource;
  }): PermanentCustomerCoachLink {
    assertDemoAllowed('v2.registerOriginalCoachLink');
    const existing = v2BizStore.coachLinks.find((l) => l.customerId === input.customerId);
    if (existing) {
      throw new Error('Original referring coach attribution is permanent and cannot be overwritten.');
    }
    const link: PermanentCustomerCoachLink = {
      ...input,
      joiningDate: getIstDateString(),
      lifecycleStatus: 'trial',
    };
    v2BizStore.coachLinks.unshift(link);
    return { ...link };
  },

  transferOriginalCoachAttempt(customerId: string, _newCoachId: string): never {
    void customerId;
    void _newCoachId;
    throw new Error('Original referring coach attribution is permanent and cannot be transferred or cleared.');
  },

  addCoachHierarchyEdge(parentCoachId: string, childCoachId: string): void {
    assertDemoAllowed('v2.addCoachHierarchyEdge');
    if (wouldCreateCoachCycle(v2BizStore.hierarchyEdges, parentCoachId, childCoachId)) {
      throw new Error('Circular coach hierarchy relationship is not permitted.');
    }
    v2BizStore.hierarchyEdges = v2BizStore.hierarchyEdges.filter((e) => e.childCoachId !== childCoachId);
    v2BizStore.hierarchyEdges.push({ parentCoachId, childCoachId });
  },

  getNetworkHierarchy(clubId: string, periodMonth = getIstMonthString()): {
    roots: CoachHierarchyNode[];
    totalCoaches: number;
    activeCoaches: number;
    inactiveCoaches: number;
    lineCounts: { line1: number; line2: number; line3: number };
    uniqueLifetimeCustomers: number;
    associatedClubsCount: number;
  } {
    assertDemoAllowed('v2.getNetworkHierarchy');
    const p1 = getP1Store();
    const coaches = p1.coaches.filter((c) => c.clubId === clubId);
    const customers = p1.customers.filter((c) => c.clubId === clubId);

    const buildNode = (coachId: string, depth: number): CoachHierarchyNode => {
      const c = coaches.find((x) => x.id === coachId)!;
      const childEdges = v2BizStore.hierarchyEdges.filter((e) => e.parentCoachId === coachId);
      const directCusts = customers.filter((cu) => cu.assignedCoachId === coachId);
      const summary = computeCoachRewardSummary({
        coachId,
        periodMonth,
        rules: v2BizStore.rewardRules,
        qualifications: v2BizStore.qualifications,
      });
      return {
        coachId: c.id,
        coachName: c.fullName.split(' (')[0] ?? c.fullName,
        parentCoachId: v2BizStore.hierarchyEdges.find((e) => e.childCoachId === coachId)?.parentCoachId ?? null,
        lineDepth: depth,
        status: c.status,
        joiningDate: '2026-10-01',
        directCustomers: directCusts.length,
        activeCustomers: directCusts.filter((cu) => cu.status === 'active').length,
        monthlyQualifiedCustomers: summary.monthlyQualified,
        lifetimeQualifiedCustomers: summary.lifetimeQualified,
        directCoachesCount: childEdges.length,
        associatedClubsCount: v2BizStore.associatedClubs.filter((ac) => ac.sponsorCoachId === coachId).length,
        children: childEdges.map((e) => buildNode(e.childCoachId, depth + 1)),
      };
    };

    const childSet = new Set(v2BizStore.hierarchyEdges.map((e) => e.childCoachId));
    const roots = coaches.filter((c) => !childSet.has(c.id)).map((c) => buildNode(c.id, 1));
    const flatten = (nodes: CoachHierarchyNode[]): CoachHierarchyNode[] =>
      nodes.flatMap((n) => [n, ...flatten(n.children)]);
    const allNodes = flatten(roots);

    return {
      roots,
      totalCoaches: coaches.length,
      activeCoaches: coaches.filter((c) => c.status === 'active').length,
      inactiveCoaches: coaches.filter((c) => c.status !== 'active').length,
      lineCounts: {
        line1: allNodes.filter((n) => n.lineDepth === 1).length,
        line2: allNodes.filter((n) => n.lineDepth === 2).length,
        line3: allNodes.filter((n) => n.lineDepth === 3).length,
      },
      uniqueLifetimeCustomers: new Set(customers.map((cu) => cu.id)).size,
      associatedClubsCount: v2BizStore.associatedClubs.length,
    };
  },

  listRewardRules(clubId: string): CoachRewardRule[] {
    assertDemoAllowed('v2.listRewardRules');
    return v2BizStore.rewardRules.filter((r) => r.clubId === clubId).sort((a, b) => a.milestoneCount - b.milestoneCount);
  },

  saveRewardRule(clubId: string, role: Exclude<AppRole, 'public'>, input: Omit<CoachRewardRule, 'id' | 'clubId'>): CoachRewardRule {
    if (role !== 'club_admin') throw new Error('Club Admin role required.');
    assertDemoAllowed('v2.saveRewardRule');
    const existing = v2BizStore.rewardRules.find((r) => r.clubId === clubId && r.milestoneCount === input.milestoneCount);
    if (existing) {
      Object.assign(existing, input);
      return { ...existing };
    }
    const created: CoachRewardRule = { ...input, id: `rr-${crypto.randomUUID().slice(0, 8)}`, clubId };
    v2BizStore.rewardRules.push(created);
    return { ...created };
  },

  /**
   * Qualify a genuinely new customer's FIRST fully paid & verified qualifying membership.
   * Uses the full-payment verification date in Asia/Kolkata (handles cross-month instalments accurately!).
   */
  recordReferralQualification(params: {
    clubId: string;
    customerId: string;
    customerName: string;
    originalCoachId: string | null;
    qualifyingMembershipId: string;
    planType: 'trial' | 'monthly' | 'daily_combo' | 'custom';
    remainingDuePaise: number;
    verified: boolean;
    verifiedDateIst: string; // YYYY-MM-DD
  }): { qualified: boolean; reason: string } {
    assertDemoAllowed('v2.recordReferralQualification');
    if (params.planType !== 'monthly' && params.planType !== 'custom') {
      return { qualified: false, reason: 'Trials and daily combos do not count toward coach referral milestones.' };
    }
    if (!params.originalCoachId) {
      return { qualified: false, reason: 'Direct walk-in customer has no original referring coach.' };
    }
    if (!params.verified || params.remainingDuePaise > 0) {
      return { qualified: false, reason: 'Membership must be fully paid and verified before qualifying.' };
    }
    if (v2BizStore.qualifications.some((q) => q.clubId === params.clubId && q.customerId === params.customerId)) {
      return { qualified: false, reason: 'Customer has already qualified once in their lifetime (renewals/reactivations excluded).' };
    }
    v2BizStore.qualifications.push({
      id: `qual-${crypto.randomUUID().slice(0, 8)}`,
      clubId: params.clubId,
      customerId: params.customerId,
      customerName: params.customerName,
      originalCoachId: params.originalCoachId,
      qualifyingMembershipId: params.qualifyingMembershipId,
      qualifiedOn: params.verifiedDateIst,
      qualificationMonth: params.verifiedDateIst.slice(0, 7),
      status: 'qualified',
      reviewNotes: '',
    });
    return { qualified: true, reason: `Qualified in ${params.verifiedDateIst.slice(0, 7)} (Asia/Kolkata).` };
  },

  flagQualificationForRefundReview(clubId: string, customerId: string, reason: string): void {
    assertDemoAllowed('v2.flagQualificationForRefundReview');
    const q = v2BizStore.qualifications.find((x) => x.clubId === clubId && x.customerId === customerId && x.status === 'qualified');
    if (q) {
      q.status = 'flagged_refund_review';
      q.reviewNotes = reason || 'Refund received — pending owner policy review';
    }
  },

  getCoachRewardSummary(clubId: string, coachId: string, periodMonth = getIstMonthString()): CoachRewardSummary {
    assertDemoAllowed('v2.getCoachRewardSummary');
    return computeCoachRewardSummary({
      coachId,
      periodMonth,
      rules: v2BizStore.rewardRules.filter((r) => r.clubId === clubId),
      qualifications: v2BizStore.qualifications.filter((q) => q.clubId === clubId),
    });
  },

  approveMonthlyReward(clubId: string, role: Exclude<AppRole, 'public'>, coachId: string, coachName: string, periodMonth: string): CoachRewardIssuance {
    if (role !== 'club_admin') throw new Error('Club Admin role required.');
    assertDemoAllowed('v2.approveMonthlyReward');
    if (v2BizStore.issuances.some((i) => i.clubId === clubId && i.coachId === coachId && i.periodMonth === periodMonth)) {
      throw new Error('Reward already finalized for this coach and calendar month (no duplicate or stacked issuance).');
    }
    const summary = this.getCoachRewardSummary(clubId, coachId, periodMonth);
    if (!summary.currentMilestone) {
      throw new Error('Coach has not reached an active milestone for this month.');
    }
    const issuance: CoachRewardIssuance = {
      id: `rwi-${crypto.randomUUID().slice(0, 8)}`,
      clubId,
      coachId,
      coachName,
      periodMonth,
      ruleId: summary.currentMilestone.id,
      milestoneCount: summary.currentMilestone.milestoneCount,
      rewardTitle: summary.currentMilestone.rewardTitle,
      rewardCostPaise: summary.currentMilestone.rewardCostPaise,
      status: 'approved',
      issuedAt: null,
    };
    v2BizStore.issuances.unshift(issuance);
    return { ...issuance };
  },

  listIssuances(clubId: string): CoachRewardIssuance[] {
    assertDemoAllowed('v2.listIssuances');
    return v2BizStore.issuances.filter((i) => i.clubId === clubId).map((i) => ({ ...i }));
  },

  listQualifications(clubId: string): ReferralQualification[] {
    assertDemoAllowed('v2.listQualifications');
    return v2BizStore.qualifications.filter((q) => q.clubId === clubId).map((q) => ({ ...q }));
  },

  listInstalmentDues(clubId: string, wallets: Array<{ membershipId: string; customerId: string; customerName: string; planName: string; totalPaise: number; paidPaise: number; amountDuePaise: number }>): InstalmentDueItem[] {
    assertDemoAllowed('v2.listInstalmentDues');
    const p1 = getP1Store();
    const todayMs = new Date(`${getIstDateString()}T00:00:00Z`).getTime();
    return wallets
      .filter((w) => w.amountDuePaise > 0)
      .map((w) => {
        const cust = p1.customers.find((c) => c.clubId === clubId && c.id === w.customerId);
        const coach = cust?.assignedCoachId ? p1.coaches.find((co) => co.id === cust.assignedCoachId) : undefined;
        const promised = v2BizStore.promisedDates[w.membershipId] ?? null;
        const daysOverdue = promised ? Math.max(0, Math.round((todayMs - new Date(`${promised}T00:00:00Z`).getTime()) / 86400_000)) : 0;
        return {
          membershipId: w.membershipId,
          customerId: w.customerId,
          customerName: w.customerName,
          customerPhone: cust?.phone ?? '',
          originalCoachName: coach?.fullName.split(' (')[0] ?? 'Direct Walk-In',
          planName: w.planName,
          totalAmountPaise: w.totalPaise,
          verifiedPaidPaise: w.paidPaise,
          remainingDuePaise: w.amountDuePaise,
          lastPaymentDate: null,
          promisedDate: promised,
          daysOverdue,
          followUpStatus: daysOverdue > 0 ? 'overdue' : promised ? 'promised' : 'open',
          preferredLanguage: cust?.preferredLanguage ?? 'en',
        };
      });
  },
};
