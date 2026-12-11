import * as React from 'react';
import { Link } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  Activity,
  CalendarCheck2,
  Download,
  FileSpreadsheet,
  QrCode,
  Scale,
} from 'lucide-react';
import { useAuth } from '@/providers/AuthProvider';
import { p1Service } from '@/services/p1/p1Service';
import { interpretMetricDelta } from '@/services/p1/p1Math';
import { formatShortDate } from '@/lib/utils';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { EmptyState, ErrorState, Skeleton } from '@/components/ui/States';
import { useToast } from '@/components/shared/ToastProvider';
import { PromotionalCarousel } from '@/features/offers/PromotionalCarousel';
import type { BodyMeasurements, BodyReport } from '@/types/p1';

const METRIC_OPTIONS: Array<{
  key: keyof BodyMeasurements;
  label: string;
  unit: string;
}> = [
  { key: 'weightKg', label: 'Weight', unit: 'kg' },
  { key: 'bmi', label: 'BMI', unit: '' },
  { key: 'bodyFatPct', label: 'Body Fat', unit: '%' },
  { key: 'visceralFat', label: 'Visceral Fat', unit: '' },
  { key: 'subcutaneousFatPct', label: 'Subcutaneous Fat', unit: '%' },
  { key: 'bmrKcal', label: 'BMR', unit: 'kcal' },
  { key: 'metabolicAge', label: 'Metabolic Age', unit: 'yrs' },
  { key: 'skeletalMusclePct', label: 'Skeletal Muscle', unit: '%' },
];

