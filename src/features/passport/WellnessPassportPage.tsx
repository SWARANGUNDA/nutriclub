import * as React from 'react';
import * as Tabs from '@radix-ui/react-tabs';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Calendar, FileSpreadsheet, History, ImagePlus, Printer, Repeat, ShieldCheck } from 'lucide-react';
import { useAuth } from '@/providers/AuthProvider';
import { p1Service } from '@/services/p1/p1Service';
import { buildBrandedPassportHtml, p6Service, parseMeasurementsCsv } from '@/services/p6/p6Service';
import { compressImageToWebP } from '@/lib/imageCompression';
import { formatShortDate } from '@/lib/utils';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card';
import { Input, Label, Textarea } from '@/components/ui/FormControls';
import { EmptyState } from '@/components/ui/States';
import { useToast } from '@/components/shared/ToastProvider';
import type { AppLanguage } from '@/types/domain';
import type { CsvImportRow } from '@/types/p6';

export function WellnessPassportPage() {
  const { session } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const clubId = session?.activeClubId ?? '';
  const role = session?.activeRole ?? 'customer';
  const isAdmin = role === 'club_admin';

  const [pdfLang, setPdfLang] = React.useState<AppLanguage>(session?.user.preferredLanguage ?? 'en');
  const [csvText, setCsvText] = React.useState('customer_code,weight_kg,height_cm,body_fat_pct,visceral_fat\nSVH-M101,79.8,174,25.2,9.5');
  const [csvRows, setCsvRows] = React.useState<CsvImportRow[]>([]);
  const [apptType, setApptType] = React.useState<'body_analysis' | 'consultation' | 'trial_day4' | 'renewal_review'>('body_analysis');
  const [apptDate, setApptDate] = React.useState('2026-12-28T08:30');
  const [apptNotes, setApptNotes] = React.useState('');
  const [photoLabel, setPhotoLabel] = React.useState<'baseline' | 'progress' | 'milestone'>('progress');
  const [photoCaption, setPhotoCaption] = React.useState('');
  const [shareWithCoach, setShareWithCoach] = React.useState(false);

  const customersQuery = useQuery({
    queryKey: ['p6-cust', clubId, session?.user.id, role],
    queryFn: () => p1Service.listCustomers(clubId, session!.user.id, role),
    enabled: Boolean(session && clubId),
  });
  const customer = customersQuery.data?.find((c) => c.userId === session?.user.id) ?? customersQuery.data?.[0];

  const reportsQuery = useQuery({
    queryKey: ['p6-reports', clubId, customer?.id],
    queryFn: () => p1Service.listBodyReports(clubId, session!.user.id, role, customer?.id),
    enabled: Boolean(session && clubId && customer?.id),
  });

  const photosQuery = useQuery({
    queryKey: ['p6-photos', clubId, customer?.id],
    queryFn: () => p6Service.listTransformationPhotos(clubId, session!.user.id, role, customer!.id),
    enabled: Boolean(session && clubId && customer?.id),
  });

  const apptsQuery = useQuery({
    queryKey: ['p6-appts', clubId, session?.user.id, role],
    queryFn: () => p6Service.listAppointments(clubId, session!.user.id, role),
    enabled: Boolean(session && clubId),
  });

  const defsQuery = useQuery({
    queryKey: ['p6-defs', clubId],
    queryFn: () => p6Service.listMeasurementDefinitions(clubId),
    enabled: Boolean(clubId),
  });

  const bookApptMutation = useMutation({
    mutationFn: () =>
      p6Service.bookAppointment({
        clubId,
        customerId: customer!.id,
        customerName: customer!.fullName,
        coachId: customer!.assignedCoachId ?? 'coach-a-1',
        coachName: 'Assigned Coach',
        userId: session!.user.id,
        appointmentType: apptType,
        scheduledFor: new Date(apptDate).toISOString(),
        notes: apptNotes,
      }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['p6-appts', clubId] });
      toast({ title: 'Consultation / analysis booked', variant: 'success' });
      setApptNotes('');
    },
  });

  const updateApptMutation = useMutation({
    mutationFn: ({ id, status }: { id: string; status: 'cancelled' | 'completed' | 'rescheduled' }) =>
      p6Service.updateAppointmentStatus(clubId, id, status),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['p6-appts', clubId] });
      toast({ title: 'Appointment updated', variant: 'success' });
    },
  });

  if (!session) return null;

  const reports = [...(reportsQuery.data ?? [])].sort((a, b) => a.measuredAt.localeCompare(b.measuredAt));
  const initialReport = reports[0];
  const day4Report = reports.find((r) => r.reportType === 'day4');
  const latestReport = reports[reports.length - 1];

  const handlePrintPdf = async () => {
    if (!customer || !latestReport) return;
    const clubName = session.memberships.find((m) => m.clubId === clubId)?.clubName ?? 'SVH Nutrition Centre';
    const ref = await p6Service.logReportExport({
      clubId,
      customerId: customer.id,
      reportId: latestReport.id,
      userId: session.user.id,
      language: pdfLang,
      format: 'pdf',
    });
    const html = buildBrandedPassportHtml({
      clubName,
      customerName: customer.fullName.split(' (')[0] ?? customer.fullName,
      customerCode: customer.customerCode,
      report: latestReport,
      baselineReport: initialReport,
      verificationCode: ref.verificationCode,
      language: pdfLang,
    });
    const win = window.open('', '_blank', 'width=900,height=700');
    if (win) {
      win.document.write(html);
      win.document.close();
    } else {
      toast({ title: 'Reference generated', description: ref.verificationCode, variant: 'info' });
    }
  };

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !customer) return;
    try {
      const compressed = await compressImageToWebP(file, 900, 0.78);
      await p6Service.addTransformationPhoto({
        clubId,
        customerId: customer.id,
        ownerUserId: session.user.id,
        label: photoLabel,
        previewDataUrl: compressed.dataUrl,
        caption: photoCaption,
        visibility: shareWithCoach ? 'coach_consented' : 'private',
      });
      void queryClient.invalidateQueries({ queryKey: ['p6-photos', clubId, customer.id] });
      toast({ title: 'Transformation photo saved securely (WebP)', variant: 'success' });
      setPhotoCaption('');
    } catch (err) {
      toast({ title: 'Upload blocked', description: err instanceof Error ? err.message : 'Error', variant: 'error' });
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-ink">Digital Wellness Passport</h1>
          <p className="text-sm text-ink-muted">
            Day 1 vs Day 4 trial comparison, branded Telugu/English PDF reports, CSV import, private gallery &amp; appointments.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Report PDF language"
            value={pdfLang}
            onChange={(e) => setPdfLang(e.target.value as AppLanguage)}
            className="h-9 rounded-md border border-line bg-surface px-2.5 text-xs"
          >
            <option value="en">English PDF</option>
            <option value="te">తెలుగు PDF</option>
            <option value="hi">हिन्दी PDF</option>
          </select>
          <Button size="sm" onClick={() => void handlePrintPdf()} disabled={!latestReport}>
            <Printer className="h-4 w-4" />
            Export Branded PDF
          </Button>
        </div>
      </div>

      <Tabs.Root defaultValue="timeline" className="space-y-4">
        <Tabs.List className="flex flex-wrap gap-1.5 border-b border-line pb-2">
          {[
            { value: 'timeline', label: 'Trial Compare & Timeline' },
            { value: 'gallery', label: 'Private Photo Gallery' },
            { value: 'appointments', label: 'Appointments' },
            ...(isAdmin ? [{ value: 'import', label: 'CSV Import & Metrics' }] : []),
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

        <Tabs.Content value="timeline" className="grid gap-6 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Repeat className="h-4 w-4 text-brand-primary" />
                Day 1 vs Day 4 Trial Comparison
              </CardTitle>
              <CardDescription>Deterministic trial snapshot for informed monthly conversion.</CardDescription>
            </CardHeader>
            <CardContent className="text-xs">
              {initialReport && day4Report ? (
                <div className="space-y-2">
                  {(
                    [
                      ['Weight', 'kg', initialReport.measurements.weightKg, day4Report.measurements.weightKg],
                      ['BMI', '', initialReport.measurements.bmi, day4Report.measurements.bmi],
                      ['Body Fat', '%', initialReport.measurements.bodyFatPct, day4Report.measurements.bodyFatPct],
                      ['Visceral Fat', '', initialReport.measurements.visceralFat, day4Report.measurements.visceralFat],
                    ] as Array<[string, string, number, number]>
                  ).map(([label, unit, d1, d4]) => {
                    const diff = Number((d4 - d1).toFixed(2));
                    return (
                      <div key={label} className="flex items-center justify-between rounded-lg bg-canvas px-3 py-2">
                        <span className="font-medium text-ink">{label}</span>
                        <span className="tabular-nums text-ink-muted">
                          Day 1: {d1} {unit} → Day 4: <strong>{d4} {unit}</strong>{' '}
                          <Badge variant={diff <= 0 ? 'success' : 'warning'}>
                            {diff > 0 ? `+${diff}` : diff} {unit}
                          </Badge>
                        </span>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <EmptyState title="Trial Day-4 report pending" description="Record both Initial and Day-4 reports to view comparison." />
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <History className="h-4 w-4 text-brand-primary" />
                Personal Wellness Timeline
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2.5 text-xs">
              {reports.map((r) => (
                <div key={r.id} className="flex items-center justify-between rounded-lg border-l-4 border-l-brand-secondary bg-canvas px-3 py-2">
                  <div>
                    <p className="font-semibold capitalize text-ink">{r.reportType} Body Analysis</p>
                    <p className="text-ink-muted">{formatShortDate(r.measuredAt)} • {r.deviceModel}</p>
                  </div>
                  <span className="tabular-nums font-bold text-ink">{r.measurements.weightKg} kg</span>
                </div>
              ))}
            </CardContent>
          </Card>
        </Tabs.Content>

        <Tabs.Content value="gallery" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-brand-primary" />
                Private Transformation Photo Vault
              </CardTitle>
              <CardDescription>Photos remain strictly private unless you explicitly share them with coach consent.</CardDescription>
            </CardHeader>
            <CardContent className="grid gap-4 md:grid-cols-2">
              <div className="space-y-2.5 text-xs">
                <select value={photoLabel} onChange={(e) => setPhotoLabel(e.target.value as typeof photoLabel)} className="h-9 w-full rounded-md border border-line bg-surface px-2">
                  <option value="baseline">Baseline</option>
                  <option value="progress">Progress</option>
                  <option value="milestone">Milestone</option>
                </select>
                <Input placeholder="Caption (optional)" value={photoCaption} onChange={(e) => setPhotoCaption(e.target.value)} />
                <label className="flex items-center gap-2">
                  <input type="checkbox" checked={shareWithCoach} onChange={(e) => setShareWithCoach(e.target.checked)} />
                  Share with assigned coach (requires Before/After consent)
                </label>
                <Label htmlFor="tp-file" className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-line bg-canvas px-3 py-2 font-medium hover:bg-brand-tint/40">
                  <ImagePlus className="h-4 w-4 text-brand-primary" /> Upload Compressed WebP Photo
                </Label>
                <Input id="tp-file" type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={(e) => void handlePhotoUpload(e)} />
              </div>
              <div className="grid grid-cols-2 gap-2">
                {(photosQuery.data ?? []).length === 0 ? (
                  <p className="col-span-2 text-xs text-ink-muted">No private photos uploaded yet.</p>
                ) : (
                  (photosQuery.data ?? []).map((p) => (
                    <div key={p.id} className="overflow-hidden rounded-lg border border-line bg-canvas p-2 text-xs">
                      {p.previewDataUrl ? <img src={p.previewDataUrl} alt={p.caption || p.label} className="h-28 w-full rounded object-cover" /> : null}
                      <p className="mt-1 font-semibold capitalize">{p.label}</p>
                      <p className="text-[11px] text-ink-muted">{p.visibility}</p>
                    </div>
                  ))
                )}
              </div>
            </CardContent>
          </Card>
        </Tabs.Content>

        <Tabs.Content value="appointments" className="grid gap-6 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Calendar className="h-4 w-4 text-brand-primary" />
                Book Coach Consultation / Analysis
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-xs">
              <select value={apptType} onChange={(e) => setApptType(e.target.value as typeof apptType)} className="h-9 w-full rounded-md border border-line bg-surface px-2">
                <option value="body_analysis">Body Analysis Check-Up</option>
                <option value="consultation">Coach Consultation</option>
                <option value="trial_day4">Day-4 Trial Review</option>
                <option value="renewal_review">Renewal Review</option>
              </select>
              <Input type="datetime-local" value={apptDate} onChange={(e) => setApptDate(e.target.value)} />
              <Textarea placeholder="Focus topics or questions..." value={apptNotes} onChange={(e) => setApptNotes(e.target.value)} />
              <Button size="sm" onClick={() => bookApptMutation.mutate()} disabled={!customer || bookApptMutation.isPending}>
                Book Appointment
              </Button>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Scheduled Appointments</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-xs">
              {(apptsQuery.data ?? []).map((a) => (
                <div key={a.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-canvas p-3">
                  <div>
                    <p className="font-semibold capitalize text-ink">{a.appointmentType.replace('_', ' ')}</p>
                    <p className="text-ink-muted">{formatShortDate(a.scheduledFor)} • {a.customerName.split(' (')[0]}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant={a.status === 'cancelled' ? 'error' : a.status === 'completed' ? 'success' : 'info'}>{a.status}</Badge>
                    {a.status === 'scheduled' ? (
                      <Button size="sm" variant="ghost" onClick={() => updateApptMutation.mutate({ id: a.id, status: 'cancelled' })}>
                        Cancel
                      </Button>
                    ) : null}
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        </Tabs.Content>

        {isAdmin ? (
          <Tabs.Content value="import" className="grid gap-6 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <FileSpreadsheet className="h-4 w-4 text-brand-primary" />
                  Bulk CSV / Excel-CSV Measurement Import
                </CardTitle>
                <CardDescription>Export Excel sheets to CSV and validate every row before committing.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-3 text-xs">
                <Textarea value={csvText} onChange={(e) => setCsvText(e.target.value)} className="font-mono text-[11px]" />
                <Button size="sm" onClick={() => setCsvRows(parseMeasurementsCsv(csvText))}>
                  Validate Import Rows
                </Button>
                {csvRows.length > 0 ? (
                  <div className="space-y-1.5 pt-2">
                    {csvRows.map((r) => (
                      <div key={r.rowNumber} className="flex items-center justify-between rounded bg-canvas px-3 py-1.5">
                        <span>Row {r.rowNumber}: {r.customerCode} — {r.weightKg} kg</span>
                        <Badge variant={r.valid ? 'success' : 'error'}>{r.valid ? 'Valid' : r.error}</Badge>
                      </div>
                    ))}
                  </div>
                ) : null}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Configurable Measurement Parameters</CardTitle>
              </CardHeader>
              <CardContent className="space-y-1.5 text-xs">
                {(defsQuery.data ?? []).map((d) => (
                  <div key={d.id} className="flex justify-between rounded bg-canvas px-3 py-2">
                    <span className="font-medium text-ink">{d.label} ({d.unit || 'index'})</span>
                    <span className="text-ink-muted">Range: {d.minValue}–{d.maxValue}</span>
                  </div>
                ))}
              </CardContent>
            </Card>
          </Tabs.Content>
        ) : null}
      </Tabs.Root>
    </div>
  );
}
