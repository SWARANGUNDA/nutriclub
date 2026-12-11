import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { AlertTriangle, Building2, CalendarCheck2, ShieldCheck, Users } from 'lucide-react';
import { useAuth } from '@/providers/AuthProvider';
import { p1Service } from '@/services/p1/p1Service';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { AdminComplianceConsole } from '@/features/compliance/CompliancePages';

export function ClubAdminDashboard() {
  const { session } = useAuth();
  const clubId = session?.activeClubId ?? '';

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
        <Card>
          <CardHeader>
            <CardDescription className="flex items-center gap-1.5">
              <Users className="h-4 w-4 text-brand-primary" />
              Active / Trial Customers
            </CardDescription>
            <CardTitle className="text-2xl">{customersQuery.data?.length ?? 0}</CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader>
            <CardDescription className="flex items-center gap-1.5">
              <CalendarCheck2 className="h-4 w-4 text-brand-primary" />
              Logged Attendance Visits
            </CardDescription>
            <CardTitle className="text-2xl">{attendanceQuery.data?.length ?? 0}</CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader>
            <CardDescription className="flex items-center gap-1.5">
              <AlertTriangle className="h-4 w-4 text-semantic-warning" />
              Low-Stock Batches
            </CardDescription>
            <CardTitle className="text-2xl">{lowStockCount}</CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader>
            <CardDescription className="flex items-center gap-1.5">
              <Building2 className="h-4 w-4 text-brand-primary" />
              Pending UPI Verifications
            </CardDescription>
            <CardTitle className="text-2xl">{pendingUpiCount}</CardTitle>
          </CardHeader>
        </Card>
      </div>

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
