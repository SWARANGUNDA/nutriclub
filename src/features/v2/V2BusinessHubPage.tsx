import * as React from 'react';
import { Link } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Award,
  Calculator,
  ExternalLink,
  FileText,
  Network,
  Package,
  ShieldAlert,
  ShoppingBag,
  Wallet,
} from 'lucide-react';
import { useAuth } from '@/providers/AuthProvider';
import { p1Service } from '@/services/p1/p1Service';
import { p5Service } from '@/services/p5/p5Service';
import {
  buildDuesWhatsappReminder,
  getIstMonthString,
  v2BusinessService,
} from '@/services/v2/v2BusinessService';
import {
  calculateRecipeServingCost,
  FORMULA_1_DEFAULT_FLAVOURS,
  v2InventoryFinanceService,
} from '@/services/v2/v2InventoryFinanceService';
import { generateOwnerTriggeredProgressReportHtml } from '@/services/v2/v2AiService';
import { formatPaiseToInr } from '@/lib/utils';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/FormControls';
import { useToast } from '@/components/shared/ToastProvider';
import type { CoachHierarchyNode } from '@/types/v2';

type Tab = 'dues' | 'rewards' | 'network' | 'recipes_retail' | 'accounting' | 'reports_ai';

function HierarchyBranch({ node }: { node: CoachHierarchyNode }) {
  return (
    <div className="space-y-2 border-l-2 border-[#CBE2D6] pl-4">
      <div className="rounded-xl border border-line bg-white p-3 text-xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <span className="font-semibold text-ink">{node.coachName}</span>
            <Badge variant="outline" className="ml-2">Line {node.lineDepth}</Badge>
            <Badge variant={node.status === 'active' ? 'success' : 'outline'} className="ml-1">{node.status}</Badge>
          </div>
          <span className="tabular-nums text-ink-muted">
            Direct: {node.directCustomers} • Active: {node.activeCustomers} • Monthly Qualified: {node.monthlyQualifiedCustomers} • Lifetime: {node.lifetimeQualifiedCustomers} • Clubs: {node.associatedClubsCount}
          </span>
        </div>
      </div>
      {node.children.map((ch) => (
        <HierarchyBranch key={ch.coachId} node={ch} />
      ))}
    </div>
  );
}

