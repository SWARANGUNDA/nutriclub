import * as React from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Award,
  CalendarDays,
  CheckCircle2,
  Droplets,
  Flame,
  Footprints,
  Gift,
  MessageSquareHeart,
  Moon,
  Printer,
  Star,
  Target,
  Trophy,
  Vote,
} from 'lucide-react';
import { useAuth } from '@/providers/AuthProvider';
import { buildDigitalCertificateHtml, p9Service } from '@/services/p9/p9Service';
import { formatPaiseToInr, formatShortDate } from '@/lib/utils';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Input, Textarea } from '@/components/ui/FormControls';
import { useToast } from '@/components/shared/ToastProvider';

type TabKey = 'habits' | 'rewards' | 'community' | 'feedback';

export function EngagementHubPage() {
  const { session } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const clubId = session?.activeClubId ?? '';
  const userId = session?.user.id ?? '';
  const isAdmin = session?.activeRole === 'club_admin';
  const clubName = session?.memberships.find((m) => m.clubId === clubId)?.clubName ?? 'SVH Nutrition Centre';

  const [tab, setTab] = React.useState<TabKey>('habits');
  const [water, setWater] = React.useState(6);
  const [sleep, setSleep] = React.useState(7.5);
  const [steps, setSteps] = React.useState(6200);
  const [mealNotes, setMealNotes] = React.useState('');
  const [newGcCode, setNewGcCode] = React.useState('');
  const [newGcRupees, setNewGcRupees] = React.useState('500');
  const [rating, setRating] = React.useState(5);
  const [comment, setComment] = React.useState('');

  const habitQuery = useQuery({
    queryKey: ['p9-habit', clubId, userId],
    queryFn: () => p9Service.getTodayHabitLog(clubId, userId),
    enabled: Boolean(clubId && userId),
  });
  const goalQuery = useQuery({
    queryKey: ['p9-goal', clubId, userId],
    queryFn: () => p9Service.getGoal(clubId, userId),
    enabled: Boolean(clubId && userId),
  });
  const loyaltyQuery = useQuery({
    queryKey: ['p9-loyalty', clubId, userId],
    queryFn: () => p9Service.getLoyaltySummary(clubId, userId),
    enabled: Boolean(clubId && userId),
  });
  const ledgerQuery = useQuery({
    queryKey: ['p9-ledger', clubId, userId],
    queryFn: () => p9Service.getPointsLedger(clubId, userId),
    enabled: Boolean(clubId && userId),
  });
  const giftCardsQuery = useQuery({
    queryKey: ['p9-giftcards', clubId, userId, isAdmin],
    queryFn: () => p9Service.listGiftCards(clubId, isAdmin ? undefined : userId),
    enabled: Boolean(clubId),
  });
  const challengesQuery = useQuery({
    queryKey: ['p9-challenges', clubId],
    queryFn: () => p9Service.listChallenges(clubId),
    enabled: Boolean(clubId),
  });
  const pollsQuery = useQuery({
    queryKey: ['p9-polls', clubId, userId],
    queryFn: () => p9Service.listPolls(clubId, userId),
    enabled: Boolean(clubId && userId),
  });
  const eventsQuery = useQuery({
    queryKey: ['p9-events', clubId, userId],
    queryFn: () => p9Service.listEvents(clubId, userId),
    enabled: Boolean(clubId && userId),
  });
  const feedbackQuery = useQuery({
    queryKey: ['p9-feedback', clubId],
    queryFn: () => p9Service.listFeedback(clubId),
    enabled: Boolean(clubId),
  });

  React.useEffect(() => {
    if (habitQuery.data) {
      setWater(habitQuery.data.waterGlasses);
      setSleep(habitQuery.data.sleepHours);
      setSteps(habitQuery.data.stepsCount);
      setMealNotes(habitQuery.data.mealNotes);
    }
  }, [habitQuery.data]);

  const saveHabitMutation = useMutation({
    mutationFn: () =>
      p9Service.saveHabitLog(clubId, userId, {
        logDate: new Date().toISOString().slice(0, 10),
        waterGlasses: water,
        sleepHours: sleep,
        stepsCount: steps,
        mealNotes,
      }),
    onSuccess: (res) => {
      void queryClient.invalidateQueries({ queryKey: ['p9-habit'] });
      void queryClient.invalidateQueries({ queryKey: ['p9-loyalty'] });
      void queryClient.invalidateQueries({ queryKey: ['p9-ledger'] });
      toast({
        title: res.pointsAwarded > 0 ? `Habits saved! +${res.pointsAwarded} pts awarded` : 'Habits updated',
        description: 'Participation rewarded while keeping body measurements private.',
        variant: 'success',
      });
    },
  });

  const issueGcMutation = useMutation({
    mutationFn: () => p9Service.issueGiftCard(clubId, newGcCode, Math.round(Number(newGcRupees) * 100)),
    onSuccess: () => {
      setNewGcCode('');
      void queryClient.invalidateQueries({ queryKey: ['p9-giftcards'] });
      toast({ title: 'Gift card issued', variant: 'success' });
    },
    onError: (e) => toast({ title: 'Failed', description: e instanceof Error ? e.message : 'Check input', variant: 'error' }),
  });

  const challengeMutation = useMutation({
    mutationFn: (id: string) => p9Service.toggleChallengeJoin(clubId, id),
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: ['p9-challenges'] }),
  });

  const voteMutation = useMutation({
    mutationFn: ({ pollId, idx }: { pollId: string; idx: number }) => p9Service.votePoll(clubId, pollId, userId, idx),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['p9-polls'] });
      toast({ title: 'Vote recorded', variant: 'success' });
    },
  });

  const eventMutation = useMutation({
    mutationFn: (eventId: string) => p9Service.toggleEventRegistration(clubId, eventId, userId),
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: ['p9-events'] }),
    onError: (e) => toast({ title: 'Event error', description: e instanceof Error ? e.message : 'Full', variant: 'error' }),
  });

  const feedbackMutation = useMutation({
    mutationFn: () =>
      p9Service.submitFeedback(clubId, userId, session?.user.fullName.split(' (')[0] ?? 'Member', rating, comment),
    onSuccess: () => {
      setComment('');
      void queryClient.invalidateQueries({ queryKey: ['p9-feedback'] });
      toast({ title: 'Thank you for your feedback!', variant: 'success' });
    },
    onError: (e) => toast({ title: 'Feedback error', description: e instanceof Error ? e.message : 'Invalid', variant: 'error' }),
  });

  const handlePrintCertificate = () => {
    const html = buildDigitalCertificateHtml({
      memberName: session?.user.fullName.split(' (')[0] ?? 'SVH Member',
      clubName,
      achievement: `${loyaltyQuery.data?.tier ?? 'Starter'} Consistency Milestone (${loyaltyQuery.data?.totalPoints ?? 0} Wellness Points)`,
      issuedOn: new Date().toISOString().slice(0, 10),
      verificationCode: `SVH-CERT-${crypto.randomUUID().slice(0, 8).toUpperCase()}`,
    });
    const w = window.open('', '_blank', 'width=840,height=640');
    if (w) {
      w.document.open();
      w.document.write(html);
      w.document.close();
      w.print();
    }
  };

  if (!session) return null;
  const loyalty = loyaltyQuery.data;
  const goal = goalQuery.data;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-ink">Engagement &amp; Habits Hub</h1>
          <p className="text-sm text-ink-muted">
            Daily routines, consistency streaks, loyalty rewards &amp; community activities — body metrics always remain private.
          </p>
        </div>
        <Button size="sm" variant="outline" onClick={handlePrintCertificate}>
          <Printer className="h-4 w-4" />
          Digital Certificate
        </Button>
      </div>

      {/* Loyalty KPI Strip */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Card className="border-[#D4EDE0] bg-[#EEF9F3]">
          <CardHeader className="pb-3">
            <CardDescription className="flex items-center justify-between text-xs text-ink">
              <span>Loyalty Tier</span>
              <Trophy className="h-4 w-4 text-[#157F49]" />
            </CardDescription>
            <CardTitle className="text-2xl text-brand-primary">{loyalty?.tier ?? 'Starter'}</CardTitle>
          </CardHeader>
        </Card>
        <Card className="border-[#E3DBFA] bg-[#F4F1FE]">
          <CardHeader className="pb-3">
            <CardDescription className="flex items-center justify-between text-xs text-ink">
              <span>Wellness Points</span>
              <Award className="h-4 w-4 text-[#6D28D9]" />
            </CardDescription>
            <CardTitle className="tabular-nums text-2xl">{loyalty?.totalPoints ?? 0} pts</CardTitle>
          </CardHeader>
        </Card>
        <Card className="border-[#FDE1CA] bg-[#FFF4EB]">
          <CardHeader className="pb-3">
            <CardDescription className="flex items-center justify-between text-xs text-ink">
              <span>Attendance Streak</span>
              <Flame className="h-4 w-4 text-[#D95D14]" />
            </CardDescription>
            <CardTitle className="tabular-nums text-2xl">{loyalty?.attendanceStreakDays ?? 0} day(s)</CardTitle>
          </CardHeader>
        </Card>
        <Card className="border-[#D5E7FE] bg-[#EFF6FF]">
          <CardHeader className="pb-3">
            <CardDescription className="flex items-center justify-between text-xs text-ink">
              <span>Gift Card Balance</span>
              <Gift className="h-4 w-4 text-[#0369A1]" />
            </CardDescription>
            <CardTitle className="tabular-nums text-2xl">
              {formatPaiseToInr((giftCardsQuery.data ?? []).reduce((s, g) => s + g.balancePaise, 0))}
            </CardTitle>
          </CardHeader>
        </Card>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-line pb-2">
        {(
          [
            { key: 'habits', label: 'Habits & Meal Diary', icon: Target },
            { key: 'rewards', label: 'Points, Badges & Gift Cards', icon: Award },
            { key: 'community', label: 'Challenges, Polls & Events', icon: Vote },
            { key: 'feedback', label: 'Feedback', icon: MessageSquareHeart },
          ] as const
        ).map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.key}
              type="button"
              onClick={() => setTab(item.key)}
              className={`inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-semibold transition-colors ${
                tab === item.key ? 'bg-brand-primary text-white' : 'bg-white text-ink-muted hover:bg-brand-tint/40'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              {item.label}
            </button>
          );
        })}
      </div>

      {tab === 'habits' ? (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Today&apos;s Daily Habit Tracker</CardTitle>
            <CardDescription>Log 6+ glasses of water or 5,000+ steps to earn +10 wellness points (once daily).</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-3">
              <div className="rounded-xl border border-line bg-canvas/50 p-3">
                <div className="flex items-center justify-between text-xs font-medium text-ink">
                  <span className="flex items-center gap-1.5"><Droplets className="h-4 w-4 text-[#0369A1]" />Water (glasses)</span>
                  <span className="text-ink-muted">Goal: {goal?.targetWaterGlasses ?? 8}</span>
                </div>
                <Input type="number" min={0} max={30} value={water} onChange={(e) => setWater(Number(e.target.value))} className="mt-2" />
              </div>
              <div className="rounded-xl border border-line bg-canvas/50 p-3">
                <div className="flex items-center justify-between text-xs font-medium text-ink">
                  <span className="flex items-center gap-1.5"><Moon className="h-4 w-4 text-[#6D28D9]" />Sleep (hours)</span>
                  <span className="text-ink-muted">Goal: {goal?.targetSleepHours ?? 7.5}h</span>
                </div>
                <Input type="number" step="0.5" min={0} max={24} value={sleep} onChange={(e) => setSleep(Number(e.target.value))} className="mt-2" />
              </div>
              <div className="rounded-xl border border-line bg-canvas/50 p-3">
                <div className="flex items-center justify-between text-xs font-medium text-ink">
                  <span className="flex items-center gap-1.5"><Footprints className="h-4 w-4 text-brand-secondary" />Activity (steps)</span>
                  <span className="text-ink-muted">Goal: {goal?.targetSteps ?? 8000}</span>
                </div>
                <Input type="number" step="500" min={0} max={100000} value={steps} onChange={(e) => setSteps(Number(e.target.value))} className="mt-2" />
              </div>
            </div>
            <div>
              <label className="text-xs font-medium text-ink">Meal Diary (private personal notes)</label>
              <Textarea
                rows={3}
                value={mealNotes}
                onChange={(e) => setMealNotes(e.target.value)}
                placeholder="Morning shake, balanced lunch, evening protein snack..."
                className="mt-1"
              />
            </div>
            <Button onClick={() => saveHabitMutation.mutate()} disabled={saveHabitMutation.isPending}>
              <CheckCircle2 className="h-4 w-4" />
              Save Today&apos;s Habits
            </Button>
          </CardContent>
        </Card>
      ) : null}

      {tab === 'rewards' ? (
        <div className="grid gap-4 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Achievement Badges</CardTitle>
              <CardDescription>Earned purely from participation, consistency &amp; genuine referrals.</CardDescription>
            </CardHeader>
            <CardContent className="grid gap-2 sm:grid-cols-2">
              {(loyalty?.badges ?? []).map((b) => (
                <div
                  key={b.code}
                  className={`rounded-xl border p-3 ${b.earned ? 'border-[#CBE2D6] bg-[#EEF9F3]' : 'border-line bg-canvas/40 opacity-75'}`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-ink">{b.label}</span>
                    <Badge variant={b.earned ? 'success' : 'outline'}>{b.earned ? 'Earned' : 'Locked'}</Badge>
                  </div>
                  <p className="mt-1 text-[11px] text-ink-muted">{b.requirement}</p>
                </div>
              ))}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Reward Wallet &amp; Gift Cards</CardTitle>
              <CardDescription>Points ledger including birthday &amp; referral perks.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {(giftCardsQuery.data ?? []).map((g) => (
                <div key={g.id} className="flex items-center justify-between rounded-xl border border-[#CBE2D6] bg-[#F4FAF7] px-3 py-2 text-xs">
                  <div>
                    <p className="font-semibold text-brand-primary">{g.code}</p>
                    <p className="text-ink-muted">Status: {g.status}</p>
                  </div>
                  <span className="font-bold tabular-nums">{formatPaiseToInr(g.balancePaise)}</span>
                </div>
              ))}
              {isAdmin ? (
                <div className="flex gap-2 pt-2">
                  <Input placeholder="Code e.g. SVH-GIFT-250" value={newGcCode} onChange={(e) => setNewGcCode(e.target.value)} />
                  <Input type="number" className="w-24" value={newGcRupees} onChange={(e) => setNewGcRupees(e.target.value)} />
                  <Button size="sm" onClick={() => issueGcMutation.mutate()}>Issue</Button>
                </div>
              ) : null}
              <div className="max-h-48 space-y-1 overflow-y-auto border-t border-line pt-2">
                {(ledgerQuery.data ?? []).map((entry) => (
                  <div key={entry.id} className="flex items-center justify-between text-xs">
                    <span className="text-ink">{entry.reason}</span>
                    <Badge variant="outline">+{entry.pointsDelta} pts</Badge>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>
      ) : null}

      {tab === 'community' ? (
        <div className="grid gap-4 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Monthly &amp; Team Challenges</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {(challengesQuery.data ?? []).map((ch) => (
                <div key={ch.id} className="rounded-xl border border-line p-3 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <p className="font-semibold text-ink">{ch.title}</p>
                      <p className="text-ink-muted">
                        {ch.type === 'team' ? `Team: ${ch.teamName} • ` : 'Monthly • '}
                        {ch.participantsCount} members • +{ch.rewardPoints} pts
                      </p>
                    </div>
                    <Button size="sm" variant={ch.joined ? 'outline' : 'primary'} onClick={() => challengeMutation.mutate(ch.id)}>
                      {ch.joined ? 'Joined' : 'Join'}
                    </Button>
                  </div>
                  <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-canvas">
                    <div className="h-full bg-brand-secondary" style={{ width: `${ch.progressPct}%` }} />
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Community Polls &amp; Club Events</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {(pollsQuery.data ?? []).map((poll) => {
                const total = Math.max(1, poll.voteCounts.reduce((s, c) => s + c, 0));
                return (
                  <div key={poll.id} className="space-y-2 rounded-xl border border-line p-3">
                    <p className="text-xs font-semibold text-ink">{poll.question}</p>
                    {poll.options.map((opt, idx) => (
                      <button
                        key={opt}
                        type="button"
                        onClick={() => voteMutation.mutate({ pollId: poll.id, idx })}
                        className={`flex w-full items-center justify-between rounded-lg border px-2.5 py-1.5 text-left text-xs ${
                          poll.myVoteIndex === idx ? 'border-brand-primary bg-[#EEF9F3] font-semibold' : 'border-line hover:bg-canvas'
                        }`}
                      >
                        <span>{opt}</span>
                        <span className="tabular-nums text-ink-muted">{Math.round(((poll.voteCounts[idx] ?? 0) / total) * 100)}%</span>
                      </button>
                    ))}
                  </div>
                );
              })}

              {(eventsQuery.data ?? []).map((evt) => (
                <div key={evt.id} className="flex items-center justify-between rounded-xl border border-line p-3 text-xs">
                  <div>
                    <p className="flex items-center gap-1 font-semibold text-ink">
                      <CalendarDays className="h-3.5 w-3.5 text-brand-secondary" />
                      {evt.title}
                    </p>
                    <p className="text-ink-muted">
                      {formatShortDate(evt.eventDate)} • {evt.registeredCount}/{evt.capacity} seats
                    </p>
                  </div>
                  <Button size="sm" variant={evt.isRegistered ? 'outline' : 'primary'} onClick={() => eventMutation.mutate(evt.id)}>
                    {evt.isRegistered ? 'Cancel' : 'Register'}
                  </Button>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      ) : null}

      {tab === 'feedback' ? (
        <div className="grid gap-4 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Share Club Feedback</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex gap-1">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    aria-label={`Rate ${star} stars`}
                    onClick={() => setRating(star)}
                    className="rounded-lg p-1"
                  >
                    <Star className={`h-5 w-5 ${star <= rating ? 'fill-amber-400 text-amber-400' : 'text-line'}`} />
                  </button>
                ))}
              </div>
              <Textarea rows={3} placeholder="Tell us what you enjoyed or what we can improve..." value={comment} onChange={(e) => setComment(e.target.value)} />
              <Button size="sm" onClick={() => feedbackMutation.mutate()}>Submit Feedback</Button>
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Recent Member Notes</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {(feedbackQuery.data ?? []).map((fb) => (
                <div key={fb.id} className="rounded-xl border border-line p-3 text-xs">
                  <div className="flex items-center justify-between font-semibold">
                    <span>{fb.userLabel}</span>
                    <span className="text-amber-600">{'★'.repeat(fb.rating)}</span>
                  </div>
                  <p className="mt-1 text-ink-muted">{fb.comment}</p>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      ) : null}
    </div>
  );
}
