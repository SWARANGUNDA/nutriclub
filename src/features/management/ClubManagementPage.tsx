import * as React from 'react';
import * as Tabs from '@radix-ui/react-tabs';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { AlertTriangle, Plus, Search } from 'lucide-react';
import { useAuth } from '@/providers/AuthProvider';
import { p1Service } from '@/services/p1/p1Service';
import {
  bodyReportSchema,
  customerCreateSchema,
  membershipPlanSchema,
  type BodyReportInput,
  type CustomerCreateInput,
  type MembershipPlanInput,
} from '@/schemas/p1';
import { formatPaiseToInr, formatShortDate } from '@/lib/utils';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card';
import { Input, Label } from '@/components/ui/FormControls';
import { Badge } from '@/components/ui/Badge';
import { useToast } from '@/components/shared/ToastProvider';

export function ClubManagementPage() {
  const { session } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [search, setSearch] = React.useState('');

  const clubId = session?.activeClubId ?? '';

  const customersQuery = useQuery({
    queryKey: ['admin-customers', clubId],
    queryFn: () => p1Service.listCustomers(clubId, session!.user.id, 'club_admin'),
    enabled: Boolean(clubId),
  });

  const coachesQuery = useQuery({
    queryKey: ['admin-coaches', clubId],
    queryFn: () => p1Service.listCoaches(clubId, 'club_admin'),
    enabled: Boolean(clubId),
  });

  const plansQuery = useQuery({
    queryKey: ['admin-plans', clubId],
    queryFn: () => p1Service.listMembershipPlans(clubId),
    enabled: Boolean(clubId),
  });

  const membershipsQuery = useQuery({
    queryKey: ['admin-memberships', clubId],
    queryFn: () => p1Service.listMemberships(clubId, session!.user.id, 'club_admin'),
    enabled: Boolean(clubId),
  });

  const attendanceQuery = useQuery({
    queryKey: ['admin-attendance', clubId],
    queryFn: () => p1Service.listAttendance(clubId, session!.user.id, 'club_admin'),
    enabled: Boolean(clubId),
  });

  const reportsQuery = useQuery({
    queryKey: ['admin-reports', clubId],
    queryFn: () => p1Service.listBodyReports(clubId, session!.user.id, 'club_admin'),
    enabled: Boolean(clubId),
  });

  const batchesQuery = useQuery({
    queryKey: ['admin-batches', clubId],
    queryFn: () => p1Service.listInventoryBatches(clubId, 'club_admin'),
    enabled: Boolean(clubId),
  });

  const productsQuery = useQuery({
    queryKey: ['admin-products', clubId],
    queryFn: () => p1Service.listProducts(clubId),
    enabled: Boolean(clubId),
  });

  // Mutations
  const createCustomerMutation = useMutation({
    mutationFn: (input: CustomerCreateInput) => p1Service.createCustomer(clubId, 'club_admin', input),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['admin-customers', clubId] });
      toast({ title: 'Customer registered', variant: 'success' });
      customerForm.reset();
    },
  });

  const createPlanMutation = useMutation({
    mutationFn: (input: MembershipPlanInput) => p1Service.createMembershipPlan(clubId, 'club_admin', input),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['admin-plans', clubId] });
      toast({ title: 'Membership plan saved', variant: 'success' });
      planForm.reset();
    },
  });

  const activateMembershipMutation = useMutation({
    mutationFn: ({ customerId, planId }: { customerId: string; planId: string }) =>
      p1Service.activateMembership(clubId, 'club_admin', customerId, planId, 'paid'),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['admin-memberships', clubId] });
      toast({ title: 'Membership activated', variant: 'success' });
    },
  });

  const manualCheckInMutation = useMutation({
    mutationFn: (customerId: string) =>
      p1Service.recordAttendance(clubId, session!.user.id, 'club_admin', customerId, 'manual', 1, 1),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['admin-attendance', clubId] });
      void queryClient.invalidateQueries({ queryKey: ['admin-memberships', clubId] });
      toast({ title: 'Attendance recorded & servings deducted', variant: 'success' });
    },
    onError: (err) => {
      toast({
        title: 'Attendance rejected',
        description: err instanceof Error ? err.message : 'Unable to check in',
        variant: 'error',
      });
    },
  });

  const createReportMutation = useMutation({
    mutationFn: (input: BodyReportInput) =>
      p1Service.createBodyReport(clubId, session!.user.id, session!.user.fullName, 'club_admin', input),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['admin-reports', clubId] });
      toast({ title: 'Body report confirmed & saved', variant: 'success' });
      reportForm.reset();
    },
  });

  const adjustBatchMutation = useMutation({
    mutationFn: ({ batchId, delta, reason }: { batchId: string; delta: number; reason: string }) =>
      p1Service.adjustBatchStock(clubId, 'club_admin', batchId, delta, reason),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['admin-batches', clubId] });
      toast({ title: 'Batch inventory updated', variant: 'success' });
    },
    onError: (err) => {
      toast({ title: 'Adjustment error', description: err instanceof Error ? err.message : 'Error', variant: 'error' });
    },
  });

  const customerForm = useForm<CustomerCreateInput>({
    resolver: zodResolver(customerCreateSchema),
    defaultValues: {
      preferredLanguage: 'en',
      gender: 'female',
      birthYear: 1995,
      heightCm: 165,
      wellnessGoal: 'general_wellness',
      dietaryPreference: 'Vegetarian',
    },
  });

  const planForm = useForm<MembershipPlanInput>({
    resolver: zodResolver(membershipPlanSchema),
    defaultValues: {
      planType: 'custom',
      priceRupees: 1000,
      durationDays: 4,
      f1Servings: 4,
      afreshServings: 4,
      allowCarryForward: false,
    },
  });

  const reportForm = useForm<BodyReportInput>({
    resolver: zodResolver(bodyReportSchema),
    defaultValues: {
      reportType: 'weekly',
      deviceModel: 'Omron HBF-375',
      weightKg: 75,
      heightCm: 170,
      bodyFatPct: 24,
      visceralFat: 9,
      subcutaneousFatPct: 19,
      bmrKcal: 1650,
      metabolicAge: 34,
      skeletalMusclePct: 31,
    },
  });

  if (!session) return null;

  const customers = (customersQuery.data ?? []).filter(
    (c) =>
      !search.trim() ||
      c.fullName.toLowerCase().includes(search.toLowerCase()) ||
      c.customerCode.toLowerCase().includes(search.toLowerCase()),
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-ink">Club Operations Management</h1>
        <p className="text-sm text-ink-muted">
          Customers, coaches, configurable memberships, atomic attendance, body reports, and batch inventory.
        </p>
      </div>

      <Tabs.Root defaultValue="customers" className="space-y-4">
        <Tabs.List className="flex flex-wrap gap-1.5 border-b border-line pb-2">
          {[
            { value: 'customers', label: 'Customers & Coaches' },
            { value: 'memberships', label: 'Memberships & Plans' },
            { value: 'attendance', label: 'Attendance' },
            { value: 'reports', label: 'Body Reports' },
            { value: 'inventory', label: 'Inventory Batches' },
          ].map((tab) => (
            <Tabs.Trigger
              key={tab.value}
              value={tab.value}
              className="rounded-md px-3 py-1.5 text-sm font-medium text-ink-muted data-[state=active]:bg-brand-primary data-[state=active]:text-white"
            >
              {tab.label}
            </Tabs.Trigger>
          ))}
        </Tabs.List>

        <Tabs.Content value="customers" className="grid gap-6 lg:grid-cols-3">
          <Card className="lg:col-span-2">
            <CardHeader>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <CardTitle>Club Customers ({customers.length})</CardTitle>
                <div className="relative w-60">
                  <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-ink-subtle" />
                  <Input
                    className="h-9 pl-8 text-xs"
                    placeholder="Search name or code..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                  />
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-2.5">
              {customers.map((c) => (
                <div key={c.id} className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-line bg-canvas p-3 text-sm">
                  <div>
                    <p className="font-medium text-ink">
                      {c.fullName} <span className="text-xs text-ink-muted">({c.customerCode})</span>
                    </p>
                    <p className="text-xs text-ink-muted">
                      {c.email} • Goal: {c.wellnessGoal.replace('_', ' ')} • Lang: {c.preferredLanguage.toUpperCase()}
                    </p>
                  </div>
                  <Badge variant={c.status === 'active' ? 'success' : 'info'}>{c.status}</Badge>
                </div>
              ))}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Plus className="h-4 w-4" />
                Register Customer
              </CardTitle>
            </CardHeader>
            <CardContent>
              <form
                onSubmit={(e) => void customerForm.handleSubmit((v) => createCustomerMutation.mutate(v))(e)}
                className="space-y-3"
              >
                <div className="space-y-1">
                  <Label htmlFor="c-name">Full Name</Label>
                  <Input id="c-name" {...customerForm.register('fullName')} />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="c-email">Email</Label>
                  <Input id="c-email" type="email" {...customerForm.register('email')} />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="c-phone">Phone</Label>
                  <Input id="c-phone" {...customerForm.register('phone')} />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div className="space-y-1">
                    <Label htmlFor="c-ht">Height (cm)</Label>
                    <Input id="c-ht" type="number" {...customerForm.register('heightCm')} />
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor="c-coach">Coach</Label>
                    <select
                      id="c-coach"
                      className="h-10 w-full rounded-md border border-line bg-surface px-2 text-xs"
                      {...customerForm.register('assignedCoachId')}
                    >
                      <option value="">Unassigned</option>
                      {(coachesQuery.data ?? []).map((co) => (
                        <option key={co.id} value={co.id}>
                          {co.fullName}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
                <Button type="submit" className="w-full" disabled={createCustomerMutation.isPending}>
                  Save Customer
                </Button>
              </form>
            </CardContent>
          </Card>
        </Tabs.Content>

        <Tabs.Content value="memberships" className="grid gap-6 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle>Configurable Membership Plans</CardTitle>
              <CardDescription>All prices, calendar days & servings are stored in DB policy tables.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {(plansQuery.data ?? []).map((plan) => (
                <div key={plan.id} className="flex items-center justify-between rounded-md border border-line bg-canvas p-3 text-sm">
                  <div>
                    <p className="font-semibold text-ink">{plan.name}</p>
                    <p className="text-xs text-ink-muted">
                      {plan.durationDays} days • {plan.f1Servings} F1 + {plan.afreshServings} Afresh
                    </p>
                  </div>
                  <Badge variant="default">{formatPaiseToInr(plan.pricePaise)}</Badge>
                </div>
              ))}

              <form
                onSubmit={(e) => void planForm.handleSubmit((v) => createPlanMutation.mutate(v))(e)}
                className="mt-4 space-y-3 border-t border-line pt-4"
              >
                <p className="text-xs font-semibold uppercase text-ink-subtle">Add Custom Plan</p>
                <Input placeholder="Plan Name" {...planForm.register('name')} />
                <div className="grid grid-cols-4 gap-2">
                  <Input type="number" placeholder="₹ Price" {...planForm.register('priceRupees')} />
                  <Input type="number" placeholder="Days" {...planForm.register('durationDays')} />
                  <Input type="number" placeholder="F1" {...planForm.register('f1Servings')} />
                  <Input type="number" placeholder="Afresh" {...planForm.register('afreshServings')} />
                </div>
                <Button type="submit" size="sm" variant="outline">
                  Create Plan
                </Button>
              </form>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Active Customer Memberships</CardTitle>
              <CardDescription>Activate a plan or monitor remaining servings & calendar validity.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {(membershipsQuery.data ?? []).map((m) => (
                <div key={m.id} className="rounded-md border border-line bg-canvas p-3 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-ink">{m.planName}</span>
                    <Badge variant={m.status === 'active' ? 'success' : 'outline'}>{m.status}</Badge>
                  </div>
                  <p className="mt-1 text-ink-muted">
                    Valid: {formatShortDate(m.startsOn)} – {formatShortDate(m.endsOn)} • F1: {m.f1Remaining}/{m.f1Total} • Afresh:{' '}
                    {m.afreshRemaining}/{m.afreshTotal}
                  </p>
                </div>
              ))}
              {customers[0] && plansQuery.data?.[0] ? (
                <Button
                  size="sm"
                  onClick={() =>
                    activateMembershipMutation.mutate({
                      customerId: customers[0]!.id,
                      planId: plansQuery.data![0]!.id,
                    })
                  }
                >
                  Quick-Activate {plansQuery.data[0].name} for {customers[0].fullName.split(' ')[0]}
                </Button>
              ) : null}
            </CardContent>
          </Card>
        </Tabs.Content>

        <Tabs.Content value="attendance" className="grid gap-6 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle>Record Authorised Manual Attendance</CardTitle>
              <CardDescription>Prevents duplicate check-ins on the same day and deducts servings atomically.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-2.5">
              {(customersQuery.data ?? []).map((c) => (
                <div key={c.id} className="flex items-center justify-between rounded-md border border-line p-3 text-sm">
                  <span>{c.fullName}</span>
                  <Button size="sm" onClick={() => manualCheckInMutation.mutate(c.id)}>
                    Check In Today
                  </Button>
                </div>
              ))}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Club Attendance Log</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-xs">
              {(attendanceQuery.data ?? []).map((a) => (
                <div key={a.id} className="flex items-center justify-between rounded bg-canvas px-3 py-2">
                  <span>
                    {formatShortDate(a.checkInDate)} ({a.method.toUpperCase()})
                  </span>
                  <Badge variant="success">
                    -{a.f1Deducted} F1 / -{a.afreshDeducted} Afresh
                  </Badge>
                </div>
              ))}
            </CardContent>
          </Card>
        </Tabs.Content>

        <Tabs.Content value="reports" className="grid gap-6 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle>Enter Confirmed Body Report</CardTitle>
            </CardHeader>
            <CardContent>
              <form
                onSubmit={(e) => void reportForm.handleSubmit((v) => createReportMutation.mutate(v))(e)}
                className="space-y-3"
              >
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <Label htmlFor="r-cust">Customer</Label>
                    <select
                      id="r-cust"
                      className="h-10 w-full rounded-md border border-line bg-surface px-2 text-xs"
                      {...reportForm.register('customerId')}
                    >
                      <option value="">Select...</option>
                      {(customersQuery.data ?? []).map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.fullName}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <Label htmlFor="r-type">Type</Label>
                    <select
                      id="r-type"
                      className="h-10 w-full rounded-md border border-line bg-surface px-2 text-xs"
                      {...reportForm.register('reportType')}
                    >
                      <option value="initial">Initial</option>
                      <option value="day4">Day 4</option>
                      <option value="weekly">Weekly</option>
                      <option value="monthly">Monthly</option>
                    </select>
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <div>
                    <Label htmlFor="r-wt">Weight (kg)</Label>
                    <Input id="r-wt" type="number" step="0.1" {...reportForm.register('weightKg')} />
                  </div>
                  <div>
                    <Label htmlFor="r-bf">Body Fat %</Label>
                    <Input id="r-bf" type="number" step="0.1" {...reportForm.register('bodyFatPct')} />
                  </div>
                  <div>
                    <Label htmlFor="r-vf">Visceral Fat</Label>
                    <Input id="r-vf" type="number" step="0.5" {...reportForm.register('visceralFat')} />
                  </div>
                </div>
                <Button type="submit" disabled={createReportMutation.isPending}>
                  Save Body Report
                </Button>
              </form>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Confirmed Body Reports ({reportsQuery.data?.length ?? 0})</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-xs">
              {(reportsQuery.data ?? []).map((r) => (
                <div key={r.id} className="flex items-center justify-between rounded bg-canvas px-3 py-2">
                  <span>
                    {formatShortDate(r.measuredAt)} • {r.reportType} • {r.measurements.weightKg} kg (BMI{' '}
                    {r.measurements.bmi})
                  </span>
                  <Badge variant="outline">Revisions: {r.revisions.length}</Badge>
                </div>
              ))}
            </CardContent>
          </Card>
        </Tabs.Content>

        <Tabs.Content value="inventory">
          <Card>
            <CardHeader>
              <CardTitle>Product Batch Inventory & Alerts</CardTitle>
              <CardDescription>Tracks batch expiry dates, low-stock thresholds, and stock movements.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {(batchesQuery.data ?? []).map((b) => {
                const product = productsQuery.data?.find((p) => p.id === b.productId);
                const isLowStock = b.quantityOnHand <= b.lowStockThreshold;
                return (
                  <div key={b.id} className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-line bg-canvas p-3.5 text-sm">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-ink">{product?.name ?? b.productId}</span>
                        <Badge variant="outline">{b.batchCode}</Badge>
                        {isLowStock ? (
                          <Badge variant="warning" className="gap-1">
                            <AlertTriangle className="h-3 w-3" />
                            Low Stock
                          </Badge>
                        ) : null}
                      </div>
                      <p className="mt-1 text-xs text-ink-muted">
                        Qty on hand: <strong>{b.quantityOnHand}</strong> (threshold {b.lowStockThreshold}) • Expiry:{' '}
                        {formatShortDate(b.expiryDate)}
                      </p>
                    </div>
                    <div className="flex gap-2">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() =>
                          adjustBatchMutation.mutate({ batchId: b.id, delta: 5, reason: 'Restock delivery' })
                        }
                      >
                        +5 Restock
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() =>
                          adjustBatchMutation.mutate({ batchId: b.id, delta: -1, reason: 'Club consumption' })
                        }
                      >
                        -1 Deduct
                      </Button>
                    </div>
                  </div>
                );
              })}
            </CardContent>
          </Card>
        </Tabs.Content>
      </Tabs.Root>
    </div>
  );
}
