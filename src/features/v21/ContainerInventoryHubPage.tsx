import * as React from 'react';
import { useTranslation } from 'react-i18next';
import { useQuery } from '@tanstack/react-query';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  AlertTriangle,
  BarChart3,
  CheckCircle2,
  Database,
  Download,
  FileText,
  Layers,
  LayoutGrid,
  List,
  Package,
  Pin,
  Plus,
  Printer,
  ShoppingCart,
  Sparkles,
  Trash2,
  Undo2,
} from 'lucide-react';
import { useAuth } from '@/providers/AuthProvider';
import { p1Service } from '@/services/p1/p1Service';
import { p5Service } from '@/services/p5/p5Service';
import { v2BusinessService } from '@/services/v2/v2BusinessService';
import { v2InventoryFinanceService } from '@/services/v2/v2InventoryFinanceService';
import {
  answerOwnerInventoryQuery,
  buildV21InventoryCsv,
  buildV21PrintableReportHtml,
  computeMonthlyCompletionsHistory,
  forecastContainerReorder,
  V21_REPORT_CATALOG,
  v21InventoryService,
  type InventoryMovement,
  type MovementType,
  type PurchaseInvoiceItem,
  type V21Batch,
} from '@/services/v21/v21InventoryService';
import { VERIFIED_PRODUCT_MASTER } from '@/services/v21/productMasterData';
import { formatPaiseToInr } from '@/lib/utils';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/FormControls';
import { useToast } from '@/components/shared/ToastProvider';

type TabKey = 'empty' | 'dashboard' | 'purchases' | 'overview' | 'insights' | 'master';

type CardActionKey =
  | 'CONTAINER_COMPLETED'
  | 'ADD_STOCK'
  | 'RETAIL_SALE'
  | 'COMPLIMENTARY'
  | 'DAMAGED'
  | 'EXPIRED'
  | 'MISSING'
  | 'SUPPLIER_RETURN'
  | 'STOCK_ADJUSTMENT'
  | 'VIEW_HISTORY';

const ALL_10_QUICK_ACTIONS: Array<{ type: CardActionKey; label: string }> = [
  { type: 'CONTAINER_COMPLETED', label: 'Mark Completed' },
  { type: 'ADD_STOCK', label: 'Add Stock' },
  { type: 'RETAIL_SALE', label: 'Retail Sale' },
  { type: 'COMPLIMENTARY', label: 'Complimentary' },
  { type: 'DAMAGED', label: 'Damaged' },
  { type: 'EXPIRED', label: 'Expired' },
  { type: 'MISSING', label: 'Missing' },
  { type: 'SUPPLIER_RETURN', label: 'Return Supplier' },
  { type: 'STOCK_ADJUSTMENT', label: 'Correction' },
  { type: 'VIEW_HISTORY', label: 'View History' },
];

interface DraftInvoiceRow {
  rowId: string;
  sku: string;
  quantity: number;
  mrpRs: number;
  discountPct: number;
  actualCostRs: number;
  batchNumber: string;
  expiryDate: string;
}

function makeDraftRow(sku = '1247'): DraftInvoiceRow {
  return {
    rowId: crypto.randomUUID().slice(0, 8),
    sku,
    quantity: 5,
    mrpRs: 0,
    discountPct: 0,
    actualCostRs: 0,
    batchNumber: `B-${String(Date.now()).slice(-4)}-${sku}`,
    expiryDate: '2027-12-31',
  };
}

const I18N_LABELS = {
  en: {
    emptyTitle: 'Empty Container',
    completedBtn: 'Completed +1',
    undoLast: 'Undo Last Completion',
    undo: 'Undo',
    remaining: 'remaining',
    recentTitle: 'Recently Completed History',
    reversed: 'Reversed',
  },
  te: {
    emptyTitle: 'ఖాళీ డబ్బా (Empty Container)',
    completedBtn: 'పూర్తయింది +1',
    undoLast: 'చివరి ఎంట్రీని రద్దు చేయండి',
    undo: 'రద్దు',
    remaining: 'మిగిలి ఉన్నాయి',
    recentTitle: 'ఇటీవల పూర్తయినవి',
    reversed: 'రద్దు చేయబడింది',
  },
  hi: {
    emptyTitle: 'खाली कंटेनर (Empty Container)',
    completedBtn: 'पूरा हुआ +1',
    undoLast: 'पिछली प्रविष्टि पूर्ववत करें',
    undo: 'पूर्ववत',
    remaining: 'शेष',
    recentTitle: 'हाल ही में पूर्ण किए गए',
    reversed: 'पूर्ववत किया गया',
  },
} as const;