export function V2BusinessHubPage() {
  const { session } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const clubId = session?.activeClubId ?? '';
  const month = getIstMonthString();

  const [tab, setTab] = React.useState<Tab>('dues');
  const [selectedCustId, setSelectedCustId] = React.useState('');
  const [reportLang, setReportLang] = React.useState<'en' | 'te' | 'hi'>('en');
  const [retailQty, setRetailQty] = React.useState(1);
  const [retailPriceRs, setRetailPriceRs] = React.useState(1500);
  const [retailDiscountRs, setRetailDiscountRs] = React.useState(0);
  const [retailFlavour, setRetailFlavour] = React.useState(FORMULA_1_DEFAULT_FLAVOURS[0]!);
  const [expDesc, setExpDesc] = React.useState('');
  const [expRs, setExpRs] = React.useState(500);
  const [expCat, setExpCat] = React.useState('maintenance');

  const walletsQuery = useQuery({
    queryKey: ['p5-wallets', clubId],
    queryFn: () => p5Service.listWallets(clubId, session!.user.id, 'club_admin'),
    enabled: Boolean(clubId && session),
  });
  const customersQuery = useQuery({
    queryKey: ['p1-customers', clubId],
    queryFn: () => p1Service.listCustomers(clubId, session!.user.id, 'club_admin'),
    enabled: Boolean(clubId && session),
  });
  const coachesQuery = useQuery({
    queryKey: ['p1-coaches', clubId],
    queryFn: () => p1Service.listCoaches(clubId, 'club_admin'),
    enabled: Boolean(clubId && session),
  });
  const batchesQuery = useQuery({
    queryKey: ['p1-batches', clubId],
    queryFn: () => p1Service.listInventoryBatches(clubId, 'club_admin'),
    enabled: Boolean(clubId && session),
  });
  const settingsQuery = useQuery({
    queryKey: ['v2-settings', clubId],
    queryFn: () => v2BusinessService.getSettings(clubId),
    enabled: Boolean(clubId),
  });

  const dues = React.useMemo(
    () =>
      v2BusinessService.listInstalmentDues(
        clubId,
        (walletsQuery.data ?? []).map((w) => ({
          membershipId: w.membershipId,
          customerId: w.customerId,
          customerName: w.customerName,
          planName: w.planName,
          totalPaise: w.paidPaise + w.amountDuePaise,
          paidPaise: w.paidPaise,
          amountDuePaise: w.amountDuePaise,
        })),
      ),
    [clubId, walletsQuery.data],
  );
  const rewardRules = React.useMemo(() => (clubId ? v2BusinessService.listRewardRules(clubId) : []), [clubId]);
  const qualifications = React.useMemo(() => (clubId ? v2BusinessService.listQualifications(clubId) : []), [clubId]);
  const issuances = React.useMemo(() => (clubId ? v2BusinessService.listIssuances(clubId) : []), [clubId]);
  const network = React.useMemo(() => (clubId ? v2BusinessService.getNetworkHierarchy(clubId, month) : null), [clubId, month]);
  const recipes = React.useMemo(() => (clubId ? v2InventoryFinanceService.listRecipeVersions(clubId) : []), [clubId]);
  const retailSales = React.useMemo(() => (clubId ? v2InventoryFinanceService.listRetailSales(clubId, 'club_admin') : []), [clubId]);
  const expenses = React.useMemo(() => (clubId ? v2InventoryFinanceService.listBusinessExpenses(clubId, 'club_admin') : []), [clubId]);
  const finSummary = React.useMemo(() => {
    if (!clubId) return null;
    const rewardPaise = issuances.reduce((s, i) => s + i.rewardCostPaise, 0);
    const duePaise = dues.reduce((s, d) => s + d.remainingDuePaise, 0);
    return v2InventoryFinanceService.getFinancialSummary(clubId, 'club_admin', rewardPaise, duePaise);
  }, [clubId, issuances, dues]);

  const toggleAiMutation = useMutation({
    mutationFn: (enabled: boolean) => v2BusinessService.updateSettings(clubId, 'club_admin', { aiEnabled: enabled }),
    onSuccess: (s) => {
      void queryClient.invalidateQueries({ queryKey: ['v2-settings', clubId] });
      toast({ title: s.aiEnabled ? 'AI Assistant enabled' : 'AI Assistant paused (emergency switch)', variant: 'info' });
    },
  });

  const handleRetailSale = () => {
    const firstBatch = batchesQuery.data?.[0];
    if (!firstBatch) {
      toast({ title: 'No stock batch available', variant: 'error' });
      return;
    }
    try {
      const rec = v2InventoryFinanceService.recordRetailSale(clubId, 'club_admin', {
        customerId: selectedCustId || null,
        productId: firstBatch.productId,
        batchId: firstBatch.id,
        flavour: retailFlavour,
        quantity: retailQty,
        sellingPricePaise: Math.round(retailPriceRs * 100),
        discountPaise: Math.round(retailDiscountRs * 100),
        paymentMethod: 'upi',
        amountPaidPaise: Math.max(0, Math.round((retailQty * retailPriceRs - retailDiscountRs) * 100)),
      });
      void queryClient.invalidateQueries({ queryKey: ['p1-batches', clubId] });
      toast({
        title: `Retail sale recorded (${formatPaiseToInr(rec.netAmountPaise)})`,
        description: `Gross profit: ${formatPaiseToInr(rec.grossProfitPaise)} (batch cost ${formatPaiseToInr(rec.totalCostPaise)})`,
        variant: 'success',
      });
    } catch (e) {
      toast({ title: 'Retail sale blocked', description: e instanceof Error ? e.message : 'Check stock', variant: 'error' });
    }
  };

  const handleAddExpense = () => {
    if (!expDesc.trim()) return;
    try {
      v2InventoryFinanceService.addBusinessExpense(clubId, 'club_admin', {
        category: expCat,
        description: expDesc.trim(),
        amountPaise: Math.round(expRs * 100),
        isRecurring: false,
        incurredOn: new Date().toISOString().slice(0, 10),
      });
      setExpDesc('');
      toast({ title: 'Operating expense recorded', variant: 'success' });
    } catch (e) {
      toast({ title: 'Blocked', description: e instanceof Error ? e.message : 'Duplicate expense', variant: 'error' });
    }
  };

  const handleGenerateOwnerReport = () => {
    const custId = selectedCustId || customersQuery.data?.[0]?.id || '';
    if (!custId) {
      toast({ title: 'Select a customer first', variant: 'error' });
      return;
    }
    try {
      const html = generateOwnerTriggeredProgressReportHtml({
        clubId,
        role: 'club_admin',
        customerId: custId,
        language: reportLang,
      });
      const w = window.open('', '_blank', 'width=820,height=640');
      if (w) {
        w.document.open();
        w.document.write(html);
        w.document.close();
        w.print();
      }
      toast({ title: 'Owner-triggered progress report generated', variant: 'success' });
    } catch (e) {
      toast({ title: 'Cannot generate report', description: e instanceof Error ? e.message : 'No reports', variant: 'error' });
    }
  };

  if (!session) return null;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-ink">V2 Business Management Console</h1>
        <p className="text-sm text-ink-muted">
          Instalment dues, milestone-based coach rewards (5% auto commission disabled), coach hierarchy, versioned recipes, retail sales, asset-vs-COGS accounting &amp; owner-triggered AI reports.
        </p>
      </div>

      <div className="flex flex-wrap gap-2 border-b border-line pb-2">
        {(
          [
            { key: 'dues', label: 'Dues & Instalments', icon: Wallet },
            { key: 'rewards', label: 'Coach Rewards', icon: Award },
            { key: 'network', label: 'Coach Hierarchy', icon: Network },
            { key: 'recipes_retail', label: 'Recipes & Retail', icon: ShoppingBag },
            { key: 'accounting', label: 'Asset vs COGS Accounting', icon: Calculator },
            { key: 'reports_ai', label: 'Reports & AI Controls', icon: FileText },
          ] as const
        ).map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.key}
              type="button"
              onClick={() => setTab(item.key)}
              className={`inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-semibold ${
                tab === item.key ? 'bg-brand-primary text-white' : 'bg-white text-ink-muted hover:bg-brand-tint/40'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              {item.label}
            </button>
          );
        })}
      </div>

      {tab === 'dues' ? (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Customer Instalment Dues &amp; Manual Reminders</CardTitle>
            <CardDescription>Generate Telugu, English, or Hindi manual WhatsApp reminders — zero automated messaging without confirmation.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 text-xs">
            {dues.length === 0 ? (
              <p className="text-ink-muted">No pending membership dues right now.</p>
            ) : (
              dues.map((d) => {
                const remEn = buildDuesWhatsappReminder({ phone: d.customerPhone, customerName: d.customerName, remainingRupees: d.remainingDuePaise / 100, language: 'en', promisedDate: d.promisedDate });
                const remTe = buildDuesWhatsappReminder({ phone: d.customerPhone, customerName: d.customerName, remainingRupees: d.remainingDuePaise / 100, language: 'te', promisedDate: d.promisedDate });
                const remHi = buildDuesWhatsappReminder({ phone: d.customerPhone, customerName: d.customerName, remainingRupees: d.remainingDuePaise / 100, language: 'hi', promisedDate: d.promisedDate });
                return (
                  <div key={d.membershipId} className="rounded-xl border border-line p-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <p className="font-semibold text-ink">{d.customerName} — {d.planName}</p>
                        <p className="text-ink-muted">Coach: {d.originalCoachName} • Paid: {formatPaiseToInr(d.verifiedPaidPaise)} • Promised: {d.promisedDate ?? '—'}</p>
                      </div>
                      <div className="text-right">
                        <p className="text-sm font-bold text-semantic-error">{formatPaiseToInr(d.remainingDuePaise)} due</p>
                        <Badge variant={d.daysOverdue > 0 ? 'outline' : 'info'}>
                          {d.daysOverdue > 0 ? `${d.daysOverdue}d overdue` : d.followUpStatus}
                        </Badge>
                      </div>
                    </div>
                    <div className="mt-2 flex flex-wrap gap-2">
                      <a href={remEn.waLink} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 rounded-lg bg-[#157F49] px-2.5 py-1 text-white">EN WhatsApp <ExternalLink className="h-3 w-3" /></a>
                      <a href={remTe.waLink} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 rounded-lg bg-[#153F32] px-2.5 py-1 text-white">తెలుగు WhatsApp <ExternalLink className="h-3 w-3" /></a>
                      <a href={remHi.waLink} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 rounded-lg bg-[#0369A1] px-2.5 py-1 text-white">हिन्दी WhatsApp <ExternalLink className="h-3 w-3" /></a>
                    </div>
                  </div>
                );
              })
            )}
          </CardContent>
        </Card>
      ) : null}

      {tab === 'rewards' ? (
        <div className="grid gap-4 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Configurable Reward Milestones ({month}, Asia/Kolkata)</CardTitle>
              <CardDescription>Auto 5% membership commission is disabled. Highest milestone ONLY (non-stacking); resets monthly preserving lifetime totals.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-2 text-xs">
              {rewardRules.map((r) => (
                <div key={r.id} className="rounded-xl border border-[#CBE2D6] bg-[#EEF9F3] p-3">
                  <div className="flex items-center justify-between font-semibold text-brand-primary">
                    <span>Level {r.rewardLevel}: {r.milestoneCount} Qualified New Customers</span>
                    <Badge variant="outline">{r.rewardType.replace('_', ' ')}</Badge>
                  </div>
                  <p className="mt-1 text-ink">{r.rewardTitle}</p>
                  <p className="text-[11px] text-ink-muted">{r.rewardDescription}</p>
                </div>
              ))}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Coach Monthly Progress &amp; Qualifications ({qualifications.length} lifetime)</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-xs">
              {(coachesQuery.data ?? []).map((co) => {
                const sum = v2BusinessService.getCoachRewardSummary(clubId, co.id, month);
                return (
                  <div key={co.id} className="rounded-xl border border-line p-3">
                    <div className="flex items-center justify-between font-semibold">
                      <span>{co.fullName.split(' (')[0]}</span>
                      <span>{sum.monthlyQualified} this mo • {sum.lifetimeQualified} lifetime</span>
                    </div>
                    <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-canvas">
                      <div className="h-full bg-brand-secondary" style={{ width: `${sum.progressPct}%` }} />
                    </div>
                    <p className="mt-1 text-[11px] text-ink-muted">
                      Next milestone: {sum.nextMilestone?.milestoneCount ?? 'Max'} ({sum.customersRemaining} remaining)
                    </p>
                  </div>
                );
              })}
            </CardContent>
          </Card>
        </div>
      ) : null}

      {tab === 'network' && network ? (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Owner Coach Network Hierarchy (Internal Visibility Only)</CardTitle>
            <CardDescription>
              Total Coaches: {network.totalCoaches} (Active {network.activeCoaches}) • Line 1/2/3: {network.lineCounts.line1}/{network.lineCounts.line2}/{network.lineCounts.line3} • Unique Lifetime Customers: {network.uniqueLifetimeCustomers} • Associated Clubs: {network.associatedClubsCount}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {network.roots.map((root) => <HierarchyBranch key={root.coachId} node={root} />)}
          </CardContent>
        </Card>
      ) : null}

      {tab === 'recipes_retail' ? (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-900">
            <span>
              <strong>V2.1 Supersede Notice:</strong> Scoop/gram/recipe-based automatic inventory deductions are disabled in active workflows. Physical stock changes now use <strong>Container-Completion Inventory</strong> (zero auto-deduction during serving).
            </span>
            <Link to="/admin/container-inventory" className="font-semibold underline hover:text-amber-950">
              Open V2.1 Container Inventory →
            </Link>
          </div>
          <div className="grid gap-4 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <Package className="h-4 w-4 text-brand-secondary" />
                Versioned Recipes (Missing-Scoop Guard)
              </CardTitle>
              <CardDescription>Automatic gram deduction stays blocked until owner verifies physical grams per scoop.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3 text-xs">
              {recipes.map((rv) => {
                const cost = calculateRecipeServingCost(rv);
                return (
                  <div key={rv.id} className="rounded-xl border border-line p-3">
                    <div className="flex items-center justify-between font-semibold">
                      <span>{rv.label}</span>
                      <Badge variant={cost.ready ? 'success' : 'outline'}>{cost.ready ? formatPaiseToInr(cost.totalCostPaise) : 'Scoop wt pending'}</Badge>
                    </div>
                    {!cost.ready ? (
                      <p className="mt-1 text-amber-700">Blocked missing conversions: {cost.missingConversions.join(', ')}</p>
                    ) : null}
                  </div>
                );
              })}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Separate Retail Product Sale (Actual Batch Cost)</CardTitle>
              <CardDescription>Zero official distributor comp math; deducts exact batch once.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-2 text-xs">
              <div className="grid grid-cols-2 gap-2">
                <select aria-label="Flavour" className="h-10 rounded-md border border-line bg-surface px-2" value={retailFlavour} onChange={(e) => setRetailFlavour(e.target.value)}>
                  {FORMULA_1_DEFAULT_FLAVOURS.map((f) => <option key={f} value={f}>{f}</option>)}
                </select>
                <Input type="number" min={1} value={retailQty} onChange={(e) => setRetailQty(Number(e.target.value))} placeholder="Qty" />
                <Input type="number" value={retailPriceRs} onChange={(e) => setRetailPriceRs(Number(e.target.value))} placeholder="Selling ₹" />
                <Input type="number" value={retailDiscountRs} onChange={(e) => setRetailDiscountRs(Number(e.target.value))} placeholder="Discount ₹" />
              </div>
              <Button size="sm" onClick={handleRetailSale}>Record Retail Sale</Button>
              <div className="space-y-1 border-t border-line pt-2">
                {retailSales.map((rs) => (
                  <div key={rs.id} className="flex justify-between">
                    <span>{rs.productName} ({rs.flavour}) ×{rs.quantity}</span>
                    <span className="font-semibold text-brand-primary">GP {formatPaiseToInr(rs.grossProfitPaise)}</span>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
          </div>
        </div>
      ) : null}

      {tab === 'accounting' && finSummary ? (
        <div className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <Card className="border-[#D4EDE0] bg-[#EEF9F3]"><CardHeader className="pb-3"><CardDescription className="text-xs">Inventory Asset Value</CardDescription><CardTitle className="tabular-nums text-xl">{formatPaiseToInr(finSummary.inventoryAssetValuePaise)}</CardTitle></CardHeader></Card>
            <Card className="border-[#D5E7FE] bg-[#EFF6FF]"><CardHeader className="pb-3"><CardDescription className="text-xs">Retail Gross Profit</CardDescription><CardTitle className="tabular-nums text-xl">{formatPaiseToInr(finSummary.retailGrossProfitPaise)}</CardTitle></CardHeader></Card>
            <Card className="border-[#FDE1CA] bg-[#FFF4EB]"><CardHeader className="pb-3"><CardDescription className="text-xs">Operating Expenses</CardDescription><CardTitle className="tabular-nums text-xl">{formatPaiseToInr(finSummary.operatingExpensesPaise)}</CardTitle></CardHeader></Card>
            <Card className="border-[#E3DBFA] bg-[#F4F1FE]"><CardHeader className="pb-3"><CardDescription className="text-xs">Operating Profit</CardDescription><CardTitle className="tabular-nums text-xl">{formatPaiseToInr(finSummary.operatingProfitPaise)}</CardTitle></CardHeader></Card>
          </div>
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Add Operating Expense (Rent, Water, Electricity, Maintenance, etc.)</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-xs">
              <div className="flex flex-wrap gap-2">
                <select aria-label="Expense category" className="h-10 rounded-md border border-line bg-surface px-2" value={expCat} onChange={(e) => setExpCat(e.target.value)}>
                  {['rent', 'electricity', 'water', 'internet', 'staff_salaries', 'cleaning', 'transportation', 'maintenance', 'marketing', 'coach_rewards', 'consumables', 'wastage', 'other'].map((c) => <option key={c} value={c}>{c.replace('_', ' ')}</option>)}
                </select>
                <Input className="max-w-xs" placeholder="Description" value={expDesc} onChange={(e) => setExpDesc(e.target.value)} />
                <Input className="w-28" type="number" value={expRs} onChange={(e) => setExpRs(Number(e.target.value))} />
                <Button size="sm" onClick={handleAddExpense}>Add Expense</Button>
              </div>
              <div className="space-y-1">
                {expenses.map((e) => (
                  <div key={e.id} className="flex justify-between border-b border-line/50 py-1">
                    <span>[{e.category}] {e.description}</span>
                    <span className="tabular-nums font-semibold">{formatPaiseToInr(e.amountPaise)}</span>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>
      ) : null}

      {tab === 'reports_ai' ? (
        <div className="grid gap-4 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Owner-Triggered Progress Report (Manual Only)</CardTitle>
              <CardDescription>Never auto-generates on load, login, or check-in. Uses deterministic verified club numbers.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3 text-xs">
              <select aria-label="Select customer" className="h-10 w-full rounded-md border border-line bg-surface px-2" value={selectedCustId} onChange={(e) => setSelectedCustId(e.target.value)}>
                <option value="">Select customer...</option>
                {(customersQuery.data ?? []).map((c) => <option key={c.id} value={c.id}>{c.fullName} ({c.customerCode})</option>)}
              </select>
              <select aria-label="Report language" className="h-10 w-full rounded-md border border-line bg-surface px-2" value={reportLang} onChange={(e) => setReportLang(e.target.value as 'en' | 'te' | 'hi')}>
                <option value="en">English</option>
                <option value="te">Telugu (తెలుగు)</option>
                <option value="hi">Hindi (हिन्दी)</option>
              </select>
              <Button size="sm" onClick={handleGenerateOwnerReport}>Generate AI Progress Report (PDF)</Button>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <ShieldAlert className="h-4 w-4 text-brand-primary" />
                AI Usage Guardrails (Zero AI Subscriptions)
              </CardTitle>
              <CardDescription>Food scanner default limit: {settingsQuery.data?.foodScanLimit ?? 4} / {settingsQuery.data?.foodScanResetPeriod ?? 'monthly'}. Chat history is never persisted.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3 text-xs">
              <div className="flex items-center justify-between rounded-xl border border-line p-3">
                <span>AI Emergency Switch: <strong>{settingsQuery.data?.aiEnabled ? 'Enabled' : 'Paused'}</strong></span>
                <Button size="sm" variant={settingsQuery.data?.aiEnabled ? 'outline' : 'primary'} onClick={() => toggleAiMutation.mutate(!(settingsQuery.data?.aiEnabled ?? true))}>
                  {settingsQuery.data?.aiEnabled ? 'Pause AI' : 'Resume AI'}
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      ) : null}
    </div>
  );
}