export function CustomerDashboard({
  carouselSlot,
}: {
  carouselSlot?: React.ReactNode;
}) {
  const { session } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [selectedMetric, setSelectedMetric] = React.useState<keyof BodyMeasurements>('weightKg');
  const [rangeFilter, setRangeFilter] = React.useState<'all' | 'trial' | 'weekly' | 'monthly'>('all');
  const [baselineMode, setBaselineMode] = React.useState<'initial' | 'previous'>('initial');
  const [compareIds, setCompareIds] = React.useState<[string, string] | null>(null);
  const [inspectReport, setInspectReport] = React.useState<BodyReport | null>(null);

  const clubId = session?.activeClubId ?? '';

  const customersQuery = useQuery({
    queryKey: ['p1-my-customer', clubId, session?.user.id, session?.activeRole],
    queryFn: () => p1Service.listCustomers(clubId, session!.user.id, session!.activeRole),
    enabled: Boolean(session && clubId),
  });

  const myCustomer = customersQuery.data?.find((c) => c.userId === session?.user.id) ?? customersQuery.data?.[0];

  const membershipsQuery = useQuery({
    queryKey: ['p1-my-memberships', clubId, myCustomer?.id],
    queryFn: () => p1Service.listMemberships(clubId, session!.user.id, session!.activeRole, myCustomer?.id),
    enabled: Boolean(session && clubId && myCustomer?.id),
  });

  const attendanceQuery = useQuery({
    queryKey: ['p1-my-attendance', clubId, myCustomer?.id],
    queryFn: () => p1Service.listAttendance(clubId, session!.user.id, session!.activeRole, myCustomer?.id),
    enabled: Boolean(session && clubId && myCustomer?.id),
  });

  const reportsQuery = useQuery({
    queryKey: ['p1-my-reports', clubId, myCustomer?.id],
    queryFn: () => p1Service.listBodyReports(clubId, session!.user.id, session!.activeRole, myCustomer?.id),
    enabled: Boolean(session && clubId && myCustomer?.id),
  });

  const qrCheckInMutation = useMutation({
    mutationFn: () =>
      p1Service.recordAttendance(clubId, session!.user.id, session!.activeRole, myCustomer!.id, 'qr', 1, 1),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['p1-my-attendance'] });
      void queryClient.invalidateQueries({ queryKey: ['p1-my-memberships'] });
      toast({
        title: 'Check-in recorded',
        description: '1 Formula 1 and 1 Afresh serving deducted atomically.',
        variant: 'success',
      });
    },
    onError: (err) => {
      toast({
        title: 'Check-in prevented',
        description: err instanceof Error ? err.message : 'Unable to check in',
        variant: 'error',
      });
    },
  });

  if (!session) return null;

  const activeMembership = membershipsQuery.data?.find((m) => m.status === 'active') ?? membershipsQuery.data?.[0];

  const chronologicalReports = [...(reportsQuery.data ?? [])].sort((a, b) =>
    a.measuredAt.localeCompare(b.measuredAt),
  );

  const filteredReports = chronologicalReports.filter((r) => {
    if (rangeFilter === 'all') return true;
    if (rangeFilter === 'trial') return r.reportType === 'initial' || r.reportType === 'day4';
    if (rangeFilter === 'weekly') return r.reportType === 'weekly' || r.reportType === 'day4';
    return r.reportType === 'monthly' || r.reportType === 'initial';
  });

  const chartSource = filteredReports.length > 0 ? filteredReports : chronologicalReports;
  const currentReport = chartSource[chartSource.length - 1];
  const baselineReport =
    baselineMode === 'initial'
      ? chartSource[0]
      : chartSource.length >= 2
        ? chartSource[chartSource.length - 2]
        : chartSource[0];

  const chartData = chartSource.map((r) => ({
    date: formatShortDate(r.measuredAt),
    value: r.measurements[selectedMetric],
  }));

  const activeMetricMeta = METRIC_OPTIONS.find((m) => m.key === selectedMetric)!;

  const handleExportReport = (report: BodyReport) => {
    const blob = new Blob([JSON.stringify(report, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `body-report-${report.measuredAt.slice(0, 10)}.json`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const comparedPair =
    compareIds && reportsQuery.data
      ? [
          reportsQuery.data.find((r) => r.id === compareIds[0]),
          reportsQuery.data.find((r) => r.id === compareIds[1]),
        ]
      : null;

  const f1Pct = activeMembership && activeMembership.f1Total > 0
    ? Math.round((activeMembership.f1Remaining / activeMembership.f1Total) * 100)
    : 0;
  const afreshPct = activeMembership && activeMembership.afreshTotal > 0
    ? Math.round((activeMembership.afreshRemaining / activeMembership.afreshTotal) * 100)
    : 0;

  return (
    <div className="space-y-8">
      {/* Greeting Banner */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-line bg-surface p-5 shadow-card">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-ink">
            Welcome, {session.user.fullName}
          </h1>
          <p className="mt-0.5 text-sm text-ink-muted">
            Goal:{' '}
            <span className="font-medium capitalize text-brand-primary">
              {(myCustomer?.wellnessGoal ?? 'general_wellness').replace('_', ' ')}
            </span>{' '}
            • Next body check-up:{' '}
            <span className="font-medium text-ink">
              {myCustomer?.nextCheckupDate ? formatShortDate(myCustomer.nextCheckupDate) : 'Schedule with coach'}
            </span>
          </p>
        </div>
        {myCustomer && activeMembership ? (
          <Button
            size="lg"
            onClick={() => qrCheckInMutation.mutate()}
            disabled={qrCheckInMutation.isPending}
          >
            <QrCode className="h-4 w-4" />
            {qrCheckInMutation.isPending ? 'Recording...' : 'Today QR Check-In'}
          </Button>
        ) : null}
      </div>

      {/* Promotional Carousel (Offers & Challenges) */}
      {carouselSlot ?? <PromotionalCarousel />}

      {/* STRICT SECTION 1: PROGRESS TRACKING */}
      <section id="progress" aria-labelledby="progress-heading" className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-tint text-brand-primary">
              <Activity className="h-4 w-4" />
            </span>
            <h2 id="progress-heading" className="text-lg font-semibold text-ink">
              1. Progress Tracking
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label="Filter progress timeframe"
              value={rangeFilter}
              onChange={(e) => setRangeFilter(e.target.value as typeof rangeFilter)}
              className="h-9 rounded-lg border border-line bg-surface px-3 text-xs font-medium text-ink"
            >
              <option value="all">All Readings</option>
              <option value="trial">Trial (Day 1 vs Day 4)</option>
              <option value="weekly">Weekly</option>
              <option value="monthly">Monthly</option>
            </select>
            <select
              aria-label="Comparison baseline"
              value={baselineMode}
              onChange={(e) => setBaselineMode(e.target.value as typeof baselineMode)}
              className="h-9 rounded-lg border border-line bg-surface px-3 text-xs font-medium text-ink"
            >
              <option value="initial">Compare vs Initial</option>
              <option value="previous">Compare vs Previous</option>
            </select>
          </div>
        </div>

        {reportsQuery.isLoading ? (
          <Skeleton className="h-64 w-full" />
        ) : reportsQuery.isError ? (
          <ErrorState description="Unable to load body composition progress." onRetry={() => void reportsQuery.refetch()} />
        ) : !currentReport ? (
          <EmptyState
            title="No body composition readings yet"
            description="Complete your initial club body check-up to unlock interactive progress charts."
          />
        ) : (
          <>
            <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
              {METRIC_OPTIONS.map((metric) => {
                const currVal = currentReport.measurements[metric.key];
                const baseVal = baselineReport ? baselineReport.measurements[metric.key] : currVal;
                const delta = Number((currVal - baseVal).toFixed(2));
                const interpretation = interpretMetricDelta(
                  metric.key,
                  delta,
                  myCustomer?.wellnessGoal ?? 'general_wellness',
                );
                const isSelected = selectedMetric === metric.key;

                return (
                  <button
                    key={metric.key}
                    type="button"
                    onClick={() => setSelectedMetric(metric.key)}
                    className={`rounded-xl border p-4 text-left transition-all duration-150 ${
                      isSelected
                        ? 'border-brand-primary bg-brand-tint/45 ring-2 ring-brand-secondary/30 shadow-card'
                        : 'border-line bg-surface hover:border-brand-secondary/40 hover:shadow-card'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-medium text-ink-muted">{metric.label}</span>
                      <Badge
                        variant={
                          interpretation.tone === 'positive'
                            ? 'success'
                            : interpretation.tone === 'attention'
                              ? 'warning'
                              : 'outline'
                        }
                        className="tabular-nums"
                      >
                        {delta > 0 ? `+${delta}` : delta} {metric.unit}
                      </Badge>
                    </div>
                    <p className="tabular-nums mt-2 text-2xl font-semibold tracking-tight text-ink">
                      {currVal}{' '}
                      <span className="text-xs font-normal text-ink-muted">{metric.unit}</span>
                    </p>
                    <p className="mt-1 text-[11px] leading-snug text-ink-muted">{interpretation.note}</p>
                  </button>
                );
              })}
            </div>

            <Card>
              <CardHeader>
                <CardTitle className="flex flex-wrap items-center justify-between gap-2 text-sm">
                  <span>
                    {activeMetricMeta.label} Trend {activeMetricMeta.unit ? `(${activeMetricMeta.unit})` : ''}
                  </span>
                  <span className="text-xs font-normal text-ink-muted">
                    Readings vary with hydration &amp; device conditions
                  </span>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={chartData} margin={{ top: 8, right: 16, left: 0, bottom: 0 }}>
                      <defs>
                        <linearGradient id="emeraldTrend" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#29966C" stopOpacity={0.25} />
                          <stop offset="95%" stopColor="#29966C" stopOpacity={0.01} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="#E1E8E4" />
                      <XAxis dataKey="date" tick={{ fontSize: 12, fill: '#52665D' }} />
                      <YAxis tick={{ fontSize: 12, fill: '#52665D' }} domain={['auto', 'auto']} />
                      <Tooltip />
                      <Area
                        type="monotone"
                        dataKey="value"
                        name={activeMetricMeta.label}
                        stroke="#153F32"
                        strokeWidth={2.5}
                        fill="url(#emeraldTrend)"
                        dot={{ r: 4, fill: '#29966C', stroke: '#FFFFFF', strokeWidth: 2 }}
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>
          </>
        )}
      </section>

      {/* STRICT SECTION 2: ATTENDANCE TRACKING */}
      <section id="attendance" aria-labelledby="attendance-heading" className="space-y-4">
        <div className="flex items-center gap-2.5">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-tint text-brand-primary">
            <CalendarCheck2 className="h-4 w-4" />
          </span>
          <h2 id="attendance-heading" className="text-lg font-semibold text-ink">
            2. Attendance &amp; Serving Balance
          </h2>
        </div>

        <div className="grid gap-5 lg:grid-cols-3">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle>Active Membership</CardTitle>
                {activeMembership ? (
                  <Badge variant={activeMembership.paymentStatus === 'paid' ? 'success' : 'warning'}>
                    {activeMembership.paymentStatus}
                  </Badge>
                ) : null}
              </div>
              <CardDescription>
                {activeMembership ? activeMembership.planName : 'No active membership'}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4 text-sm">
              {activeMembership ? (
                <>
                  <div className="flex justify-between rounded-lg bg-canvas px-3 py-2 text-xs">
                    <span className="text-ink-muted">Calendar Validity</span>
                    <span className="font-semibold text-ink">
                      {formatShortDate(activeMembership.startsOn)} – {formatShortDate(activeMembership.endsOn)}
                    </span>
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex justify-between text-xs">
                      <span className="font-medium text-ink">Formula 1 Servings</span>
                      <span className="tabular-nums font-semibold text-brand-primary">
                        {activeMembership.f1Remaining} / {activeMembership.f1Total} left
                      </span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-line">
                      <div
                        className="h-full rounded-full bg-brand-primary transition-all"
                        style={{ width: `${f1Pct}%` }}
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex justify-between text-xs">
                      <span className="font-medium text-ink">Afresh Servings</span>
                      <span className="tabular-nums font-semibold text-brand-secondary">
                        {activeMembership.afreshRemaining} / {activeMembership.afreshTotal} left
                      </span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-line">
                      <div
                        className="h-full rounded-full bg-brand-secondary transition-all"
                        style={{ width: `${afreshPct}%` }}
                      />
                    </div>
                  </div>
                </>
              ) : (
                <p className="text-xs text-ink-muted">Ask your club administrator to activate a trial or monthly plan.</p>
              )}
            </CardContent>
          </Card>

          <Card className="lg:col-span-2">
            <CardHeader>
              <CardTitle>Recent Check-In History</CardTitle>
              <CardDescription>Each valid visit atomically updates your serving balance.</CardDescription>
            </CardHeader>
            <CardContent>
              {attendanceQuery.isLoading ? (
                <Skeleton className="h-28 w-full" />
              ) : attendanceQuery.data && attendanceQuery.data.length > 0 ? (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-line text-ink-muted">
                        <th className="py-2 pr-3 font-medium">Date</th>
                        <th className="py-2 pr-3 font-medium">Method</th>
                        <th className="py-2 pr-3 font-medium">Servings Used</th>
                        <th className="py-2 font-medium">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-line">
                      {attendanceQuery.data.map((att) => (
                        <tr key={att.id} className="hover:bg-canvas/60">
                          <td className="py-2.5 pr-3 font-medium text-ink">{formatShortDate(att.checkInDate)}</td>
                          <td className="py-2.5 pr-3 uppercase text-ink-muted">{att.method}</td>
                          <td className="py-2.5 pr-3 text-ink-muted">
                            {att.f1Deducted} F1, {att.afreshDeducted} Afresh
                          </td>
                          <td className="py-2.5">
                            <Badge variant="success">{att.status}</Badge>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <EmptyState title="No attendance logged yet" description="Use the QR Check-In button when visiting the club." />
              )}
            </CardContent>
          </Card>
        </div>
      </section>

      {/* STRICT SECTION 3: BODY ANALYSIS REPORT HISTORY */}
      <section id="reports" aria-labelledby="reports-heading" className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-tint text-brand-primary">
              <FileSpreadsheet className="h-4 w-4" />
            </span>
            <h2 id="reports-heading" className="text-lg font-semibold text-ink">
              3. Body Analysis Report History
            </h2>
          </div>
          {(reportsQuery.data?.length ?? 0) >= 2 ? (
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                const list = reportsQuery.data!;
                setCompareIds([list[list.length - 1]!.id, list[0]!.id]);
              }}
            >
              <Scale className="h-4 w-4" />
              Compare Initial vs Latest
            </Button>
          ) : null}
        </div>

        {reportsQuery.data && reportsQuery.data.length > 0 ? (
          <Card>
            <CardContent className="pt-5">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-line text-ink-muted">
                      <th className="py-2 pr-3 font-medium">Date</th>
                      <th className="py-2 pr-3 font-medium">Type</th>
                      <th className="py-2 pr-3 font-medium">Weight</th>
                      <th className="py-2 pr-3 font-medium">BMI</th>
                      <th className="py-2 pr-3 font-medium">Body Fat</th>
                      <th className="py-2 font-medium">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    {reportsQuery.data.map((rep) => (
                      <tr key={rep.id} className="hover:bg-canvas/60">
                        <td className="py-2.5 pr-3 font-medium text-ink">{formatShortDate(rep.measuredAt)}</td>
                        <td className="py-2.5 pr-3 capitalize">
                          <Badge variant="outline">{rep.reportType}</Badge>
                        </td>
                        <td className="tabular-nums py-2.5 pr-3 font-medium text-ink">
                          {rep.measurements.weightKg} kg
                        </td>
                        <td className="tabular-nums py-2.5 pr-3 text-ink">{rep.measurements.bmi}</td>
                        <td className="tabular-nums py-2.5 pr-3 text-ink">{rep.measurements.bodyFatPct}%</td>
                        <td className="flex flex-wrap gap-2 py-2.5">
                          <Button size="sm" variant="outline" onClick={() => setInspectReport(rep)}>
                            Details
                          </Button>
                          <Button size="sm" variant="secondary" asChild>
                            <Link to={`/app/ai-wellness?reportId=${rep.id}`}>AI Explanation</Link>
                          </Button>
                          <Button size="sm" variant="ghost" onClick={() => handleExportReport(rep)}>
                            <Download className="h-3.5 w-3.5" />
                          </Button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        ) : null}
      </section>

      {/* Inspect Report Modal */}
      {inspectReport ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/50 p-4 backdrop-blur-[2px]">
          <Card className="w-full max-w-lg shadow-elevated">
            <CardHeader>
              <CardTitle>Body Report ({formatShortDate(inspectReport.measuredAt)})</CardTitle>
              <CardDescription>
                Device: {inspectReport.deviceModel} • Recorded by {inspectReport.recordedBy}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3 text-sm">
              <div className="grid grid-cols-2 gap-2.5">
                {METRIC_OPTIONS.map((m) => (
                  <div key={m.key} className="rounded-lg bg-canvas px-3 py-2">
                    <p className="text-xs text-ink-muted">{m.label}</p>
                    <p className="tabular-nums font-semibold text-ink">
                      {inspectReport.measurements[m.key]} {m.unit}
                    </p>
                  </div>
                ))}
              </div>
              <div className="flex justify-end pt-2">
                <Button variant="outline" onClick={() => setInspectReport(null)}>
                  Close
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      ) : null}

      {/* Comparison Modal */}
      {comparedPair && comparedPair[0] && comparedPair[1] ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/50 p-4 backdrop-blur-[2px]">
          <Card className="w-full max-w-xl shadow-elevated">
            <CardHeader>
              <CardTitle>Report Comparison</CardTitle>
              <CardDescription>
                {formatShortDate(comparedPair[0].measuredAt)} vs {formatShortDate(comparedPair[1].measuredAt)}
              </CardDescription>
            </CardHeader>
            <CardContent>
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-line text-ink-muted">
                    <th className="py-2">Metric</th>
                    <th className="py-2">Baseline</th>
                    <th className="py-2">Latest</th>
                    <th className="py-2">Change</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {METRIC_OPTIONS.map((m) => {
                    const base = comparedPair[0]!.measurements[m.key];
                    const curr = comparedPair[1]!.measurements[m.key];
                    const diff = Number((curr - base).toFixed(2));
                    return (
                      <tr key={m.key}>
                        <td className="py-2 font-medium text-ink">{m.label}</td>
                        <td className="tabular-nums py-2 text-ink-muted">
                          {base} {m.unit}
                        </td>
                        <td className="tabular-nums py-2 text-ink">
                          {curr} {m.unit}
                        </td>
                        <td className="tabular-nums py-2 font-semibold text-brand-primary">
                          {diff > 0 ? `+${diff}` : diff} {m.unit}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
              <div className="mt-4 flex justify-end">
                <Button variant="outline" onClick={() => setCompareIds(null)}>
                  Close
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      ) : null}
    </div>
  );
}
