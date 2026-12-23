import * as React from 'react';
import { Link } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Activity,
  AlertTriangle,
  CalendarCheck2,
  CalendarClock,
  ClipboardList,
  Clock,
  CreditCard,
  IndianRupee,
  PackageX,
  RefreshCw,
  ShieldCheck,
  Ticket,
  UserCheck,
  Users,
  UserX,
  Wallet,
} from 'lucide-react';
import { useAuth } from '@/providers/AuthProvider';
import { p4Service } from '@/services/p4/p4Service';
import { p5Service } from '@/services/p5/p5Service';
import { formatPaiseToInr, formatShortDate } from '@/lib/utils';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/FormControls';
import { AdminComplianceConsole } from '@/features/compliance/CompliancePages';
import { SvhIntelligenceCard } from '@/features/intelligence/SvhIntelligenceCard';
import { useToast } from '@/components/shared/ToastProvider';

export function ClubAdminDashboard() {
  const { session } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [upiRef, setUpiRef] = React.useState('');
  const [simplifiedMode, setSimplifiedMode] = React.useState(false);
  const clubId = session?.activeClubId ?? '';

  const actionQuery = useQuery({
    queryKey: ['p5-action-centre', clubId],
    queryFn: () => p5Service.getDailyActionCentre(clubId, 'club_admin'),
    enabled: Boolean(clubId),
  });

  const subQuery = useQuery({
    queryKey: ['club-own-subscription', clubId],
    queryFn: () => p4Service.listSubscriptions('club_admin', clubId),
    enabled: Boolean(clubId),
  });

  const quotaQuery = useQuery({
    queryKey: ['club-quota', clubId],
    queryFn: () => p4Service.checkClubQuotaStatus(clubId),
    enabled: Boolean(clubId),
  });

  const renewMutation = useMutation({
    mutationFn: () =>
      p4Service.changeSubscriptionPlan(
        clubId,
        'club_admin',
        subQuery.data?.[0]?.planId ?? 'saas-pro',
        upiRef,
      ),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['club-own-subscription', clubId] });
      toast({ title: 'UPI renewal proof submitted', description: 'Awaiting Super Admin verification.', variant: 'success' });
      setUpiRef('');
    },
    onError: (err) => {
      toast({ title: 'Submission error', description: err instanceof Error ? err.message : 'Check UTR', variant: 'error' });
    },
  });

  if (!session) return null;
  const s = actionQuery.data;

  const actionCards = [
    { label: "Today's Attendance", value: s?.todaysAttendance ?? 0, to: '/admin/smartserve?tab=kiosk', icon: CalendarCheck2, bg: 'bg-[#EEF9F3] border-[#D4EDE0]', tint: 'text-[#157F49]' },
    { label: 'Pending Attendance', value: s?.pendingAttendance ?? 0, to: '/admin/management?tab=attendance', icon: Clock, bg: 'bg-[#FFF4EB] border-[#FDE1CA]', tint: 'text-[#D95D14]' },
    { label: 'Active Memberships', value: s?.activeMemberships ?? 0, to: '/admin/smartserve?tab=wallet', icon: Users, bg: 'bg-[#F4F1FE] border-[#E3DBFA]', tint: 'text-[#6D28D9]' },
    { label: 'Trial Customers', value: s?.trialCustomers ?? 0, to: '/admin/management?tab=customers', icon: UserCheck, bg: 'bg-[#EFF6FF] border-[#D5E7FE]', tint: 'text-[#0369A1]' },
    { label: 'Trials Ending Today', value: s?.trialsEndingToday ?? 0, to: '/admin/management?tab=memberships', icon: CalendarClock, bg: 'bg-[#FEFCE8] border-[#FDEEA3]', tint: 'text-[#A16207]' },
    { label: 'Renewals Due (7d)', value: s?.renewalsDue ?? 0, to: '/admin/smartserve?tab=wallet', icon: RefreshCw, bg: 'bg-[#FFF4EB] border-[#FDE1CA]', tint: 'text-[#D95D14]' },
    { label: 'Body Analyses Due', value: s?.bodyAnalysesDue ?? 0, to: '/admin/management?tab=reports', icon: Activity, bg: 'bg-[#F0FDF9] border-[#CCF3E7]', tint: 'text-[#0F766E]' },
    { label: 'Pending Payments', value: s?.pendingPayments ?? 0, to: '/admin/business', icon: CreditCard, bg: 'bg-[#FFF5F5] border-[#FBDADA]', tint: 'text-[#BE123C]' },
    { label: 'Pending Prep Orders', value: s?.pendingPrepOrders ?? 0, to: '/admin/smartserve?tab=queue', icon: Ticket, bg: 'bg-[#EEF9F3] border-[#D4EDE0]', tint: 'text-[#157F49]' },
    { label: 'Low-Stock Products', value: s?.lowStockProducts ?? 0, to: '/admin/management?tab=inventory', icon: AlertTriangle, bg: 'bg-[#FFF5F5] border-[#FBDADA]', tint: 'text-[#BE123C]' },
    { label: 'Expiring Products', value: s?.expiringProducts ?? 0, to: '/admin/management?tab=inventory', icon: PackageX, bg: 'bg-[#FEFCE8] border-[#FDEEA3]', tint: 'text-[#A16207]' },
    { label: 'Inactive Customers', value: s?.inactiveCustomers ?? 0, to: '/admin/management?tab=customers', icon: UserX, bg: 'bg-[#F3F4F6] border-[#E2E6EC]', tint: 'text-[#374151]' },
    { label: 'Follow-Ups Due', value: s?.followUpsDue ?? 0, to: '/admin/community', icon: ClipboardList, bg: 'bg-[#F4F1FE] border-[#E3DBFA]', tint: 'text-[#6D28D9]' },
    { label: "Today's Collections", value: formatPaiseToInr(s?.todaysCollectionsPaise ?? 0), to: '/admin/business', icon: IndianRupee, bg: 'bg-[#EEF9F3] border-[#D4EDE0]', tint: 'text-[#157F49]' },
    { label: "Today's Expenses", value: formatPaiseToInr(s?.todaysExpensesPaise ?? 0), to: '/admin/business', icon: IndianRupee, bg: 'bg-[#FFF4EB] border-[#FDE1CA]', tint: 'text-[#D95D14]' },
    { label: 'Outstanding Dues', value: formatPaiseToInr(s?.outstandingDuesPaise ?? 0), to: '/admin/smartserve?tab=wallet', icon: Wallet, bg: 'bg-[#EFF6FF] border-[#D5E7FE]', tint: 'text-[#0369A1]' },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-ink">Daily Admin Action Centre</h1>
          <p className="text-sm text-ink-muted">Live operations powered by database records — tap any card to open its screen.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button size="sm" asChild>
            <Link to="/admin/smartserve?tab=queue">
              <Ticket className="h-4 w-4" />
              SmartServe Queue
            </Link>
          </Button>
          <Button variant="outline" size="sm" asChild>
            <Link to="/admin/container-inventory">Empty Container</Link>
          </Button>
          <Button variant="outline" size="sm" asChild>
            <Link to="/admin/v2-business">V2 Rewards &amp; Dues</Link>
          </Button>
          <Button variant="outline" size="sm" onClick={() => setSimplifiedMode((m) => !m)}>
            {simplifiedMode ? 'Full Dashboard' : 'Simple Daily Mode'}
          </Button>
          <Button variant="outline" size="sm" asChild>
            <Link to="/admin/inventory-finance">Inventory &amp; BI</Link>
          </Button>
          <Button variant="outline" size="sm" asChild>
            <Link to="/admin/engagement">Engagement</Link>
          </Button>
          <Button variant="outline" size="sm" asChild>
            <Link to="/admin/marketing">Marketing</Link>
          </Button>
          <Button variant="outline" size="sm" asChild>
            <Link to="/admin/management">Manage Club</Link>
          </Button>
          <Button variant="outline" size="sm" asChild>
            <Link to="/admin/business">Business Ledger</Link>
          </Button>
        </div>
      </div>

      {/* 9 Quick Actions */}
      <div className="flex flex-wrap gap-2 rounded-2xl border border-line bg-white p-3 text-xs shadow-sm">
        {[
          { label: 'Register Customer', to: '/admin/management?tab=customers' },
          { label: 'Record Attendance', to: '/admin/smartserve?tab=kiosk' },
          { label: 'Generate Token', to: '/admin/smartserve?tab=queue' },
          { label: 'Record Payment', to: '/admin/v2-business' },
          { label: 'Add Body Analysis', to: '/admin/management?tab=reports' },
          { label: 'Add Product Stock', to: '/admin/container-inventory' },
          { label: 'Record Retail Sale', to: '/admin/container-inventory' },
          { label: 'Add Expense', to: '/admin/v2-business' },
          { label: 'Daily Closing', to: '/admin/inventory-finance' },
        ].map((qa) => (
          <Link key={qa.label} to={qa.to} className="rounded-full border border-[#CBE2D6] bg-[#EEF9F3] px-3 py-1.5 font-medium text-brand-primary hover:bg-[#D7F2E2]">
            {qa.label}
          </Link>
        ))}
      </div>

      {/* Reorganized 4-Section Action Centre (A–D) */}
      {actionQuery.isError ? (
        <div role="alert" className="rounded-xl border border-[#F5C2C7] bg-[#FFF5F5] px-4 py-3 text-sm text-semantic-error">
          Unable to load live Action Centre metrics: {actionQuery.error instanceof Error ? actionQuery.error.message : 'Check network connection.'}
        </div>
      ) : null}
      {([
        { key: 'A', title: "Section A — Today's Operations", indices: [0, 8, 13, 14] },
        { key: 'B', title: 'Section B — Action Required', indices: [1, 4, 5, 6, 7, 9, 10, 11, 12] },
        ...(simplifiedMode
          ? []
          : [
              { key: 'C', title: 'Section C — Business Performance', indices: [2, 15] },
              { key: 'D', title: 'Section D — Coach & Trial Performance', indices: [3] },
            ]),
      ]).map((section) => (
        <div key={section.key} className="space-y-2.5">
          <h2 className="text-sm font-semibold uppercase tracking-wider text-ink-muted">{section.title}</h2>
          <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
            {section.indices.map((idx) => actionCards[idx]!).filter(Boolean).map((card) => {
              const Icon = card.icon;
              return (
                <Link key={card.label} to={card.to} className="group focus-visible:outline-none">
                  <Card className={`h-full transition-all group-hover:-translate-y-0.5 group-hover:shadow-elevated ${card.bg}`}>
                    <CardHeader className="pb-3">
                      <CardDescription className="flex items-center justify-between text-xs font-medium text-ink">
                        <span>{card.label}</span>
                        <Icon className={`h-4 w-4 ${card.tint}`} />
                      </CardDescription>
                      <CardTitle className="tabular-nums text-2xl text-ink">{card.value}</CardTitle>
                    </CardHeader>
                  </Card>
                </Link>
              );
            })}
          </div>
        </div>
      ))}

      <SvhIntelligenceCard />

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Club SaaS Subscription &amp; Quota</CardTitle>
          <CardDescription>
            Plan: <strong>{subQuery.data?.[0]?.planName ?? 'Starter'}</strong> • Status:{' '}
            <Badge variant="success">{subQuery.data?.[0]?.status ?? 'active'}</Badge> • Valid until{' '}
            {subQuery.data?.[0]?.periodEnd ? formatShortDate(subQuery.data[0].periodEnd) : '—'}
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-wrap items-center justify-between gap-4 text-xs">
          <span>
            Customer Quota: <strong>{quotaQuery.data?.customersUsed ?? 0}</strong> /{' '}
            {quotaQuery.data?.customerLimit ?? 30} ({quotaQuery.data?.usagePct ?? 0}%)
          </span>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              renewMutation.mutate();
            }}
            className="flex items-center gap-2"
          >
            <Input
              className="h-8 w-44 text-xs"
              placeholder="Submit UPI UTR to renew"
              value={upiRef}
              onChange={(e) => setUpiRef(e.target.value)}
            />
            <Button type="submit" size="sm" variant="outline">
              Submit UPI
            </Button>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="flex flex-wrap items-center justify-between gap-3 pt-5">
          <div className="flex items-center gap-2 text-sm text-ink">
            <ShieldCheck className="h-4 w-4 text-brand-secondary" />
            All club financial margins, customer reports, and SmartServe queues are tenant-isolated by PostgreSQL RLS.
          </div>
          <Badge variant="success">Tenant Active</Badge>
        </CardContent>
      </Card>

      <AdminComplianceConsole />
    </div>
  );
}
