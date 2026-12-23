import * as React from 'react';
import * as Tabs from '@radix-ui/react-tabs';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Calculator, PackageCheck, ScanBarcode, Truck, Wallet } from 'lucide-react';
import { useAuth } from '@/providers/AuthProvider';
import { p1Service } from '@/services/p1/p1Service';
import {
  calculateBreakEvenMembers,
  computeReorderRecommendations,
  p7Service,
  simulateMonthlyPnL,
} from '@/services/p7/p7Service';
import { formatPaiseToInr, formatShortDate } from '@/lib/utils';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card';
import { Input, Label } from '@/components/ui/FormControls';
import { useToast } from '@/components/shared/ToastProvider';

export function InventoryFinancialsPage() {
  const { session } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const clubId = session?.activeClubId ?? '';

  // Simulator & Break-even state
  const [fixedCostRs, setFixedCostRs] = React.useState(25000);
  const [planPriceRs, setPlanPriceRs] = React.useState(6500);
  const [simMembers, setSimMembers] = React.useState(20);
  const [skuSearch, setSkuSearch] = React.useState('');

  // Quick supplier & audit state
  const [supName, setSupName] = React.useState('');
  const [closingCashRs, setClosingCashRs] = React.useState(2500);

  const recipesQuery = useQuery({ queryKey: ['p7-recipes', clubId], queryFn: () => p7Service.listRecipes(clubId, 'club_admin'), enabled: Boolean(clubId) });
  const suppliersQuery = useQuery({ queryKey: ['p7-suppliers', clubId], queryFn: () => p7Service.listSuppliers(clubId, 'club_admin'), enabled: Boolean(clubId) });
  const posQuery = useQuery({ queryKey: ['p7-pos', clubId], queryFn: () => p7Service.listPurchaseOrders(clubId, 'club_admin'), enabled: Boolean(clubId) });
  const wastageQuery = useQuery({ queryKey: ['p7-wastage', clubId], queryFn: () => p7Service.listWastage(clubId, 'club_admin'), enabled: Boolean(clubId) });
  const auditsQuery = useQuery({ queryKey: ['p7-audits', clubId], queryFn: () => p7Service.listStockAudits(clubId, 'club_admin'), enabled: Boolean(clubId) });
  const cashQuery = useQuery({ queryKey: ['p7-cash', clubId], queryFn: () => p7Service.getCashRegister(clubId, 'club_admin'), enabled: Boolean(clubId) });
  const productsQuery = useQuery({ queryKey: ['admin-products', clubId], queryFn: () => p1Service.listProducts(clubId), enabled: Boolean(clubId) });

  const addSupMutation = useMutation({
    mutationFn: () => p7Service.addSupplier(clubId, 'club_admin', { name: supName, contactPhone: '+91-9000005009', email: '', leadTimeDays: 3 }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['p7-suppliers', clubId] });
      setSupName('');
      toast({ title: 'Supplier added', variant: 'success' });
    },
  });

  const closeCashMutation = useMutation({
    mutationFn: () => p7Service.closeCashRegister(clubId, 'club_admin', Math.round(closingCashRs * 100)),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['p7-cash', clubId] });
      toast({ title: 'Daily cash register closed', variant: 'success' });
    },
  });

  if (!session) return null;

  const f1Cost = recipesQuery.data?.find((r) => r.beverageType === 'f1')?.costPerServingPaise ?? 8250;
  const afCost = recipesQuery.data?.find((r) => r.beverageType === 'afresh')?.costPerServingPaise ?? 1160;
  const be = calculateBreakEvenMembers({
    fixedMonthlyCostsPaise: fixedCostRs * 100,
    monthlyMembershipPricePaise: planPriceRs * 100,
    variableServingCostPerMemberPaise: 30 * (f1Cost + afCost),
  });
  const sim = simulateMonthlyPnL({
    activeMembers: simMembers,
    pricePerMemberPaise: planPriceRs * 100,
    costPerShakePaise: f1Cost,
    costPerAfreshPaise: afCost,
    servingsPerMemberMonth: 30,
    fixedCostsPaise: fixedCostRs * 100,
  });
  const reorders = computeReorderRecommendations(clubId);
  const matchedSku = (productsQuery.data ?? []).filter(
    (p) => !skuSearch.trim() || p.sku.toLowerCase().includes(skuSearch.toLowerCase()) || p.name.toLowerCase().includes(skuSearch.toLowerCase()),
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-ink">Inventory &amp; Financial Intelligence</h1>
        <p className="text-sm text-ink-muted">
          <strong>Note (V2.1):</strong> Scoop/recipe-based deductions are superseded by{' '}
          <a href="/admin/container-inventory" className="font-semibold text-brand-primary underline">Container-Completion Inventory</a>.
          Legacy breakeven &amp; daily cash register tools remain available below.
        </p>
      </div>

      <Tabs.Root defaultValue="finance" className="space-y-4">
        <Tabs.List className="flex flex-wrap gap-1.5 border-b border-line pb-2">
          {[
            { value: 'finance', label: 'Break-Even & Simulator' },
            { value: 'fefo', label: 'FEFO, Recipes & Barcode' },
            { value: 'suppliers', label: 'Suppliers, POs & Wastage' },
            { value: 'cash', label: 'Daily Cash Register' },
          ].map((t) => (
            <Tabs.Trigger
              key={t.value}
              value={t.value}
              className="rounded-xl px-3.5 py-1.5 text-sm font-medium text-ink-muted data-[state=active]:bg-[#153F32] data-[state=active]:text-white"
            >
              {t.label}
            </Tabs.Trigger>
          ))}
        </Tabs.List>

        <Tabs.Content value="finance" className="grid gap-6 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2"><Calculator className="h-4 w-4 text-brand-primary" />Cost per Serving &amp; Break-Even</CardTitle>
              <CardDescription>Integer-paise calculations — zero floating-point drift.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-2">
                <div className="rounded-xl bg-[#EEF9F3] p-3"><p className="text-ink-muted">Cost / Shake</p><p className="text-lg font-bold">{formatPaiseToInr(f1Cost)}</p></div>
                <div className="rounded-xl bg-[#EFF6FF] p-3"><p className="text-ink-muted">Cost / Afresh</p><p className="text-lg font-bold">{formatPaiseToInr(afCost)}</p></div>
              </div>
              <div className="grid grid-cols-3 gap-2">
                <div><Label>Fixed Costs (₹)</Label><Input type="number" value={fixedCostRs} onChange={(e) => setFixedCostRs(Number(e.target.value))} /></div>
                <div><Label>Plan Price (₹)</Label><Input type="number" value={planPriceRs} onChange={(e) => setPlanPriceRs(Number(e.target.value))} /></div>
                <div><Label>Members</Label><Input type="number" value={simMembers} onChange={(e) => setSimMembers(Number(e.target.value))} /></div>
              </div>
              <div className="rounded-xl border border-[#D4EDE0] bg-[#EEF9F3] p-3">
                <p>Contribution / member: <strong>{formatPaiseToInr(be.contributionMarginPaise)}</strong></p>
                <p className="text-base font-bold text-brand-primary">Break-Even: {Number.isFinite(be.breakEvenMembers) ? `${be.breakEvenMembers} active monthly members` : 'Negative margin'}</p>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader><CardTitle>What-If Monthly P&amp;L Simulator</CardTitle></CardHeader>
            <CardContent className="space-y-2.5 text-sm">
              <div className="flex justify-between rounded bg-canvas px-3 py-2"><span>Projected Revenue</span><strong>{formatPaiseToInr(sim.revenuePaise)}</strong></div>
              <div className="flex justify-between rounded bg-canvas px-3 py-2"><span>Serving COGS</span><strong>{formatPaiseToInr(sim.cogsPaise)}</strong></div>
              <div className="flex justify-between rounded bg-canvas px-3 py-2"><span>Fixed Operating Costs</span><strong>{formatPaiseToInr(fixedCostRs * 100)}</strong></div>
              <div className="flex justify-between rounded bg-[#EEF9F3] px-3 py-3 text-base">
                <span className="font-semibold">Net Monthly Profit ({sim.marginPct}%)</span>
                <strong className={sim.netProfitPaise >= 0 ? 'text-brand-primary' : 'text-semantic-error'}>{formatPaiseToInr(sim.netProfitPaise)}</strong>
              </div>
            </CardContent>
          </Card>
        </Tabs.Content>

        <Tabs.Content value="fefo" className="grid gap-6 lg:grid-cols-2">
          <Card>
            <CardHeader><CardTitle className="flex items-center gap-2"><PackageCheck className="h-4 w-4 text-brand-primary" />FEFO Reorder Forecast</CardTitle></CardHeader>
            <CardContent className="space-y-2 text-xs">
              {reorders.map((r) => (
                <div key={r.batchId} className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-canvas p-3">
                  <div>
                    <p className="font-semibold text-ink">{r.productName} ({r.batchCode})</p>
                    <p className="text-ink-muted">Qty: {r.quantityOnHand} • Expiry: {formatShortDate(r.expiryDate)} • ~{r.daysUntilStockout}d left</p>
                  </div>
                  <Badge variant={r.recommendedOrderQty > 0 ? 'warning' : 'success'}>
                    {r.recommendedOrderQty > 0 ? `Reorder +${r.recommendedOrderQty}` : 'Healthy'}
                  </Badge>
                </div>
              ))}
            </CardContent>
          </Card>

          <Card>
            <CardHeader><CardTitle className="flex items-center gap-2"><ScanBarcode className="h-4 w-4 text-brand-primary" />Barcode / SKU Lookup</CardTitle><CardDescription>Type or paste scanned SKU code (fallback for devices without BarcodeDetector API).</CardDescription></CardHeader>
            <CardContent className="space-y-2 text-xs">
              <Input placeholder="Scan barcode or search SKU..." value={skuSearch} onChange={(e) => setSkuSearch(e.target.value)} />
              {matchedSku.map((p) => (
                <div key={p.id} className="flex justify-between rounded bg-canvas px-3 py-2">
                  <span>{p.name}</span><Badge variant="outline">{p.sku}</Badge>
                </div>
              ))}
            </CardContent>
          </Card>
        </Tabs.Content>

        <Tabs.Content value="suppliers" className="grid gap-6 lg:grid-cols-2">
          <Card>
            <CardHeader><CardTitle className="flex items-center gap-2"><Truck className="h-4 w-4 text-brand-primary" />Suppliers &amp; Purchase Orders</CardTitle></CardHeader>
            <CardContent className="space-y-3 text-xs">
              <form onSubmit={(e) => { e.preventDefault(); addSupMutation.mutate(); }} className="flex gap-2">
                <Input required placeholder="New supplier name" value={supName} onChange={(e) => setSupName(e.target.value)} />
                <Button type="submit" size="sm">Add</Button>
              </form>
              {(suppliersQuery.data ?? []).map((s) => (
                <div key={s.id} className="rounded bg-canvas px-3 py-2"><strong>{s.name}</strong> • Lead time {s.leadTimeDays}d</div>
              ))}
              {(posQuery.data ?? []).map((po) => (
                <div key={po.id} className="flex justify-between rounded border border-line px-3 py-2">
                  <span>{po.poNumber} • {po.supplierName}</span>
                  <Badge variant="info">{po.status} • {formatPaiseToInr(po.totalPaise)}</Badge>
                </div>
              ))}
            </CardContent>
          </Card>
          <Card>
            <CardHeader><CardTitle>Wastage &amp; Stock Audit Logs</CardTitle></CardHeader>
            <CardContent className="space-y-2 text-xs">
              {(wastageQuery.data ?? []).length === 0 && (auditsQuery.data ?? []).length === 0 ? (
                <p className="text-ink-muted">No wastage or discrepancy audits logged yet.</p>
              ) : (
                <>
                  {(wastageQuery.data ?? []).map((w) => (
                    <div key={w.id} className="rounded bg-[#FFF5F5] px-3 py-2">{w.productName}: -{w.quantity} ({w.reason})</div>
                  ))}
                  {(auditsQuery.data ?? []).map((a) => (
                    <div key={a.id} className="rounded bg-canvas px-3 py-2">Batch {a.batchCode}: diff {a.discrepancy} ({a.notes})</div>
                  ))}
                </>
              )}
            </CardContent>
          </Card>
        </Tabs.Content>

        <Tabs.Content value="cash">
          <Card>
            <CardHeader><CardTitle className="flex items-center gap-2"><Wallet className="h-4 w-4 text-brand-primary" />Daily Cash Register &amp; Closing</CardTitle></CardHeader>
            <CardContent className="space-y-3 text-sm">
              {cashQuery.data ? (
                <>
                  <div className="grid gap-3 sm:grid-cols-4 text-xs">
                    <div className="rounded-xl bg-canvas p-3"><p className="text-ink-muted">Opening Cash</p><p className="text-base font-bold">{formatPaiseToInr(cashQuery.data.openingCashPaise)}</p></div>
                    <div className="rounded-xl bg-[#EEF9F3] p-3"><p className="text-ink-muted">Cash Sales</p><p className="text-base font-bold">{formatPaiseToInr(cashQuery.data.cashSalesPaise)}</p></div>
                    <div className="rounded-xl bg-[#EFF6FF] p-3"><p className="text-ink-muted">UPI Verified</p><p className="text-base font-bold">{formatPaiseToInr(cashQuery.data.upiSalesPaise)}</p></div>
                    <div className="rounded-xl bg-[#FFF4EB] p-3"><p className="text-ink-muted">Expenses</p><p className="text-base font-bold">{formatPaiseToInr(cashQuery.data.expensesPaise)}</p></div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant={cashQuery.data.status === 'closed' ? 'success' : 'warning'}>{cashQuery.data.status}</Badge>
                    {cashQuery.data.status === 'open' ? (
                      <>
                        <Input type="number" className="h-9 w-40" value={closingCashRs} onChange={(e) => setClosingCashRs(Number(e.target.value))} />
                        <Button size="sm" onClick={() => closeCashMutation.mutate()}>Close Day Register</Button>
                      </>
                    ) : (
                      <span className="text-xs text-ink-muted">Closed at {formatPaiseToInr(cashQuery.data.closingCashPaise ?? 0)}</span>
                    )}
                  </div>
                </>
              ) : null}
            </CardContent>
          </Card>
        </Tabs.Content>
      </Tabs.Root>
    </div>
  );
}
