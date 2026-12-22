import { assertDemoAllowed, getSupabaseClient } from '@/lib/supabase';
import { CLUB_A_ID } from '@/services/p0/syntheticStore';
import { getP1Store } from '@/services/p1/p1SyntheticData';
import type {
  ClubEventRecord,
  CommunityPoll,
  CustomerFeedbackRecord,
  GiftCardRecord,
  HabitLog,
  LoyaltySummary,
  LoyaltyTier,
  PointsLedgerEntry,
  TeamChallengeItem,
  WellnessGoal,
} from '@/types/p9';

export interface P9SyntheticStore {
  habitLogs: HabitLog[];
  goals: WellnessGoal[];
  pointsLedger: PointsLedgerEntry[];
  giftCards: GiftCardRecord[];
  polls: Array<{ id: string; clubId: string; question: string; options: string[]; isActive: boolean; votes: Record<string, number> }>;
  events: Array<{ id: string; clubId: string; title: string; description: string; eventDate: string; capacity: number; attendees: string[] }>;
  feedback: CustomerFeedbackRecord[];
  challenges: TeamChallengeItem[];
}

function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

function createInitialP9Store(): P9SyntheticStore {
  const today = todayIso();
  return {
    habitLogs: [
      { id: 'hab-1', clubId: CLUB_A_ID, userId: 'u-cust-a', logDate: today, waterGlasses: 6, sleepHours: 7.5, stepsCount: 6200, mealNotes: 'Morning Formula 1 shake, dal-roti lunch, sprout salad evening.' },
    ],
    goals: [
      { id: 'goal-1', clubId: CLUB_A_ID, userId: 'u-cust-a', targetWaterGlasses: 8, targetSleepHours: 7.5, targetSteps: 8000, targetWeeklyCheckins: 5 },
    ],
    pointsLedger: [
      { id: 'pts-1', clubId: CLUB_A_ID, userId: 'u-cust-a', pointsDelta: 120, reason: 'Monthly attendance consistency bonus', category: 'attendance', createdAt: new Date(Date.now() - 86400_000 * 3).toISOString() },
      { id: 'pts-2', clubId: CLUB_A_ID, userId: 'u-cust-a', pointsDelta: 50, reason: 'Referred a friend who completed trial', category: 'referral', createdAt: new Date(Date.now() - 86400_000 * 2).toISOString() },
      { id: 'pts-3', clubId: CLUB_A_ID, userId: 'u-cust-a', pointsDelta: 25, reason: 'Birthday wellness perk (configurable)', category: 'birthday', createdAt: new Date(Date.now() - 86400_000).toISOString() },
    ],
    giftCards: [
      { id: 'gc-1', clubId: CLUB_A_ID, code: 'SVH-GIFT-500', valuePaise: 50000, balancePaise: 50000, status: 'active', issuedToUserId: 'u-cust-a' },
    ],
    polls: [
      {
        id: 'poll-1',
        clubId: CLUB_A_ID,
        question: 'Which weekend community activity should SVH host next?',
        options: ['5K Morning Walk', 'Healthy South-Indian Breakfast Workshop', 'Evening Yoga Flow'],
        isActive: true,
        votes: { 'u-coach-a': 1, 'u-cust-a': 0 },
      },
    ],
    events: [
      {
        id: 'evt-1',
        clubId: CLUB_A_ID,
        title: 'Sunday Sunrise Walk & Afresh Social',
        description: 'Open to members & families. Light stretching + hydration check.',
        eventDate: new Date(Date.now() + 86400_000 * 5).toISOString(),
        capacity: 40,
        attendees: ['u-coach-a'],
      },
    ],
    feedback: [
      { id: 'fb-1', clubId: CLUB_A_ID, userId: 'u-cust-a', userLabel: 'Aarav R.', rating: 5, comment: 'Friendly morning club energy and helpful Afresh options!', createdAt: new Date(Date.now() - 86400_000 * 2).toISOString() },
    ],
    challenges: [
      { id: 'ch-m1', clubId: CLUB_A_ID, title: '21-Day Hydration Streak', type: 'monthly', progressPct: 68, participantsCount: 18, rewardPoints: 100, joined: true },
      { id: 'ch-t1', clubId: CLUB_A_ID, title: 'Team Morning Movers (10K Steps)', type: 'team', teamName: 'Green Sprouts Squad', progressPct: 54, participantsCount: 9, rewardPoints: 150, joined: false },
    ],
  };
}

