import * as React from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { BarChart3, Building2, CheckCircle2, CreditCard, LifeBuoy, Megaphone, Pencil, ShieldCheck, X, XCircle } from 'lucide-react';
import { useAuth } from '@/providers/AuthProvider';
import { p0Service } from '@/services/p0/p0Service';
import { p4Service } from '@/services/p4/p4Service';
import { activePaymentGateway } from '@/services/p4/paymentGateway';
import { formatPaiseToInr, formatShortDate } from '@/lib/utils';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card';
import { Input, Label, Textarea } from '@/components/ui/FormControls';
import { AdminComplianceConsole } from '@/features/compliance/CompliancePages';
import { useToast } from '@/components/shared/ToastProvider';
import type { SaasPlan } from '@/types/p4';

export function SuperAdminOverviewPage() {
  const { session } = useAuth();
  const analyticsQuery = useQuery({
    queryKey: ['sa-analytics'],
    queryFn: () => p4Service.getPlatformAnalytics('super_admin'),
    enabled: session?.activeRole === 'super_admin',
  });

  if (!session) return null;
  const stats = analyticsQuery.data;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-ink">Platform Overview (Super Admin)</h1>
          <p className="text-sm text-ink-muted">
            Live multi-tenant SaaS metrics computed from database records. Customer health &amp; club margins remain private.
          </p>
        </div>
        <Badge variant="info" className="gap-1">
          <ShieldCheck className="h-3.5 w-3.5" />
          Zero Health-Data Access
        </Badge>
      </div>

      {stats ? (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Card className="border-[#D5E7FE] bg-[#EFF6FF]">
              <CardHeader>
                <CardDescription>Total / Active Clubs</CardDescription>
                <CardTitle className="tabular-nums text-2xl">
                  {stats.totalClubs} / {stats.activeClubs}
                </CardTitle>
              </CardHeader>
            </Card>
            <Card className="border-[#D4EDE0] bg-[#EEF9F3]">
              <CardHeader>
                <CardDescription>Monthly Recurring Revenue (MRR)</CardDescription>
                <CardTitle className="tabular-nums text-2xl text-brand-primary">{formatPaiseToInr(stats.mrrPaise)}</CardTitle>
              </CardHeader>
            </Card>
            <Card className="border-[#E3DBFA] bg-[#F4F1FE]">
              <CardHeader>
                <CardDescription>Annual Recurring Revenue (ARR)</CardDescription>
                <CardTitle className="tabular-nums text-2xl">{formatPaiseToInr(stats.arrPaise)}</CardTitle>
              </CardHeader>
            </Card>
            <Card className="border-[#FDE1CA] bg-[#FFF4EB]">
              <CardHeader>
                <CardDescription>Infrastructure Usage (DB/Storage &amp; AI)</CardDescription>
                <CardTitle className="tabular-nums text-lg">
                  {stats.totalStorageMb} MB • {stats.totalAiCalls} AI calls
                </CardTitle>
              </CardHeader>
            </Card>
          </div>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <BarChart3 className="h-4 w-4 text-brand-primary" />
                Subscription Plan Distribution
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-sm">
              {stats.planDistribution.map((item) => (
                <div key={item.planName} className="flex items-center justify-between rounded bg-canvas px-3 py-2">
                  <span className="font-medium text-ink">{item.planName}</span>
                  <Badge variant="default">{item.count} club(s)</Badge>
                </div>
              ))}
            </CardContent>
          </Card>
        </>
      ) : null}

      <AdminComplianceConsole />
    </div>
  );
}

