import * as React from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { Award, CalendarCheck2, CheckCircle2, ClipboardList, Network, Plus, ShieldAlert, Users, Wallet, X } from 'lucide-react';
import { useAuth } from '@/providers/AuthProvider';
import { p1Service } from '@/services/p1/p1Service';
import { p4Service } from '@/services/p4/p4Service';
import { getIstMonthString, v2BusinessService } from '@/services/v2/v2BusinessService';
import { V2AiChatPanel } from '@/features/v2/V2AiChatPanel';
import { formatPaiseToInr, formatShortDate } from '@/lib/utils';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Input, Label } from '@/components/ui/FormControls';
import { EmptyState, Skeleton } from '@/components/ui/States';
import { useToast } from '@/components/shared/ToastProvider';

export function CoachNetworkPage() {
  const { session } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const clubId = session?.activeClubId ?? '';
  const [followCustomerId, setFollowCustomerId] = React.useState('');
  const [followDate, setFollowDate] = React.useState('2026-12-16');
  const [followNote, setFollowNote] = React.useState('');
  const [reportTargetId, setReportTargetId] = React.useState<string | null>(null);
  const [repWeight, setRepWeight] = React.useState(75);
  const [repBodyFat, setRepBodyFat] = React.useState(24);
  const [repVisceral, setRepVisceral] = React.useState(9);

  const entitlementQuery = useQuery({
    queryKey: ['club-entitlements', clubId],
    queryFn: () => p4Service.getClubEntitlements(clubId),
    enabled: Boolean(clubId),
  });

  const customersQuery = useQuery({
    queryKey: ['coach-customers', clubId, session?.user.id],
    queryFn: () => p1Service.listCustomers(clubId, session!.user.id, 'coach'),
    enabled: Boolean(session && clubId),
  });

  const coachesQuery = useQuery({
    queryKey: ['coach-directory', clubId],
    queryFn: () => p1Service.listCoaches(clubId, 'coach'),
    enabled: Boolean(session && clubId),
  });

  const reportsQuery = useQuery({
    queryKey: ['coach-consented-reports', clubId, session?.user.id],
    queryFn: () => p1Service.listBodyReports(clubId, session!.user.id, 'coach'),
    enabled: Boolean(session && clubId),
  });

  const earningsQuery = useQuery({
    queryKey: ['coach-earnings', clubId, session?.user.id],
    queryFn: () => p1Service.listCommissionsAndPayouts(clubId, session!.user.id, 'coach'),
    enabled: Boolean(session && clubId),
  });

  const followUpsQuery = useQuery({
    queryKey: ['coach-followups', clubId, session?.user.id],
    queryFn: () => p1Service.listCoachFollowUps(clubId, session!.user.id, 'coach'),
    enabled: Boolean(session && clubId),
  });

  const manualCheckInMutation = useMutation({
    mutationFn: (customerId: string) =>
      p1Service.recordAttendance(clubId, session!.user.id, 'coach', customerId, 'manual', 1, 1),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['coach-customers'] });
      toast({ title: 'Attendance recorded', variant: 'success' });
    },
    onError: (err) => {
      toast({
        title: 'Check-in failed',
        description: err instanceof Error ? err.message : 'Unable to check in',
        variant: 'error',
      });
    },
  });

  const addFollowUpMutation = useMutation({
    mutationFn: () =>
      p1Service.addCoachFollowUp(
        clubId,
        session!.user.id,
        'coach',
        followCustomerId || customersQuery.data?.[0]?.id || '',
        followDate,
        followNote,
      ),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['coach-followups', clubId, session?.user.id] });
      toast({ title: 'Follow-up reminder added', variant: 'success' });
      setFollowNote('');
    },
  });

  const toggleFollowUpMutation = useMutation({
    mutationFn: (id: string) => p1Service.toggleCoachFollowUp(clubId, id),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['coach-followups', clubId, session?.user.id] });
    },
  });

  const addReportMutation = useMutation({
    mutationFn: () => {
      const target = customersQuery.data?.find((c) => c.id === reportTargetId);
      if (!target) throw new Error('Select a customer');
      return p1Service.createBodyReport(clubId, session!.user.id, session!.user.fullName, 'coach', {
        customerId: target.id,
        reportType: 'weekly',
        deviceModel: 'Omron HBF-375',
        weightKg: repWeight,
        heightCm: target.heightCm,
        bodyFatPct: repBodyFat,
        visceralFat: repVisceral,
        subcutaneousFatPct: Math.max(5, Number((repBodyFat * 0.78).toFixed(1))),
        bmrKcal: 1650,
        metabolicAge: 34,
        skeletalMusclePct: 30,
      });
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['coach-consented-reports', clubId, session?.user.id] });
      toast({ title: 'Body report recorded', variant: 'success' });
      setReportTargetId(null);
    },
    onError: (err) => {
      toast({
        title: 'Cannot record body report',
        description: err instanceof Error ? err.message : 'Check permissions and consent',
        variant: 'error',
      });
    },
  });

  if (!session) return null;

  const myCoach = coachesQuery.data?.find((c) => c.userId === session.user.id);
  const downlineCoaches = (coachesQuery.data ?? []).filter((c) => c.uplineCoachId === myCoach?.id);
  const rewardSummary = myCoach
    ? v2BusinessService.getCoachRewardSummary(clubId, myCoach.id, getIstMonthString())
    : null;

  if (entitlementQuery.data && !entitlementQuery.data.entitlements.coachManagement) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Coach Network Requires Professional or Business Plan</CardTitle>
          <CardDescription>
            Your club is currently on <strong>{entitlementQuery.data.planName}</strong>. Ask your Club Admin to upgrade
            to unlock multi-coach network &amp; follow-up management.
          </CardDescription>
        </CardHeader>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-ink">My Coach Network</h1>
          <p className="text-sm text-ink-muted">Coach Mode — assigned customers, monthly reward milestones &amp; follow-ups (club profits/costs stay hidden).</p>
        </div>
        <div className="flex gap-2">
          <Button size="sm" variant="outline" asChild>
            <Link to="/app/dashboard">Switch to Personal Mode</Link>
          </Button>
          <Button size="sm">Coach Mode Active</Button>
        </div>
      </div>

      {rewardSummary ? (
        <Card className="border-[#D4EDE0] bg-[#EEF9F3]">
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-2 text-base text-brand-primary">
              <Award className="h-4 w-4" />
              Monthly Reward Milestone Progress ({rewardSummary.periodMonth}, Asia/Kolkata)
            </CardTitle>
            <CardDescription>
              Highest milestone only (non-stacking) • Resets monthly while lifetime unique customers keep accumulating.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-2 text-xs">
            <div className="grid gap-3 sm:grid-cols-4">
              <div><span className="text-ink-muted">Monthly Qualified</span><p className="text-lg font-bold">{rewardSummary.monthlyQualified}</p></div>
              <div><span className="text-ink-muted">Current Milestone</span><p className="text-lg font-bold">{rewardSummary.currentMilestone?.milestoneCount ?? '—'}</p></div>
              <div><span className="text-ink-muted">Remaining to Next ({rewardSummary.nextMilestone?.milestoneCount ?? 'Max'})</span><p className="text-lg font-bold">{rewardSummary.customersRemaining}</p></div>
              <div><span className="text-ink-muted">Lifetime Customers</span><p className="text-lg font-bold">{rewardSummary.lifetimeQualified}</p></div>
            </div>
            <div className="h-2.5 w-full overflow-hidden rounded-full bg-white">
              <div className="h-full bg-brand-secondary transition-all" style={{ width: `${rewardSummary.progressPct}%` }} />
            </div>
          </CardContent>
        </Card>
      ) : null}

      <V2AiChatPanel mode="coach" />

      <div>
        <h2 className="sr-only">Assigned Network Details</h2>
        <p className="hidden text-sm text-ink-muted">
          Assigned customers, consented health progress, follow-up reminders, downline, and genuine earnings.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Users className="h-4 w-4 text-brand-primary" />
              Assigned Customers
            </CardTitle>
            <CardDescription>
              Health reports appear only when the customer has granted Coach Health Access consent.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {customersQuery.isLoading ? (
              <Skeleton className="h-32 w-full" />
            ) : customersQuery.data && customersQuery.data.length > 0 ? (
              <div className="space-y-3">
                {customersQuery.data.map((cust) => {
                  const custReports = (reportsQuery.data ?? []).filter((r) => r.customerId === cust.id);
                  const latest = custReports[0];
                  return (
                    <div
                      key={cust.id}
                      className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line bg-canvas p-3.5"
                    >
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-semibold text-ink">{cust.fullName}</span>
                          <Badge variant="outline">{cust.customerCode}</Badge>
                          <Badge variant={cust.status === 'active' ? 'success' : 'info'}>{cust.status}</Badge>
                        </div>
                        {latest ? (
                          <p className="mt-1 text-xs text-ink-muted">
                            Latest Weight: <strong>{latest.measurements.weightKg} kg</strong> • Body Fat:{' '}
                            <strong>{latest.measurements.bodyFatPct}%</strong> ({formatShortDate(latest.measuredAt)})
                          </p>
                        ) : (
                          <p className="mt-1 flex items-center gap-1 text-xs text-semantic-warning">
                            <ShieldAlert className="h-3.5 w-3.5" />
                            Health reports hidden (awaiting consent or initial report)
                          </p>
                        )}
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {myCoach?.canAddReports ? (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => {
                              setReportTargetId(cust.id);
                              setRepWeight(latest?.measurements.weightKg ?? 75);
                              setRepBodyFat(latest?.measurements.bodyFatPct ?? 24);
                              setRepVisceral(latest?.measurements.visceralFat ?? 9);
                            }}
                          >
                            <Plus className="h-3.5 w-3.5" />
                            Add Report
                          </Button>
                        ) : null}
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => manualCheckInMutation.mutate(cust.id)}
                          disabled={manualCheckInMutation.isPending}
                        >
                          <CalendarCheck2 className="h-4 w-4" />
                          Record Check-In
                        </Button>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <EmptyState title="No assigned customers" description="Club Admin assigns customers to your coaching roster." />
            )}
          </CardContent>
        </Card>

        <div className="space-y-6">
          <Card className="border-[#D4EDE0] bg-[#EEF9F3]">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Wallet className="h-4 w-4 text-brand-primary" />
                My Earnings &amp; Payouts
              </CardTitle>
              <CardDescription>Based strictly on verified genuine transactions.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3 text-sm">
              {earningsQuery.data ? (
                <>
                  <div className="rounded-xl bg-white p-3.5 shadow-sm">
                    <p className="text-xs text-ink-muted">Accrued / Paid Commissions</p>
                    <p className="tabular-nums text-2xl font-bold text-brand-primary">
                      {formatPaiseToInr(
                        earningsQuery.data.commissions
                          .filter((c) => c.status !== 'reversed')
                          .reduce((sum, c) => sum + c.amountPaise, 0),
                      )}
                    </p>
                  </div>
                  {earningsQuery.data.commissions.map((c) => (
                    <div key={c.id} className="flex items-center justify-between text-xs">
                      <span className="text-ink-muted">{formatShortDate(c.createdAt)}</span>
                      <div className="flex items-center gap-2">
                        <span className="tabular-nums font-semibold text-ink">{formatPaiseToInr(c.amountPaise)}</span>
                        <Badge variant={c.status === 'reversed' ? 'error' : c.status === 'paid' ? 'success' : 'info'}>
                          {c.status}
                        </Badge>
                      </div>
                    </div>
                  ))}
                  {earningsQuery.data.payouts.length > 0 ? (
                    <div className="border-t border-[#CBE0D5] pt-2 text-xs">
                      <p className="font-semibold text-ink">Payout History</p>
                      {earningsQuery.data.payouts.map((p) => (
                        <div key={p.id} className="mt-1 flex justify-between text-ink-muted">
                          <span>{p.referenceNo}</span>
                          <span className="font-semibold text-ink">{formatPaiseToInr(p.amountPaise)}</span>
                        </div>
                      ))}
                    </div>
                  ) : null}
                </>
              ) : null}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <Network className="h-4 w-4 text-brand-primary" />
                Authorised Downline
              </CardTitle>
              <CardDescription>Coaches within configured club hierarchy depth.</CardDescription>
            </CardHeader>
            <CardContent className="text-xs text-ink-muted">
              {downlineCoaches.length === 0 ? (
                <p>No downline coaches assigned under your roster yet.</p>
              ) : (
                <ul className="space-y-1.5">
                  {downlineCoaches.map((dc) => (
                    <li key={dc.id} className="flex justify-between rounded bg-canvas px-3 py-2">
                      <span className="font-medium text-ink">{dc.fullName}</span>
                      <Badge variant="outline">{dc.coachCode}</Badge>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Customer Follow-Up Reminders */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <ClipboardList className="h-4 w-4 text-brand-primary" />
            Customer Follow-Up Reminders
          </CardTitle>
        </CardHeader>
        <CardContent className="grid gap-6 md:grid-cols-2">
          <div className="space-y-2.5 text-xs">
            {(followUpsQuery.data ?? []).map((fu) => (
              <div
                key={fu.id}
                className="flex items-center justify-between gap-2 rounded-xl border border-line bg-canvas p-3"
              >
                <div>
                  <p className={`font-semibold ${fu.completed ? 'line-through text-ink-muted' : 'text-ink'}`}>
                    {fu.customerName}
                  </p>
                  <p className="text-ink-muted">
                    Due {formatShortDate(fu.dueDate)} — {fu.note}
                  </p>
                </div>
                <Button size="sm" variant="outline" onClick={() => toggleFollowUpMutation.mutate(fu.id)}>
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  {fu.completed ? 'Reopen' : 'Done'}
                </Button>
              </div>
            ))}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              addFollowUpMutation.mutate();
            }}
            className="space-y-3 rounded-xl border border-line bg-canvas p-4"
          >
            <p className="text-xs font-semibold uppercase tracking-wider text-ink-subtle">Schedule Follow-Up</p>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <Label htmlFor="fu-cust">Customer</Label>
                <select
                  id="fu-cust"
                  value={followCustomerId || customersQuery.data?.[0]?.id || ''}
                  onChange={(e) => setFollowCustomerId(e.target.value)}
                  className="mt-1 h-9 w-full rounded-md border border-line bg-surface px-2 text-xs"
                >
                  {(customersQuery.data ?? []).map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.fullName}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <Label htmlFor="fu-date">Due Date</Label>
                <Input
                  id="fu-date"
                  type="date"
                  value={followDate}
                  onChange={(e) => setFollowDate(e.target.value)}
                  className="mt-1 h-9 text-xs"
                />
              </div>
            </div>
            <div>
              <Label htmlFor="fu-note">Note</Label>
              <Input
                id="fu-note"
                required
                placeholder="e.g., Check Day-4 hydration & measurements"
                value={followNote}
                onChange={(e) => setFollowNote(e.target.value)}
              />
            </div>
            <Button type="submit" size="sm" disabled={addFollowUpMutation.isPending}>
              Add Reminder
            </Button>
          </form>
        </CardContent>
      </Card>

      {reportTargetId ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/50 p-4 backdrop-blur-[2px]">
          <Card className="w-full max-w-md shadow-elevated">
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle>Record Consented Body Report</CardTitle>
                <CardDescription>Requires Coach Report permission and active Coach Health Access consent.</CardDescription>
              </div>
              <button type="button" onClick={() => setReportTargetId(null)} className="rounded p-1 hover:bg-canvas">
                <X className="h-4 w-4" />
              </button>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="grid grid-cols-3 gap-2">
                <div>
                  <Label htmlFor="c-rep-wt">Weight (kg)</Label>
                  <Input id="c-rep-wt" type="number" step="0.1" value={repWeight} onChange={(e) => setRepWeight(Number(e.target.value))} />
                </div>
                <div>
                  <Label htmlFor="c-rep-bf">Body Fat %</Label>
                  <Input id="c-rep-bf" type="number" step="0.1" value={repBodyFat} onChange={(e) => setRepBodyFat(Number(e.target.value))} />
                </div>
                <div>
                  <Label htmlFor="c-rep-vf">Visceral Fat</Label>
                  <Input id="c-rep-vf" type="number" step="0.5" value={repVisceral} onChange={(e) => setRepVisceral(Number(e.target.value))} />
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <Button variant="outline" onClick={() => setReportTargetId(null)}>
                  Cancel
                </Button>
                <Button onClick={() => addReportMutation.mutate()} disabled={addReportMutation.isPending}>
                  Save Report
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      ) : null}
    </div>
  );
}
