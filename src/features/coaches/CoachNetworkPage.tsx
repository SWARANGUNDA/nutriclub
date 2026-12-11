import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CalendarCheck2, ShieldAlert, Users, Wallet } from 'lucide-react';
import { useAuth } from '@/providers/AuthProvider';
import { p1Service } from '@/services/p1/p1Service';
import { formatPaiseToInr, formatShortDate } from '@/lib/utils';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { EmptyState, Skeleton } from '@/components/ui/States';
import { useToast } from '@/components/shared/ToastProvider';

export function CoachNetworkPage() {
  const { session } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const clubId = session?.activeClubId ?? '';

  const customersQuery = useQuery({
    queryKey: ['coach-customers', clubId, session?.user.id],
    queryFn: () => p1Service.listCustomers(clubId, session!.user.id, 'coach'),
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

  if (!session) return null;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-ink">My Coach Network</h1>
        <p className="text-sm text-ink-muted">
          Assigned customers, consented health progress, and your genuine transaction earnings.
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
                      className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-line bg-canvas p-3.5"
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
                  );
                })}
              </div>
            ) : (
              <EmptyState title="No assigned customers" description="Club Admin assigns customers to your coaching roster." />
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Wallet className="h-4 w-4 text-brand-primary" />
              My Earnings & Payouts
            </CardTitle>
            <CardDescription>Based strictly on verified genuine transactions.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            {earningsQuery.data ? (
              <>
                <div className="rounded-md bg-canvas p-3">
                  <p className="text-xs text-ink-muted">Accrued / Paid Commissions</p>
                  <p className="text-xl font-semibold text-brand-primary">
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
                      <span className="font-medium text-ink">{formatPaiseToInr(c.amountPaise)}</span>
                      <Badge variant={c.status === 'reversed' ? 'error' : c.status === 'paid' ? 'success' : 'info'}>
                        {c.status}
                      </Badge>
                    </div>
                  </div>
                ))}
              </>
            ) : null}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
