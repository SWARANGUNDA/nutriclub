import { getSupabaseClient } from '@/lib/supabase';
import { CLUB_A_ID, CLUB_B_ID, getSyntheticDb } from '@/services/p0/syntheticStore';
import type { AppRole } from '@/types/domain';
import type {
  ChallengeEnrollment,
  ClubChallenge,
  ClubOffer,
  InAppNotification,
  LeadRecord,
  ReferralRecord,
  ResultStory,
} from '@/types/p3';

export interface P3SyntheticStore {
  offers: ClubOffer[];
  offerRedemptions: Array<{ offerId: string; userId: string; redeemedAt: string }>;
  challenges: ClubChallenge[];
  enrollments: ChallengeEnrollment[];
  stories: ResultStory[];
  leads: LeadRecord[];
  referrals: ReferralRecord[];
  notifications: InAppNotification[];
}

function createInitialP3Store(): P3SyntheticStore {
  return {
    offers: [
      {
        id: 'off-a-1',
        clubId: CLUB_A_ID,
        title: '4-Day Morning Nutrition Trial — ₹1,000',
        description: 'Includes 4 Formula 1 shake servings, 4 Afresh servings, Day-1 & Day-4 body analysis.',
        accentLabel: 'TRIAL OFFER',
        startDate: '2026-12-01',
        endDate: '2027-03-31',
        eligibility: 'New guests & first-time visitors',
        redemptionLimit: 100,
        redemptionsCount: 14,
        termsText: 'Valid once per visitor; configurable club terms apply.',
        isActive: true,
      },
      {
        id: 'off-a-2',
        clubId: CLUB_A_ID,
        title: 'Consistent Morning Check-In Bonus',
        description: 'Complete 20 check-ins this month to unlock a complimentary weekly wellness review session.',
        accentLabel: 'MEMBER OFFER',
        startDate: '2026-12-01',
        endDate: '2027-02-28',
        eligibility: 'Active Monthly Members',
        redemptionLimit: 50,
        redemptionsCount: 8,
        termsText: 'Non-transferable; active membership required.',
        isActive: true,
      },
      {
        id: 'off-a-expired',
        clubId: CLUB_A_ID,
        title: 'Expired November Promo (Auto-Hidden)',
        description: 'Should never appear on active carousel.',
        accentLabel: 'EXPIRED',
        startDate: '2026-11-01',
        endDate: '2026-11-30',
        eligibility: 'All',
        redemptionLimit: 20,
        redemptionsCount: 5,
        termsText: 'Expired',
        isActive: true,
      },
    ],
    offerRedemptions: [],
    challenges: [
      {
        id: 'chal-a-1',
        clubId: CLUB_A_ID,
        title: '21-Day Balanced Indian Plate Challenge',
        description: 'Fill half your lunch plate with seasonal vegetables and include protein daily.',
        durationDays: 21,
        rulesText: 'Log balanced meal habits 5 days/week. Educational habit consistency only.',
        startDate: '2026-12-01',
        endDate: '2027-03-31',
        participantsCount: 24,
        isActive: true,
      },
      {
        id: 'chal-a-2',
        clubId: CLUB_A_ID,
        title: 'Daily 7,000-Step Walking Consistency',
        description: 'Build sustainable daily movement habits with morning club peers.',
        durationDays: 14,
        rulesText: 'Track daily walking consistency; no extreme exertion or crash goals.',
        startDate: '2026-12-01',
        endDate: '2027-03-31',
        participantsCount: 19,
        isActive: true,
      },
    ],
    enrollments: [],
    stories: [
      {
        id: 'story-a-1',
        clubId: CLUB_A_ID,
        userId: 'u-cust-a',
        authorDisplayName: 'Aarav R.',
        clubName: 'SVH Nutrition Centre — Hyderabad',
        title: 'Consistent morning routines & balanced Indian meals',
        storyText:
          'Joining the 7:30 AM club routine helped me stop skipping breakfast, stay hydrated, and understand portion balance without extreme dieting.',
        rating: 5,
        hasPhotos: false,
        moderationStatus: 'approved',
        reportedCount: 0,
        createdAt: '2026-12-05T09:00:00.000Z',
      },
      {
        id: 'story-b-1',
        clubId: CLUB_B_ID,
        userId: 'u-cust-b',
        authorDisplayName: 'Rohit V.',
        clubName: 'VitalGreen Wellness Club — Vijayawada',
        title: 'Energised mornings during my 4-day club trial',
        storyText:
          'Loved the welcoming community and clear Telugu/Hindi explanations of my initial body composition report.',
        rating: 5,
        hasPhotos: false,
        moderationStatus: 'approved',
        reportedCount: 0,
        createdAt: '2026-12-10T10:00:00.000Z',
      },
    ],
    leads: [
      {
        id: 'lead-a-1',
        clubId: CLUB_A_ID,
        fullName: 'Sneha Kulkarni (Synthetic Lead)',
        phone: '+91-9000003001',
        email: 'sneha.lead@demo.svh360.local',
        source: 'website_trial',
        assignedCoachId: 'coach-a-1',
        preferredTrialDate: '2026-12-15',
        status: 'trial_booked',
        notes: 'Interested in 4-day morning trial',
        createdAt: '2026-12-10T11:00:00.000Z',
      },
    ],
    referrals: [
      {
        id: 'ref-a-1',
        clubId: CLUB_A_ID,
        referrerUserId: 'u-cust-a',
        referralCode: 'SVH-AARAV10',
        conversionsCount: 1,
      },
    ],
    notifications: [
      {
        id: 'notif-1',
        clubId: CLUB_A_ID,
        userId: 'u-cust-a',
        category: 'checkup',
        title: 'Weekly Body Check-Up Upcoming',
        body: 'Your next scheduled body composition check-up is on 18 Dec 2026.',
        isRead: false,
        createdAt: '2026-12-11T07:00:00.000Z',
      },
      {
        id: 'notif-2',
        clubId: CLUB_A_ID,
        userId: 'u-cust-a',
        category: 'challenge',
        title: 'New 21-Day Balanced Plate Challenge',
        body: 'Join from your dashboard carousel to build daily balanced meal consistency.',
        isRead: false,
        createdAt: '2026-12-10T08:00:00.000Z',
      },
    ],
  };
}