export function SuperAdminClubsPage() {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const clubsQuery = useQuery({
    queryKey: ['sa-clubs'],
    queryFn: () => p4Service.listAllClubs('super_admin'),
  });
  const plansQuery = useQuery({
    queryKey: ['sa-plans'],
    queryFn: () => p4Service.listPlans(),
  });
  const subsQuery = useQuery({
    queryKey: ['sa-subs'],
    queryFn: () => p4Service.listSubscriptions('super_admin'),
  });
  const usageQuery = useQuery({
    queryKey: ['sa-usage'],
    queryFn: () => p4Service.listUsageRecords('super_admin'),
  });

  const statusMutation = useMutation({
    mutationFn: ({ clubId, status }: { clubId: string; status: 'active' | 'suspended' }) =>
      p4Service.setClubApprovalStatus('super_admin', clubId, status),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['sa-clubs'] });
      void queryClient.invalidateQueries({ queryKey: ['sa-subs'] });
      toast({ title: 'Club status updated', variant: 'success' });
    },
  });

  const assignPlanMutation = useMutation({
    mutationFn: ({ clubId, planId }: { clubId: string; planId: string }) =>
      p4Service.changeSubscriptionPlan(clubId, 'super_admin', planId),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['sa-subs'] });
      void queryClient.invalidateQueries({ queryKey: ['sa-analytics'] });
      toast({ title: 'Club SaaS plan updated', variant: 'success' });
    },
  });

  const expireMutation = useMutation({
    mutationFn: (clubId: string) => p4Service.expireSubscriptionSafely('super_admin', clubId),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['sa-subs'] });
      void queryClient.invalidateQueries({ queryKey: ['sa-analytics'] });
      toast({ title: 'Subscription expired safely — club data preserved', variant: 'info' });
    },
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-ink">Independent Nutrition Clubs</h1>
        <p className="text-sm text-ink-muted">Approve onboarded clubs, assign SaaS plans, monitor usage metering, and handle safe expiry.</p>
      </div>

      <div className="space-y-3">
        {(clubsQuery.data ?? []).map((club) => {
          const sub = subsQuery.data?.find((s) => s.clubId === club.id);
          const usage = usageQuery.data?.find((u) => u.clubId === club.id);
          return (
            <Card key={club.id}>
              <CardContent className="flex flex-wrap items-center justify-between gap-4 pt-5">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <Building2 className="h-4 w-4 text-brand-primary" />
                    <span className="font-semibold text-ink">{club.name}</span>
                    <Badge variant={club.status === 'active' ? 'success' : 'warning'}>{club.status}</Badge>
                  </div>
                  <p className="text-xs text-ink-muted">
                    {club.city}, {club.state} • Plan: <strong>{sub?.planName ?? 'None'}</strong> ({sub?.status ?? 'pending'})
                    {usage ? ` • Storage: ${usage.storageUsedMb} MB • AI Calls: ${usage.aiCallsMonth}` : ''}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <select
                    aria-label={`Assign SaaS plan for ${club.name}`}
                    value={sub?.planId ?? ''}
                    onChange={(e) => {
                      if (e.target.value) assignPlanMutation.mutate({ clubId: club.id, planId: e.target.value });
                    }}
                    className="h-9 rounded-md border border-line bg-surface px-2 text-xs"
                  >
                    <option value="">Assign plan...</option>
                    {(plansQuery.data ?? []).map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name}
                      </option>
                    ))}
                  </select>
                  {sub && sub.status !== 'expired' ? (
                    <Button size="sm" variant="ghost" onClick={() => expireMutation.mutate(club.id)}>
                      Expire Safely
                    </Button>
                  ) : null}
                  {club.status !== 'active' ? (
                    <Button size="sm" onClick={() => statusMutation.mutate({ clubId: club.id, status: 'active' })}>
                      Approve / Activate
                    </Button>
                  ) : (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => statusMutation.mutate({ clubId: club.id, status: 'suspended' })}
                    >
                      Suspend
                    </Button>
                  )}
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}

