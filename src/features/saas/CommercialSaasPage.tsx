import * as React from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Building2,
  FileSpreadsheet,
  Flag,
  Palette,
  QrCode,
  Receipt,
  Upload,
} from 'lucide-react';
import { useAuth } from '@/providers/AuthProvider';
import { p12Service } from '@/services/p12/p12Service';
import { formatPaiseToInr } from '@/lib/utils';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Input, Textarea } from '@/components/ui/FormControls';
import { QrCodeCard } from '@/components/shared/QrCodeCard';
import { useToast } from '@/components/shared/ToastProvider';

export function CommercialSaasPage() {
  const { session } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const clubId = session?.activeClubId ?? '22222222-2222-4222-8222-222222222201';

  const [brandName, setBrandName] = React.useState('SVH Nutrition Centre');
  const [primaryHex, setPrimaryHex] = React.useState('#153F32');
  const [secondaryHex, setSecondaryHex] = React.useState('#29966C');
  const [upiId, setUpiId] = React.useState('svhnutrition@upi-demo');
  const [branchName, setBranchName] = React.useState('');
  const [branchCity, setBranchCity] = React.useState('Hyderabad');
  const [csvText, setCsvText] = React.useState('full_name,phone,plan_type\nKavya Nair,+91-9000001111,trial');
  const [importPreview, setImportPreview] = React.useState<ReturnType<typeof p12Service.parseBulkImportPreview> | null>(null);

  const themeQuery = useQuery({ queryKey: ['p12-theme', clubId], queryFn: () => p12Service.getTheme(clubId) });
  const branchesQuery = useQuery({ queryKey: ['p12-branches', clubId], queryFn: () => p12Service.listBranches(clubId) });
  const invoicesQuery = useQuery({ queryKey: ['p12-invoices', clubId], queryFn: () => p12Service.listInvoices(clubId) });
  const flagsQuery = useQuery({ queryKey: ['p12-flags', clubId], queryFn: () => p12Service.listFeatureFlags(clubId) });
  const templatesQuery = useQuery({ queryKey: ['p12-rpt-templates', clubId], queryFn: () => p12Service.listReportTemplates(clubId) });

  React.useEffect(() => {
    if (themeQuery.data) {
      setBrandName(themeQuery.data.brandDisplayName);
      setPrimaryHex(themeQuery.data.primaryHex);
      setSecondaryHex(themeQuery.data.secondaryHex);
      setUpiId(themeQuery.data.customUpiId);
    }
  }, [themeQuery.data]);

  const saveThemeMutation = useMutation({
    mutationFn: () =>
      p12Service.saveTheme({
        clubId,
        brandDisplayName: brandName,
        primaryHex,
        secondaryHex,
        customUpiId: upiId,
        reportFooterNote: 'Wellness tracking only — not medical advice.',
      }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['p12-theme'] });
      toast({ title: 'White-label branding saved', variant: 'success' });
    },
    onError: (e) => toast({ title: 'Invalid colours', description: e instanceof Error ? e.message : 'Check hex', variant: 'error' }),
  });

  const addBranchMutation = useMutation({
    mutationFn: () => p12Service.addBranch(clubId, { branchName, city: branchCity, address: '' }),
    onSuccess: () => {
      setBranchName('');
      void queryClient.invalidateQueries({ queryKey: ['p12-branches'] });
      toast({ title: 'Branch added', variant: 'success' });
    },
  });

  const flagMutation = useMutation({
    mutationFn: ({ key, next }: { key: string; next: boolean }) => p12Service.toggleFeatureFlag(key, clubId, next),
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: ['p12-flags', clubId] }),
  });

  const totalMembers = (branchesQuery.data ?? []).reduce((s, b) => s + b.activeMembersCount, 0);
  const totalInv = (branchesQuery.data ?? []).reduce((s, b) => s + b.inventoryUnitsCount, 0);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-ink">Commercial SaaS &amp; White-Label Console</h1>
        <p className="text-sm text-ink-muted">
          Custom branding, club UPI QR, multi-branch inventory rollups, subscription invoices, data import wizard &amp; feature flags.
        </p>
      </div>

      {/* White-Label Branding & Custom Payment QR */}
      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Palette className="h-4 w-4 text-brand-secondary" />
              White-Label Brand &amp; Theme Configuration
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-xs">
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="font-medium text-ink">Display Name</label>
                <Input value={brandName} onChange={(e) => setBrandName(e.target.value)} className="mt-1" />
              </div>
              <div>
                <label className="font-medium text-ink">Club Payment UPI ID</label>
                <Input value={upiId} onChange={(e) => setUpiId(e.target.value)} className="mt-1" />
              </div>
              <div>
                <label className="font-medium text-ink">Primary Hex</label>
                <Input value={primaryHex} onChange={(e) => setPrimaryHex(e.target.value)} className="mt-1" />
              </div>
              <div>
                <label className="font-medium text-ink">Secondary Hex</label>
                <Input value={secondaryHex} onChange={(e) => setSecondaryHex(e.target.value)} className="mt-1" />
              </div>
            </div>
            <div className="flex items-center gap-3 rounded-xl border border-line p-3">
              <div className="h-8 w-8 rounded-lg" style={{ backgroundColor: primaryHex }} />
              <div className="h-8 w-8 rounded-lg" style={{ backgroundColor: secondaryHex }} />
              <span className="font-semibold" style={{ color: primaryHex }}>{brandName}</span>
            </div>
            <Button size="sm" onClick={() => saveThemeMutation.mutate()}>Save Brand Theme</Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <QrCode className="h-4 w-4 text-brand-primary" />
              Custom Payment QR
            </CardTitle>
            <CardDescription>Zero payment-gateway fee direct UPI intent QR.</CardDescription>
          </CardHeader>
          <CardContent className="flex justify-center">
            <QrCodeCard
              value={`upi://pay?pa=${encodeURIComponent(upiId || 'svh@upi')}&pn=${encodeURIComponent(brandName)}&cu=INR`}
              title={brandName}
              subtitle={upiId || 'Configure UPI ID'}
            />
          </CardContent>
        </Card>
      </div>

      {/* Multi-Branch Management & Centralized Analytics */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Building2 className="h-4 w-4 text-brand-secondary" />
            Multi-Branch Network ({totalMembers} members • {totalInv} stock units)
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3 text-xs">
          <div className="grid gap-3 md:grid-cols-2">
            {(branchesQuery.data ?? []).map((b) => (
              <div key={b.id} className="flex items-center justify-between rounded-xl border border-line p-3">
                <div>
                  <p className="font-semibold text-ink">{b.branchName} {b.isPrimary ? <Badge variant="success" className="ml-1">Primary</Badge> : null}</p>
                  <p className="text-ink-muted">{b.city} {b.address ? `• ${b.address}` : ''}</p>
                </div>
                <div className="text-right tabular-nums">
                  <p className="font-semibold">{b.activeMembersCount} members</p>
                  <p className="text-ink-muted">{b.inventoryUnitsCount} units</p>
                </div>
              </div>
            ))}
          </div>
          <div className="flex flex-wrap gap-2">
            <Input className="max-w-xs" placeholder="New branch name" value={branchName} onChange={(e) => setBranchName(e.target.value)} />
            <Input className="max-w-[160px]" placeholder="City" value={branchCity} onChange={(e) => setBranchCity(e.target.value)} />
            <Button size="sm" variant="outline" onClick={() => addBranchMutation.mutate()}>Add Branch</Button>
          </div>
        </CardContent>
      </Card>

      {/* Invoices, Report Templates & Feature Flags */}
      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Receipt className="h-4 w-4 text-brand-primary" />
              Subscription Invoices &amp; Report Templates
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-xs">
            {(invoicesQuery.data ?? []).map((inv) => (
              <div key={inv.id} className="flex items-center justify-between rounded-xl border border-line p-2.5">
                <div>
                  <p className="font-semibold">{inv.invoiceNumber}</p>
                  <p className="text-ink-muted">{inv.planName} • Issued {inv.issuedOn}</p>
                </div>
                <div className="text-right">
                  <p className="font-bold tabular-nums">{formatPaiseToInr(inv.totalPaise)}</p>
                  <Badge variant="success">{inv.status}</Badge>
                </div>
              </div>
            ))}
            <div className="border-t border-line pt-2">
              <p className="mb-1.5 flex items-center gap-1 font-semibold text-ink">
                <FileSpreadsheet className="h-3.5 w-3.5 text-brand-secondary" />
                Custom Report Templates
              </p>
              {(templatesQuery.data ?? []).map((rt) => (
                <div key={rt.id} className="flex items-center justify-between py-1 text-ink-muted">
                  <span>{rt.templateName}</span>
                  <Badge variant="outline" className="uppercase">{rt.defaultLanguage}</Badge>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Flag className="h-4 w-4 text-brand-secondary" />
              Feature Flags &amp; Monitoring
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-xs">
            {(flagsQuery.data ?? []).map((f) => (
              <div key={f.flagKey} className="flex items-center justify-between rounded-xl border border-line p-2.5">
                <div>
                  <p className="font-mono font-semibold text-ink">{f.flagKey}</p>
                  <p className="text-ink-muted">{f.description}</p>
                </div>
                <Button size="sm" variant={f.enabled ? 'primary' : 'outline'} onClick={() => flagMutation.mutate({ key: f.flagKey, next: !f.enabled })}>
                  {f.enabled ? 'Enabled' : 'Disabled'}
                </Button>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>

      {/* Data Import Wizard */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Upload className="h-4 w-4 text-brand-primary" />
            Bulk Data Import Wizard (CSV Validator)
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3 text-xs">
          <Textarea rows={3} value={csvText} onChange={(e) => setCsvText(e.target.value)} />
          <Button size="sm" variant="outline" onClick={() => setImportPreview(p12Service.parseBulkImportPreview(csvText))}>
            Validate CSV Preview
          </Button>
          {importPreview ? (
            <div className="rounded-xl border border-[#CBE2D6] bg-[#EEF9F3] p-3">
              <p className="font-semibold text-brand-primary">Valid rows detected: {importPreview.validCount}</p>
              {importPreview.errors.map((e) => <p key={e} className="text-semantic-error">{e}</p>)}
            </div>
          ) : null}
        </CardContent>
      </Card>
    </div>
  );
}
