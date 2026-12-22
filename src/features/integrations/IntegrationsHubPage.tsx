import * as React from 'react';
import { Link } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Bluetooth,
  Camera,
  Download,
  MessageSquare,
  Mic,
  Plug,
  Search,
  Send,
  Users,
} from 'lucide-react';
import { useAuth } from '@/providers/AuthProvider';
import { getBluetoothScaleAvailability, requestBluetoothScaleDeviceName } from '@/services/p13/bluetoothScaleAdapter';
import { p1Service } from '@/services/p1/p1Service';
import { buildTallyLedgerCsv, INTEGRATION_ADAPTERS, p13Service } from '@/services/p13/p13Service';
import { parseVoiceCommand } from '@/features/intelligence/svhIntelligenceEngine';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/FormControls';
import { useToast } from '@/components/shared/ToastProvider';

export function IntegrationsHubPage() {
  const { session } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const clubId = session?.activeClubId ?? '';
  const userId = session?.user.id ?? '';

  const [foodQuery, setFoodQuery] = React.useState('');
  const [bleStatus, setBleStatus] = React.useState(() => getBluetoothScaleAvailability().reason);
  const [selectedZone, setSelectedZone] = React.useState<'Core / Visceral' | 'Upper Body' | 'Lower Body'>('Core / Visceral');
  const [famName, setFamName] = React.useState('');
  const [famRel, setFamRel] = React.useState('Spouse');
  const [msgText, setMsgText] = React.useState('');
  const [voiceInput, setVoiceInput] = React.useState('Check in member Aarav');

  const foods = React.useMemo(() => p13Service.searchIndianFoods(foodQuery), [foodQuery]);
  const voicePreview = React.useMemo(() => parseVoiceCommand(voiceInput), [voiceInput]);

  const familyQuery = useQuery({
    queryKey: ['p13-family', clubId],
    queryFn: () => p13Service.listFamilyGroups(clubId),
    enabled: Boolean(clubId),
  });
  const messagesQuery = useQuery({
    queryKey: ['p13-messages', clubId, userId],
    queryFn: () => p13Service.listMessages(clubId, userId),
    enabled: Boolean(clubId && userId),
  });

  const addFamMutation = useMutation({
    mutationFn: () => p13Service.addFamilyMember(clubId, familyQuery.data?.[0]?.id ?? 'fam-1', famName, famRel),
    onSuccess: () => {
      setFamName('');
      void queryClient.invalidateQueries({ queryKey: ['p13-family'] });
      toast({ title: 'Family member linked', variant: 'success' });
    },
  });

  const sendMsgMutation = useMutation({
    mutationFn: () =>
      p13Service.sendMessage(
        clubId,
        userId,
        session?.user.fullName.split(' (')[0] ?? 'Member',
        session?.activeRole === 'coach' ? 'u-cust-a' : 'u-coach-a',
        msgText,
      ),
    onSuccess: () => {
      setMsgText('');
      void queryClient.invalidateQueries({ queryKey: ['p13-messages'] });
      toast({ title: 'Private message sent', variant: 'success' });
    },
  });

  const handleBleConnect = async () => {
    const res = await requestBluetoothScaleDeviceName();
    setBleStatus(res.message);
    toast({ title: res.status === 'connected' ? 'BLE Scale Connected' : 'BLE Adapter Status', description: res.message, variant: 'info' });
  };

  const handleTallyExport = async () => {
    try {
      if (session?.activeRole !== 'club_admin') {
        toast({ title: 'Admin access required', description: 'Only Club Admins can export financial ledger CSVs.', variant: 'error' });
        return;
      }
      const sales = await p1Service.listSales(clubId, session.user.id, 'club_admin');
      const entries = sales.map((s) => ({
        date: s.createdAt.slice(0, 10),
        voucherType: s.status === 'refunded' ? 'Credit Note' : 'Receipt',
        ledgerName: s.itemLabel || 'Club Sale',
        amountPaise: s.totalPaise,
        reference: s.upiReference || s.receiptNumber || s.id,
      }));
      const csv = buildTallyLedgerCsv(entries);
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `svh360-tally-ledger-${new Date().toISOString().slice(0, 10)}.csv`;
      a.click();
      URL.revokeObjectURL(url);
      toast({ title: 'Tally CSV exported', description: `Exported ${entries.length} real club sale record(s).`, variant: 'success' });
    } catch (err) {
      toast({ title: 'Export failed', description: err instanceof Error ? err.message : 'Unable to export sales.', variant: 'error' });
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-ink">Advanced Integrations &amp; Body Map</h1>
          <p className="text-sm text-ink-muted">
            Interactive SVG body visualizer, Indian food DB, family memberships, coach messaging &amp; honestly labeled hardware/external adapters.
          </p>
        </div>
        <Button size="sm" variant="outline" asChild>
          <Link to="/app/ai-wellness">
            <Camera className="h-4 w-4" />
            Food Plate Scanner
          </Link>
        </Button>
      </div>

      {/* Adapter Registry (Honest Status Labeling) */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Plug className="h-4 w-4 text-brand-secondary" />
            Integration Adapter Status Registry
          </CardTitle>
          <CardDescription>Untested vendor hardware &amp; paid third-party APIs are explicitly labeled rather than simulated.</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
          {INTEGRATION_ADAPTERS.map((ad) => (
            <div key={ad.adapterKey} className="rounded-xl border border-line p-3 text-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold text-ink">{ad.label}</span>
                <Badge variant={ad.status === 'local_ready' ? 'success' : ad.status === 'adapter_ready' ? 'info' : 'outline'}>
                  {ad.status.replace(/_/g, ' ')}
                </Badge>
              </div>
              <p className="mt-1.5 text-ink-muted">{ad.notes}</p>
            </div>
          ))}
        </CardContent>
      </Card>

      {/* Interactive SVG Body Visualization + BLE Smart Scale + Tally Export */}
      <div className="grid gap-4 lg:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Interactive Body Visualization</CardTitle>
            <CardDescription>Click a region to review wellness tracking guidance (not medical diagnosis).</CardDescription>
          </CardHeader>
          <CardContent className="flex items-center gap-4">
            <svg viewBox="0 0 120 220" className="h-48 w-28 shrink-0" role="img" aria-label="Interactive body composition diagram">
              <circle cx="60" cy="28" r="18" fill="#D7F2E2" stroke="#153F32" strokeWidth="2" />
              <rect
                x="36" y="50" width="48" height="44" rx="14"
                fill={selectedZone === 'Upper Body' ? '#29966C' : '#CBE2D6'}
                className="cursor-pointer transition-colors"
                onClick={() => setSelectedZone('Upper Body')}
              />
              <rect
                x="38" y="96" width="44" height="38" rx="10"
                fill={selectedZone === 'Core / Visceral' ? '#29966C' : '#CBE2D6'}
                className="cursor-pointer transition-colors"
                onClick={() => setSelectedZone('Core / Visceral')}
              />
              <rect
                x="38" y="138" width="18" height="68" rx="8"
                fill={selectedZone === 'Lower Body' ? '#29966C' : '#CBE2D6'}
                className="cursor-pointer transition-colors"
                onClick={() => setSelectedZone('Lower Body')}
              />
              <rect
                x="64" y="138" width="18" height="68" rx="8"
                fill={selectedZone === 'Lower Body' ? '#29966C' : '#CBE2D6'}
                className="cursor-pointer transition-colors"
                onClick={() => setSelectedZone('Lower Body')}
              />
            </svg>
            <div className="space-y-1.5 text-xs">
              <Badge variant="success">{selectedZone}</Badge>
              <p className="text-ink-muted">
                {selectedZone === 'Core / Visceral'
                  ? 'Tracks confirmed visceral fat & waist notes alongside balanced meals.'
                  : selectedZone === 'Upper Body'
                    ? 'Focuses on daily protein consistency and skeletal muscle percentage.'
                    : 'Supports step goals, hydration, and active morning walks.'}
              </p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Bluetooth className="h-4 w-4 text-[#0369A1]" />
              Smart Scale BLE Adapter
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-xs">
            <p className="rounded-xl border border-line bg-canvas/50 p-3 text-ink-muted">{bleStatus}</p>
            <Button size="sm" variant="outline" onClick={() => void handleBleConnect()}>
              Scan Compatible Scale
            </Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Mic className="h-4 w-4 text-brand-secondary" />
              VEDA Voice &amp; Tally Export
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-xs">
            <Input value={voiceInput} onChange={(e) => setVoiceInput(e.target.value)} placeholder="Type/dictate voice command..." />
            <div className="rounded-xl border border-line bg-canvas/50 p-2.5">
              <p className="font-semibold text-ink">Intent: {voicePreview.intent}</p>
              <p className="text-ink-muted">{voicePreview.summary}</p>
            </div>
            <Button size="sm" variant="outline" onClick={() => void handleTallyExport()}>
              <Download className="h-4 w-4" />
              Export Tally CSV
            </Button>
          </CardContent>
        </Card>
      </div>

      {/* Indian Food Nutrition Reference Database */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Search className="h-4 w-4 text-brand-secondary" />
            Indian Food Nutrition Reference Database
          </CardTitle>
          <CardDescription>Approximate household-portion estimates for everyday awareness — cooking oil &amp; portions vary.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3 text-xs">
          <Input className="max-w-sm" placeholder="Search idli, pesarattu, paneer, Telugu..." value={foodQuery} onChange={(e) => setFoodQuery(e.target.value)} />
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="border-b border-line text-ink-subtle">
                  <th className="py-2 pr-3">Food</th>
                  <th className="py-2 pr-3">Region</th>
                  <th className="py-2 pr-3">Serving</th>
                  <th className="py-2 pr-3">kcal</th>
                  <th className="py-2 pr-3">Protein (g)</th>
                  <th className="py-2 pr-3">Carbs (g)</th>
                  <th className="py-2 pr-3">Fat (g)</th>
                  <th className="py-2">Fibre (g)</th>
                </tr>
              </thead>
              <tbody>
                {foods.map((f) => (
                  <tr key={f.id} className="border-b border-line/60">
                    <td className="py-2 pr-3 font-semibold text-ink">{f.foodName}</td>
                    <td className="py-2 pr-3 text-ink-muted">{f.region}</td>
                    <td className="py-2 pr-3 text-ink-muted">{f.servingLabel}</td>
                    <td className="py-2 pr-3 tabular-nums">{f.kcalApprox}</td>
                    <td className="py-2 pr-3 tabular-nums font-medium text-brand-primary">{f.proteinG}</td>
                    <td className="py-2 pr-3 tabular-nums">{f.carbsG}</td>
                    <td className="py-2 pr-3 tabular-nums">{f.fatG}</td>
                    <td className="py-2 tabular-nums">{f.fibreG}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      {/* Family Membership Groups + Coach-to-Customer Direct Messaging */}
      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Users className="h-4 w-4 text-brand-primary" />
              Family Membership Groups
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-xs">
            {(familyQuery.data ?? []).map((g) => (
              <div key={g.id} className="rounded-xl border border-line p-3">
                <p className="font-semibold text-ink">{g.groupName}</p>
                <div className="mt-2 space-y-1">
                  {g.members.map((m) => (
                    <div key={m.userId} className="flex items-center justify-between text-ink-muted">
                      <span>{m.displayName}</span>
                      <Badge variant="outline">{m.relation}</Badge>
                    </div>
                  ))}
                </div>
              </div>
            ))}
            <div className="flex flex-wrap gap-2">
              <Input className="flex-1" placeholder="Family member name" value={famName} onChange={(e) => setFamName(e.target.value)} />
              <Input className="w-28" placeholder="Relation" value={famRel} onChange={(e) => setFamRel(e.target.value)} />
              <Button size="sm" variant="outline" onClick={() => addFamMutation.mutate()}>Add</Button>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <MessageSquare className="h-4 w-4 text-brand-secondary" />
              Coach-to-Member Direct Messages
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-xs">
            <div className="max-h-44 space-y-2 overflow-y-auto">
              {(messagesQuery.data ?? []).map((m) => (
                <div key={m.id} className="rounded-xl border border-line bg-canvas/50 p-2.5">
                  <p className="font-semibold text-brand-primary">{m.senderName}</p>
                  <p className="mt-0.5 text-ink">{m.bodyText}</p>
                </div>
              ))}
            </div>
            <div className="flex gap-2">
              <Input placeholder="Write a supportive message..." value={msgText} onChange={(e) => setMsgText(e.target.value)} />
              <Button size="sm" onClick={() => sendMsgMutation.mutate()}>
                <Send className="h-3.5 w-3.5" />
                Send
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