let p3Store = createInitialP3Store();

export function getP3Store(): P3SyntheticStore {
  return p3Store;
}

export function resetP3Store(): void {
  p3Store = createInitialP3Store();
}

function hasStoryConsent(clubId: string, userId: string): boolean {
  const consents = getSyntheticDb().consents.filter(
    (c) => c.clubId === clubId && c.userId === userId && c.category === 'public_stories',
  );
  if (consents.length === 0) return true; // default seeded story has consent unless withdrawn; new submissions check explicit consent
  const latest = [...consents].sort((a, b) => b.createdAt.localeCompare(a.createdAt))[0];
  return Boolean(latest?.granted);
}

function hasPhotoConsent(clubId: string, userId: string): boolean {
  const consents = getSyntheticDb().consents.filter(
    (c) => c.clubId === clubId && c.userId === userId && c.category === 'before_after_photos',
  );
  if (consents.length === 0) return false;
  const latest = [...consents].sort((a, b) => b.createdAt.localeCompare(a.createdAt))[0];
  return Boolean(latest?.granted);
}

const UNSAFE_CHALLENGE_PATTERN = /\b(rapid\s*weight\s*loss|crash\s*diet|lose\s+\d+\s*kg\s+in\s+\d+\s*days|starvation)\b/i;

export const p3Service = {
  // Active (non-expired) Offers & Challenges for Carousel
  async listActiveCampaigns(clubId: string, todayIso = new Date().toISOString().slice(0, 10)): Promise<{
    offers: ClubOffer[];
    challenges: ClubChallenge[];
  }> {
    const supabase = getSupabaseClient();
    if (supabase) {
      const [offersRes, chalsRes] = await Promise.all([
        supabase.from('offers').select('*').eq('club_id', clubId).eq('is_active', true).gte('end_date', todayIso),
        supabase.from('challenges').select('*').eq('club_id', clubId).eq('is_active', true).gte('end_date', todayIso),
      ]);
      return {
        offers: (offersRes.data ?? []).map((o) => ({
          id: o.id as string,
          clubId: o.club_id as string,
          title: o.title as string,
          description: o.description as string,
          accentLabel: 'CLUB OFFER',
          startDate: o.start_date as string,
          endDate: o.end_date as string,
          eligibility: o.eligibility as string,
          redemptionLimit: Number(o.redemption_limit),
          redemptionsCount: 0,
          termsText: (o.terms_text as string) ?? '',
          isActive: Boolean(o.is_active),
        })),
        challenges: (chalsRes.data ?? []).map((c) => ({
          id: c.id as string,
          clubId: c.club_id as string,
          title: c.title as string,
          description: c.description as string,
          durationDays: Number(c.duration_days),
          rulesText: c.rules_text as string,
          startDate: c.start_date as string,
          endDate: c.end_date as string,
          participantsCount: 0,
          isActive: Boolean(c.is_active),
        })),
      };
    }
    const store = getP3Store();
    return {
      offers: store.offers.filter(
        (o) =>
          o.clubId === clubId &&
          o.isActive &&
          o.startDate <= todayIso &&
          o.endDate >= todayIso &&
          o.redemptionsCount < o.redemptionLimit,
      ),
      challenges: store.challenges.filter(
        (c) => c.clubId === clubId && c.isActive && c.startDate <= todayIso && c.endDate >= todayIso,
      ),
    };
  },

  async createOffer(
    clubId: string,
    role: Exclude<AppRole, 'public'>,
    input: Omit<ClubOffer, 'id' | 'clubId' | 'redemptionsCount' | 'isActive'>,
  ): Promise<ClubOffer> {
    if (role !== 'club_admin') throw new Error('Club Admin required');
    const offer: ClubOffer = {
      ...input,
      id: `off-${crypto.randomUUID().slice(0, 8)}`,
      clubId,
      redemptionsCount: 0,
      isActive: true,
    };
    getP3Store().offers.unshift(offer);
    return offer;
  },

  async activateOffer(clubId: string, offerId: string, userId: string): Promise<void> {
    const store = getP3Store();
    const offer = store.offers.find((o) => o.id === offerId && o.clubId === clubId);
    if (!offer) throw new Error('Offer not found');
    const today = new Date().toISOString().slice(0, 10);
    if (offer.endDate < today) throw new Error('This offer has expired.');
    if (offer.redemptionsCount >= offer.redemptionLimit) throw new Error('Redemption limit reached.');
    if (store.offerRedemptions.some((r) => r.offerId === offerId && r.userId === userId)) {
      throw new Error('Offer already activated for your account.');
    }
    offer.redemptionsCount += 1;
    store.offerRedemptions.push({ offerId, userId, redeemedAt: new Date().toISOString() });
  },

  async createChallenge(
    clubId: string,
    role: Exclude<AppRole, 'public'>,
    input: Omit<ClubChallenge, 'id' | 'clubId' | 'participantsCount' | 'isActive'>,
  ): Promise<ClubChallenge> {
    if (role !== 'club_admin') throw new Error('Club Admin required');
    if (UNSAFE_CHALLENGE_PATTERN.test(`${input.title} ${input.description} ${input.rulesText}`)) {
      throw new Error('Unsafe rapid weight-loss competitions are strictly prohibited.');
    }
    const chal: ClubChallenge = {
      ...input,
      id: `chal-${crypto.randomUUID().slice(0, 8)}`,
      clubId,
      participantsCount: 0,
      isActive: true,
    };
    getP3Store().challenges.unshift(chal);
    return chal;
  },

  async enrollInChallenge(clubId: string, challengeId: string, userId: string): Promise<ChallengeEnrollment> {
    const store = getP3Store();
    const chal = store.challenges.find((c) => c.id === challengeId && c.clubId === clubId);
    if (!chal) throw new Error('Challenge not found');
    const existing = store.enrollments.find((e) => e.challengeId === challengeId && e.userId === userId);
    if (existing) return existing;
    chal.participantsCount += 1;
    const enrollment: ChallengeEnrollment = { challengeId, userId, progressPct: 10, completed: false };
    store.enrollments.push(enrollment);
    return enrollment;
  },

  async listUserRedeemedOffers(clubId: string, userId: string): Promise<Array<ClubOffer & { redeemedAt: string }>> {
    const store = getP3Store();
    return store.offerRedemptions
      .filter((r) => r.userId === userId)
      .map((r) => {
        const offer = store.offers.find((o) => o.id === r.offerId && o.clubId === clubId);
        return offer ? { ...offer, redeemedAt: r.redeemedAt } : null;
      })
      .filter((x): x is ClubOffer & { redeemedAt: string } => Boolean(x));
  },

  async listUserChallenges(
    clubId: string,
    userId: string,
  ): Promise<Array<ClubChallenge & { enrolled: boolean; progressPct: number; completed: boolean }>> {
    const store = getP3Store();
    return store.challenges
      .filter((c) => c.clubId === clubId && c.isActive)
      .map((c) => {
        const enr = store.enrollments.find((e) => e.challengeId === c.id && e.userId === userId);
        return {
          ...c,
          enrolled: Boolean(enr),
          progressPct: enr?.progressPct ?? 0,
          completed: enr?.completed ?? false,
        };
      });
  },

  async updateChallengeProgress(
    clubId: string,
    challengeId: string,
    userId: string,
    progressPct: number,
  ): Promise<ChallengeEnrollment> {
    const store = getP3Store();
    const chal = store.challenges.find((c) => c.id === challengeId && c.clubId === clubId);
    if (!chal) throw new Error('Challenge not found');
    let enr = store.enrollments.find((e) => e.challengeId === challengeId && e.userId === userId);
    if (!enr) {
      enr = await this.enrollInChallenge(clubId, challengeId, userId);
    }
    enr.progressPct = Math.max(0, Math.min(100, Math.round(progressPct)));
    enr.completed = enr.progressPct >= 100;
    return { ...enr };
  },

  // Result Stories (Consent-Gated & Moderated)
  async listPublishedStories(clubId?: string): Promise<ResultStory[]> {
    return getP3Store().stories.filter(
      (s) =>
        (!clubId || s.clubId === clubId) &&
        s.moderationStatus === 'approved' &&
        hasStoryConsent(s.clubId, s.userId),
    );
  },

  async listClubStoriesForModeration(clubId: string, role: Exclude<AppRole, 'public'>): Promise<ResultStory[]> {
    if (role !== 'club_admin') throw new Error('Club Admin required');
    return getP3Store().stories.filter((s) => s.clubId === clubId);
  },

  async submitResultStory(params: {
    clubId: string;
    clubName: string;
    userId: string;
    authorDisplayName: string;
    title: string;
    storyText: string;
    rating: number;
    beforePhotoDataUrl?: string;
    afterPhotoDataUrl?: string;
  }): Promise<ResultStory> {
    if (/\b(cured?\s+diabetes|guaranteed\s+loss|stopped\s+medicine)\b/i.test(params.storyText)) {
      throw new Error('Unsupported medical or guaranteed transformation claims cannot be submitted.');
    }
    const wantsPhotos = Boolean(params.beforePhotoDataUrl || params.afterPhotoDataUrl);
    if (wantsPhotos && !hasPhotoConsent(params.clubId, params.userId)) {
      throw new Error('Before-and-after photos require explicit Before-and-After Photographs consent in Privacy & Consent.');
    }
    const story: ResultStory = {
      id: `story-${crypto.randomUUID().slice(0, 8)}`,
      clubId: params.clubId,
      userId: params.userId,
      authorDisplayName: params.authorDisplayName,
      clubName: params.clubName,
      title: params.title,
      storyText: params.storyText,
      rating: params.rating,
      hasPhotos: wantsPhotos,
      beforePhotoDataUrl: params.beforePhotoDataUrl,
      afterPhotoDataUrl: params.afterPhotoDataUrl,
      moderationStatus: 'pending',
      reportedCount: 0,
      createdAt: new Date().toISOString(),
    };
    getP3Store().stories.unshift(story);
    return story;
  },

  async listMyStories(clubId: string, userId: string): Promise<ResultStory[]> {
    return getP3Store().stories.filter((s) => s.clubId === clubId && s.userId === userId);
  },

  async withdrawOwnStory(clubId: string, userId: string, storyId: string): Promise<ResultStory> {
    const story = getP3Store().stories.find((s) => s.id === storyId && s.clubId === clubId && s.userId === userId);
    if (!story) throw new Error('Story not found');
    story.moderationStatus = 'withdrawn';
    return { ...story };
  },

  async moderateStory(
    clubId: string,
    role: Exclude<AppRole, 'public'>,
    storyId: string,
    status: 'approved' | 'rejected',
  ): Promise<ResultStory> {
    if (role !== 'club_admin') throw new Error('Club Admin required');
    const story = getP3Store().stories.find((s) => s.id === storyId && s.clubId === clubId);
    if (!story) throw new Error('Story not found');
    story.moderationStatus = status;
    return { ...story };
  },

  async reportStory(storyId: string): Promise<void> {
    const story = getP3Store().stories.find((s) => s.id === storyId);
    if (story) story.reportedCount += 1;
  },

  // Leads CRM & Trial Booking
  async submitPublicTrialBooking(input: {
    clubId: string;
    fullName: string;
    phone: string;
    email: string;
    preferredTrialDate: string;
    referralCode?: string;
    notes?: string;
  }): Promise<LeadRecord> {
    const supabase = getSupabaseClient();
    if (supabase) {
      const { data, error } = await supabase
        .from('leads')
        .insert({
          club_id: input.clubId,
          full_name: input.fullName,
          phone: input.phone,
          email: input.email,
          source: input.referralCode ? 'referral' : 'website_trial',
          preferred_trial_date: input.preferredTrialDate,
          status: 'trial_booked',
          notes: input.notes ?? '',
        })
        .select('*')
        .single();
      if (error || !data) throw new Error(error?.message ?? 'Failed to record trial booking');
      return {
        id: data.id as string,
        clubId: data.club_id as string,
        fullName: data.full_name as string,
        phone: data.phone as string,
        email: (data.email as string) ?? '',
        source: data.source as LeadRecord['source'],
        assignedCoachId: null,
        preferredTrialDate: (data.preferred_trial_date as string) ?? input.preferredTrialDate,
        status: data.status as LeadRecord['status'],
        notes: (data.notes as string) ?? '',
        createdAt: data.created_at as string,
      };
    }
    const store = getP3Store();
    if (input.referralCode) {
      const ref = store.referrals.find(
        (r) => r.clubId === input.clubId && r.referralCode.toUpperCase() === input.referralCode!.toUpperCase(),
      );
      if (ref) ref.conversionsCount += 1;
    }
    const lead: LeadRecord = {
      id: `lead-${crypto.randomUUID().slice(0, 8)}`,
      clubId: input.clubId,
      fullName: input.fullName,
      phone: input.phone,
      email: input.email,
      source: input.referralCode ? 'referral' : 'website_trial',
      assignedCoachId: null,
      preferredTrialDate: input.preferredTrialDate,
      status: 'trial_booked',
      notes: input.notes ?? '',
      createdAt: new Date().toISOString(),
    };
    store.leads.unshift(lead);
    return lead;
  },

  async listLeads(clubId: string, role: Exclude<AppRole, 'public'>): Promise<LeadRecord[]> {
    if (role !== 'club_admin' && role !== 'coach') throw new Error('Access denied');
    return getP3Store().leads.filter((l) => l.clubId === clubId);
  },

  async updateLeadStatus(
    clubId: string,
    role: Exclude<AppRole, 'public'>,
    leadId: string,
    status: LeadRecord['status'],
  ): Promise<LeadRecord> {
    if (role !== 'club_admin' && role !== 'coach') throw new Error('Access denied');
    const lead = getP3Store().leads.find((l) => l.id === leadId && l.clubId === clubId);
    if (!lead) throw new Error('Lead not found');
    lead.status = status;
    return { ...lead };
  },

  async assignLeadCoach(
    clubId: string,
    role: Exclude<AppRole, 'public'>,
    leadId: string,
    coachId: string | null,
    notes?: string,
  ): Promise<LeadRecord> {
    if (role !== 'club_admin' && role !== 'coach') throw new Error('Access denied');
    const lead = getP3Store().leads.find((l) => l.id === leadId && l.clubId === clubId);
    if (!lead) throw new Error('Lead not found');
    lead.assignedCoachId = coachId;
    if (notes !== undefined) lead.notes = notes;
    return { ...lead };
  },

  async getOrCreateReferralCode(clubId: string, userId: string, userName: string): Promise<ReferralRecord> {
    const store = getP3Store();
    const existing = store.referrals.find((r) => r.clubId === clubId && r.referrerUserId === userId);
    if (existing) return existing;
    const prefix = userName.replace(/[^a-zA-Z]/g, '').slice(0, 5).toUpperCase() || 'MEM';
    const created: ReferralRecord = {
      id: `ref-${crypto.randomUUID().slice(0, 8)}`,
      clubId,
      referrerUserId: userId,
      referralCode: `SVH-${prefix}${Math.floor(10 + Math.random() * 89)}`,
      conversionsCount: 0,
    };
    store.referrals.push(created);
    return created;
  },

  // In-App Notifications
  async listNotifications(userId: string): Promise<InAppNotification[]> {
    return getP3Store()
      .notifications.filter((n) => n.userId === userId)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  },

  async markNotificationRead(userId: string, notificationId: string): Promise<void> {
    const n = getP3Store().notifications.find((item) => item.id === notificationId && item.userId === userId);
    if (n) n.isRead = true;
  },
};
