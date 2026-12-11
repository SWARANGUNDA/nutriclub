import * as React from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { BarChart3, Building2, CheckCircle2, CreditCard, Megaphone, ShieldCheck, XCircle } from 'lucide-react';
import { useAuth } from '@/providers/AuthProvider';
import { p4Service } from '@/services/p4/p4Service';
import { activePaymentGateway } from '@/services/p4/paymentGateway';
import { formatPaiseToInr, formatShortDate } from '@/lib/utils';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card';
import { Input, Label, Textarea } from '@/components/ui/FormControls';
import { AdminComplianceConsole } from '@/features/compliance/CompliancePages';
import { useToast } from '@/components/shared/ToastProvider';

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

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-ink">Independent Nutrition Clubs</h1>
        <p className="text-sm text-ink-muted">Approve onboarded clubs, monitor usage metering, and manage subscription status.</p>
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
                <div className="flex gap-2">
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
    mutationFn: ({ planId, pricePaise, limit }: { planId: string; pricePaise: number; limit: number }) =>
      p4Service.updatePlanConfig('super_admin', planId, {
        monthlyPricePaise: pricePaise,
        customerLimit: limit,
        aiMonthlyLimit: 500,
      }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['sa-plans'] });
      toast({ title: 'SaaS plan limits updated', variant: 'success' });
    },
  });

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
              <p>Customer Limit: {plan.customerLimit}</p>
              <p>Storage Limit: {plan.storageLimitMb} MB</p>
              <p>AI Calls / mo: {plan.aiMonthlyLimit}</p>
              <p>Grace Period: {plan.graceDays} days</p>
              <Button
                size="sm"
                variant="outline"
                className="mt-2 w-full"
                onClick={() =>
                  updatePlanMutation.mutate({
                    planId: plan.id,
                    pricePaise: plan.monthlyPricePaise,
                    limit: plan.customerLimit + 10,
                  })
                }
              >
                +10 Customer Entitlement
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
    </div>
  );
}

export function SuperAdminPlatformPage() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [title, setTitle] = React.useState('');
  const [body, setBody] = React.useState('');

  const announcementsQuery = useQuery({
    queryKey: ['sa-announcements'],
    queryFn: () => p4Service.listAnnouncements(),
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

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-ink">Platform Announcements &amp; Operations</h1>
        <p className="text-sm text-ink-muted">Publish platform-wide notices and monitor free-tier operational guardrails.</p>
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
    </div>
  );
}
