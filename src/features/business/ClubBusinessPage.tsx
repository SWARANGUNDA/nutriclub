import * as React from 'react';
import * as Tabs from '@radix-ui/react-tabs';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CheckCircle2, FileText, IndianRupee, RotateCcw } from 'lucide-react';
import { useAuth } from '@/providers/AuthProvider';
import { p1Service } from '@/services/p1/p1Service';
import { p4Service } from '@/services/p4/p4Service';
import { expenseCreateSchema, saleCreateSchema, type ExpenseCreateInput, type SaleCreateInput } from '@/schemas/p1';
import { formatPaiseToInr, formatShortDate } from '@/lib/utils';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card';
import { Input, Label } from '@/components/ui/FormControls';
import { Badge } from '@/components/ui/Badge';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { useToast } from '@/components/shared/ToastProvider';
import type { SaleRecord } from '@/types/p1';

export function ClubBusinessPage() {
  const { session } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [refundTarget, setRefundTarget] = React.useState<SaleRecord | null>(null);
  const [receiptSale, setReceiptSale] = React.useState<SaleRecord | null>(null);
  const [payoutCoachId, setPayoutCoachId] = React.useState('');
  const [payoutAmountRupees, setPayoutAmountRupees] = React.useState(325);
  const [payoutRef, setPayoutRef] = React.useState('');

  const clubId = session?.activeClubId ?? '';

  const salesQuery = useQuery({
    queryKey: ['admin-sales', clubId],
    queryFn: () => p1Service.listSales(clubId, session!.user.id, 'club_admin'),
    enabled: Boolean(clubId),
  });

  const expensesQuery = useQuery({
    queryKey: ['admin-expenses', clubId],
    queryFn: () => p1Service.listExpenses(clubId, 'club_admin'),
    enabled: Boolean(clubId),
  });

  const customersQuery = useQuery({
    queryKey: ['admin-customers', clubId],
    queryFn: () => p1Service.listCustomers(clubId, session!.user.id, 'club_admin'),
    enabled: Boolean(clubId),
  });

  const commissionsQuery = useQuery({
    queryKey: ['admin-commissions', clubId],
    queryFn: () => p1Service.listCommissionsAndPayouts(clubId, session!.user.id, 'club_admin'),
    enabled: Boolean(clubId),
  });

  const rulesQuery = useQuery({
    queryKey: ['admin-commission-rules', clubId],
    queryFn: () => p1Service.listCommissionRules(clubId, 'club_admin'),
    enabled: Boolean(clubId),
  });

  const coachesQuery = useQuery({
    queryKey: ['admin-coaches', clubId],
    queryFn: () => p1Service.listCoaches(clubId, 'club_admin'),
    enabled: Boolean(clubId),
  });

  const entitlementQuery = useQuery({
    queryKey: ['club-entitlements', clubId],
    queryFn: () => p4Service.getClubEntitlements(clubId),
    enabled: Boolean(clubId),
  });

  const recordPayoutMutation = useMutation({
    mutationFn: () =>
      p1Service.recordCoachPayout(
        clubId,
        'club_admin',
        payoutCoachId || coachesQuery.data?.[0]?.id || '',
        Math.round(payoutAmountRupees * 100),
        'upi_manual',
        payoutRef || `PAY-${Date.now().toString().slice(-6)}`,
      ),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['admin-commissions', clubId] });
      toast({ title: 'Coach payout recorded', variant: 'success' });
      setPayoutRef('');
    },
  });

  const recordSaleMutation = useMutation({
    mutationFn: (input: SaleCreateInput) => p1Service.recordSale(clubId, 'club_admin', input),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['admin-sales', clubId] });
      void queryClient.invalidateQueries({ queryKey: ['admin-commissions', clubId] });
      toast({ title: 'Sale & receipt recorded', variant: 'success' });
      saleForm.reset();
    },
  });

  const verifyUpiMutation = useMutation({
    mutationFn: ({ saleId, approve }: { saleId: string; approve: boolean }) =>
      p1Service.verifyUpiSale(clubId, 'club_admin', saleId, approve),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['admin-sales', clubId] });
      toast({ title: 'UPI verification updated', variant: 'success' });
    },
  });

  const refundMutation = useMutation({
    mutationFn: (sale: SaleRecord) =>
      p1Service.processRefund(clubId, 'club_admin', sale.id, (sale.totalPaise - sale.refundedPaise) / 100),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['admin-sales', clubId] });
      void queryClient.invalidateQueries({ queryKey: ['admin-commissions', clubId] });
      toast({ title: 'Refund processed & linked commissions reversed', variant: 'success' });
      setRefundTarget(null);
    },
  });

  const addExpenseMutation = useMutation({
    mutationFn: (input: ExpenseCreateInput) => p1Service.addExpense(clubId, 'club_admin', input),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['admin-expenses', clubId] });
      toast({ title: 'Expense recorded', variant: 'success' });
      expenseForm.reset();
    },
  });

  const saleForm = useForm<SaleCreateInput>({
    resolver: zodResolver(saleCreateSchema),
    defaultValues: {
      saleType: 'membership',
      itemLabel: '30-Day Monthly Club Membership',
      quantity: 1,
      unitPriceRupees: 6500,
      discountRupees: 0,
      paymentMethod: 'upi_manual',
    },
  });

  const expenseForm = useForm<ExpenseCreateInput>({
    resolver: zodResolver(expenseCreateSchema),
    defaultValues: {
      category: 'Supplies',
      incurredOn: new Date().toISOString().slice(0, 10),
    },
  });

  if (!session) return null;

  const sales = salesQuery.data ?? [];
  const expenses = expensesQuery.data ?? [];

  // Exact integer-paise financial totals
  const netRevenuePaise = sales.reduce((acc, s) => acc + (s.totalPaise - s.refundedPaise), 0);
  const cogsPaise = sales
    .filter((s) => s.status !== 'refunded')
    .reduce((acc, s) => acc + s.costPaise, 0);
  const totalExpensesPaise = expenses.reduce((acc, e) => acc + e.amountPaise, 0);
  const netMarginPaise = netRevenuePaise - cogsPaise - totalExpensesPaise;

  const downloadReceipt = (sale: SaleRecord) => {
    const content = [
      'SVH 360 — RECEIPT',
      `Receipt No: ${sale.receiptNumber}`,
      `Date: ${formatShortDate(sale.createdAt)}`,
      `Customer: ${sale.customerName}`,
      `Item: ${sale.itemLabel} x ${sale.quantity}`,
      `Amount Paid: ${formatPaiseToInr(sale.totalPaise)}`,
      `Method: ${sale.paymentMethod.toUpperCase()} ${sale.upiReference ? `(${sale.upiReference})` : ''}`,
      `Status: ${sale.status} (Verification: ${sale.verificationStatus})`,
    ].join('\n');
    const blob = new Blob([content], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${sale.receiptNumber}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-ink">Confidential Club Business & Financials</h1>
          <p className="text-sm text-ink-muted">
            Integer-paise sales ledger, manual UPI verification, refunds, margins, and genuine-sale commissions.
          </p>
        </div>
        <Badge variant="outline">Club Admin Only</Badge>
      </div>

      {/* Exact Paise Financial Summary */}
      {entitlementQuery.data && !entitlementQuery.data.entitlements.businessAnalytics ? (
        <Card className="border-[#FCD34D] bg-[#FFFBEB]">
          <CardHeader>
            <CardTitle className="text-base text-[#92400E]">
              Margin Analytics Require Business Plan
            </CardTitle>
            <CardDescription>
              Your club is currently on <strong>{entitlementQuery.data.planName}</strong>. Core sales, UPI verification,
              and receipts remain active; upgrade to unlock margin &amp; profitability analytics.
            </CardDescription>
          </CardHeader>
        </Card>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Card>
            <CardHeader>
              <CardDescription>Net Revenue</CardDescription>
              <CardTitle className="text-2xl">{formatPaiseToInr(netRevenuePaise)}</CardTitle>
            </CardHeader>
          </Card>
          <Card>
            <CardHeader>
              <CardDescription>Estimated Product/Serving Cost</CardDescription>
              <CardTitle className="text-2xl">{formatPaiseToInr(cogsPaise)}</CardTitle>
            </CardHeader>
          </Card>
          <Card>
            <CardHeader>
              <CardDescription>Operating Expenses</CardDescription>
              <CardTitle className="text-2xl">{formatPaiseToInr(totalExpensesPaise)}</CardTitle>
            </CardHeader>
          </Card>
          <Card>
            <CardHeader>
              <CardDescription>Net Club Margin</CardDescription>
              <CardTitle className="text-2xl text-brand-primary">{formatPaiseToInr(netMarginPaise)}</CardTitle>
            </CardHeader>
          </Card>
        </div>
      )}

      <Tabs.Root defaultValue="sales" className="space-y-4">
        <Tabs.List className="flex flex-wrap gap-1.5 border-b border-line pb-2">
          {[
            { value: 'sales', label: 'Sales, UPI & Refunds' },
            { value: 'expenses', label: 'Expenses' },
            { value: 'commissions', label: 'Coach Commissions & Payouts' },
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

        <Tabs.Content value="sales" className="grid gap-6 lg:grid-cols-3">
          <Card className="lg:col-span-2">
            <CardHeader>
              <CardTitle>Sales & Payment Verification</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {sales.map((s) => (
                <div key={s.id} className="rounded-md border border-line bg-canvas p-3.5 text-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <span className="font-semibold text-ink">{s.receiptNumber}</span> • {s.itemLabel} (
                      {s.customerName})
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Badge variant={s.verificationStatus === 'verified' ? 'success' : 'warning'}>
                        {s.verificationStatus}
                      </Badge>
                      <Badge variant={s.status === 'refunded' ? 'error' : 'outline'}>{s.status}</Badge>
                    </div>
                  </div>
                  <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                    <span className="text-ink-muted">
                      Total: <strong className="text-ink">{formatPaiseToInr(s.totalPaise)}</strong> •{' '}
                      {s.paymentMethod.toUpperCase()} {s.upiReference}
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {s.verificationStatus === 'pending' ? (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => verifyUpiMutation.mutate({ saleId: s.id, approve: true })}
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          Verify UPI
                        </Button>
                      ) : null}
                      <Button size="sm" variant="outline" onClick={() => setReceiptSale(s)}>
                        <FileText className="h-3.5 w-3.5" />
                        Receipt
                      </Button>
                      {s.status !== 'refunded' ? (
                        <Button size="sm" variant="ghost" onClick={() => setRefundTarget(s)}>
                          <RotateCcw className="h-3.5 w-3.5 text-semantic-error" />
                          Refund
                        </Button>
                      ) : null}
                    </div>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <IndianRupee className="h-4 w-4" />
                Record Sale / Payment
              </CardTitle>
            </CardHeader>
            <CardContent>
              <form
                onSubmit={(e) => void saleForm.handleSubmit((v) => recordSaleMutation.mutate(v))(e)}
                className="space-y-3"
              >
                <div className="space-y-1">
                  <Label htmlFor="s-cust">Customer</Label>
                  <select
                    id="s-cust"
                    className="h-10 w-full rounded-md border border-line bg-surface px-2 text-xs"
                    {...saleForm.register('customerId')}
                  >
                    <option value="">Walk-in</option>
                    {(customersQuery.data ?? []).map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.fullName}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1">
                  <Label htmlFor="s-item">Item / Membership</Label>
                  <Input id="s-item" {...saleForm.register('itemLabel')} />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <Label htmlFor="s-price">Price (₹)</Label>
                    <Input id="s-price" type="number" {...saleForm.register('unitPriceRupees')} />
                  </div>
                  <div>
                    <Label htmlFor="s-method">Payment Method</Label>
                    <select
                      id="s-method"
                      className="h-10 w-full rounded-md border border-line bg-surface px-2 text-xs"
                      {...saleForm.register('paymentMethod')}
                    >
                      <option value="upi_manual">Manual UPI</option>
                      <option value="cash">Cash</option>
                    </select>
                  </div>
                </div>
                <div className="space-y-1">
                  <Label htmlFor="s-upi">UPI Reference (if UPI)</Label>
                  <Input id="s-upi" placeholder="UTR / Ref No." {...saleForm.register('upiReference')} />
                </div>
                <Button type="submit" className="w-full" disabled={recordSaleMutation.isPending}>
                  Record Sale
                </Button>
              </form>
            </CardContent>
          </Card>
        </Tabs.Content>

        <Tabs.Content value="expenses" className="grid gap-6 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle>Log Club Expense</CardTitle>
            </CardHeader>
            <CardContent>
              <form
                onSubmit={(e) => void expenseForm.handleSubmit((v) => addExpenseMutation.mutate(v))(e)}
                className="space-y-3"
              >
                <Input placeholder="Category (e.g., Rent, Electricity)" {...expenseForm.register('category')} />
                <Input placeholder="Description" {...expenseForm.register('description')} />
                <div className="grid grid-cols-2 gap-2">
                  <Input type="number" placeholder="Amount (₹)" {...expenseForm.register('amountRupees')} />
                  <Input type="date" {...expenseForm.register('incurredOn')} />
                </div>
                <Button type="submit" disabled={addExpenseMutation.isPending}>
                  Save Expense
                </Button>
              </form>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Recorded Expenses</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-xs">
              {expenses.map((exp) => (
                <div key={exp.id} className="flex items-center justify-between rounded bg-canvas px-3 py-2">
                  <span>
                    <strong>{exp.category}</strong> — {exp.description} ({formatShortDate(exp.incurredOn)})
                  </span>
                  <span className="font-semibold text-ink">{formatPaiseToInr(exp.amountPaise)}</span>
                </div>
              ))}
            </CardContent>
          </Card>
        </Tabs.Content>

        <Tabs.Content value="commissions" className="grid gap-6 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle>Configurable Commission Rules &amp; Payout</CardTitle>
              <CardDescription>Applies strictly to genuine verified sales — zero recruitment compensation.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4 text-xs">
              {(rulesQuery.data ?? []).map((r) => (
                <div key={r.id} className="flex items-center justify-between rounded bg-canvas px-3 py-2.5">
                  <span className="font-medium text-ink">{r.name}</span>
                  <Badge variant="default">{(r.rateBps / 100).toFixed(2)}%</Badge>
                </div>
              ))}

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  recordPayoutMutation.mutate();
                }}
                className="space-y-2.5 border-t border-line pt-4"
              >
                <p className="font-semibold uppercase tracking-wider text-ink-subtle">Record Coach Payout</p>
                <div className="grid grid-cols-3 gap-2">
                  <select
                    aria-label="Coach"
                    value={payoutCoachId || coachesQuery.data?.[0]?.id || ''}
                    onChange={(e) => setPayoutCoachId(e.target.value)}
                    className="h-9 rounded-md border border-line bg-surface px-2 text-xs"
                  >
                    {(coachesQuery.data ?? []).map((co) => (
                      <option key={co.id} value={co.id}>
                        {co.fullName}
                      </option>
                    ))}
                  </select>
                  <Input
                    type="number"
                    placeholder="₹ Amount"
                    value={payoutAmountRupees}
                    onChange={(e) => setPayoutAmountRupees(Number(e.target.value))}
                  />
                  <Input
                    placeholder="UPI / Bank Ref"
                    value={payoutRef}
                    onChange={(e) => setPayoutRef(e.target.value)}
                  />
                </div>
                <Button type="submit" size="sm" disabled={recordPayoutMutation.isPending}>
                  Record Payout
                </Button>
              </form>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Coach Commissions &amp; Payout History</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-xs">
              {(commissionsQuery.data?.commissions ?? []).map((c) => (
                <div key={c.id} className="flex items-center justify-between rounded bg-canvas px-3 py-2">
                  <span>
                    {c.coachName} ({formatShortDate(c.createdAt)})
                  </span>
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-ink">{formatPaiseToInr(c.amountPaise)}</span>
                    <Badge variant={c.status === 'reversed' ? 'error' : c.status === 'paid' ? 'success' : 'info'}>
                      {c.status}
                    </Badge>
                  </div>
                </div>
              ))}
              {(commissionsQuery.data?.payouts ?? []).length > 0 ? (
                <div className="border-t border-line pt-2">
                  <p className="mb-1.5 font-semibold text-ink">Settled Payouts</p>
                  {commissionsQuery.data!.payouts.map((p) => (
                    <div key={p.id} className="flex justify-between rounded bg-[#EEF9F3] px-3 py-2">
                      <span>
                        {p.coachName} • {p.referenceNo}
                      </span>
                      <span className="font-semibold text-brand-primary">{formatPaiseToInr(p.amountPaise)}</span>
                    </div>
                  ))}
                </div>
              ) : null}
            </CardContent>
          </Card>
        </Tabs.Content>
      </Tabs.Root>

      <ConfirmDialog
        open={Boolean(refundTarget)}
        onOpenChange={(o) => {
          if (!o) setRefundTarget(null);
        }}
        title="Process full refund?"
        description="Refunding this payment will reverse any accrued coach commissions linked to this transaction."
        confirmLabel="Issue Refund"
        destructive
        isLoading={refundMutation.isPending}
        onConfirm={() => {
          if (refundTarget) refundMutation.mutate(refundTarget);
        }}
      />

      {receiptSale ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/40 p-4">
          <Card className="w-full max-w-md">
            <CardHeader>
              <CardTitle>Receipt {receiptSale.receiptNumber}</CardTitle>
              <CardDescription>{formatShortDate(receiptSale.createdAt)}</CardDescription>
            </CardHeader>
            <CardContent className="space-y-2 text-sm">
              <p>
                <strong>Customer:</strong> {receiptSale.customerName}
              </p>
              <p>
                <strong>Item:</strong> {receiptSale.itemLabel} × {receiptSale.quantity}
              </p>
              <p>
                <strong>Amount:</strong> {formatPaiseToInr(receiptSale.totalPaise)}
              </p>
              <p>
                <strong>Method:</strong> {receiptSale.paymentMethod.toUpperCase()} {receiptSale.upiReference}
              </p>
              <div className="flex justify-end gap-2 pt-3">
                <Button variant="outline" onClick={() => setReceiptSale(null)}>
                  Close
                </Button>
                <Button onClick={() => downloadReceipt(receiptSale)}>Download Receipt</Button>
              </div>
            </CardContent>
          </Card>
        </div>
      ) : null}
    </div>
  );
}
