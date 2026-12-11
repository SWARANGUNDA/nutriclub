import * as React from 'react';
import { Link } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { AlertTriangle, Building2, CalendarCheck2, ShieldCheck, Users } from 'lucide-react';
import { useAuth } from '@/providers/AuthProvider';
import { p1Service } from '@/services/p1/p1Service';
import { p4Service } from '@/services/p4/p4Service';
import { formatShortDate } from '@/lib/utils';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/FormControls';
import { AdminComplianceConsole } from '@/features/compliance/CompliancePages';
import { useToast } from '@/components/shared/ToastProvider';

export function ClubAdminDashboard() {
  const { session } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [upiRef, setUpiRef] = React.useState('');
  const clubId = session?.activeClubId ?? '';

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

  const customersQuery = useQuery({
    queryKey: ['admin-customers', clubId],
    queryFn: () => p1Service.listCustomers(clubId, session!.user.id, 'club_admin'),
    enabled: Boolean(clubId),
  });

  const attendanceQuery = useQuery({
    queryKey: ['admin-attendance', clubId],
    queryFn: () => p1Service.listAttendance(clubId, session!.user.id, 'club_admin'),
    enabled: Boolean(clubId),
  });

  const batchesQuery = useQuery({
    queryKey: ['admin-batches', clubId],
    queryFn: () => p1Service.listInventoryBatches(clubId, 'club_admin'),
    enabled: Boolean(clubId),
  });

  const salesQuery = useQuery({
    queryKey: ['admin-sales', clubId],
    queryFn: () => p1Service.listSales(clubId, session!.user.id, 'club_admin'),
    enabled: Boolean(clubId),
  });

  if (!session) return null;

  const lowStockCount = (batchesQuery.data ?? []).filter(
    (b) => b.quantityOnHand <= b.lowStockThreshold,
  ).length;
  const pendingUpiCount = (salesQuery.data ?? []).filter(
    (s) => s.verificationStatus === 'pending',
  ).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-ink">Club Admin Dashboard</h1>
          <p className="text-sm text-ink-muted">Live operations, inventory alerts, and compliance overview.</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" asChild>
            <Link to="/admin/management">Manage Club</Link>
          </Button>
          <Button size="sm" asChild>
            <Link to="/admin/business">Business Ledger</Link>
          </Button>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card className="border-[#D4EDE0] bg-[#EEF9F3]">
          <CardHeader>
            <CardDescription className="flex items-center gap-2 text-ink">
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#D7F2E2] text-[#157F49]">
                <Users className="h-4 w-4" />
              </span>
              Active / Trial Customers
            </CardDescription>
            <CardTitle className="tabular-nums text-2xl">{customersQuery.data?.length ?? 0}</CardTitle>
          </CardHeader>
        </Card>
        <Card className="border-[#E3DBFA] bg-[#F4F1FE]">
          <CardHeader>
            <CardDescription className="flex items-center gap-2 text-ink">
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#E6DCFB] text-[#6D28D9]">
                <CalendarCheck2 className="h-4 w-4" />
              </span>
              Logged Attendance Visits
            </CardDescription>
            <CardTitle className="tabular-nums text-2xl">{attendanceQuery.data?.length ?? 0}</CardTitle>
          </CardHeader>
        </Card>
        <Card className="border-[#FDE1CA] bg-[#FFF4EB]">
          <CardHeader>
            <CardDescription className="flex items-center gap-2 text-ink">
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#FDE6D0] text-[#D95D14]">
                <AlertTriangle className="h-4 w-4" />
              </span>
              Low-Stock Batches
            </CardDescription>
            <CardTitle className="tabular-nums text-2xl">{lowStockCount}</CardTitle>
          </CardHeader>
        </Card>
        <Card className="border-[#D5E7FE] bg-[#EFF6FF]">
          <CardHeader>
            <CardDescription className="flex items-center gap-2 text-ink">
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#D9ECFF] text-[#0369A1]">
                <Building2 className="h-4 w-4" />
              </span>
              Pending UPI Verifications
            </CardDescription>
            <CardTitle className="tabular-nums text-2xl">{pendingUpiCount}</CardTitle>
          </CardHeader>
        </Card>
      </div>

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
            All club financial margins, customer reports, and inventory batches are tenant-isolated by PostgreSQL RLS.
          </div>
          <Badge variant="success">Tenant Active</Badge>
        </CardContent>
      </Card>

      <AdminComplianceConsole />
    </div>
  );
}
