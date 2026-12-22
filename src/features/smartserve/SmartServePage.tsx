import * as React from 'react';
import { useSearchParams } from 'react-router-dom';
import * as Tabs from '@radix-ui/react-tabs';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  CheckCircle2,
  Coffee,
  CreditCard,
  MonitorCheck,
  PauseCircle,
  PlayCircle,
  Plus,
  RefreshCw,
  Ticket,
  WifiOff,
  XCircle,
} from 'lucide-react';
import { useAuth } from '@/providers/AuthProvider';
import { p1Service } from '@/services/p1/p1Service';
import { p5Service } from '@/services/p5/p5Service';
import { formatPaiseToInr, formatShortDate } from '@/lib/utils';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card';
import { Input, Label } from '@/components/ui/FormControls';
import { EmptyState } from '@/components/ui/States';
import { DigitalWalletCard } from '@/features/smartserve/DigitalWalletCard';
import { useToast } from '@/components/shared/ToastProvider';
import type { OrderType, ServingOrderStatus, SessionSlot } from '@/types/p5';

const STATUS_BADGE_VARIANT: Record<ServingOrderStatus, 'warning' | 'info' | 'success' | 'outline' | 'error'> = {
  WAITING: 'warning',
  PREPARING: 'info',
  READY: 'success',
  SERVED: 'outline',
  CANCELLED: 'error',
};