let p9Store = createInitialP9Store();
export function resetP9Store(): void {
  p9Store = createInitialP9Store();
}

export function computeLoyaltyTier(points: number): { tier: LoyaltyTier; nextTierPoints: number | null } {
  if (points >= 500) return { tier: 'Platinum', nextTierPoints: null };
  if (points >= 250) return { tier: 'Gold', nextTierPoints: 500 };
  if (points >= 100) return { tier: 'Silver', nextTierPoints: 250 };
  return { tier: 'Starter', nextTierPoints: 100 };
}

export function computeAttendanceStreak(dates: string[]): number {
  const unique = Array.from(new Set(dates)).sort().reverse();
  if (unique.length === 0) return 0;
  let streak = 1;
  for (let i = 0; i < unique.length - 1; i++) {
    const curr = new Date(`${unique[i]}T00:00:00Z`).getTime();
    const prev = new Date(`${unique[i + 1]}T00:00:00Z`).getTime();
    if (Math.round((curr - prev) / 86400_000) === 1) streak++;
    else break;
  }
  return streak;
}

export function buildDigitalCertificateHtml(params: {
  memberName: string;
  clubName: string;
  achievement: string;
  issuedOn: string;
  verificationCode: string;
}): string {
  const safe = (v: string) =>
    v.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  return `<!DOCTYPE html>
<html lang="en">
<head><meta charset="utf-8"><title>SVH 360 Certificate</title>
<style>
  body { font-family: Inter, system-ui, sans-serif; background: #F6F8F7; padding: 32px; color: #17251F; }
  .cert { max-width: 720px; margin: auto; background: #fff; border: 6px solid #153F32; border-radius: 20px; padding: 48px; text-align: center; box-shadow: 0 12px 32px rgba(21,63,50,0.08); }
  .brand { color: #29966C; font-weight: 800; letter-spacing: 0.08em; text-transform: uppercase; font-size: 13px; }
  h1 { font-size: 32px; color: #153F32; margin: 12px 0; }
  .name { font-size: 28px; font-weight: 700; margin: 20px 0 8px; border-bottom: 2px solid #CBE2D6; display: inline-block; padding: 0 24px 6px; }
  .meta { font-size: 12px; color: #4A6359; margin-top: 28px; }
</style></head>
<body><div class="cert">
  <div class="brand">${safe(params.clubName)} • SVH 360</div>
  <h1>Certificate of Consistency</h1>
  <p>Proudly awarded to</p>
  <div class="name">${safe(params.memberName)}</div>
  <p style="margin-top:16px;font-size:16px;">For completing: <strong>${safe(params.achievement)}</strong></p>
  <div class="meta">Issued ${safe(params.issuedOn)} • Ref: ${safe(params.verificationCode)}<br/>Participation &amp; consistency recognition only — no body metrics disclosed.</div>
</div></body></html>`;
}