export function SuperAdminBillingPage() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [editingPlan, setEditingPlan] = React.useState<SaasPlan | null>(null);
  const [priceRupees, setPriceRupees] = React.useState(0);
  const [custLimit, setCustLimit] = React.useState(30);
  const [storageMb, setStorageMb] = React.useState(150);
  const [aiLimit, setAiLimit] = React.useState(100);
  const [graceDays, setGraceDays] = React.useState(7);
  const [entState, setEntState] = React.useState<SaasPlan['entitlements']>({
    aiExplanations: false,
    coachManagement: false,
    communityTools: false,
    customBranding: false,
    businessAnalytics: false,
  });

  const plansQuery = useQuery({
    queryKey: ['sa-plans'],
    queryFn: () => p4Service.listPlans(),
  });
  const paymentsQuery = useQuery({
    queryKey: ['sa-payments'],
    queryFn: () => p4Service.listSaasPayments('super_admin'),
  });

  const verifyMutation = useMutation({
    mutationFn: ({ paymentId, approve }: { paymentId: string; approve: boolean }) =>
      p4Service.verifySaasPayment('super_admin', paymentId, approve),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['sa-payments'] });
      void queryClient.invalidateQueries({ queryKey: ['sa-subs'] });
      void queryClient.invalidateQueries({ queryKey: ['sa-analytics'] });
      toast({ title: 'SaaS payment verification updated', variant: 'success' });
    },
  });

  const updatePlanMutation = useMutation({
    mutationFn: () =>
      p4Service.updatePlanConfig('super_admin', editingPlan!.id, {
        monthlyPricePaise: Math.round(priceRupees * 100),
        customerLimit: custLimit,
        storageLimitMb: storageMb,
        aiMonthlyLimit: aiLimit,
        graceDays,
        entitlements: entState,
      }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['sa-plans'] });
      void queryClient.invalidateQueries({ queryKey: ['sa-analytics'] });
      toast({ title: 'SaaS plan & entitlements saved', variant: 'success' });
      setEditingPlan(null);
    },
  });

  const openEditor = (plan: SaasPlan) => {
    setEditingPlan(plan);
    setPriceRupees(plan.monthlyPricePaise / 100);
    setCustLimit(plan.customerLimit);
    setStorageMb(plan.storageLimitMb);
    setAiLimit(plan.aiMonthlyLimit);
    setGraceDays(plan.graceDays);
    setEntState({ ...plan.entitlements });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-ink">SaaS Plans &amp; Manual UPI Billing</h1>
          <p className="text-sm text-ink-muted">
            Active Gateway: <strong>{activePaymentGateway.providerName}</strong> (Live gateways remain disabled until approved)
          </p>
        </div>
        <Badge variant="warning">Provisional Configurable Pricing</Badge>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        {(plansQuery.data ?? []).map((plan) => (
          <Card key={plan.id}>
            <CardHeader>
              <CardTitle>{plan.name}</CardTitle>
              <CardDescription>{formatPaiseToInr(plan.monthlyPricePaise)} / month</CardDescription>
            </CardHeader>
            <CardContent className="space-y-2 text-xs text-ink-muted">
              <p>Customer Limit: <strong>{plan.customerLimit}</strong></p>
              <p>Storage Limit: <strong>{plan.storageLimitMb} MB</strong></p>
              <p>AI Calls / mo: <strong>{plan.aiMonthlyLimit}</strong></p>
              <p>Grace Period: <strong>{plan.graceDays} days</strong></p>
              <div className="flex flex-wrap gap-1 pt-1">
                {plan.entitlements.aiExplanations ? <Badge variant="success">AI</Badge> : null}
                {plan.entitlements.coachManagement ? <Badge variant="success">Coaches</Badge> : null}
                {plan.entitlements.communityTools ? <Badge variant="success">Community</Badge> : null}
                {plan.entitlements.customBranding ? <Badge variant="success">Branding</Badge> : null}
                {plan.entitlements.businessAnalytics ? <Badge variant="success">Analytics</Badge> : null}
              </div>
              <Button size="sm" variant="outline" className="mt-2 w-full" onClick={() => openEditor(plan)}>
                <Pencil className="h-3.5 w-3.5" />
                Edit Plan &amp; Entitlements
              </Button>
            </CardContent>
          </Card>
        ))}
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <CreditCard className="h-4 w-4 text-brand-primary" />
            Manual UPI Subscription Payments
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {(paymentsQuery.data ?? []).map((pay) => (
            <div key={pay.id} className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-line bg-canvas p-3 text-xs">
              <div>
                <p className="font-semibold text-ink">
                  {pay.clubName} — {pay.planName}
                </p>
                <p className="text-ink-muted">
                  {formatPaiseToInr(pay.amountPaise)} • UTR: {pay.upiReference} • {formatShortDate(pay.paidAt)}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <Badge variant={pay.verificationStatus === 'verified' ? 'success' : pay.verificationStatus === 'rejected' ? 'error' : 'warning'}>
                  {pay.verificationStatus}
                </Badge>
                {pay.verificationStatus === 'pending' ? (
                  <>
                    <Button size="sm" variant="outline" onClick={() => verifyMutation.mutate({ paymentId: pay.id, approve: true })}>
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Verify
                    </Button>
                    <Button size="sm" variant="ghost" onClick={() => verifyMutation.mutate({ paymentId: pay.id, approve: false })}>
                      <XCircle className="h-3.5 w-3.5 text-semantic-error" />
                      Reject
                    </Button>
                  </>
                ) : null}
              </div>
            </div>
          ))}
        </CardContent>
      </Card>

      {editingPlan ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/50 p-4 backdrop-blur-[2px]">
          <Card className="w-full max-w-lg shadow-elevated">
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle>Edit {editingPlan.name}</CardTitle>
                <CardDescription>All limits and feature toggles are stored in DB tables.</CardDescription>
              </div>
              <button type="button" onClick={() => setEditingPlan(null)} className="rounded p-1 hover:bg-canvas">
                <X className="h-4 w-4" />
              </button>
            </CardHeader>
            <CardContent className="space-y-4 text-xs">
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                <div>
                  <Label htmlFor="ep-price">Monthly Price (₹)</Label>
                  <Input id="ep-price" type="number" min={0} value={priceRupees} onChange={(e) => setPriceRupees(Number(e.target.value))} />
                </div>
                <div>
                  <Label htmlFor="ep-cust">Customer Limit</Label>
                  <Input id="ep-cust" type="number" min={1} value={custLimit} onChange={(e) => setCustLimit(Number(e.target.value))} />
                </div>
                <div>
                  <Label htmlFor="ep-stor">Storage (MB)</Label>
                  <Input id="ep-stor" type="number" min={10} value={storageMb} onChange={(e) => setStorageMb(Number(e.target.value))} />
                </div>
                <div>
                  <Label htmlFor="ep-ai">AI Calls / mo</Label>
                  <Input id="ep-ai" type="number" min={0} value={aiLimit} onChange={(e) => setAiLimit(Number(e.target.value))} />
                </div>
                <div>
                  <Label htmlFor="ep-grace">Grace Days</Label>
                  <Input id="ep-grace" type="number" min={0} value={graceDays} onChange={(e) => setGraceDays(Number(e.target.value))} />
                </div>
              </div>

              <div className="space-y-2 border-t border-line pt-3">
                <p className="font-semibold text-ink">Feature Entitlements</p>
                <div className="grid gap-2 sm:grid-cols-2">
                  {(
                    [
                      ['aiExplanations', 'AI Report Explanations'],
                      ['coachManagement', 'Coach Network Management'],
                      ['communityTools', 'Community & Challenges'],
                      ['customBranding', 'Custom Club Branding'],
                      ['businessAnalytics', 'Business Margin Analytics'],
                    ] as const
                  ).map(([key, label]) => (
                    <label key={key} className="flex cursor-pointer items-center gap-2 rounded border border-line bg-canvas px-3 py-2">
                      <input
                        type="checkbox"
                        checked={entState[key]}
                        onChange={(e) => setEntState((prev) => ({ ...prev, [key]: e.target.checked }))}
                        className="accent-brand-primary"
                      />
                      <span>{label}</span>
                    </label>
                  ))}
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <Button variant="outline" onClick={() => setEditingPlan(null)}>
                  Cancel
                </Button>
                <Button onClick={() => updatePlanMutation.mutate()} disabled={updatePlanMutation.isPending}>
                  Save Plan
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      ) : null}
    </div>
  );
}