export function SmartServePage() {
  const { session } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [searchParams] = useSearchParams();
  const clubId = session?.activeClubId ?? '';
  const role = session?.activeRole ?? 'customer';
  const isStaff = role === 'club_admin' || role === 'coach';
  const isAdmin = role === 'club_admin';

  const defaultTab = searchParams.get('tab') || (isStaff ? 'queue' : 'wallet');

  // Order creation state
  const [orderType, setOrderType] = React.useState<OrderType>(isStaff ? 'dine_in' : 'pre_arrival');
  const [sessionSlot, setSessionSlot] = React.useState<SessionSlot>('morning');
  const [selectedCustomerId, setSelectedCustomerId] = React.useState('');
  const [guestName, setGuestName] = React.useState('');
  const [f1Count, setF1Count] = React.useState(1);
  const [afreshCount, setAfreshCount] = React.useState(1);
  const [shakeFlavour, setShakeFlavour] = React.useState('French Vanilla');
  const [afreshFlavour, setAfreshFlavour] = React.useState('Lemon');
  const [instructions, setInstructions] = React.useState('');

  // Wallet admin forms
  const [freezeTargetId, setFreezeTargetId] = React.useState<string | null>(null);
  const [freezeReason, setFreezeReason] = React.useState('Travel / personal break');
  const [payTargetId, setPayTargetId] = React.useState<string | null>(null);
  const [payRupees, setPayRupees] = React.useState(1500);
  const [payRef, setPayRef] = React.useState('');

  // Flavour admin form
  const [newFlavType, setNewFlavType] = React.useState<'f1' | 'afresh'>('f1');
  const [newFlavName, setNewFlavName] = React.useState('');

  const walletsQuery = useQuery({
    queryKey: ['p5-wallets', clubId, session?.user.id, role],
    queryFn: () => p5Service.listWallets(clubId, session!.user.id, role),
    enabled: Boolean(session && clubId),
  });

  const ordersQuery = useQuery({
    queryKey: ['p5-orders', clubId],
    queryFn: () => p5Service.listServingOrders(clubId),
    enabled: Boolean(clubId),
  });

  const flavoursQuery = useQuery({
    queryKey: ['p5-flavours', clubId],
    queryFn: () => p5Service.listFlavours(clubId),
    enabled: Boolean(clubId),
  });

  const txQuery = useQuery({
    queryKey: ['p5-tx', clubId],
    queryFn: () => p5Service.listServingTransactions(clubId),
    enabled: Boolean(clubId),
  });

  const customersQuery = useQuery({
    queryKey: ['p1-customers-ss', clubId, session?.user.id, role],
    queryFn: () => p1Service.listCustomers(clubId, session!.user.id, role),
    enabled: Boolean(session && clubId),
  });

  const offlineQueue = clubId ? p5Service.listOfflineQueue(clubId) : [];
  const [, setQueueTick] = React.useState(0);

  const createOrderMutation = useMutation({
    mutationFn: () =>
      p5Service.createServingOrder(clubId, session!.user.id, role, {
        customerId: orderType === 'guest' ? undefined : (selectedCustomerId || customersQuery.data?.[0]?.id),
        guestName: orderType === 'guest' ? guestName : undefined,
        orderType,
        sessionSlot,
        f1Servings: f1Count,
        afreshServings: afreshCount,
        shakeFlavour: f1Count > 0 ? shakeFlavour : '',
        afreshFlavour: afreshCount > 0 ? afreshFlavour : '',
        specialInstructions: instructions,
      }),
    onSuccess: (ord) => {
      void queryClient.invalidateQueries({ queryKey: ['p5-orders', clubId] });
      void queryClient.invalidateQueries({ queryKey: ['p5-action-centre', clubId] });
      toast({
        title: `Token #${ord.tokenNumber} created (${ord.status})`,
        description: 'Balance is NOT deducted until the order is marked SERVED.',
        variant: 'success',
      });
      setInstructions('');
      setGuestName('');
    },
    onError: (err) => {
      toast({ title: 'Order rejected', description: err instanceof Error ? err.message : 'Error', variant: 'error' });
    },
  });

  const advanceMutation = useMutation({
    mutationFn: ({ orderId, status, reason }: { orderId: string; status: Exclude<ServingOrderStatus, 'WAITING'>; reason?: string }) =>
      p5Service.advanceOrderStatus(clubId, role, orderId, status, reason),
    onSuccess: (ord) => {
      void queryClient.invalidateQueries({ queryKey: ['p5-orders', clubId] });
      void queryClient.invalidateQueries({ queryKey: ['p5-wallets', clubId] });
      void queryClient.invalidateQueries({ queryKey: ['p5-tx', clubId] });
      void queryClient.invalidateQueries({ queryKey: ['p5-action-centre', clubId] });
      toast({
        title: `Token #${ord.tokenNumber} → ${ord.status}`,
        description: ord.status === 'SERVED' ? 'Servings deducted atomically exactly once.' : undefined,
        variant: 'success',
      });
    },
    onError: (err) => {
      toast({ title: 'Status update failed', description: err instanceof Error ? err.message : 'Error', variant: 'error' });
    },
  });

  const freezeMutation = useMutation({
    mutationFn: (membershipId: string) => p5Service.freezeMembership(clubId, role, membershipId, freezeReason),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['p5-wallets', clubId] });
      toast({ title: 'Membership frozen', variant: 'info' });
      setFreezeTargetId(null);
    },
  });

  const resumeMutation = useMutation({
    mutationFn: (membershipId: string) => p5Service.resumeMembership(clubId, role, membershipId, 1),
    onSuccess: ({ daysExtended }) => {
      void queryClient.invalidateQueries({ queryKey: ['p5-wallets', clubId] });
      toast({ title: `Membership resumed (+${daysExtended}d extended)`, variant: 'success' });
    },
  });

  const carryMutation = useMutation({
    mutationFn: (membershipId: string) => p5Service.toggleCarryForward(clubId, role, membershipId),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['p5-wallets', clubId] });
      toast({ title: 'Carry-forward preference updated', variant: 'success' });
    },
  });

  const payMutation = useMutation({
    mutationFn: () =>
      p5Service.recordPartialPayment(clubId, role, payTargetId!, {
        amountRupees: payRupees,
        method: 'upi_manual',
        referenceNo: payRef,
      }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['p5-wallets', clubId] });
      void queryClient.invalidateQueries({ queryKey: ['p5-action-centre', clubId] });
      toast({ title: 'Partial payment recorded & dues updated', variant: 'success' });
      setPayTargetId(null);
      setPayRef('');
    },
  });

  const addFlavourMutation = useMutation({
    mutationFn: () => p5Service.addFlavour(clubId, role, newFlavType, newFlavName),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['p5-flavours', clubId] });
      toast({ title: 'Flavour added', variant: 'success' });
      setNewFlavName('');
    },
  });

  if (!session) return null;

  const f1Flavours = (flavoursQuery.data ?? []).filter((f) => f.beverageType === 'f1');
  const afFlavours = (flavoursQuery.data ?? []).filter((f) => f.beverageType === 'afresh');
  const orders = ordersQuery.data ?? [];
  const servedOrders = orders.filter((o) => o.status === 'SERVED');
  const servedF1Total = servedOrders.reduce((s, o) => s + o.f1Servings, 0);
  const servedAfTotal = servedOrders.reduce((s, o) => s + o.afreshServings, 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-ink">SVH SmartServe</h1>
          <p className="text-sm text-ink-muted">
            Digital Membership Wallet, smart session check-in, live token preparation queue &amp; offline kiosk sync.
          </p>
        </div>
        <div className="flex items-center gap-2 text-xs">
          <Badge variant="info">
            Served Today: {servedF1Total} F1 • {servedAfTotal} Afresh
          </Badge>
          <Badge variant="warning">
            Active Queue: {orders.filter((o) => o.status === 'WAITING' || o.status === 'PREPARING' || o.status === 'READY').length}
          </Badge>
        </div>
      </div>

      <Tabs.Root defaultValue={defaultTab} key={defaultTab} className="space-y-4">
        <Tabs.List className="flex flex-wrap gap-1.5 border-b border-line pb-2">
          {[
            { value: 'queue', label: 'Token & Prep Queue', icon: Ticket },
            { value: 'wallet', label: 'Digital Wallet & Dues', icon: CreditCard },
            { value: 'kiosk', label: 'Kiosk & Offline Sync', icon: MonitorCheck },
            ...(isAdmin ? [{ value: 'flavours', label: 'Club Flavours', icon: Coffee }] : []),
          ].map((tab) => {
            const Icon = tab.icon;
            return (
              <Tabs.Trigger
                key={tab.value}
                value={tab.value}
                className="inline-flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-sm font-medium text-ink-muted data-[state=active]:bg-[#153F32] data-[state=active]:text-white"
              >
                <Icon className="h-4 w-4" />
                {tab.label}
              </Tabs.Trigger>
            );
          })}
        </Tabs.List>

        {/* TAB 1: Live Token & Preparation Queue */}
        <Tabs.Content value="queue" className="grid gap-6 lg:grid-cols-12">
          <Card className="lg:col-span-4">
            <CardHeader>
              <CardTitle>Generate SmartServe Token</CardTitle>
              <CardDescription>
                Check-in &amp; token creation do <strong>not</strong> deduct balances until marked <strong>SERVED</strong>.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  createOrderMutation.mutate();
                }}
                className="space-y-3 text-xs"
              >
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <Label htmlFor="ss-type">Order Type</Label>
                    <select
                      id="ss-type"
                      value={orderType}
                      onChange={(e) => setOrderType(e.target.value as OrderType)}
                      className="mt-1 h-9 w-full rounded-md border border-line bg-surface px-2"
                    >
                      <option value="pre_arrival">Pre-Arrival Order</option>
                      <option value="dine_in">In-Club Dine-In</option>
                      <option value="takeaway">Takeaway</option>
                      {isStaff ? <option value="guest">Guest Visitor</option> : null}
                    </select>
                  </div>
                  <div>
                    <Label htmlFor="ss-slot">Session</Label>
                    <select
                      id="ss-slot"
                      value={sessionSlot}
                      onChange={(e) => setSessionSlot(e.target.value as SessionSlot)}
                      className="mt-1 h-9 w-full rounded-md border border-line bg-surface px-2"
                    >
                      <option value="morning">Morning</option>
                      <option value="evening">Evening</option>
                    </select>
                  </div>
                </div>

                {orderType === 'guest' ? (
                  <div>
                    <Label htmlFor="ss-guest">Guest Name</Label>
                    <Input id="ss-guest" required value={guestName} onChange={(e) => setGuestName(e.target.value)} />
                  </div>
                ) : (
                  <div>
                    <Label htmlFor="ss-cust">Member</Label>
                    <select
                      id="ss-cust"
                      value={selectedCustomerId || customersQuery.data?.[0]?.id || ''}
                      onChange={(e) => setSelectedCustomerId(e.target.value)}
                      className="mt-1 h-9 w-full rounded-md border border-line bg-surface px-2"
                    >
                      {(customersQuery.data ?? []).map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.fullName.split(' (')[0]} ({c.customerCode})
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <Label htmlFor="ss-f1-qty">Shake Qty</Label>
                    <Input id="ss-f1-qty" type="number" min={0} max={5} value={f1Count} onChange={(e) => setF1Count(Number(e.target.value))} />
                  </div>
                  <div>
                    <Label htmlFor="ss-af-qty">Afresh Qty</Label>
                    <Input id="ss-af-qty" type="number" min={0} max={5} value={afreshCount} onChange={(e) => setAfreshCount(Number(e.target.value))} />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <Label htmlFor="ss-f1-flav">Shake Flavour</Label>
                    <select
                      id="ss-f1-flav"
                      value={shakeFlavour}
                      onChange={(e) => setShakeFlavour(e.target.value)}
                      className="mt-1 h-9 w-full rounded-md border border-line bg-surface px-2"
                    >
                      {(f1Flavours.length ? f1Flavours : [{ id: 'def', flavourName: 'French Vanilla' }]).map((f) => (
                        <option key={f.id} value={f.flavourName}>
                          {f.flavourName}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <Label htmlFor="ss-af-flav">Afresh Flavour</Label>
                    <select
                      id="ss-af-flav"
                      value={afreshFlavour}
                      onChange={(e) => setAfreshFlavour(e.target.value)}
                      className="mt-1 h-9 w-full rounded-md border border-line bg-surface px-2"
                    >
                      {(afFlavours.length ? afFlavours : [{ id: 'def', flavourName: 'Lemon' }]).map((f) => (
                        <option key={f.id} value={f.flavourName}>
                          {f.flavourName}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <Label htmlFor="ss-notes">Special Instructions</Label>
                  <Input
                    id="ss-notes"
                    placeholder="e.g., Less ice, extra warm Afresh"
                    value={instructions}
                    onChange={(e) => setInstructions(e.target.value)}
                  />
                </div>

                <Button type="submit" className="w-full" disabled={createOrderMutation.isPending}>
                  <Plus className="h-4 w-4" />
                  Generate Token
                </Button>
              </form>
            </CardContent>
          </Card>

          <Card className="lg:col-span-8">
            <CardHeader>
              <CardTitle>Live Preparation Queue ({orders.length} tokens today)</CardTitle>
              <CardDescription>
                WAITING → PREPARING → READY → SERVED (atomic balance deduction happens exactly once on SERVED).
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {orders.length === 0 ? (
                <EmptyState title="No tokens today" description="Create a check-in or pre-arrival token to populate the queue." />
              ) : (
                orders.map((ord) => (
                  <div
                    key={ord.id}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line bg-canvas p-3.5 text-xs"
                  >
                    <div className="flex items-center gap-3">
                      <span className="flex h-12 w-12 shrink-0 flex-col items-center justify-center rounded-xl bg-[#153F32] text-white shadow-sm">
                        <span className="text-[9px] uppercase text-[#F7E5AE]">Token</span>
                        <span className="tabular-nums text-lg font-bold leading-none">#{ord.tokenNumber}</span>
                      </span>
                      <div>
                        <p className="text-sm font-semibold text-ink">
                          {ord.customerName.split(' (')[0]}{' '}
                          <span className="text-xs font-normal capitalize text-ink-muted">
                            ({ord.orderType.replace('_', ' ')} • {ord.sessionSlot})
                          </span>
                        </p>
                        <p className="text-ink-muted">
                          {ord.f1Servings > 0 ? `${ord.f1Servings}× ${ord.shakeFlavour || 'Shake'}` : ''}
                          {ord.f1Servings > 0 && ord.afreshServings > 0 ? ' • ' : ''}
                          {ord.afreshServings > 0 ? `${ord.afreshServings}× ${ord.afreshFlavour || 'Afresh'}` : ''}
                          {ord.specialInstructions ? ` — “${ord.specialInstructions}”` : ''}
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant={STATUS_BADGE_VARIANT[ord.status]}>{ord.status}</Badge>
                      {ord.balanceDeducted ? <Badge variant="success">Deducted</Badge> : null}

                      {isStaff && ord.status === 'WAITING' ? (
                        <Button size="sm" variant="outline" onClick={() => advanceMutation.mutate({ orderId: ord.id, status: 'PREPARING' })}>
                          Start Prep
                        </Button>
                      ) : null}
                      {isStaff && (ord.status === 'WAITING' || ord.status === 'PREPARING') ? (
                        <Button size="sm" variant="outline" onClick={() => advanceMutation.mutate({ orderId: ord.id, status: 'READY' })}>
                          Mark Ready
                        </Button>
                      ) : null}
                      {isStaff && ord.status !== 'SERVED' && ord.status !== 'CANCELLED' ? (
                        <>
                          <Button size="sm" onClick={() => advanceMutation.mutate({ orderId: ord.id, status: 'SERVED' })}>
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            Serve &amp; Deduct
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => advanceMutation.mutate({ orderId: ord.id, status: 'CANCELLED', reason: 'Cancelled from queue' })}
                          >
                            <XCircle className="h-3.5 w-3.5 text-semantic-error" />
                          </Button>
                        </>
                      ) : null}
                    </div>
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        </Tabs.Content>

        {/* TAB 2: Digital Membership Wallet & Dues */}
        <Tabs.Content value="wallet" className="space-y-6">
          <div className="grid gap-5 md:grid-cols-2">
            {(walletsQuery.data ?? []).map((w) => (
              <DigitalWalletCard
                key={w.membershipId}
                wallet={w}
                actions={
                  isAdmin ? (
                    <>
                      {w.frozenAt ? (
                        <Button size="sm" variant="outline" className="bg-white text-ink" onClick={() => resumeMutation.mutate(w.membershipId)}>
                          <PlayCircle className="h-3.5 w-3.5" /> Resume
                        </Button>
                      ) : (
                        <Button size="sm" variant="outline" className="bg-white text-ink" onClick={() => setFreezeTargetId(w.membershipId)}>
                          <PauseCircle className="h-3.5 w-3.5" /> Freeze
                        </Button>
                      )}
                      <Button size="sm" variant="outline" className="bg-white text-ink" onClick={() => carryMutation.mutate(w.membershipId)}>
                        Carry-Forward: {w.carryForwardEnabled ? 'ON' : 'OFF'}
                      </Button>
                      {w.amountDuePaise > 0 ? (
                        <Button
                          size="sm"
                          className="bg-[#F5C542] text-[#17251F] hover:bg-[#E8B630]"
                          onClick={() => {
                            setPayTargetId(w.membershipId);
                            setPayRupees(Math.ceil(w.amountDuePaise / 100));
                          }}
                        >
                          Collect Due ({formatPaiseToInr(w.amountDuePaise)})
                        </Button>
                      ) : null}
                    </>
                  ) : null
                }
              />
            ))}
          </div>

          <Card>
            <CardHeader>
              <CardTitle>Serving Transaction History</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-xs">
              {(txQuery.data ?? []).slice(0, 12).map((tx) => (
                <div key={tx.id} className="flex flex-wrap items-center justify-between rounded-lg bg-canvas px-3 py-2">
                  <span>
                    <strong className="uppercase">{tx.beverageType}</strong> • {tx.reason} ({formatShortDate(tx.createdAt)})
                  </span>
                  <span className="tabular-nums font-semibold">
                    {tx.delta > 0 ? `+${tx.delta}` : tx.delta} → Balance: {tx.balanceAfter}
                  </span>
                </div>
              ))}
            </CardContent>
          </Card>
        </Tabs.Content>

        {/* TAB 3: Self-Service Kiosk & Offline Sync */}
        <Tabs.Content value="kiosk" className="grid gap-6 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <MonitorCheck className="h-5 w-5 text-brand-primary" />
                Self-Service Reception Kiosk
              </CardTitle>
              <CardDescription>Queue offline check-ins safely with idempotency keys when club Wi-Fi drops.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex gap-2">
                {(['morning', 'evening'] as const).map((slot) => (
                  <Button
                    key={slot}
                    size="sm"
                    variant={sessionSlot === slot ? 'primary' : 'outline'}
                    className="capitalize"
                    onClick={() => setSessionSlot(slot)}
                  >
                    {slot} Session
                  </Button>
                ))}
              </div>
              <div className="grid gap-2 sm:grid-cols-2">
                {(customersQuery.data ?? []).map((cust) => (
                  <Button
                    key={cust.id}
                    variant="outline"
                    className="h-auto flex-col items-start p-3 text-left"
                    onClick={() => {
                      const queued = p5Service.queueOfflineCheckIn({
                        idempotencyKey: `kiosk-${cust.id}-${sessionSlot}-${new Date().toISOString().slice(0, 10)}`,
                        clubId,
                        customerId: cust.id,
                        customerName: cust.fullName,
                        sessionSlot,
                        attendanceType: 'member',
                      });
                      setQueueTick((t) => t + 1);
                      toast({
                        title: queued.syncStatus === 'conflict' ? 'Duplicate conflict flagged' : 'Queued for sync',
                        description: `${cust.fullName.split(' (')[0]} • ${sessionSlot}`,
                        variant: queued.syncStatus === 'conflict' ? 'error' : 'info',
                      });
                    }}
                  >
                    <span className="font-semibold text-ink">{cust.fullName.split(' (')[0]}</span>
                    <span className="text-[11px] text-ink-muted">{cust.customerCode} • Tap to Queue</span>
                  </Button>
                ))}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between gap-2">
              <div>
                <CardTitle className="flex items-center gap-2">
                  <WifiOff className="h-4 w-4 text-brand-primary" />
                  Offline Sync Queue ({offlineQueue.length})
                </CardTitle>
                <CardDescription>Resolve conflicts before pushing to the token queue.</CardDescription>
              </div>
              <Button
                size="sm"
                onClick={() => {
                  void p5Service.syncOfflineQueue(clubId, session.user.id, role).then((res) => {
                    setQueueTick((t) => t + 1);
                    void queryClient.invalidateQueries({ queryKey: ['p5-orders', clubId] });
                    toast({ title: `Synced ${res.synced}, conflicts ${res.conflicts}`, variant: res.conflicts > 0 ? 'error' : 'success' });
                  });
                }}
              >
                <RefreshCw className="h-3.5 w-3.5" />
                Sync Now
              </Button>
            </CardHeader>
            <CardContent className="space-y-2 text-xs">
              {offlineQueue.length === 0 ? (
                <p className="text-ink-muted">No pending offline check-ins.</p>
              ) : (
                offlineQueue.map((item) => (
                  <div key={item.idempotencyKey} className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-canvas p-3">
                    <div>
                      <p className="font-semibold text-ink">{item.customerName.split(' (')[0]} ({item.sessionSlot})</p>
                      {item.conflictReason ? <p className="text-semantic-error">{item.conflictReason}</p> : null}
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge variant={item.syncStatus === 'synced' ? 'success' : item.syncStatus === 'conflict' ? 'error' : 'warning'}>
                        {item.syncStatus}
                      </Badge>
                      {item.syncStatus === 'conflict' ? (
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => {
                            p5Service.resolveOfflineConflict(item.idempotencyKey, 'discard');
                            setQueueTick((t) => t + 1);
                          }}
                        >
                          Discard
                        </Button>
                      ) : null}
                    </div>
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        </Tabs.Content>

        {/* TAB 4: Configurable Flavours */}
        {isAdmin ? (
          <Tabs.Content value="flavours" className="grid gap-6 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>Add Configurable Flavour</CardTitle>
              </CardHeader>
              <CardContent>
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    addFlavourMutation.mutate();
                  }}
                  className="space-y-3"
                >
                  <select
                    value={newFlavType}
                    onChange={(e) => setNewFlavType(e.target.value as 'f1' | 'afresh')}
                    className="h-10 w-full rounded-md border border-line bg-surface px-2 text-sm"
                  >
                    <option value="f1">Formula 1 Shake</option>
                    <option value="afresh">Afresh Energy</option>
                  </select>
                  <Input
                    required
                    placeholder="e.g., Strawberry, Elaichi, Cinnamon"
                    value={newFlavName}
                    onChange={(e) => setNewFlavName(e.target.value)}
                  />
                  <Button type="submit">Add Flavour</Button>
                </form>
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle>Active Club Flavours</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3 text-xs">
                <div>
                  <p className="mb-1.5 font-semibold text-ink">Formula 1 Shakes</p>
                  <div className="flex flex-wrap gap-1.5">
                    {f1Flavours.map((f) => (
                      <Badge key={f.id} variant="success">{f.flavourName}</Badge>
                    ))}
                  </div>
                </div>
                <div>
                  <p className="mb-1.5 font-semibold text-ink">Afresh Beverages</p>
                  <div className="flex flex-wrap gap-1.5">
                    {afFlavours.map((f) => (
                      <Badge key={f.id} variant="info">{f.flavourName}</Badge>
                    ))}
                  </div>
                </div>
              </CardContent>
            </Card>
          </Tabs.Content>
        ) : null}
      </Tabs.Root>

      {freezeTargetId ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/50 p-4">
          <Card className="w-full max-w-md">
            <CardHeader>
              <CardTitle>Freeze Membership</CardTitle>
              <CardDescription>Freezing pauses ordering; resuming automatically extends validity by frozen days.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <Label htmlFor="fr-reason">Reason</Label>
              <Input id="fr-reason" value={freezeReason} onChange={(e) => setFreezeReason(e.target.value)} />
              <div className="flex justify-end gap-2">
                <Button variant="outline" onClick={() => setFreezeTargetId(null)}>Cancel</Button>
                <Button onClick={() => freezeMutation.mutate(freezeTargetId)}>Confirm Freeze</Button>
              </div>
            </CardContent>
          </Card>
        </div>
      ) : null}

      {payTargetId ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/50 p-4">
          <Card className="w-full max-w-md">
            <CardHeader>
              <CardTitle>Collect Partial Payment</CardTitle>
              <CardDescription>Reduces outstanding wallet balance using exact integer paise.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <Label htmlFor="pp-amt">Amount (₹)</Label>
              <Input id="pp-amt" type="number" min={1} value={payRupees} onChange={(e) => setPayRupees(Number(e.target.value))} />
              <Label htmlFor="pp-ref">UPI / Receipt Reference</Label>
              <Input id="pp-ref" value={payRef} onChange={(e) => setPayRef(e.target.value)} />
              <div className="flex justify-end gap-2">
                <Button variant="outline" onClick={() => setPayTargetId(null)}>Cancel</Button>
                <Button onClick={() => payMutation.mutate()}>Record Payment</Button>
              </div>
            </CardContent>
          </Card>
        </div>
      ) : null}
    </div>
  );
}
