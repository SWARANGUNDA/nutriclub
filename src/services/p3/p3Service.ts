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
  if (consents.length === 0) return true;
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

function mapOfferRow(o: Record<string, unknown>): ClubOffer {
  return {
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
  };
}

function mapChallengeRow(c: Record<string, unknown>): ClubChallenge {
  return {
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
  };
}

function mapStoryRow(s: Record<string, unknown>): ResultStory {
  const club = s.clubs as unknown as { name?: string } | null;
  return {
    id: s.id as string,
    clubId: s.club_id as string,
    userId: s.user_id as string,
    authorDisplayName: s.author_display_name as string,
    clubName: club?.name ?? 'SVH Nutrition Centre',
    title: s.title as string,
    storyText: s.story_text as string,
    rating: Number(s.rating),
    hasPhotos: Boolean(s.has_photos),
    moderationStatus: s.moderation_status as ResultStory['moderationStatus'],
    reportedCount: Number(s.reported_count ?? 0),
    createdAt: s.created_at as string,
  };
}

function mapLeadRow(l: Record<string, unknown>): LeadRecord {
  return {
    id: l.id as string,
    clubId: l.club_id as string,
    fullName: l.full_name as string,
    phone: l.phone as string,
    email: (l.email as string) ?? '',
    source: l.source as LeadRecord['source'],
    assignedCoachId: (l.assigned_coach_id as string) ?? null,
    preferredTrialDate: (l.preferred_trial_date as string) ?? '',
    status: l.status as LeadRecord['status'],
    notes: (l.notes as string) ?? '',
    createdAt: l.created_at as string,
  };
}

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
        offers: (offersRes.data ?? []).map((o) => mapOfferRow(o as Record<string, unknown>)),
        challenges: (chalsRes.data ?? []).map((c) => mapChallengeRow(c as Record<string, unknown>)),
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

  async listAllClubCampaigns(clubId: string, role: Exclude<AppRole, 'public'>): Promise<{
    offers: ClubOffer[];
    challenges: ClubChallenge[];
  }> {
    if (role !== 'club_admin') throw new Error('Club Admin required');
    const supabase = getSupabaseClient();
    if (supabase) {
      const [offersRes, chalsRes] = await Promise.all([
        supabase.from('offers').select('*').eq('club_id', clubId).order('created_at', { ascending: false }),
        supabase.from('challenges').select('*').eq('club_id', clubId).order('created_at', { ascending: false }),
      ]);
      return {
        offers: (offersRes.data ?? []).map((o) => mapOfferRow(o as Record<string, unknown>)),
        challenges: (chalsRes.data ?? []).map((c) => mapChallengeRow(c as Record<string, unknown>)),
      };
    }
    const store = getP3Store();
    return {
      offers: store.offers.filter((o) => o.clubId === clubId),
      challenges: store.challenges.filter((c) => c.clubId === clubId),
    };
  },

  async createOffer(
    clubId: string,
    role: Exclude<AppRole, 'public'>,
    input: Omit<ClubOffer, 'id' | 'clubId' | 'redemptionsCount' | 'isActive'>,
  ): Promise<ClubOffer> {
    if (role !== 'club_admin') throw new Error('Club Admin required');
    const supabase = getSupabaseClient();
    if (supabase) {
      const { data, error } = await supabase
        .from('offers')
        .insert({
          club_id: clubId,
          title: input.title,
          description: input.description,
          start_date: input.startDate,
          end_date: input.endDate,
          eligibility: input.eligibility,
          redemption_limit: input.redemptionLimit,
          terms_text: input.termsText,
          is_active: true,
        })
        .select('*')
        .single();
      if (error || !data) throw new Error(error?.message ?? 'Failed to create offer');
      return mapOfferRow(data as Record<string, unknown>);
    }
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

  async toggleOfferActive(clubId: string, role: Exclude<AppRole, 'public'>, offerId: string): Promise<ClubOffer> {
    if (role !== 'club_admin') throw new Error('Club Admin required');
    const supabase = getSupabaseClient();
    if (supabase) {
      const { data: curr } = await supabase.from('offers').select('*').eq('id', offerId).eq('club_id', clubId).single();
      if (!curr) throw new Error('Offer not found');
      const { data, error } = await supabase
        .from('offers')
        .update({ is_active: !curr.is_active })
        .eq('id', offerId)
        .eq('club_id', clubId)
        .select('*')
        .single();
      if (error || !data) throw new Error(error?.message ?? 'Failed to toggle offer');
      return mapOfferRow(data as Record<string, unknown>);
    }
    const offer = getP3Store().offers.find((o) => o.id === offerId && o.clubId === clubId);
    if (!offer) throw new Error('Offer not found');
    offer.isActive = !offer.isActive;
    return { ...offer };
  },

  async activateOffer(clubId: string, offerId: string, userId: string): Promise<void> {
    const supabase = getSupabaseClient();
    if (supabase) {
      const { error } = await supabase.from('offer_redemptions').insert({
        club_id: clubId,
        offer_id: offerId,
        user_id: userId,
      });
      if (error) throw new Error(error.message);
      return;
    }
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
    const supabase = getSupabaseClient();
    if (supabase) {
      const { data, error } = await supabase
        .from('challenges')
        .insert({
          club_id: clubId,
          title: input.title,
          description: input.description,
          duration_days: input.durationDays,
          rules_text: input.rulesText,
          start_date: input.startDate,
          end_date: input.endDate,
          is_active: true,
        })
        .select('*')
        .single();
      if (error || !data) throw new Error(error?.message ?? 'Failed to create challenge');
      return mapChallengeRow(data as Record<string, unknown>);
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

  async toggleChallengeActive(clubId: string, role: Exclude<AppRole, 'public'>, challengeId: string): Promise<ClubChallenge> {
    if (role !== 'club_admin') throw new Error('Club Admin required');
    const supabase = getSupabaseClient();
    if (supabase) {
      const { data: curr } = await supabase.from('challenges').select('*').eq('id', challengeId).eq('club_id', clubId).single();
      if (!curr) throw new Error('Challenge not found');
      const { data, error } = await supabase
        .from('challenges')
        .update({ is_active: !curr.is_active })
        .eq('id', challengeId)
        .eq('club_id', clubId)
        .select('*')
        .single();
      if (error || !data) throw new Error(error?.message ?? 'Failed to toggle challenge');
      return mapChallengeRow(data as Record<string, unknown>);
    }
    const chal = getP3Store().challenges.find((c) => c.id === challengeId && c.clubId === clubId);
    if (!chal) throw new Error('Challenge not found');
    chal.isActive = !chal.isActive;
    return { ...chal };
  },

  async enrollInChallenge(clubId: string, challengeId: string, userId: string): Promise<ChallengeEnrollment> {
    const supabase = getSupabaseClient();
    if (supabase) {
      const { data, error } = await supabase
        .from('challenge_participants')
        .upsert(
          { club_id: clubId, challenge_id: challengeId, user_id: userId, progress_pct: 10, completed: false },
          { onConflict: 'challenge_id,user_id' },
        )
        .select('*')
        .single();
      if (error || !data) throw new Error(error?.message ?? 'Failed to enroll');
      return {
        challengeId: data.challenge_id as string,
        userId: data.user_id as string,
        progressPct: Number(data.progress_pct),
        completed: Boolean(data.completed),
      };
    }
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
    const supabase = getSupabaseClient();
    if (supabase) {
      const { data, error } = await supabase
        .from('offer_redemptions')
        .select('redeemed_at, offers(*)')
        .eq('club_id', clubId)
        .eq('user_id', userId)
        .order('redeemed_at', { ascending: false });
      if (error) throw new Error(error.message);
      return (data ?? [])
        .map((r) => {
          const offer = r.offers as unknown as Record<string, unknown> | null;
          return offer ? { ...mapOfferRow(offer), redeemedAt: r.redeemed_at as string } : null;
        })
        .filter((x): x is ClubOffer & { redeemedAt: string } => Boolean(x));
    }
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
    const supabase = getSupabaseClient();
    if (supabase) {
      const [chalRes, enrRes] = await Promise.all([
        supabase.from('challenges').select('*').eq('club_id', clubId).eq('is_active', true),
        supabase.from('challenge_participants').select('*').eq('club_id', clubId).eq('user_id', userId),
      ]);
      const enrMap = new Map(
        (enrRes.data ?? []).map((e) => [e.challenge_id as string, e]),
      );
      return (chalRes.data ?? []).map((c) => {
        const enr = enrMap.get(c.id as string);
        return {
          ...mapChallengeRow(c as Record<string, unknown>),
          enrolled: Boolean(enr),
          progressPct: Number(enr?.progress_pct ?? 0),
          completed: Boolean(enr?.completed ?? false),
        };
      });
    }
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
    const clamped = Math.max(0, Math.min(100, Math.round(progressPct)));
    const completed = clamped >= 100;
    const supabase = getSupabaseClient();
    if (supabase) {
      const { data, error } = await supabase
        .from('challenge_participants')
        .upsert(
          { club_id: clubId, challenge_id: challengeId, user_id: userId, progress_pct: clamped, completed },
          { onConflict: 'challenge_id,user_id' },
        )
        .select('*')
        .single();
      if (error || !data) throw new Error(error?.message ?? 'Failed to update progress');
      return {
        challengeId: data.challenge_id as string,
        userId: data.user_id as string,
        progressPct: Number(data.progress_pct),
        completed: Boolean(data.completed),
      };
    }
    const store = getP3Store();
    const chal = store.challenges.find((c) => c.id === challengeId && c.clubId === clubId);
    if (!chal) throw new Error('Challenge not found');
    let enr = store.enrollments.find((e) => e.challengeId === challengeId && e.userId === userId);
    if (!enr) {
      enr = await this.enrollInChallenge(clubId, challengeId, userId);
    }
    enr.progressPct = clamped;
    enr.completed = completed;
    return { ...enr };
  },

  // Result Stories (Consent-Gated & Moderated)
  async listPublishedStories(clubId?: string): Promise<ResultStory[]> {
    const supabase = getSupabaseClient();
    if (supabase) {
      let query = supabase
        .from('result_stories')
        .select('*, clubs(name)')
        .eq('moderation_status', 'approved')
        .order('created_at', { ascending: false });
      if (clubId) query = query.eq('club_id', clubId);
      const { data, error } = await query;
      if (error) throw new Error(error.message);
      return (data ?? []).map((s) => mapStoryRow(s as Record<string, unknown>));
    }
    return getP3Store().stories.filter(
      (s) =>
        (!clubId || s.clubId === clubId) &&
        s.moderationStatus === 'approved' &&
        hasStoryConsent(s.clubId, s.userId),
    );
  },

  async listClubStoriesForModeration(clubId: string, role: Exclude<AppRole, 'public'>): Promise<ResultStory[]> {
    if (role !== 'club_admin') throw new Error('Club Admin required');
    const supabase = getSupabaseClient();
    if (supabase) {
      const { data, error } = await supabase
        .from('result_stories')
        .select('*, clubs(name)')
        .eq('club_id', clubId)
        .order('created_at', { ascending: false });
      if (error) throw new Error(error.message);
      return (data ?? []).map((s) => mapStoryRow(s as Record<string, unknown>));
    }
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
    const supabase = getSupabaseClient();
    if (supabase) {
      if (wantsPhotos) {
        const { data: photoOk } = await supabase.rpc('has_active_consent', {
          p_club_id: params.clubId,
          p_user_id: params.userId,
          p_category: 'before_after_photos',
        });
        if (!photoOk) {
          throw new Error('Before-and-after photos require explicit Before-and-After Photographs consent in Privacy & Consent.');
        }
      }
      const { data, error } = await supabase
        .from('result_stories')
        .insert({
          club_id: params.clubId,
          user_id: params.userId,
          author_display_name: params.authorDisplayName,
          title: params.title,
          story_text: params.storyText,
          rating: params.rating,
          has_photos: wantsPhotos,
          moderation_status: 'pending',
        })
        .select('*, clubs(name)')
        .single();
      if (error || !data) throw new Error(error?.message ?? 'Failed to submit story');
      return mapStoryRow(data as Record<string, unknown>);
    }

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
    const supabase = getSupabaseClient();
    if (supabase) {
      const { data, error } = await supabase
        .from('result_stories')
        .select('*, clubs(name)')
        .eq('club_id', clubId)
        .eq('user_id', userId)
        .order('created_at', { ascending: false });
      if (error) throw new Error(error.message);
      return (data ?? []).map((s) => mapStoryRow(s as Record<string, unknown>));
    }
    return getP3Store().stories.filter((s) => s.clubId === clubId && s.userId === userId);
  },

  async withdrawOwnStory(clubId: string, userId: string, storyId: string): Promise<ResultStory> {
    const supabase = getSupabaseClient();
    if (supabase) {
      const { data, error } = await supabase
        .from('result_stories')
        .update({ moderation_status: 'withdrawn' })
        .eq('id', storyId)
        .eq('club_id', clubId)
        .eq('user_id', userId)
        .select('*, clubs(name)')
        .single();
      if (error || !data) throw new Error(error?.message ?? 'Failed to withdraw story');
      return mapStoryRow(data as Record<string, unknown>);
    }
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
    const supabase = getSupabaseClient();
    if (supabase) {
      const { data, error } = await supabase
        .from('result_stories')
        .update({ moderation_status: status })
        .eq('id', storyId)
        .eq('club_id', clubId)
        .select('*, clubs(name)')
        .single();
      if (error || !data) throw new Error(error?.message ?? 'Failed to moderate story');
      return mapStoryRow(data as Record<string, unknown>);
    }
    const story = getP3Store().stories.find((s) => s.id === storyId && s.clubId === clubId);
    if (!story) throw new Error('Story not found');
    story.moderationStatus = status;
    return { ...story };
  },

  async reportStory(storyId: string): Promise<void> {
    const supabase = getSupabaseClient();
    if (supabase) {
      const { data: curr } = await supabase.from('result_stories').select('reported_count').eq('id', storyId).maybeSingle();
      if (curr) {
        await supabase
          .from('result_stories')
          .update({ reported_count: Number(curr.reported_count ?? 0) + 1 })
          .eq('id', storyId);
      }
      return;
    }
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
      return mapLeadRow(data as Record<string, unknown>);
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
    const supabase = getSupabaseClient();
    if (supabase) {
      const { data, error } = await supabase
        .from('leads')
        .select('*')
        .eq('club_id', clubId)
        .order('created_at', { ascending: false });
      if (error) throw new Error(error.message);
      return (data ?? []).map((l) => mapLeadRow(l as Record<string, unknown>));
    }
    return getP3Store().leads.filter((l) => l.clubId === clubId);
  },

  async updateLeadStatus(
    clubId: string,
    role: Exclude<AppRole, 'public'>,
    leadId: string,
    status: LeadRecord['status'],
  ): Promise<LeadRecord> {
    if (role !== 'club_admin' && role !== 'coach') throw new Error('Access denied');
    const supabase = getSupabaseClient();
    if (supabase) {
      const { data, error } = await supabase
        .from('leads')
        .update({ status })
        .eq('id', leadId)
        .eq('club_id', clubId)
        .select('*')
        .single();
      if (error || !data) throw new Error(error?.message ?? 'Failed to update lead status');
      return mapLeadRow(data as Record<string, unknown>);
    }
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
    const supabase = getSupabaseClient();
    if (supabase) {
      const patch: Record<string, unknown> = { assigned_coach_id: coachId };
      if (notes !== undefined) patch.notes = notes;
      const { data, error } = await supabase
        .from('leads')
        .update(patch)
        .eq('id', leadId)
        .eq('club_id', clubId)
        .select('*')
        .single();
      if (error || !data) throw new Error(error?.message ?? 'Failed to update lead');
      return mapLeadRow(data as Record<string, unknown>);
    }
    const lead = getP3Store().leads.find((l) => l.id === leadId && l.clubId === clubId);
    if (!lead) throw new Error('Lead not found');
    lead.assignedCoachId = coachId;
    if (notes !== undefined) lead.notes = notes;
    return { ...lead };
  },

  async getOrCreateReferralCode(clubId: string, userId: string, userName: string): Promise<ReferralRecord> {
    const supabase = getSupabaseClient();
    if (supabase) {
      const { data: existing } = await supabase
        .from('referrals')
        .select('*')
        .eq('club_id', clubId)
        .eq('referrer_user_id', userId)
        .maybeSingle();
      if (existing) {
        return {
          id: existing.id as string,
          clubId: existing.club_id as string,
          referrerUserId: existing.referrer_user_id as string,
          referralCode: existing.referral_code as string,
          conversionsCount: Number(existing.conversions_count ?? 0),
        };
      }
      const prefix = userName.replace(/[^a-zA-Z]/g, '').slice(0, 5).toUpperCase() || 'MEM';
      const code = `SVH-${prefix}${Math.floor(10 + Math.random() * 89)}`;
      const { data, error } = await supabase
        .from('referrals')
        .insert({ club_id: clubId, referrer_user_id: userId, referral_code: code })
        .select('*')
        .single();
      if (error || !data) throw new Error(error?.message ?? 'Failed to create referral code');
      return {
        id: data.id as string,
        clubId: data.club_id as string,
        referrerUserId: data.referrer_user_id as string,
        referralCode: data.referral_code as string,
        conversionsCount: Number(data.conversions_count ?? 0),
      };
    }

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
    const supabase = getSupabaseClient();
    if (supabase) {
      const { data, error } = await supabase
        .from('notifications')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: false })
        .limit(30);
      if (error) throw new Error(error.message);
      return (data ?? []).map((n) => ({
        id: n.id as string,
        clubId: (n.club_id as string) ?? null,
        userId: n.user_id as string,
        category: n.category as InAppNotification['category'],
        title: n.title as string,
        body: n.body as string,
        isRead: Boolean(n.is_read),
        createdAt: n.created_at as string,
      }));
    }
    return getP3Store()
      .notifications.filter((n) => n.userId === userId)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  },

  async markNotificationRead(userId: string, notificationId: string): Promise<void> {
    const supabase = getSupabaseClient();
    if (supabase) {
      await supabase
        .from('notifications')
        .update({ is_read: true })
        .eq('id', notificationId)
        .eq('user_id', userId);
      return;
    }
    const n = getP3Store().notifications.find((item) => item.id === notificationId && item.userId === userId);
    if (n) n.isRead = true;
  },
};