export function SuperAdminPlatformPage() {
  const { session } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [title, setTitle] = React.useState('');
  const [body, setBody] = React.useState('');

  const announcementsQuery = useQuery({
    queryKey: ['sa-announcements'],
    queryFn: () => p4Service.listAnnouncements(),
  });

  const ticketsQuery = useQuery({
    queryKey: ['sa-support-tickets'],
    queryFn: () => p0Service.getSupportTickets(null, session!.user.id, 'super_admin'),
    enabled: session?.activeRole === 'super_admin',
  });

  const publishMutation = useMutation({
    mutationFn: () => p4Service.publishAnnouncement('super_admin', title, body),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['sa-announcements'] });
      toast({ title: 'Platform announcement published', variant: 'success' });
      setTitle('');
      setBody('');
    },
  });

  const updateTicketMutation = useMutation({
    mutationFn: ({ ticketId, status }: { ticketId: string; status: 'in_progress' | 'resolved' | 'closed' }) =>
      p0Service.updateSupportTicketStatus('super_admin', ticketId, status),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['sa-support-tickets'] });
      toast({ title: 'Ticket status updated', variant: 'success' });
    },
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-ink">Platform Announcements &amp; Support Operations</h1>
        <p className="text-sm text-ink-muted">Publish platform-wide notices and triage club/member support tickets.</p>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Megaphone className="h-4 w-4 text-brand-primary" />
              Publish Announcement
            </CardTitle>
          </CardHeader>
          <CardContent>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                publishMutation.mutate();
              }}
              className="space-y-3"
            >
              <div>
                <Label htmlFor="ann-title">Title</Label>
                <Input id="ann-title" required value={title} onChange={(e) => setTitle(e.target.value)} />
              </div>
              <div>
                <Label htmlFor="ann-body">Message</Label>
                <Textarea id="ann-body" required value={body} onChange={(e) => setBody(e.target.value)} />
              </div>
              <Button type="submit" disabled={publishMutation.isPending}>
                Publish Notice
              </Button>
            </form>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Published Notices</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2.5 text-xs">
            {(announcementsQuery.data ?? []).map((a) => (
              <div key={a.id} className="rounded bg-canvas p-3">
                <p className="font-semibold text-ink">{a.title}</p>
                <p className="mt-1 text-ink-muted">{a.body}</p>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <LifeBuoy className="h-4 w-4 text-brand-primary" />
            Platform Support &amp; Grievance Queue
          </CardTitle>
          <CardDescription>Does not expose private body composition records or club margins.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-2.5 text-xs">
          {(ticketsQuery.data ?? []).length === 0 ? (
            <p className="text-ink-muted">No support tickets logged yet.</p>
          ) : (
            (ticketsQuery.data ?? []).map((t) => (
              <div key={t.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-line bg-canvas p-3">
                <div>
                  <p className="font-semibold text-ink">{t.subject}</p>
                  <p className="text-ink-muted">
                    {t.category.replace('_', ' ')} • Priority: {t.priority} • {formatShortDate(t.createdAt)}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <Badge variant={t.status === 'resolved' || t.status === 'closed' ? 'success' : 'info'}>{t.status}</Badge>
                  {t.status !== 'resolved' && t.status !== 'closed' ? (
                    <>
                      <Button size="sm" variant="outline" onClick={() => updateTicketMutation.mutate({ ticketId: t.id, status: 'in_progress' })}>
                        In Progress
                      </Button>
                      <Button size="sm" variant="outline" onClick={() => updateTicketMutation.mutate({ ticketId: t.id, status: 'resolved' })}>
                        Resolve
                      </Button>
                    </>
                  ) : null}
                </div>
              </div>
            ))
          )}
        </CardContent>
      </Card>
    </div>
  );
}