export const p9Service = {
  async getTodayHabitLog(clubId: string, userId: string, date = todayIso()): Promise<HabitLog> {
    const supabase = getSupabaseClient();
    if (supabase) {
      const { data } = await supabase
        .from('habit_logs')
        .select('*')
        .eq('club_id', clubId)
        .eq('user_id', userId)
        .eq('log_date', date)
        .maybeSingle();
      if (data) {
        return {
          id: data.id,
          clubId: data.club_id,
          userId: data.user_id,
          logDate: data.log_date,
          waterGlasses: Number(data.water_glasses),
          sleepHours: Number(data.sleep_hours),
          stepsCount: Number(data.steps_count),
          mealNotes: data.meal_notes ?? '',
        };
      }
    }
    assertDemoAllowed('p9.getTodayHabitLog');
    const existing = p9Store.habitLogs.find((h) => h.clubId === clubId && h.userId === userId && h.logDate === date);
    return existing ? { ...existing } : { id: `hab-${date}`, clubId, userId, logDate: date, waterGlasses: 0, sleepHours: 0, stepsCount: 0, mealNotes: '' };
  },

  async saveHabitLog(
    clubId: string,
    userId: string,
    input: Omit<HabitLog, 'id' | 'clubId' | 'userId'>,
  ): Promise<{ log: HabitLog; pointsAwarded: number }> {
    const clamped: Omit<HabitLog, 'id' | 'clubId' | 'userId'> = {
      logDate: input.logDate,
      waterGlasses: Math.min(30, Math.max(0, Math.trunc(input.waterGlasses))),
      sleepHours: Math.min(24, Math.max(0, Number(input.sleepHours.toFixed(1)))),
      stepsCount: Math.min(100000, Math.max(0, Math.trunc(input.stepsCount))),
      mealNotes: input.mealNotes.slice(0, 600),
    };
    const supabase = getSupabaseClient();
    if (supabase) {
      const { data, error } = await supabase.rpc('log_habit_and_award_points', {
        p_club_id: clubId,
        p_log_date: clamped.logDate,
        p_water_glasses: clamped.waterGlasses,
        p_sleep_hours: clamped.sleepHours,
        p_steps_count: clamped.stepsCount,
        p_meal_notes: clamped.mealNotes,
      });
      if (error) throw new Error(error.message);
      return {
        log: {
          id: data.id,
          clubId: data.club_id,
          userId: data.user_id,
          logDate: data.log_date,
          waterGlasses: Number(data.water_glasses),
          sleepHours: Number(data.sleep_hours),
          stepsCount: Number(data.steps_count),
          mealNotes: data.meal_notes ?? '',
        },
        pointsAwarded: clamped.waterGlasses >= 6 || clamped.stepsCount >= 5000 ? 10 : 0,
      };
    }

    assertDemoAllowed('p9.saveHabitLog');
    const idx = p9Store.habitLogs.findIndex((h) => h.clubId === clubId && h.userId === userId && h.logDate === clamped.logDate);
    const saved: HabitLog = { ...clamped, id: idx >= 0 ? p9Store.habitLogs[idx]!.id : `hab-${crypto.randomUUID().slice(0, 8)}`, clubId, userId };
    if (idx >= 0) p9Store.habitLogs[idx] = saved;
    else p9Store.habitLogs.unshift(saved);

    const reason = `Daily habit check-in ${clamped.logDate}`;
    const already = p9Store.pointsLedger.some((p) => p.clubId === clubId && p.userId === userId && p.reason === reason);
    let pointsAwarded = 0;
    if (!already && (clamped.waterGlasses >= 6 || clamped.stepsCount >= 5000)) {
      p9Store.pointsLedger.unshift({
        id: `pts-${crypto.randomUUID().slice(0, 8)}`,
        clubId,
        userId,
        pointsDelta: 10,
        reason,
        category: 'habit',
        createdAt: new Date().toISOString(),
      });
      pointsAwarded = 10;
    }
    return { log: { ...saved }, pointsAwarded };
  },

  async getGoal(clubId: string, userId: string): Promise<WellnessGoal> {
    const g = p9Store.goals.find((x) => x.clubId === clubId && x.userId === userId);
    return g ? { ...g } : { id: `goal-${userId}`, clubId, userId, targetWaterGlasses: 8, targetSleepHours: 7.5, targetSteps: 8000, targetWeeklyCheckins: 5 };
  },

  async saveGoal(goal: WellnessGoal): Promise<WellnessGoal> {
    const idx = p9Store.goals.findIndex((x) => x.clubId === goal.clubId && x.userId === goal.userId);
    if (idx >= 0) p9Store.goals[idx] = { ...goal };
    else p9Store.goals.push({ ...goal });
    return { ...goal };
  },

  async getPointsLedger(clubId: string, userId: string): Promise<PointsLedgerEntry[]> {
    const supabase = getSupabaseClient();
    if (supabase) {
      const { data } = await supabase
        .from('points_ledger')
        .select('*')
        .eq('club_id', clubId)
        .eq('user_id', userId)
        .order('created_at', { ascending: false });
      if (data) {
        return data.map((r) => ({
          id: r.id,
          clubId: r.club_id,
          userId: r.user_id,
          pointsDelta: Number(r.points_delta),
          reason: r.reason,
          category: r.category,
          createdAt: r.created_at,
        }));
      }
    }
    assertDemoAllowed('p9.getPointsLedger');
    return p9Store.pointsLedger.filter((p) => p.clubId === clubId && p.userId === userId).map((p) => ({ ...p }));
  },

  async getLoyaltySummary(clubId: string, userId: string): Promise<LoyaltySummary> {
    const ledger = await this.getPointsLedger(clubId, userId);
    const totalPoints = ledger.filter((l) => l.pointsDelta > 0).reduce((s, l) => s + l.pointsDelta, 0);
    const redeemablePoints = Math.max(0, ledger.reduce((s, l) => s + l.pointsDelta, 0));
    const { tier, nextTierPoints } = computeLoyaltyTier(totalPoints);

    const p1 = getP1Store();
    const customer = p1.customers.find((c) => c.clubId === clubId && c.userId === userId);
    const dates = customer
      ? p1.attendance.filter((a) => a.clubId === clubId && a.customerId === customer.id && a.status !== 'voided').map((a) => a.checkInDate)
      : [];
    const attendanceStreakDays = computeAttendanceStreak(dates);
    const habitCount = p9Store.habitLogs.filter((h) => h.clubId === clubId && h.userId === userId && h.waterGlasses >= 6).length;

    return {
      totalPoints,
      redeemablePoints,
      tier,
      nextTierPoints,
      attendanceStreakDays,
      badges: [
        { code: 'first-habit', label: 'Hydration Starter', earned: habitCount >= 1, requirement: 'Log 6+ glasses of water' },
        { code: 'streak-3', label: '3-Day Consistency', earned: attendanceStreakDays >= 3 || totalPoints >= 100, requirement: '3-day streak or 100+ pts' },
        { code: 'referral-ally', label: 'Community Builder', earned: ledger.some((l) => l.category === 'referral'), requirement: 'Genuine member referral' },
        { code: 'gold-club', label: 'Gold Wellness Member', earned: totalPoints >= 250, requirement: 'Reach 250 wellness points' },
      ],
    };
  },

  async listGiftCards(clubId: string, userId?: string): Promise<GiftCardRecord[]> {
    const supabase = getSupabaseClient();
    if (supabase) {
      let query = supabase.from('gift_cards').select('*').eq('club_id', clubId).order('created_at', { ascending: false });
      if (userId) query = query.eq('issued_to_user_id', userId);
      const { data, error } = await query;
      if (error) throw new Error(error.message);
      return (data ?? []).map((g) => ({
        id: g.id,
        clubId: g.club_id,
        code: g.code,
        valuePaise: Number(g.value_paise),
        balancePaise: Number(g.balance_paise),
        status: g.status,
        issuedToUserId: g.issued_to_user_id ?? undefined,
      }));
    }
    assertDemoAllowed('p9.listGiftCards');
    return p9Store.giftCards
      .filter((g) => g.clubId === clubId && (!userId || g.issuedToUserId === userId))
      .map((g) => ({ ...g }));
  },

  async issueGiftCard(clubId: string, code: string, valuePaise: number): Promise<GiftCardRecord> {
    const cleanCode = code.trim().toUpperCase();
    if (!cleanCode || valuePaise <= 0) throw new Error('Valid gift card code and positive value required.');
    const supabase = getSupabaseClient();
    if (supabase) {
      const { data, error } = await supabase
        .from('gift_cards')
        .insert({ club_id: clubId, code: cleanCode, value_paise: Math.trunc(valuePaise), balance_paise: Math.trunc(valuePaise), status: 'active' })
        .select('*')
        .single();
      if (error) throw new Error(error.message);
      return { id: data.id, clubId: data.club_id, code: data.code, valuePaise: Number(data.value_paise), balancePaise: Number(data.balance_paise), status: data.status };
    }
    assertDemoAllowed('p9.issueGiftCard');
    const card: GiftCardRecord = {
      id: `gc-${crypto.randomUUID().slice(0, 8)}`,
      clubId,
      code: cleanCode,
      valuePaise: Math.trunc(valuePaise),
      balancePaise: Math.trunc(valuePaise),
      status: 'active',
    };
    p9Store.giftCards.unshift(card);
    return { ...card };
  },

  async listChallenges(clubId: string): Promise<TeamChallengeItem[]> {
    const supabase = getSupabaseClient();
    if (supabase) {
      const { data, error } = await supabase.from('challenges').select('*').eq('club_id', clubId).eq('is_active', true);
      if (error) throw new Error(error.message);
      return (data ?? []).map((c) => ({
        id: c.id,
        clubId: c.club_id,
        title: c.title,
        type: 'monthly',
        progressPct: 0,
        participantsCount: 0,
        rewardPoints: 0,
        joined: false,
      }));
    }
    assertDemoAllowed('p9.listChallenges');
    return p9Store.challenges.filter((c) => c.clubId === clubId).map((c) => ({ ...c }));
  },

  async toggleChallengeJoin(clubId: string, challengeId: string): Promise<TeamChallengeItem> {
    const supabase = getSupabaseClient();
    if (supabase) {
      const { data: userRes } = await supabase.auth.getUser();
      const { data: existing } = await supabase.from('challenge_participants').select('id').eq('club_id', clubId).eq('challenge_id', challengeId).eq('user_id', userRes.user?.id ?? '').maybeSingle();
      if (existing) {
        await supabase.from('challenge_participants').delete().eq('id', existing.id);
      } else {
        await supabase.from('challenge_participants').insert({ club_id: clubId, challenge_id: challengeId, user_id: userRes.user?.id });
      }
      return { id: challengeId, clubId, title: '', type: 'monthly', progressPct: 0, participantsCount: 0, rewardPoints: 0, joined: !existing };
    }
    assertDemoAllowed('p9.toggleChallengeJoin');
    const ch = p9Store.challenges.find((c) => c.clubId === clubId && c.id === challengeId);
    if (!ch) throw new Error('Challenge not found.');
    ch.joined = !ch.joined;
    ch.participantsCount += ch.joined ? 1 : -1;
    return { ...ch };
  },

  async listPolls(clubId: string, userId: string): Promise<CommunityPoll[]> {
    const supabase = getSupabaseClient();
    if (supabase) {
      const { data: polls, error } = await supabase.from('community_polls').select('*, poll_votes(user_id, option_index)').eq('club_id', clubId);
      if (error) throw new Error(error.message);
      return (polls ?? []).map((p) => {
        const opts = Array.isArray(p.options_json) ? (p.options_json as string[]) : [];
        const votes = (p.poll_votes as Array<{ user_id: string; option_index: number }>) ?? [];
        return {
          id: p.id,
          clubId: p.club_id,
          question: p.question,
          options: opts,
          voteCounts: opts.map((_, idx) => votes.filter((v) => v.option_index === idx).length),
          myVoteIndex: votes.find((v) => v.user_id === userId)?.option_index ?? null,
          isActive: Boolean(p.is_active),
        };
      });
    }
    assertDemoAllowed('p9.listPolls');
    return p9Store.polls
      .filter((p) => p.clubId === clubId)
      .map((p) => {
        const voteCounts = p.options.map((_, idx) => Object.values(p.votes).filter((v) => v === idx).length);
        return {
          id: p.id,
          clubId: p.clubId,
          question: p.question,
          options: [...p.options],
          voteCounts,
          myVoteIndex: p.votes[userId] ?? null,
          isActive: p.isActive,
        };
      });
  },

  async votePoll(clubId: string, pollId: string, userId: string, optionIndex: number): Promise<void> {
    const supabase = getSupabaseClient();
    if (supabase) {
      const { error } = await supabase.from('poll_votes').upsert({ club_id: clubId, poll_id: pollId, user_id: userId, option_index: optionIndex }, { onConflict: 'poll_id,user_id' });
      if (error) throw new Error(error.message);
      return;
    }
    assertDemoAllowed('p9.votePoll');
    const poll = p9Store.polls.find((p) => p.clubId === clubId && p.id === pollId);
    if (!poll || optionIndex < 0 || optionIndex >= poll.options.length) throw new Error('Invalid poll option.');
    poll.votes[userId] = optionIndex;
  },

  async listEvents(clubId: string, userId: string): Promise<ClubEventRecord[]> {
    const supabase = getSupabaseClient();
    if (supabase) {
      const { data, error } = await supabase.from('club_events').select('*, event_registrations(user_id)').eq('club_id', clubId).order('event_date', { ascending: true });
      if (error) throw new Error(error.message);
      return (data ?? []).map((e) => {
        const regs = (e.event_registrations as Array<{ user_id: string }>) ?? [];
        return {
          id: e.id,
          clubId: e.club_id,
          title: e.title,
          description: e.description,
          eventDate: e.event_date,
          capacity: Number(e.capacity),
          registeredCount: regs.length,
          isRegistered: regs.some((r) => r.user_id === userId),
        };
      });
    }
    assertDemoAllowed('p9.listEvents');
    return p9Store.events
      .filter((e) => e.clubId === clubId)
      .map((e) => ({
        id: e.id,
        clubId: e.clubId,
        title: e.title,
        description: e.description,
        eventDate: e.eventDate,
        capacity: e.capacity,
        registeredCount: e.attendees.length,
        isRegistered: e.attendees.includes(userId),
      }));
  },

  async toggleEventRegistration(clubId: string, eventId: string, userId: string): Promise<void> {
    const supabase = getSupabaseClient();
    if (supabase) {
      const { data: existing } = await supabase.from('event_registrations').select('id').eq('event_id', eventId).eq('user_id', userId).maybeSingle();
      if (existing) {
        await supabase.from('event_registrations').delete().eq('id', existing.id);
      } else {
        const { error } = await supabase.from('event_registrations').insert({ club_id: clubId, event_id: eventId, user_id: userId });
        if (error) throw new Error(error.message);
      }
      return;
    }
    assertDemoAllowed('p9.toggleEventRegistration');
    const evt = p9Store.events.find((e) => e.clubId === clubId && e.id === eventId);
    if (!evt) throw new Error('Event not found.');
    const idx = evt.attendees.indexOf(userId);
    if (idx >= 0) evt.attendees.splice(idx, 1);
    else if (evt.attendees.length < evt.capacity) evt.attendees.push(userId);
    else throw new Error('Event capacity reached.');
  },

  async listFeedback(clubId: string): Promise<CustomerFeedbackRecord[]> {
    const supabase = getSupabaseClient();
    if (supabase) {
      const { data, error } = await supabase.from('customer_feedback').select('*').eq('club_id', clubId).order('created_at', { ascending: false });
      if (error) throw new Error(error.message);
      return (data ?? []).map((f) => ({
        id: f.id,
        clubId: f.club_id,
        userId: f.user_id,
        userLabel: 'Club Member',
        rating: Number(f.rating),
        comment: f.comment,
        createdAt: f.created_at,
      }));
    }
    assertDemoAllowed('p9.listFeedback');
    return p9Store.feedback.filter((f) => f.clubId === clubId).map((f) => ({ ...f }));
  },

  async submitFeedback(clubId: string, userId: string, userLabel: string, rating: number, comment: string): Promise<CustomerFeedbackRecord> {
    const safeRating = Math.min(5, Math.max(1, Math.trunc(rating)));
    if (!comment.trim()) throw new Error('Please enter your feedback comment.');
    const supabase = getSupabaseClient();
    if (supabase) {
      const { data, error } = await supabase
        .from('customer_feedback')
        .insert({ club_id: clubId, user_id: userId, rating: safeRating, comment: comment.trim().slice(0, 500) })
        .select('*')
        .single();
      if (error) throw new Error(error.message);
      return { id: data.id, clubId: data.club_id, userId: data.user_id, userLabel, rating: Number(data.rating), comment: data.comment, createdAt: data.created_at };
    }
    assertDemoAllowed('p9.submitFeedback');
    const row: CustomerFeedbackRecord = {
      id: `fb-${crypto.randomUUID().slice(0, 8)}`,
      clubId,
      userId,
      userLabel,
      rating: safeRating,
      comment: comment.trim().slice(0, 500),
      createdAt: new Date().toISOString(),
    };
    p9Store.feedback.unshift(row);
    return { ...row };
  },
};
