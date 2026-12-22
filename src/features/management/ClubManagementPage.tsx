import * as React from 'react';
import { useSearchParams } from 'react-router-dom';
import * as Tabs from '@radix-ui/react-tabs';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { AlertTriangle, Edit3, History, Plus, Search, ShieldCheck, X } from 'lucide-react';
import { useAuth } from '@/providers/AuthProvider';
import { p1Service } from '@/services/p1/p1Service';
import { p4Service } from '@/services/p4/p4Service';
import { compressImageToWebP } from '@/lib/imageCompression';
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
import { QrCodeCard } from '@/components/shared/QrCodeCard';
import { useToast } from '@/components/shared/ToastProvider';
import type { BodyReport } from '@/types/p1';

export function ClubManagementPage() {
  const { session } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [searchParams] = useSearchParams();
  const activeTabParam = searchParams.get('tab') || 'customers';
  const [search, setSearch] = React.useState('');
  const [reviseTarget, setReviseTarget] = React.useState<BodyReport | null>(null);
  const [historyTarget, setHistoryTarget] = React.useState<BodyReport | null>(null);
  const [revWeight, setRevWeight] = React.useState(75);
  const [revBodyFat, setRevBodyFat] = React.useState(24);
  const [revReason, setRevReason] = React.useState('');
  const [voidTargetId, setVoidTargetId] = React.useState<string | null>(null);
  const [voidReason, setVoidReason] = React.useState('');
  const [compressedSlipPreview, setCompressedSlipPreview] = React.useState<{
    sizeKb: number;
    mimeType: string;
  } | null>(null);

  // New Product & Batch quick state
  const [newProdName, setNewProdName] = React.useState('');
  const [newProdSku, setNewProdSku] = React.useState('');
  const [newProdMrp, setNewProdMrp] = React.useState(1200);
  const [newBatchProdId, setNewBatchProdId] = React.useState('');
  const [newBatchCode, setNewBatchCode] = React.useState('');
  const [newBatchQty, setNewBatchQty] = React.useState(10);
  const [newBatchExpiry, setNewBatchExpiry] = React.useState('2027-08-30');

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

  const quotaQuery = useQuery({
    queryKey: ['club-quota', clubId],
    queryFn: () => p4Service.checkClubQuotaStatus(clubId),
    enabled: Boolean(clubId),
  });

  // Mutations
  const createCustomerMutation = useMutation({
    mutationFn: (input: CustomerCreateInput) => p1Service.createCustomer(clubId, 'club_admin', input),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['admin-customers', clubId] });
      void queryClient.invalidateQueries({ queryKey: ['club-quota', clubId] });
      toast({ title: 'Customer registered', variant: 'success' });
      customerForm.reset();
    },
    onError: (err) => {
      toast({ title: 'Customer creation blocked', description: err instanceof Error ? err.message : 'Error', variant: 'error' });
    },
  });

  const updateCustomerMutation = useMutation({
    mutationFn: ({ customerId, assignedCoachId, status }: { customerId: string; assignedCoachId?: string | null; status?: 'lead' | 'trial' | 'active' | 'inactive' }) =>
      p1Service.updateCustomer(clubId, 'club_admin', customerId, { assignedCoachId, status }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['admin-customers', clubId] });
      toast({ title: 'Customer updated', variant: 'success' });
    },
  });

  const togglePlanMutation = useMutation({
    mutationFn: (planId: string) => p1Service.toggleMembershipPlanActive(clubId, 'club_admin', planId),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['admin-plans', clubId] });
      toast({ title: 'Plan status updated', variant: 'success' });
    },
  });

  const adjustMembershipMutation = useMutation({
    mutationFn: ({ membershipId, f1Delta, afreshDelta, daysDelta, status, reason }: { membershipId: string; f1Delta: number; afreshDelta: number; daysDelta: number; status?: 'active' | 'cancelled'; reason: string }) =>
      p1Service.adjustMembership(clubId, session!.user.id, 'club_admin', membershipId, { f1Delta, afreshDelta, daysDelta, status, reason }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['admin-memberships', clubId] });
      toast({ title: 'Membership adjusted & audited', variant: 'success' });
    },
  });

  const toggleProductMutation = useMutation({
    mutationFn: (productId: string) => p1Service.toggleProductAvailability(clubId, 'club_admin', productId),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['admin-products', clubId] });
      toast({ title: 'Product availability updated', variant: 'success' });
    },
  });

  const toggleCoachPermMutation = useMutation({
    mutationFn: ({ coachId, field }: { coachId: string; field: 'canRecordAttendance' | 'canAddReports' }) =>
      p1Service.toggleCoachPermission(clubId, 'club_admin', coachId, field),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['admin-coaches', clubId] });
      toast({ title: 'Coach permission updated', variant: 'success' });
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

  const voidAttendanceMutation = useMutation({
    mutationFn: () =>
      p1Service.correctAttendance(clubId, session!.user.id, 'club_admin', voidTargetId!, 'voided', voidReason),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['admin-attendance', clubId] });
      void queryClient.invalidateQueries({ queryKey: ['admin-memberships', clubId] });
      toast({ title: 'Attendance voided & servings restored', variant: 'success' });
      setVoidTargetId(null);
      setVoidReason('');
    },
    onError: (err) => {
      toast({ title: 'Correction error', description: err instanceof Error ? err.message : 'Error', variant: 'error' });
    },
  });

  const createReportMutation = useMutation({
    mutationFn: (input: BodyReportInput) =>
      p1Service.createBodyReport(clubId, session!.user.id, session!.user.fullName, 'club_admin', input),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['admin-reports', clubId] });
      toast({ title: 'Body report confirmed & saved', variant: 'success' });
      reportForm.reset();
      setCompressedSlipPreview(null);
    },
  });

  const reviseReportMutation = useMutation({
    mutationFn: () =>
      p1Service.reviseBodyReport(
        clubId,
        reviseTarget!.id,
        session!.user.fullName,
        'club_admin',
        { ...reviseTarget!.measurements, weightKg: revWeight, bodyFatPct: revBodyFat },
        revReason,
      ),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['admin-reports', clubId] });
      toast({ title: 'Revision recorded with audit history', variant: 'success' });
      setReviseTarget(null);
      setRevReason('');
    },
    onError: (err) => {
      toast({ title: 'Revision error', description: err instanceof Error ? err.message : 'Error', variant: 'error' });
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

  const createProductMutation = useMutation({
    mutationFn: () =>
      p1Service.createProduct(clubId, 'club_admin', {
        sku: newProdSku,
        category: 'Daily Nutrition Shakes',
        name: newProdName,
        description: 'Verified nutrition club product.',
        mrpRupees: newProdMrp,
        ingredientsText: 'Refer to physical pack label.',
        usageInstructions: 'Prepare per official pack label.',
        allergensText: 'Check physical container for allergens.',
      }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['admin-products', clubId] });
      toast({ title: 'Verified product added', variant: 'success' });
      setNewProdName('');
      setNewProdSku('');
    },
  });

  const createBatchMutation = useMutation({
    mutationFn: () =>
      p1Service.createBatch(clubId, 'club_admin', {
        productId: newBatchProdId || productsQuery.data?.[0]?.id || '',
        batchCode: newBatchCode,
        expiryDate: newBatchExpiry,
        quantityOnHand: newBatchQty,
        lowStockThreshold: 5,
        unitCostRupees: 800,
      }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['admin-batches', clubId] });
      toast({ title: 'Inventory batch added', variant: 'success' });
      setNewBatchCode('');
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
          Customers, coaches, configurable memberships, atomic attendance &amp; QR pass, body report revisions, and inventory.
        </p>
      </div>

      <Tabs.Root defaultValue={activeTabParam} key={activeTabParam} className="space-y-4">
        <Tabs.List className="flex flex-wrap gap-1.5 border-b border-line pb-2">
          {[
            { value: 'customers', label: 'Customers & Coaches' },
            { value: 'memberships', label: 'Memberships & Plans' },
            { value: 'attendance', label: 'Attendance & QR' },
            { value: 'reports', label: 'Body Reports' },
            { value: 'inventory', label: 'Products & Inventory' },
          ].map((tab) => (
            <Tabs.Trigger
              key={tab.value}
              value={tab.value}
              className="rounded-xl px-3.5 py-1.5 text-sm font-medium text-ink-muted data-[state=active]:bg-[#153F32] data-[state=active]:text-white"
            >
              {tab.label}
            </Tabs.Trigger>
          ))}
        </Tabs.List>

        <Tabs.Content value="customers" className="space-y-6">
          {quotaQuery.data && quotaQuery.data.warningLevel !== 'ok' ? (
            <div className="flex items-center gap-2 rounded-xl border border-[#FCD34D] bg-[#FFFBEB] px-4 py-3 text-xs font-medium text-[#92400E]">
              <AlertTriangle className="h-4 w-4 shrink-0" />
              <span>
                SaaS Customer Quota Alert: <strong>{quotaQuery.data.customersUsed}</strong> /{' '}
                {quotaQuery.data.customerLimit} used ({quotaQuery.data.usagePct}%).{' '}
                {quotaQuery.data.warningLevel === 'exceeded'
                  ? 'New registrations are paused until you upgrade your club plan.'
                  : 'Approaching plan limit.'}
              </span>
            </div>
          ) : null}

          <div className="grid gap-6 lg:grid-cols-3">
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
                  <div
                    key={c.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-line bg-canvas p-3 text-sm"
                  >
                    <div>
                      <p className="font-medium text-ink">
                        {c.fullName} <span className="text-xs text-ink-muted">({c.customerCode})</span>
                      </p>
                      <p className="text-xs text-ink-muted">
                        {c.email || c.phone} • Goal: {c.wellnessGoal.replace('_', ' ')} • Lang: {c.preferredLanguage.toUpperCase()}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <select
                        aria-label={`Assign coach for ${c.fullName}`}
                        value={c.assignedCoachId ?? ''}
                        onChange={(e) =>
                          updateCustomerMutation.mutate({
                            customerId: c.id,
                            assignedCoachId: e.target.value || null,
                          })
                        }
                        className="h-8 rounded-md border border-line bg-surface px-2 text-xs"
                      >
                        <option value="">No Coach</option>
                        {(coachesQuery.data ?? []).map((co) => (
                          <option key={co.id} value={co.id}>
                            {co.fullName.split(' (')[0]}
                          </option>
                        ))}
                      </select>
                      <select
                        aria-label={`Status for ${c.fullName}`}
                        value={c.status}
                        onChange={(e) =>
                          updateCustomerMutation.mutate({
                            customerId: c.id,
                            status: e.target.value as 'lead' | 'trial' | 'active' | 'inactive',
                          })
                        }
                        className="h-8 rounded-md border border-line bg-surface px-2 text-xs capitalize"
                      >
                        <option value="lead">lead</option>
                        <option value="trial">trial</option>
                        <option value="active">active</option>
                        <option value="inactive">inactive</option>
                      </select>
                    </div>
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
          </div>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-brand-primary" />
                Coach Roster &amp; Operational Permissions
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2.5 text-xs">
              {(coachesQuery.data ?? []).map((co) => (
                <div
                  key={co.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line bg-canvas p-3"
                >
                  <div>
                    <p className="text-sm font-semibold text-ink">
                      {co.fullName} <span className="font-normal text-ink-muted">({co.coachCode})</span>
                    </p>
                    <p className="text-ink-muted">{co.email}</p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <Button
                      size="sm"
                      variant={co.canRecordAttendance ? 'primary' : 'outline'}
                      onClick={() => toggleCoachPermMutation.mutate({ coachId: co.id, field: 'canRecordAttendance' })}
                    >
                      Attendance: {co.canRecordAttendance ? 'Allowed' : 'Blocked'}
                    </Button>
                    <Button
                      size="sm"
                      variant={co.canAddReports ? 'primary' : 'outline'}
                      onClick={() => toggleCoachPermMutation.mutate({ coachId: co.id, field: 'canAddReports' })}
                    >
                      Reports: {co.canAddReports ? 'Allowed' : 'Blocked'}
                    </Button>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        </Tabs.Content>

        <Tabs.Content value="memberships" className="grid gap-6 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle>Configurable Membership Plans</CardTitle>
              <CardDescription>All prices, calendar days &amp; servings are stored in DB policy tables.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {(plansQuery.data ?? []).map((plan) => (
                <div
                  key={plan.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-line bg-canvas p-3 text-sm"
                >
                  <div>
                    <p className="font-semibold text-ink">{plan.name}</p>
                    <p className="text-xs text-ink-muted">
                      {plan.durationDays} days • {plan.f1Servings} F1 + {plan.afreshServings} Afresh
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant="default">{formatPaiseToInr(plan.pricePaise)}</Badge>
                    <Button size="sm" variant="outline" onClick={() => togglePlanMutation.mutate(plan.id)}>
                      {plan.isActive ? 'Deactivate' : 'Activate'}
                    </Button>
                  </div>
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
              <CardDescription>Activate a plan or monitor remaining servings &amp; calendar validity.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {(membershipsQuery.data ?? []).map((m) => (
                <div key={m.id} className="space-y-2 rounded-xl border border-line bg-canvas p-3 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-ink">{m.planName}</span>
                    <Badge variant={m.status === 'active' ? 'success' : 'outline'}>{m.status}</Badge>
                  </div>
                  <p className="text-ink-muted">
                    Valid: {formatShortDate(m.startsOn)} – {formatShortDate(m.endsOn)} • F1: {m.f1Remaining}/{m.f1Total} •
                    Afresh: {m.afreshRemaining}/{m.afreshTotal}
                  </p>
                  {m.status === 'active' ? (
                    <div className="flex flex-wrap gap-1.5">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() =>
                          adjustMembershipMutation.mutate({
                            membershipId: m.id,
                            f1Delta: 1,
                            afreshDelta: 1,
                            daysDelta: 1,
                            reason: 'Complimentary +1 day extension',
                          })
                        }
                      >
                        +1 Day / Serving
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() =>
                          adjustMembershipMutation.mutate({
                            membershipId: m.id,
                            f1Delta: 0,
                            afreshDelta: 0,
                            daysDelta: 0,
                            status: 'cancelled',
                            reason: 'Cancelled by Club Admin',
                          })
                        }
                      >
                        Cancel
                      </Button>
                    </div>
                  ) : null}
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

        <Tabs.Content value="attendance" className="grid gap-6 lg:grid-cols-3">
          <Card>
            <CardHeader>
              <CardTitle>Club Reception QR Standee</CardTitle>
              <CardDescription>Display at morning shake bar for authenticated member check-ins.</CardDescription>
            </CardHeader>
            <CardContent>
              <QrCodeCard
                value={`svh360://club-desk-checkin?club=${clubId}`}
                title="Morning Check-In Desk QR"
                subtitle="Valid for active club members only"
                codeLabel={clubId.slice(0, 8).toUpperCase()}
              />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Record Authorised Manual Attendance</CardTitle>
              <CardDescription>Prevents duplicate check-ins &amp; deducts servings atomically.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-2.5">
              {(customersQuery.data ?? []).map((c) => (
                <div key={c.id} className="flex items-center justify-between rounded-xl border border-line p-3 text-sm">
                  <span className="truncate pr-2">{c.fullName}</span>
                  <Button size="sm" onClick={() => manualCheckInMutation.mutate(c.id)}>
                    Check In
                  </Button>
                </div>
              ))}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Club Attendance Log &amp; Corrections</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-xs">
              {(attendanceQuery.data ?? []).map((a) => (
                <div key={a.id} className="flex items-center justify-between gap-2 rounded-lg bg-canvas px-3 py-2">
                  <div>
                    <p className="font-medium text-ink">
                      {formatShortDate(a.checkInDate)} ({a.method.toUpperCase()})
                    </p>
                    <p className="text-[11px] text-ink-muted">{a.notes}</p>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Badge variant={a.status === 'voided' ? 'error' : 'success'}>{a.status}</Badge>
                    {a.status !== 'voided' ? (
                      <Button size="sm" variant="ghost" onClick={() => setVoidTargetId(a.id)}>
                        Void
                      </Button>
                    ) : null}
                  </div>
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
                <div>
                  <Label htmlFor="r-img">Optional Slip Image (Auto-compressed to WebP)</Label>
                  <Input
                    id="r-img"
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (!file) return;
                      void compressImageToWebP(file)
                        .then((res) =>
                          setCompressedSlipPreview({
                            sizeKb: Math.max(1, Math.round(res.sizeBytes / 1024)),
                            mimeType: res.mimeType,
                          }),
                        )
                        .catch((err) =>
                          toast({
                            title: 'Image blocked',
                            description: err instanceof Error ? err.message : 'Invalid file',
                            variant: 'error',
                          }),
                        );
                    }}
                  />
                  {compressedSlipPreview ? (
                    <p className="mt-1 text-[11px] text-semantic-success">
                      Compressed to {compressedSlipPreview.mimeType} ({compressedSlipPreview.sizeKb} KB)
                    </p>
                  ) : null}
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
              <CardDescription>Edits preserve full revision audit history.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-2.5 text-xs">
              {(reportsQuery.data ?? []).map((r) => (
                <div key={r.id} className="flex items-center justify-between gap-2 rounded-xl bg-canvas px-3 py-2.5">
                  <div>
                    <span className="font-medium text-ink">
                      {formatShortDate(r.measuredAt)} • {r.reportType} • {r.measurements.weightKg} kg (BMI{' '}
                      {r.measurements.bmi})
                    </span>
                    {r.revisions.length > 0 ? (
                      <p className="text-[11px] text-ink-muted">
                        Last revision: {r.revisions[0]!.reason}
                      </p>
                    ) : null}
                  </div>
                  <div className="flex items-center gap-2">
                    <Button size="sm" variant="ghost" onClick={() => setHistoryTarget(r)}>
                      <History className="h-3.5 w-3.5" />
                      Revisions ({r.revisions.length})
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        setReviseTarget(r);
                        setRevWeight(r.measurements.weightKg);
                        setRevBodyFat(r.measurements.bodyFatPct);
                      }}
                    >
                      <Edit3 className="h-3.5 w-3.5" />
                      Revise
                    </Button>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        </Tabs.Content>

        <Tabs.Content value="inventory" className="space-y-6">
          <div className="grid gap-6 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>Add Verified Product</CardTitle>
              </CardHeader>
              <CardContent>
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    createProductMutation.mutate();
                  }}
                  className="space-y-2.5"
                >
                  <Input
                    required
                    placeholder="Product Name"
                    value={newProdName}
                    onChange={(e) => setNewProdName(e.target.value)}
                  />
                  <div className="grid grid-cols-2 gap-2">
                    <Input
                      required
                      placeholder="SKU (e.g. HL-CELL-90)"
                      value={newProdSku}
                      onChange={(e) => setNewProdSku(e.target.value)}
                    />
                    <Input
                      type="number"
                      required
                      placeholder="MRP (₹)"
                      value={newProdMrp}
                      onChange={(e) => setNewProdMrp(Number(e.target.value))}
                    />
                  </div>
                  <Button type="submit" size="sm">
                    Add Product
                  </Button>
                </form>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Receive New Stock Batch</CardTitle>
              </CardHeader>
              <CardContent>
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    createBatchMutation.mutate();
                  }}
                  className="space-y-2.5"
                >
                  <select
                    aria-label="Select product"
                    value={newBatchProdId || productsQuery.data?.[0]?.id || ''}
                    onChange={(e) => setNewBatchProdId(e.target.value)}
                    className="h-10 w-full rounded-md border border-line bg-surface px-2 text-xs"
                  >
                    {(productsQuery.data ?? []).map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name}
                      </option>
                    ))}
                  </select>
                  <div className="grid grid-cols-3 gap-2">
                    <Input
                      required
                      placeholder="Batch Code"
                      value={newBatchCode}
                      onChange={(e) => setNewBatchCode(e.target.value)}
                    />
                    <Input
                      type="number"
                      required
                      placeholder="Qty"
                      value={newBatchQty}
                      onChange={(e) => setNewBatchQty(Number(e.target.value))}
                    />
                    <Input
                      type="date"
                      required
                      value={newBatchExpiry}
                      onChange={(e) => setNewBatchExpiry(e.target.value)}
                    />
                  </div>
                  <Button type="submit" size="sm">
                    Add Batch
                  </Button>
                </form>
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader>
              <CardTitle>Catalog Availability &amp; Verification</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-xs">
              {(productsQuery.data ?? []).map((p) => (
                <div key={p.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-canvas px-3 py-2">
                  <div>
                    <span className="font-semibold text-ink">{p.name}</span>{' '}
                    <span className="text-ink-muted">({p.sku}) • {formatPaiseToInr(p.mrpPaise)}</span>
                  </div>
                  <Button size="sm" variant="outline" onClick={() => toggleProductMutation.mutate(p.id)}>
                    {p.isAvailable ? 'Mark Unavailable' : 'Mark Available'}
                  </Button>
                </div>
              ))}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Product Batch Inventory &amp; Alerts</CardTitle>
              <CardDescription>Tracks batch expiry dates, low-stock thresholds, and stock movements.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {(batchesQuery.data ?? []).map((b) => {
                const product = productsQuery.data?.find((p) => p.id === b.productId);
                const isLowStock = b.quantityOnHand <= b.lowStockThreshold;
                return (
                  <div
                    key={b.id}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line bg-canvas p-3.5 text-sm"
                  >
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

      {/* Revise Body Report Modal */}
      {reviseTarget ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/50 p-4 backdrop-blur-[2px]">
          <Card className="w-full max-w-md shadow-elevated">
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle>Revise Body Report</CardTitle>
                <CardDescription>Original values are preserved in revision history.</CardDescription>
              </div>
              <button type="button" onClick={() => setReviseTarget(null)} className="rounded p-1 hover:bg-canvas">
                <X className="h-4 w-4" />
              </button>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <Label htmlFor="rev-wt">Weight (kg)</Label>
                  <Input
                    id="rev-wt"
                    type="number"
                    step="0.1"
                    value={revWeight}
                    onChange={(e) => setRevWeight(Number(e.target.value))}
                  />
                </div>
                <div>
                  <Label htmlFor="rev-bf">Body Fat (%)</Label>
                  <Input
                    id="rev-bf"
                    type="number"
                    step="0.1"
                    value={revBodyFat}
                    onChange={(e) => setRevBodyFat(Number(e.target.value))}
                  />
                </div>
              </div>
              <div>
                <Label htmlFor="rev-reason">Mandatory Revision Reason</Label>
                <Input
                  id="rev-reason"
                  placeholder="e.g., Scale calibration adjustment"
                  value={revReason}
                  onChange={(e) => setRevReason(e.target.value)}
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <Button variant="outline" onClick={() => setReviseTarget(null)}>
                  Cancel
                </Button>
                <Button onClick={() => reviseReportMutation.mutate()} disabled={reviseReportMutation.isPending}>
                  Save Revision
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      ) : null}

      {/* Body Report Revision History Modal */}
      {historyTarget ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/50 p-4 backdrop-blur-[2px]">
          <Card className="w-full max-w-lg shadow-elevated">
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle>Revision History Timeline</CardTitle>
                <CardDescription>
                  {formatShortDate(historyTarget.measuredAt)} ({historyTarget.reportType})
                </CardDescription>
              </div>
              <button type="button" onClick={() => setHistoryTarget(null)} className="rounded p-1 hover:bg-canvas">
                <X className="h-4 w-4" />
              </button>
            </CardHeader>
            <CardContent className="max-h-80 space-y-2.5 overflow-y-auto text-xs">
              {historyTarget.revisions.length === 0 ? (
                <p className="text-ink-muted">No revisions recorded — original confirmed measurements remain unchanged.</p>
              ) : (
                historyTarget.revisions.map((rev) => (
                  <div key={rev.id} className="rounded-lg border border-line bg-canvas p-3">
                    <p className="font-semibold text-ink">{rev.reason}</p>
                    <p className="text-ink-muted">
                      Edited by {rev.editedBy} • {formatShortDate(rev.editedAt)}
                    </p>
                    <p className="mt-1 tabular-nums text-ink">
                      Weight: {rev.previousValues.weightKg} → <strong>{rev.newValues.weightKg} kg</strong> • Body Fat:{' '}
                      {rev.previousValues.bodyFatPct}% → <strong>{rev.newValues.bodyFatPct}%</strong>
                    </p>
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        </div>
      ) : null}

      {/* Void Attendance Modal */}
      {voidTargetId ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/50 p-4 backdrop-blur-[2px]">
          <Card className="w-full max-w-md shadow-elevated">
            <CardHeader>
              <CardTitle>Void Attendance &amp; Restore Servings</CardTitle>
              <CardDescription>Restores deducted F1 and Afresh servings and logs an audit event.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <Label htmlFor="void-reason">Reason for correction</Label>
              <Input
                id="void-reason"
                placeholder="e.g., Accidental duplicate entry"
                value={voidReason}
                onChange={(e) => setVoidReason(e.target.value)}
              />
              <div className="flex justify-end gap-2">
                <Button variant="outline" onClick={() => setVoidTargetId(null)}>
                  Cancel
                </Button>
                <Button variant="destructive" onClick={() => voidAttendanceMutation.mutate()}>
                  Void &amp; Restore
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      ) : null}
    </div>
  );
}