export function ContainerInventoryHubPage() {
  const { i18n } = useTranslation();
  const { session } = useAuth();
  const { toast } = useToast();
  const clubId = session?.activeClubId ?? '';
  const actorId = session?.user.id ?? '';
  const isClubAdmin = session?.activeRole === 'club_admin';
  const lang: 'en' | 'te' | 'hi' = i18n.language.startsWith('te') ? 'te' : i18n.language.startsWith('hi') ? 'hi' : 'en';
  const tr = I18N_LABELS[lang];

  const [tab, setTab] = React.useState<TabKey>('empty');
  const [viewMode, setViewMode] = React.useState<'cards' | 'table'>('cards');
  const [versionTick, setVersionTick] = React.useState(0);
  const [lastCompletedId, setLastCompletedId] = React.useState<string | null>(null);
  const [search, setSearch] = React.useState('');
  const [catFilter, setCatFilter] = React.useState('All');
  const [newCategory, setNewCategory] = React.useState('');
  const [selectedMasterSku, setSelectedMasterSku] = React.useState<string | null>(null);

  // Quick action drawer / history drawer
  const [activeAction, setActiveAction] = React.useState<{
    batch: V21Batch;
    type: Exclude<CardActionKey, 'ADD_STOCK' | 'VIEW_HISTORY'>;
  } | null>(null);
  const [historyBatch, setHistoryBatch] = React.useState<V21Batch | null>(null);
  const [actionQty, setActionQty] = React.useState(1);
  const [actionSellRs, setActionSellRs] = React.useState(0);
  const [actionReason, setActionReason] = React.useState('');

  // Multi-item purchase invoice state
  const [invSupplier, setInvSupplier] = React.useState('Regional Distributor');
  const [invNo, setInvNo] = React.useState(`INV-${new Date().getFullYear()}-${String(Date.now()).slice(-4)}`);
  const [invRows, setInvRows] = React.useState<DraftInvoiceRow[]>([makeDraftRow('1247')]);
  const [invPaidRs, setInvPaidRs] = React.useState(0);
  const [invMethod, setInvMethod] = React.useState<'cash' | 'upi' | 'bank_transfer' | 'credit' | 'other'>('upi');

  // Insights Q&A
  const [biQuery, setBiQuery] = React.useState('Ee month profit entha vachindi?');
  const [biAnswer, setBiAnswer] = React.useState('');

  const refresh = () => setVersionTick((t) => t + 1);

  // Real financial & dues inputs (ZERO hardcoded ₹65,000 / ₹18,000 / ₹1,500 fallbacks!)
  const salesQuery = useQuery({
    queryKey: ['p1-sales', clubId],
    queryFn: () => p1Service.listSales(clubId, actorId, 'club_admin'),
    enabled: Boolean(clubId && isClubAdmin),
  });
  const walletsQuery = useQuery({
    queryKey: ['p5-wallets', clubId],
    queryFn: () => p5Service.listWallets(clubId, actorId, 'club_admin'),
    enabled: Boolean(clubId && isClubAdmin),
  });

  const clubRevenuePaise = React.useMemo(
    () =>
      (salesQuery.data ?? [])
        .filter((s) => s.status !== 'refunded' && s.verificationStatus === 'verified')
        .reduce((sum, s) => sum + Math.max(0, s.totalPaise - s.refundedPaise), 0),
    [salesQuery.data],
  );
  const operatingExpensesPaise = React.useMemo(
    () => (clubId && isClubAdmin ? v2InventoryFinanceService.listBusinessExpenses(clubId, 'club_admin').reduce((s, e) => s + e.amountPaise, 0) : 0),
    [clubId, isClubAdmin],
  );
  const coachRewardExpensesPaise = React.useMemo(
    () => (clubId && isClubAdmin ? v2BusinessService.listIssuances(clubId).reduce((s, i) => s + i.rewardCostPaise, 0) : 0),
    [clubId, isClubAdmin],
  );
  const customerDuesPaise = React.useMemo(() => {
    if (!clubId || !isClubAdmin) return 0;
    const dues = v2BusinessService.listInstalmentDues(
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
    );
    return dues.reduce((s, d) => s + d.remainingDuePaise, 0);
  }, [clubId, isClubAdmin, walletsQuery.data]);

  const batches = React.useMemo(() => {
    void versionTick;
    return clubId && isClubAdmin ? v21InventoryService.listBatches(clubId, 'club_admin') : [];
  }, [clubId, isClubAdmin, versionTick]);
  const movements = React.useMemo(() => {
    void versionTick;
    return clubId && isClubAdmin ? v21InventoryService.listMovements(clubId, 'club_admin') : [];
  }, [clubId, isClubAdmin, versionTick]);
  const alerts = React.useMemo(() => {
    void versionTick;
    return clubId && isClubAdmin ? v21InventoryService.listAlerts(clubId, 'club_admin') : [];
  }, [clubId, isClubAdmin, versionTick]);
  const pinnedSkus = React.useMemo(() => {
    void versionTick;
    return v21InventoryService.getPinnedSkus();
  }, [versionTick]);
  const categories = React.useMemo(() => {
    void versionTick;
    return v21InventoryService.listCategories();
  }, [versionTick]);
  const summary = React.useMemo(() => {
    void versionTick;
    return clubId && isClubAdmin
      ? v21InventoryService.getProfitSummary(clubId, 'club_admin', clubRevenuePaise, operatingExpensesPaise, coachRewardExpensesPaise)
      : null;
  }, [clubId, isClubAdmin, versionTick, clubRevenuePaise, operatingExpensesPaise, coachRewardExpensesPaise]);
  const carryForward = React.useMemo(() => {
    void versionTick;
    return clubId && isClubAdmin ? v21InventoryService.generateMonthlyCarryForward(clubId, 'club_admin') : null;
  }, [clubId, isClubAdmin, versionTick]);

  const masterList = React.useMemo(
    () => v21InventoryService.listProductMaster(catFilter, search),
    [catFilter, search],
  );

  const handleQuickComplete = (batch: V21Batch) => {
    try {
      const mov = v21InventoryService.markContainerCompleted(clubId, 'club_admin', actorId, {
        batchId: batch.id,
        quantity: 1,
        idempotencyKey: `ui-cc-${batch.id}-${Date.now()}`,
      });
      setLastCompletedId(mov.id);
      refresh();
      toast({
        title: `Marked 1 completed: ${batch.productName} ${batch.flavour}`,
        description: `Recognised batch cost: ${formatPaiseToInr(mov.totalCostPaise)}. Membership servings untouched.`,
        variant: 'success',
      });
    } catch (e) {
      toast({ title: 'Cannot complete container', description: e instanceof Error ? e.message : 'Stock empty', variant: 'error' });
    }
  };

  const handleUndoLast = (movId?: string) => {
    const target = movId ?? lastCompletedId;
    if (!target) return;
    try {
      v21InventoryService.reverseMovement(clubId, 'club_admin', actorId, target, 'Immediate undo by owner');
      setLastCompletedId(null);
      refresh();
      toast({ title: 'Completion undone & stock restored', description: 'Permanent audit reversal recorded.', variant: 'info' });
    } catch (e) {
      toast({ title: 'Undo failed', description: e instanceof Error ? e.message : 'Already reversed', variant: 'error' });
    }
  };

  const handleCardActionClick = (batch: V21Batch, type: CardActionKey) => {
    if (type === 'ADD_STOCK') {
      setInvRows([makeDraftRow(batch.sku)]);
      setTab('purchases');
      return;
    }
    if (type === 'VIEW_HISTORY') {
      setHistoryBatch(batch);
      setActiveAction(null);
      return;
    }
    setActionQty(1);
    setActionSellRs(0);
    setActionReason('');
    setHistoryBatch(null);
    setActiveAction({ batch, type });
  };

  const handleQuickActionSubmit = () => {
    if (!activeAction) return;
    try {
      if (activeAction.type === 'CONTAINER_COMPLETED') {
        const mov = v21InventoryService.markContainerCompleted(clubId, 'club_admin', actorId, {
          batchId: activeAction.batch.id,
          quantity: actionQty,
          idempotencyKey: `ui-qa-${activeAction.batch.id}-${Date.now()}`,
          note: actionReason || 'Marked completed from inventory dashboard',
        });
        setLastCompletedId(mov.id);
      } else {
        v21InventoryService.recordMovement(clubId, 'club_admin', actorId, {
          batchId: activeAction.batch.id,
          movementType: activeAction.type as Exclude<MovementType, 'PURCHASE' | 'REVERSAL'>,
          quantity: actionQty,
          retailSellingUnitPaise: activeAction.type === 'RETAIL_SALE' ? Math.round(actionSellRs * 100) : 0,
          reason: actionReason || activeAction.type.replace(/_/g, ' '),
        });
      }
      setActiveAction(null);
      setActionReason('');
      setActionQty(1);
      refresh();
      toast({ title: `${activeAction.type.replace(/_/g, ' ')} recorded`, variant: 'success' });
    } catch (e) {
      toast({ title: 'Action blocked', description: e instanceof Error ? e.message : 'Check input', variant: 'error' });
    }
  };

  const updateInvoiceRow = (rowId: string, patch: Partial<DraftInvoiceRow>) => {
    setInvRows((prev) =>
      prev.map((row) => {
        if (row.rowId !== rowId) return row;
        const next = { ...row, ...patch };
        if ('mrpRs' in patch || 'discountPct' in patch) {
          if (next.mrpRs > 0 && next.discountPct > 0) {
            next.actualCostRs = Math.round(next.mrpRs * (1 - next.discountPct / 100));
          }
        }
        return next;
      }),
    );
  };

  const invoiceSubtotalRs = invRows.reduce((s, r) => s + r.quantity * r.actualCostRs, 0);

  const handleSaveInvoice = () => {
    const items: PurchaseInvoiceItem[] = [];
    for (const row of invRows) {
      const prod = VERIFIED_PRODUCT_MASTER.find((p) => p.sku === row.sku);
      if (!prod) {
        toast({ title: `Invalid SKU: ${row.sku}`, variant: 'error' });
        return;
      }
      if (row.quantity <= 0 || row.actualCostRs <= 0) {
        toast({ title: 'Enter valid quantity & actual unit price', description: `${prod.productName} ${prod.flavour}`, variant: 'error' });
        return;
      }
      items.push({
        sku: prod.sku,
        productName: prod.productName,
        category: prod.category,
        flavour: prod.flavour,
        packSize: prod.packSize,
        batchNumber: row.batchNumber,
        expiryDate: row.expiryDate,
        quantity: row.quantity,
        mrpPerUnitPaise: Math.round(row.mrpRs * 100),
        actualUnitCostPaise: Math.round(row.actualCostRs * 100),
        discountPct: row.discountPct,
        additionalDiscountPaise: 0,
      });
    }
    try {
      const inv = v21InventoryService.recordPurchaseInvoice(clubId, 'club_admin', actorId, {
        supplierName: invSupplier,
        invoiceNumber: invNo,
        items,
        amountPaidPaise: Math.round(invPaidRs * 100),
        paymentMethod: invMethod,
      });
      setInvNo(`INV-${new Date().getFullYear()}-${String(Date.now()).slice(-4)}`);
      setInvRows([makeDraftRow('1247')]);
      setInvPaidRs(0);
      refresh();
      toast({
        title: `Purchase saved (${formatPaiseToInr(inv.totalInvestmentPaise)})`,
        description: `${items.length} batch line(s) added without overwriting prior purchase costs.`,
        variant: 'success',
      });
    } catch (e) {
      toast({ title: 'Invoice error', description: e instanceof Error ? e.message : 'Check invoice number', variant: 'error' });
    }
  };

  const handleExportCsv = (label: string) => {
    const csv = buildV21InventoryCsv(movements);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `svh360-${label.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast({ title: `Exported CSV: ${label}`, variant: 'success' });
  };

  const handlePrintPdf = (label: string) => {
    if (!summary) return;
    const html = buildV21PrintableReportHtml({ reportTitle: label, summary, movements, language: lang });
    const win = window.open('', '_blank', 'width=920,height=680');
    if (!win) {
      toast({ title: 'Popup blocked', description: 'Allow popups to open printable PDF view.', variant: 'error' });
      return;
    }
    win.document.open();
    win.document.write(html);
    win.document.close();
    win.print();
  };

  if (!session || !isClubAdmin) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Owner / Club Admin Access Required</CardTitle>
          <CardDescription>Product investment, acquisition costs, margins, and container profits are strictly confidential.</CardDescription>
        </CardHeader>
      </Card>
    );
  }

  const orderedBatches = [...batches]
    .filter((b) => (!search.trim() || `${b.productName} ${b.flavour} ${b.sku}`.toLowerCase().includes(search.toLowerCase())) && (catFilter === 'All' || b.category === catFilter))
    .sort((a, b) => Number(pinnedSkus.includes(b.sku)) - Number(pinnedSkus.includes(a.sku)));

  const completionsHistory = computeMonthlyCompletionsHistory(movements);
  const forecast = forecastContainerReorder({
    monthlyCompletionsHistory: completionsHistory,
    currentRemaining: summary?.remainingContainers ?? 0,
  });

  const chartData = [
    { name: 'Investment', rupees: Math.round((summary?.totalPurchaseInvestmentPaise ?? 0) / 100) },
    { name: 'Completed Cost', rupees: Math.round((summary?.completedContainerCostPaise ?? 0) / 100) },
    { name: 'Remaining Stock', rupees: Math.round((summary?.remainingInventoryValuePaise ?? 0) / 100) },
    { name: 'Club Revenue', rupees: Math.round((summary?.clubRevenuePaise ?? 0) / 100) },
    { name: 'Est. Profit', rupees: Math.round((summary?.netOperatingProfitEstimatePaise ?? 0) / 100) },
  ];

  const getProductImg = (sku: string) => VERIFIED_PRODUCT_MASTER.find((m) => m.sku === sku)?.imageUrl ?? '/images/product-formula1.jpg';

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-ink">Container Inventory &amp; Business Overview</h1>
          <p className="text-sm text-ink-muted">
            V2.1 Container-Completion Basis — zero scoop math, zero auto-deduction during attendance/SmartServe, instant &ldquo;{tr.completedBtn}&rdquo;.
          </p>
        </div>
        {lastCompletedId ? (
          <Button size="sm" variant="outline" onClick={() => handleUndoLast()}>
            <Undo2 className="h-4 w-4" />
            {tr.undoLast}
          </Button>
        ) : null}
      </div>

      <div className="flex flex-wrap gap-2 border-b border-line pb-2">
        {(
          [
            { key: 'empty', label: `${tr.emptyTitle} (+1)`, icon: CheckCircle2 },
            { key: 'dashboard', label: 'Inventory & 10 Actions', icon: Package },
            { key: 'purchases', label: 'Purchases & Investment', icon: ShoppingCart },
            { key: 'overview', label: 'Business Overview (A–E)', icon: BarChart3 },
            { key: 'insights', label: 'Insights, Alerts & 18 Reports', icon: Sparkles },
            { key: 'master', label: `Product Master (${VERIFIED_PRODUCT_MASTER.length} SKUs)`, icon: Database },
          ] as const
        ).map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.key}
              type="button"
              onClick={() => setTab(t.key)}
              className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold ${
                tab === t.key ? 'bg-brand-primary text-white' : 'bg-white text-ink-muted hover:bg-brand-tint/40'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              {t.label}
            </button>
          );
        })}
      </div>

      {/* TAB 1: Smart "Empty Container" Quick-Complete Interface */}
      {tab === 'empty' ? (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-2">
            <Input className="max-w-xs" placeholder="Search product, flavour, or SKU..." value={search} onChange={(e) => setSearch(e.target.value)} />
            <select aria-label="Filter category" className="h-10 rounded-md border border-line bg-surface px-3 text-xs" value={catFilter} onChange={(e) => setCatFilter(e.target.value)}>
              <option value="All">All Categories</option>
              {categories.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {orderedBatches.map((b) => {
              const pinned = pinnedSkus.includes(b.sku);
              return (
                <Card key={b.id} className="overflow-hidden border-[#DCE7E0]">
                  <img src={getProductImg(b.sku)} alt={b.productName} className="h-28 w-full object-cover" />
                  <CardContent className="space-y-2 p-3 text-xs">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="font-semibold text-ink">{b.productName}</p>
                        <p className="text-ink-muted">{b.flavour ? `${b.flavour} • ` : ''}{b.packSize} • SKU {b.sku}</p>
                      </div>
                      <button type="button" aria-label="Pin favourite" onClick={() => { v21InventoryService.togglePinSku(b.sku); refresh(); }} className={pinned ? 'text-brand-primary' : 'text-ink-subtle'}>
                        <Pin className="h-4 w-4" />
                      </button>
                    </div>
                    <div className="flex items-center justify-between">
                      <Badge variant={b.quantityRemaining <= b.minStockThreshold ? 'outline' : 'success'}>
                        {b.quantityRemaining} {tr.remaining}
                      </Badge>
                      <span className="text-[11px] text-ink-muted">Batch: {b.batchNumber}</span>
                    </div>
                    <Button className="w-full" size="sm" disabled={b.quantityRemaining <= 0} onClick={() => handleQuickComplete(b)}>
                      <CheckCircle2 className="h-4 w-4" />
                      {tr.completedBtn}
                    </Button>
                  </CardContent>
                </Card>
              );
            })}
          </div>
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm">{tr.recentTitle}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-1.5 text-xs">
              {movements.filter((m) => m.movementType === 'CONTAINER_COMPLETED').slice(0, 6).map((m: InventoryMovement) => (
                <div key={m.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-line px-3 py-2">
                  <span>{m.productName} {m.flavour} ({Math.abs(m.quantityDelta)}) — {formatPaiseToInr(m.totalCostPaise)} {m.reversedByMovementId ? <Badge variant="outline" className="ml-1">{tr.reversed}</Badge> : null}</span>
                  {!m.reversedByMovementId ? (
                    <Button size="sm" variant="outline" onClick={() => handleUndoLast(m.id)}>{tr.undo}</Button>
                  ) : null}
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      ) : null}

      {/* TAB 2: Inventory Dashboard & ALL 10 Quick Actions */}
      {tab === 'dashboard' && summary ? (
        <div className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-5">
            {[
              { l: 'Total Investment', v: formatPaiseToInr(summary.totalPurchaseInvestmentPaise) },
              { l: 'Current Inventory Value', v: formatPaiseToInr(summary.remainingInventoryValuePaise) },
              { l: 'Completed Cost', v: formatPaiseToInr(summary.completedContainerCostPaise) },
              { l: 'Containers Remaining', v: String(summary.remainingContainers) },
              { l: 'Retail Sold / Losses', v: `${summary.retailSoldCount} / ${formatPaiseToInr(summary.damagedExpiredLossPaise + summary.missingLossPaise)}` },
            ].map((k) => (
              <Card key={k.l} className="border-[#D4EDE0] bg-[#EEF9F3]"><CardHeader className="p-3"><CardDescription className="text-[11px]">{k.l}</CardDescription><CardTitle className="tabular-nums text-lg">{k.v}</CardTitle></CardHeader></Card>
            ))}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <Input className="max-w-xs" placeholder="Filter products..." value={search} onChange={(e) => setSearch(e.target.value)} />
            <div className="flex gap-1">
              <Button size="sm" variant={viewMode === 'cards' ? 'primary' : 'outline'} aria-label="Card view" onClick={() => setViewMode('cards')}><LayoutGrid className="h-3.5 w-3.5" /></Button>
              <Button size="sm" variant={viewMode === 'table' ? 'primary' : 'outline'} aria-label="Table view" onClick={() => setViewMode('table')}><List className="h-3.5 w-3.5" /></Button>
            </div>
          </div>

          {activeAction ? (
            <Card className="border-[#FDE1CA] bg-[#FFF4EB]">
              <CardContent className="flex flex-wrap items-center gap-2 pt-4 text-xs">
                <span className="font-semibold">{activeAction.type.replace(/_/g, ' ')}: {activeAction.batch.productName} {activeAction.batch.flavour}</span>
                <Input type="number" className="w-20" min={1} value={actionQty} onChange={(e) => setActionQty(Number(e.target.value))} />
                {activeAction.type === 'RETAIL_SALE' ? <Input type="number" className="w-32" placeholder="Sell / unit (₹)" value={actionSellRs || ''} onChange={(e) => setActionSellRs(Number(e.target.value))} /> : null}
                <Input className="max-w-xs" placeholder="Reason / note (required for Missing/Correction)" value={actionReason} onChange={(e) => setActionReason(e.target.value)} />
                <Button size="sm" onClick={handleQuickActionSubmit}>Confirm</Button>
                <Button size="sm" variant="outline" onClick={() => setActiveAction(null)}>Cancel</Button>
              </CardContent>
            </Card>
          ) : null}

          {historyBatch ? (
            <Card className="border-[#CBE2D6] bg-[#EEF9F3]">
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm">Movement History — {historyBatch.productName} {historyBatch.flavour} ({historyBatch.batchNumber})</CardTitle>
                <Button size="sm" variant="outline" onClick={() => setHistoryBatch(null)}>Close</Button>
              </CardHeader>
              <CardContent className="space-y-1 text-xs">
                {movements.filter((m) => m.batchId === historyBatch.id).length === 0 ? (
                  <p className="text-ink-muted">No movements recorded for this batch.</p>
                ) : (
                  movements
                    .filter((m) => m.batchId === historyBatch.id)
                    .map((m) => (
                      <div key={m.id} className="flex flex-wrap justify-between gap-2 border-b border-line/60 py-1">
                        <span>{m.occurredAt.slice(0, 10)} • <strong>{m.movementType}</strong> ({m.quantityDelta > 0 ? `+${m.quantityDelta}` : m.quantityDelta}) — {m.reason}</span>
                        <span className="tabular-nums">{formatPaiseToInr(m.totalCostPaise)}{m.retailRevenuePaise > 0 ? ` • Rev ${formatPaiseToInr(m.retailRevenuePaise)}` : ''}</span>
                      </div>
                    ))
                )}
              </CardContent>
            </Card>
          ) : null}

          {viewMode === 'table' ? (
            <div className="overflow-x-auto rounded-xl border border-line bg-white">
              <table className="w-full text-left text-xs">
                <thead><tr className="border-b border-line bg-canvas text-ink-muted"><th className="p-2.5">Product</th><th className="p-2.5">SKU</th><th className="p-2.5">Purchased</th><th className="p-2.5">Remaining</th><th className="p-2.5">Batch Cost</th><th className="p-2.5">Value</th><th className="p-2.5">Quick Actions</th></tr></thead>
                <tbody>
                  {orderedBatches.map((b) => (
                    <tr key={b.id} className="border-b border-line/50">
                      <td className="p-2.5 font-semibold">{b.productName} {b.flavour}</td>
                      <td className="p-2.5 font-mono">{b.sku}</td>
                      <td className="p-2.5 tabular-nums">{b.quantityPurchased}</td>
                      <td className="p-2.5 tabular-nums font-bold">{b.quantityRemaining}</td>
                      <td className="p-2.5 tabular-nums">{formatPaiseToInr(b.unitCostPaise)}</td>
                      <td className="p-2.5 tabular-nums">{formatPaiseToInr(b.quantityRemaining * b.unitCostPaise)}</td>
                      <td className="p-2.5">
                        <div className="flex flex-wrap gap-1">
                          {ALL_10_QUICK_ACTIONS.map((qa) => (
                            <button key={qa.type} type="button" onClick={() => handleCardActionClick(b, qa.type)} className="rounded border border-line px-1.5 py-0.5 text-[10px] hover:bg-brand-tint">{qa.label}</button>
                          ))}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="grid gap-3 md:grid-cols-2">
              {orderedBatches.map((b) => (
                <Card key={b.id}>
                  <CardContent className="space-y-2 pt-4 text-xs">
                    <div className="flex justify-between font-semibold"><span>{b.productName} {b.flavour} ({b.packSize})</span><Badge>{b.quantityRemaining} left</Badge></div>
                    <p className="text-ink-muted">SKU {b.sku} • Batch {b.batchNumber} • Cost {formatPaiseToInr(b.unitCostPaise)} • Value {formatPaiseToInr(b.quantityRemaining * b.unitCostPaise)}</p>
                    <div className="flex flex-wrap gap-1">
                      {ALL_10_QUICK_ACTIONS.map((qa) => (
                        <button key={qa.type} type="button" onClick={() => handleCardActionClick(b, qa.type)} className="rounded-lg border border-line px-2 py-1 text-[10px] font-medium hover:bg-brand-tint/60">{qa.label}</button>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </div>
      ) : null}

      {/* TAB 3: Multi-Item Purchases & Investment */}
      {tab === 'purchases' ? (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Multi-Item Product Purchase Invoice (Preserves Every Batch Cost)</CardTitle>
            <CardDescription>Enter actual final invoice price directly — optional discount % calculator never assumes a fixed 50% discount.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4 text-xs">
            <div className="grid gap-3 sm:grid-cols-4">
              <Input value={invSupplier} onChange={(e) => setInvSupplier(e.target.value)} placeholder="Supplier" />
              <Input value={invNo} onChange={(e) => setInvNo(e.target.value)} placeholder="Invoice No." />
              <select aria-label="Payment method" className="h-10 rounded-md border border-line bg-surface px-2" value={invMethod} onChange={(e) => setInvMethod(e.target.value as typeof invMethod)}>
                <option value="upi">UPI</option>
                <option value="cash">Cash</option>
                <option value="bank_transfer">Bank Transfer</option>
                <option value="credit">Credit / Supplier Due</option>
                <option value="other">Other</option>
              </select>
              <Input type="number" value={invPaidRs || ''} onChange={(e) => setInvPaidRs(Number(e.target.value))} placeholder="Amount Paid (₹)" />
            </div>

            <div className="space-y-2">
              {invRows.map((row) => (
                <div key={row.rowId} className="grid gap-2 rounded-xl border border-line bg-canvas/30 p-3 sm:grid-cols-8">
                  <select aria-label="Select SKU" className="h-10 rounded-md border border-line bg-surface px-2 sm:col-span-2" value={row.sku} onChange={(e) => updateInvoiceRow(row.rowId, { sku: e.target.value })}>
                    {VERIFIED_PRODUCT_MASTER.map((m) => <option key={m.sku} value={m.sku}>{m.sku} — {m.productName} {m.flavour} ({m.packSize}{m.measurementUnit})</option>)}
                  </select>
                  <Input type="number" min={1} value={row.quantity} onChange={(e) => updateInvoiceRow(row.rowId, { quantity: Number(e.target.value) })} placeholder="Qty" />
                  <Input type="number" value={row.mrpRs || ''} onChange={(e) => updateInvoiceRow(row.rowId, { mrpRs: Number(e.target.value) })} placeholder="MRP (₹)" />
                  <Input type="number" min={0} max={100} value={row.discountPct || ''} onChange={(e) => updateInvoiceRow(row.rowId, { discountPct: Number(e.target.value) })} placeholder="Disc %" />
                  <Input type="number" value={row.actualCostRs || ''} onChange={(e) => updateInvoiceRow(row.rowId, { actualCostRs: Number(e.target.value) })} placeholder="Actual ₹/unit" />
                  <Input value={row.batchNumber} onChange={(e) => updateInvoiceRow(row.rowId, { batchNumber: e.target.value })} placeholder="Batch" />
                  <div className="flex items-center gap-1">
                    <Input type="date" value={row.expiryDate} onChange={(e) => updateInvoiceRow(row.rowId, { expiryDate: e.target.value })} />
                    {invRows.length > 1 ? (
                      <button type="button" aria-label="Remove line item" onClick={() => setInvRows((prev) => prev.filter((r) => r.rowId !== row.rowId))} className="text-ink-subtle hover:text-semantic-error">
                        <Trash2 className="h-4 w-4" />
                      </button>
                    ) : null}
                  </div>
                </div>
              ))}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <Button size="sm" variant="outline" onClick={() => setInvRows((prev) => [...prev, makeDraftRow('183K')])}>
                <Plus className="h-4 w-4" />Add Another Product
              </Button>
              <div className="flex items-center gap-3">
                <span className="font-semibold text-ink">Invoice Total: {formatPaiseToInr(Math.round(invoiceSubtotalRs * 100))}</span>
                <Button size="sm" onClick={handleSaveInvoice}><Plus className="h-4 w-4" />Save Purchase Invoice</Button>
              </div>
            </div>
          </CardContent>
        </Card>
      ) : null}

      {/* TAB 4: Business Overview (5 Sections A–E) */}
      {tab === 'overview' && summary ? (
        <div className="space-y-4">
          <div className="rounded-xl border border-[#CBE2D6] bg-[#EEF9F3] p-3 text-xs font-medium text-brand-primary">
            <strong>{summary.label}</strong> • Reconciliation check:{' '}
            <Badge variant={summary.reconciliationBalanced ? 'success' : 'outline'}>
              {summary.reconciliationBalanced ? 'BALANCED' : 'CHECK SEED/OPENING'}
            </Badge>
            {' '}• Club revenue ({formatPaiseToInr(summary.clubRevenuePaise)}) &amp; operating expenses ({formatPaiseToInr(summary.operatingExpensesPaise)}) are pulled live from recorded sales &amp; expenses.
          </div>
          <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-5 text-xs">
            <Card><CardHeader className="p-3"><CardDescription>A — Investment</CardDescription><CardTitle className="text-lg">{formatPaiseToInr(summary.totalPurchaseInvestmentPaise)}</CardTitle><p className="text-ink-muted">Stock value: {formatPaiseToInr(summary.remainingInventoryValuePaise)}</p></CardHeader></Card>
            <Card><CardHeader className="p-3"><CardDescription>B — Consumption</CardDescription><CardTitle className="text-lg">{formatPaiseToInr(summary.completedContainerCostPaise)}</CardTitle><p className="text-ink-muted">{summary.completedContainersCount} completed</p></CardHeader></Card>
            <Card><CardHeader className="p-3"><CardDescription>C — Earnings</CardDescription><CardTitle className="text-lg">{formatPaiseToInr(summary.clubRevenuePaise + summary.retailRevenuePaise)}</CardTitle><p className="text-ink-muted">Retail: {formatPaiseToInr(summary.retailRevenuePaise)}</p></CardHeader></Card>
            <Card><CardHeader className="p-3"><CardDescription>D — Est. Operating Profit</CardDescription><CardTitle className="text-lg">{formatPaiseToInr(summary.netOperatingProfitEstimatePaise)}</CardTitle><p className="text-ink-muted">Margin: {summary.netOperatingMarginPct}%</p></CardHeader></Card>
            <Card><CardHeader className="p-3"><CardDescription>E — Cash &amp; Dues</CardDescription><CardTitle className="text-lg">{formatPaiseToInr(summary.totalPaidForPurchasesPaise)}</CardTitle><p className="text-ink-muted">Supplier due: {formatPaiseToInr(summary.supplierDuesPaise)}</p></CardHeader></Card>
          </div>
          <Card>
            <CardHeader><CardTitle className="text-sm">Investment vs Consumption vs Revenue vs Profit (₹)</CardTitle></CardHeader>
            <CardContent className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#DCE7E0" />
                  <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Bar dataKey="rupees" fill="#29966C" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </div>
      ) : null}

      {/* TAB 5: Insights, Alerts, Carry-Forward & 18 Reports */}
      {tab === 'insights' && summary && carryForward ? (
        <div className="grid gap-4 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Owner Business Intelligence (EN / TE / Tenglish)</CardTitle>
              <CardDescription>100% deterministic math from actual recorded movements.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3 text-xs">
              <div className="flex gap-2">
                <Input value={biQuery} onChange={(e) => setBiQuery(e.target.value)} placeholder="Ask in EN, Telugu, or Tenglish..." />
                <Button size="sm" onClick={() => setBiAnswer(answerOwnerInventoryQuery({ query: biQuery, summary, batches, movements, customerDuesPaise }))}>Ask</Button>
              </div>
              {biAnswer ? <div className="rounded-xl border border-[#CBE2D6] bg-[#EEF9F3] p-3 font-medium">{biAnswer}</div> : null}
              <div className="rounded-xl border border-line bg-canvas/50 p-3">
                <p className="flex items-center gap-1 font-semibold"><Layers className="h-3.5 w-3.5 text-brand-secondary" />Container-Frequency Forecast (No Scoop Math)</p>
                <p className="mt-1 text-ink-muted">
                  Avg monthly completion: {forecast.avgMonthlyConsumption} • Remaining: {summary.remainingContainers} • Est. order needed: {forecast.estimatedOrderQty}
                  {!forecast.sufficientHistory ? ' (Record ≥ 2 months for stronger estimate)' : ''}
                </p>
              </div>
              <div className="rounded-xl border border-line p-3">
                <p className="font-semibold">Automatic Carry-Forward ({carryForward.periodMonth})</p>
                <p className="text-ink-muted">
                  Opening: {carryForward.openingContainers} ({formatPaiseToInr(carryForward.openingValuePaise)}) • Closing carried forward: {carryForward.closingContainers} containers ({formatPaiseToInr(carryForward.closingValuePaise)})
                </p>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base"><AlertTriangle className="h-4 w-4 text-amber-600" />Inventory Alerts ({alerts.length}) &amp; 18 Reports</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-xs">
              {alerts.slice(0, 4).map((a) => (
                <div key={a.id} className="rounded-lg border border-[#FDEEA3] bg-[#FEFCE8] px-3 py-1.5">{a.message}</div>
              ))}
              <div className="max-h-56 space-y-1 overflow-y-auto border-t border-line pt-2">
                {V21_REPORT_CATALOG.map((rep) => (
                  <div key={rep} className="flex flex-wrap items-center justify-between gap-2 py-1">
                    <span className="flex items-center gap-1"><FileText className="h-3 w-3 text-ink-muted" />{rep}</span>
                    <div className="flex gap-1">
                      <Button size="sm" variant="outline" onClick={() => handleExportCsv(rep)}><Download className="h-3 w-3" />CSV</Button>
                      <Button size="sm" variant="outline" onClick={() => handlePrintPdf(rep)}><Printer className="h-3 w-3" />PDF</Button>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>
      ) : null}

      {/* TAB 6: Central Product Master (55 Verified PDF SKUs) */}
      {tab === 'master' ? (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Central Product Master ({masterList.length} Verified SKU References)</CardTitle>
            <CardDescription>
              SKUs stored strictly as text. Extracted from `product specification.pdf` (260 pages) &amp; `vritilife.pdf` (43 pages) with page citations. Zero invented commercial purchase/selling prices.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 text-xs">
            <div className="flex flex-wrap gap-2">
              <Input className="max-w-xs" placeholder="Search SKU or product..." value={search} onChange={(e) => setSearch(e.target.value)} />
              <select aria-label="Filter product master category" className="h-10 rounded-md border border-line bg-surface px-3 text-xs" value={catFilter} onChange={(e) => setCatFilter(e.target.value)}>
                <option value="All">All Categories</option>
                {categories.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
              <Input className="max-w-[200px]" placeholder="Add custom category..." value={newCategory} onChange={(e) => setNewCategory(e.target.value)} />
              <Button size="sm" variant="outline" onClick={() => { if (newCategory.trim()) { v21InventoryService.addCustomCategory(newCategory); setNewCategory(''); refresh(); } }}>Add Category</Button>
            </div>

            {selectedMasterSku ? (() => {
              const item = masterList.find((m) => m.sku === selectedMasterSku) ?? VERIFIED_PRODUCT_MASTER.find((m) => m.sku === selectedMasterSku);
              if (!item) return null;
              return (
                <div className="space-y-2 rounded-xl border border-[#CBE2D6] bg-[#EEF9F3] p-4 text-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="text-sm font-bold text-brand-primary">{item.productName}{item.flavour ? ` — ${item.flavour}` : ''} ({item.variant || `${item.packSize} ${item.measurementUnit}`})</p>
                      <p className="text-ink-muted">SKU: <span className="font-mono font-semibold">{item.sku}</span> • {item.category} ({item.subcategory}) • Source: {item.sourceDocument} p.{item.sourcePageNumber ?? '—'} • Verified: {item.lastVerifiedOn ?? '—'}</p>
                    </div>
                    <Button size="sm" variant="outline" onClick={() => setSelectedMasterSku(null)}>Close</Button>
                  </div>
                  {item.description ? <p><strong>Description:</strong> {item.description}</p> : null}
                  {item.ingredientsText ? <p><strong>Key Ingredients:</strong> {item.ingredientsText}</p> : null}
                  {item.preparationInstructions ? <p><strong>Usage / Preparation:</strong> {item.preparationInstructions}</p> : null}
                  {item.allergensText ? <p><strong>Allergens:</strong> {item.allergensText}</p> : null}
                  {item.precautionsText ? <p className="text-ink-muted"><strong>Precautions:</strong> {item.precautionsText}</p> : null}
                  {item.faqs.length > 0 ? (
                    <div className="space-y-1 border-t border-[#CBE2D6] pt-2">
                      <p className="font-semibold text-brand-primary">FAQs (from reference PDF)</p>
                      {item.faqs.map((f, idx) => (
                        <div key={idx}>
                          <p className="font-medium">{f.q}</p>
                          <p className="text-ink-muted">{f.a}</p>
                        </div>
                      ))}
                    </div>
                  ) : null}
                  <p className="text-[11px] italic text-ink-muted">Commercial purchase/selling prices are NOT hardcoded — record actual invoice values under Purchases &amp; Investment.</p>
                </div>
              );
            })() : null}

            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead><tr className="border-b border-line text-ink-muted"><th className="py-2 pr-3">SKU</th><th className="py-2 pr-3">Product</th><th className="py-2 pr-3">Category</th><th className="py-2 pr-3">Flavour</th><th className="py-2 pr-3">Pack</th><th className="py-2 pr-3">Source</th><th className="py-2">Specs</th></tr></thead>
                <tbody>
                  {masterList.map((m) => (
                    <tr key={m.sku} className="border-b border-line/50">
                      <td className="py-1.5 pr-3 font-mono font-semibold">{m.sku}</td>
                      <td className="py-1.5 pr-3">{m.productName}</td>
                      <td className="py-1.5 pr-3">{m.category}</td>
                      <td className="py-1.5 pr-3">{m.flavour || '—'}</td>
                      <td className="py-1.5 pr-3">{m.variant || `${m.packSize} ${m.measurementUnit}`}</td>
                      <td className="py-1.5 pr-3"><Badge variant="success">{m.sourceDocument} p.{m.sourcePageNumber}</Badge></td>
                      <td className="py-1.5"><Button size="sm" variant="outline" onClick={() => setSelectedMasterSku(m.sku)}>Details</Button></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      ) : null}
    </div>
  );
}
