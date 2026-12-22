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
  ArrowRight,
  Calendar,
  CalendarCheck2,
  Coffee,
  Download,
  FileText,
  Flame,
  HeartPulse,
  QrCode,
  Scale,
  TrendingDown,
  TrendingUp,
  Trophy,
  X,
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
import { QrCodeCard } from '@/components/shared/QrCodeCard';
import type { BodyMeasurements, BodyReport } from '@/types/p1';

interface MetricMeta {
  key: keyof BodyMeasurements;
  label: string;
  unit: string;
  tileBg: string;
  tileBorder: string;
  iconBg: string;
  icon: React.ComponentType<{ className?: string }>;
}

const METRIC_OPTIONS: MetricMeta[] = [
  {
    key: 'weightKg',
    label: 'Weight',
    unit: 'kg',
    tileBg: 'bg-[#EEF9F3]',
    tileBorder: 'border-[#D4EDE0]',
    iconBg: 'bg-[#D7F2E2] text-[#157F49]',
    icon: Scale,
  },
  {
    key: 'bmi',
    label: 'BMI',
    unit: '',
    tileBg: 'bg-[#F4F1FE]',
    tileBorder: 'border-[#E3DBFA]',
    iconBg: 'bg-[#E6DCFB] text-[#6D28D9]',
    icon: Activity,
  },
  {
    key: 'bodyFatPct',
    label: 'Body Fat',
    unit: '%',
    tileBg: 'bg-[#FFF4EB]',
    tileBorder: 'border-[#FDE1CA]',
    iconBg: 'bg-[#FDE6D0] text-[#D95D14]',
    icon: Flame,
  },
  {
    key: 'visceralFat',
    label: 'Visceral Fat',
    unit: '',
    tileBg: 'bg-[#EFF6FF]',
    tileBorder: 'border-[#D5E7FE]',
    iconBg: 'bg-[#D9ECFF] text-[#0369A1]',
    icon: HeartPulse,
  },
  {
    key: 'subcutaneousFatPct',
    label: 'Subcutaneous Fat',
    unit: '%',
    tileBg: 'bg-[#FFF5F5]',
    tileBorder: 'border-[#FBDADA]',
    iconBg: 'bg-[#FCE0E0] text-[#BE123C]',
    icon: Flame,
  },
  {
    key: 'bmrKcal',
    label: 'BMR',
    unit: 'kcal',
    tileBg: 'bg-[#FEFCE8]',
    tileBorder: 'border-[#FDEEA3]',
    iconBg: 'bg-[#FEF0B2] text-[#A16207]',
    icon: Activity,
  },
  {
    key: 'metabolicAge',
    label: 'Metabolic Age',
    unit: 'yrs',
    tileBg: 'bg-[#F0FDF9]',
    tileBorder: 'border-[#CCF3E7]',
    iconBg: 'bg-[#D2F5EA] text-[#0F766E]',
    icon: Calendar,
  },
  {
    key: 'skeletalMusclePct',
    label: 'Skeletal Muscle',
    unit: '%',
    tileBg: 'bg-[#F3F4F6]',
    tileBorder: 'border-[#E2E6EC]',
    iconBg: 'bg-[#E5E7EB] text-[#374151]',
    icon: Trophy,
  },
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
  const [showAllMetrics, setShowAllMetrics] = React.useState(false);
  const [rangeFilter, setRangeFilter] = React.useState<'all' | 'trial' | 'weekly' | 'monthly'>('all');
  const [baselineMode, setBaselineMode] = React.useState<'initial' | 'previous'>('initial');
  const [compareIds, setCompareIds] = React.useState<[string, string] | null>(null);
  const [inspectReport, setInspectReport] = React.useState<BodyReport | null>(null);
  const [showAttendanceHistory, setShowAttendanceHistory] = React.useState(false);
  const [showAllReports, setShowAllReports] = React.useState(false);
  const [showQrPass, setShowQrPass] = React.useState(false);
  const [calendarMonth, setCalendarMonth] = React.useState(() => {
    const now = new Date();
    return { year: now.getFullYear(), month: now.getMonth() };
  });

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
  const currentMetricVal = currentReport ? currentReport.measurements[selectedMetric] : 0;
  const baseMetricVal = baselineReport ? baselineReport.measurements[selectedMetric] : currentMetricVal;
  const activeMetricDelta = Number((currentMetricVal - baseMetricVal).toFixed(2));
  const activeMetricPct =
    baseMetricVal !== 0 ? Number((((currentMetricVal - baseMetricVal) / baseMetricVal) * 100).toFixed(2)) : 0;

  const visibleMetricCards = showAllMetrics ? METRIC_OPTIONS : METRIC_OPTIONS.slice(0, 4);

  const totalServings = activeMembership ? activeMembership.f1Total : 30;
  const remainingServings = activeMembership ? activeMembership.f1Remaining : 0;
  const consumedServings = Math.max(0, totalServings - remainingServings);
  const progressRatio = totalServings > 0 ? Math.min(1, consumedServings / totalServings) : 0;
  const ringRadius = 40;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringOffset = ringCircumference * (1 - progressRatio);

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

  const latestReport = reportsQuery.data?.[0];

  return (
    <div className="space-y-6">
      {/* Greeting Row */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-ink sm:text-[1.65rem]">
            Welcome, {session.user.fullName}
          </h1>
          <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-medium text-ink-muted">
            <span className="inline-flex items-center gap-1.5">
              <Calendar className="h-3.5 w-3.5 text-brand-secondary" />
              Goal:{' '}
              <strong className="capitalize text-ink">
                {(myCustomer?.wellnessGoal ?? 'general_wellness').replace('_', ' ')}
              </strong>
            </span>
            <span>•</span>
            <span>
              Next body check-up:{' '}
              <strong className="text-ink">
                {myCustomer?.nextCheckupDate ? formatShortDate(myCustomer.nextCheckupDate) : 'Schedule with coach'}
              </strong>
            </span>
          </p>
        </div>
        {myCustomer && activeMembership ? (
          <div className="flex flex-wrap gap-2">
            <Button size="lg" variant="outline" className="rounded-xl" asChild>
              <Link to="/app/smartserve?tab=wallet">
                <QrCode className="h-4 w-4" />
                Wallet &amp; Order Token
              </Link>
            </Button>
            <Button
              size="lg"
              variant="outline"
              className="rounded-xl"
              onClick={() => setShowQrPass(true)}
            >
              <QrCode className="h-4 w-4" />
              My QR Pass
            </Button>
            <Button
              size="lg"
              className="rounded-xl bg-[#153F32] px-5 shadow-card hover:bg-[#0E2D23]"
              onClick={() => qrCheckInMutation.mutate()}
              disabled={qrCheckInMutation.isPending}
            >
              <QrCode className="h-4 w-4" />
              {qrCheckInMutation.isPending ? 'Recording...' : 'Today QR Check-In'}
            </Button>
          </div>
        ) : null}
      </div>

      {/* Promotional Carousel (Offers & Challenges) */}
      {carouselSlot ?? <PromotionalCarousel />}

      {/* STRICT 3 PRIMARY SECTIONS IN CLEAN ASYMMETRIC GRID */}
      <div className="grid items-start gap-6 lg:grid-cols-12">
        {/* SECTION 1: PROGRESS TRACKING (8 Columns) */}
        <section
          id="progress"
          aria-labelledby="progress-heading"
          className="min-w-0 overflow-x-clip rounded-2xl border border-[#DCE7E0] bg-white p-4 shadow-card sm:p-5 lg:col-span-8"
        >
          <div className="flex flex-wrap items-center justify-between gap-3 pb-4">
            <div className="flex items-center gap-2">
              <TrendingUp className="h-5 w-5 text-brand-secondary" />
              <h2 id="progress-heading" className="text-base font-bold text-ink">
                1. Progress Tracking
              </h2>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setShowAllMetrics((v) => !v)}
                className="rounded-lg border border-line bg-canvas px-2.5 py-1.5 text-xs font-medium text-ink-muted hover:text-ink"
              >
                {showAllMetrics ? 'Top 4 Metrics' : 'All 8 Metrics'}
              </button>
              <select
                aria-label="Filter progress timeframe"
                value={rangeFilter}
                onChange={(e) => setRangeFilter(e.target.value as typeof rangeFilter)}
                className="h-8 rounded-lg border border-line bg-surface px-2.5 text-xs font-medium text-ink"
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
                className="h-8 rounded-lg border border-line bg-surface px-2.5 text-xs font-medium text-ink"
              >
                <option value="initial">Compare vs Initial</option>
                <option value="previous">Compare vs Previous</option>
              </select>
            </div>
          </div>

          {reportsQuery.isLoading ? (
            <Skeleton className="h-64 w-full" />
          ) : reportsQuery.isError ? (
            <ErrorState
              description="Unable to load body composition progress."
              onRetry={() => void reportsQuery.refetch()}
            />
          ) : !currentReport ? (
            <EmptyState
              title="No body composition readings yet"
              description="Complete your initial club body check-up to unlock interactive progress charts."
            />
          ) : (
            <div className="space-y-5">
              {/* Pastel Color-Coded Metric Tiles */}
              <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                {visibleMetricCards.map((metric) => {
                  const Icon = metric.icon;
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
                      className={`rounded-xl border p-3.5 text-left transition-all ${metric.tileBg} ${metric.tileBorder} ${
                        isSelected ? 'ring-2 ring-[#29966C] shadow-sm' : 'hover:shadow-sm'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-1.5">
                        <div className="flex items-center gap-2">
                          <span className={`flex h-8 w-8 items-center justify-center rounded-lg ${metric.iconBg}`}>
                            <Icon className="h-4 w-4" />
                          </span>
                          <div>
                            <p className="text-xs font-medium text-ink-muted">{metric.label}</p>
                            <p className="tabular-nums text-lg font-bold leading-tight text-ink">
                              {currVal}
                              {metric.unit ? (
                                <span className="ml-0.5 text-xs font-normal text-ink-muted">{metric.unit}</span>
                              ) : null}
                            </p>
                          </div>
                        </div>
                        <span
                          className={`tabular-nums rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                            interpretation.tone === 'positive'
                              ? 'bg-[#D6F3E2] text-[#146C43]'
                              : interpretation.tone === 'attention'
                                ? 'bg-[#FEF3C7] text-[#92400E]'
                                : 'bg-white/80 text-ink-muted'
                          }`}
                        >
                          {delta > 0 ? `+${delta}` : delta}
                          {metric.unit}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Trend Chart + Total Change Summary Card */}
              <div className="grid items-stretch gap-4 md:grid-cols-12">
                <div className="md:col-span-8">
                  <div className="mb-2 flex items-center justify-between">
                    <h3 className="text-sm font-semibold text-ink">
                      {activeMetricMeta.label} Progress
                    </h3>
                    <span className="text-[11px] text-ink-muted">
                      Varies with hydration &amp; measurement conditions
                    </span>
                  </div>
                  <div className="h-52 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={chartData} margin={{ top: 10, right: 14, left: -12, bottom: 0 }}>
                        <defs>
                          <linearGradient id="emeraldArea" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#22A05B" stopOpacity={0.28} />
                            <stop offset="95%" stopColor="#22A05B" stopOpacity={0.02} />
                          </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" stroke="#E5EEE9" />
                        <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#52665D' }} />
                        <YAxis tick={{ fontSize: 11, fill: '#52665D' }} domain={['auto', 'auto']} />
                        <Tooltip />
                        <Area
                          type="monotone"
                          dataKey="value"
                          name={activeMetricMeta.label}
                          stroke="#22A05B"
                          strokeWidth={2.5}
                          fill="url(#emeraldArea)"
                          dot={{ r: 4, fill: '#157F49', stroke: '#FFFFFF', strokeWidth: 2 }}
                        />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                {/* Total Change Callout Card */}
                <div className="flex flex-col justify-center rounded-2xl border border-[#D4EDE0] bg-[#EEF9F3] p-5 text-center md:col-span-4">
                  <div className="mx-auto mb-2 flex items-center gap-1.5 text-xs font-semibold text-ink">
                    <Trophy className="h-4 w-4 text-[#D97706]" />
                    Total Change
                  </div>
                  <p className="tabular-nums text-3xl font-bold tracking-tight text-ink">
                    {activeMetricDelta > 0 ? `+${activeMetricDelta}` : activeMetricDelta} {activeMetricMeta.unit}
                  </p>
                  <div className="mt-3 inline-flex items-center justify-center gap-1 self-center rounded-full bg-[#D6F3E2] px-3 py-1 text-xs font-semibold text-[#146C43]">
                    {activeMetricDelta <= 0 ? (
                      <TrendingDown className="h-3.5 w-3.5" />
                    ) : (
                      <TrendingUp className="h-3.5 w-3.5" />
                    )}
                    {Math.abs(activeMetricPct)}% vs {baselineMode}
                  </div>
                </div>
              </div>
            </div>
          )}
        </section>

        {/* RIGHT STACK: SECTION 2 (ATTENDANCE) + SECTION 3 (BODY ANALYSIS REPORTS) */}
        <div className="min-w-0 space-y-6 lg:col-span-4">
          {/* SECTION 2: ATTENDANCE & SERVING BALANCE */}
          <section
            id="attendance"
            aria-labelledby="attendance-heading"
            className="rounded-2xl border border-[#DCE7E0] bg-white p-5 shadow-card"
          >
            <div className="flex items-center justify-between pb-4">
              <div className="flex items-center gap-2">
                <CalendarCheck2 className="h-4 w-4 text-brand-secondary" />
                <h2 id="attendance-heading" className="text-base font-bold text-ink">
                  2. Attendance &amp; Serving Balance
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setShowAttendanceHistory(true)}
                className="inline-flex items-center gap-1 text-xs font-semibold text-brand-secondary hover:underline"
              >
                View History <ArrowRight className="h-3 w-3" />
              </button>
            </div>

            {activeMembership ? (
              <div className="flex items-center gap-4">
                {/* Circular Progress Ring */}
                <div className="relative flex h-24 w-24 shrink-0 items-center justify-center">
                  <svg className="h-24 w-24 -rotate-90" viewBox="0 0 96 96">
                    <circle
                      cx="48"
                      cy="48"
                      r={ringRadius}
                      fill="none"
                      stroke="#E5EFE9"
                      strokeWidth="9"
                    />
                    <circle
                      cx="48"
                      cy="48"
                      r={ringRadius}
                      fill="none"
                      stroke="#22A05B"
                      strokeWidth="9"
                      strokeLinecap="round"
                      strokeDasharray={ringCircumference}
                      strokeDashoffset={ringOffset}
                    />
                  </svg>
                  <div className="absolute text-center">
                    <span className="tabular-nums text-base font-bold text-ink">
                      {consumedServings} / {totalServings}
                    </span>
                  </div>
                </div>

                <div className="min-w-0 flex-1 space-y-2 text-xs">
                  <div>
                    <p className="truncate font-semibold text-ink">{activeMembership.planName}</p>
                    <p className="text-[11px] text-ink-muted">Formula 1 + Afresh ({activeMembership.f1Total} Days)</p>
                  </div>
                  <div className="flex items-center justify-between text-ink-muted">
                    <span className="flex items-center gap-1">
                      <Coffee className="h-3.5 w-3.5 text-brand-secondary" />
                      Servings Consumed
                    </span>
                    <strong className="tabular-nums text-ink">{consumedServings}</strong>
                  </div>
                  <div className="flex items-center justify-between text-ink-muted">
                    <span className="flex items-center gap-1">
                      <Coffee className="h-3.5 w-3.5 text-brand-primary" />
                      Remaining (F1 / Afresh)
                    </span>
                    <strong className="tabular-nums text-ink">
                      {activeMembership.f1Remaining} / {activeMembership.afreshRemaining}
                    </strong>
                  </div>
                  <div className="flex items-center justify-between text-ink-muted">
                    <span className="flex items-center gap-1">
                      <Calendar className="h-3.5 w-3.5 text-ink-subtle" />
                      Validity
                    </span>
                    <strong className="text-ink">{formatShortDate(activeMembership.endsOn)}</strong>
                  </div>
                </div>
              </div>
            ) : (
              <p className="text-xs text-ink-muted">No active membership found. Contact your club admin.</p>
            )}
          </section>

          {/* SECTION 3: BODY ANALYSIS REPORT HISTORY */}
          <section
            id="reports"
            aria-labelledby="reports-heading"
            className="rounded-2xl border border-[#DCE7E0] bg-white p-5 shadow-card"
          >
            <div className="flex items-center justify-between pb-4">
              <div className="flex items-center gap-2">
                <FileText className="h-4 w-4 text-brand-secondary" />
                <h2 id="reports-heading" className="text-base font-bold text-ink">
                  3. Body Analysis Report History
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setShowAllReports(true)}
                className="inline-flex items-center gap-1 text-xs font-semibold text-brand-secondary hover:underline"
              >
                View All <ArrowRight className="h-3 w-3" />
              </button>
            </div>

            {latestReport ? (
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-3 rounded-xl border border-[#D4EDE0] bg-[#F1FAF5] p-3.5">
                  <div className="flex items-center gap-3">
                    <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-white text-brand-primary shadow-sm">
                      <FileText className="h-5 w-5" />
                    </span>
                    <div>
                      <p className="text-sm font-semibold text-ink">Latest Report</p>
                      <p className="text-xs text-ink-muted">
                        {formatShortDate(latestReport.measuredAt)} • {latestReport.measurements.weightKg} kg
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setInspectReport(latestReport)}
                    className="inline-flex items-center gap-1 rounded-full bg-[#DDF2E6] px-3 py-1.5 text-xs font-semibold text-brand-primary hover:bg-[#CCEAD9]"
                  >
                    View Report <ArrowRight className="h-3 w-3" />
                  </button>
                </div>

                <div className="flex flex-wrap gap-2">
                  <Button size="sm" variant="outline" className="flex-1" asChild>
                    <Link to="/app/passport">Passport &amp; PDF</Link>
                  </Button>
                  <Button size="sm" variant="outline" className="flex-1" asChild>
                    <Link to={`/app/ai-wellness?reportId=${latestReport.id}`}>AI Explanation</Link>
                  </Button>
                  {(reportsQuery.data?.length ?? 0) >= 2 ? (
                    <Button
                      size="sm"
                      variant="outline"
                      className="flex-1"
                      onClick={() => {
                        const list = reportsQuery.data!;
                        setCompareIds([list[list.length - 1]!.id, list[0]!.id]);
                      }}
                    >
                      <Scale className="h-3.5 w-3.5" />
                      Compare
                    </Button>
                  ) : null}
                </div>
              </div>
            ) : (
              <EmptyState title="No reports yet" description="Recorded check-ups appear here." />
            )}
          </section>
        </div>
      </div>

      {/* Attendance History + Monthly Calendar Modal */}
      {showAttendanceHistory ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/50 p-4 backdrop-blur-[2px]">
          <Card className="w-full max-w-xl shadow-elevated">
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle>Attendance Calendar &amp; Serving History</CardTitle>
                <CardDescription>Each check-in atomically deducts membership servings.</CardDescription>
              </div>
              <button
                type="button"
                aria-label="Close"
                onClick={() => setShowAttendanceHistory(false)}
                className="rounded-md p-1.5 text-ink-muted hover:bg-canvas"
              >
                <X className="h-4 w-4" />
              </button>
            </CardHeader>
            <CardContent className="max-h-[75vh] space-y-4 overflow-y-auto">
              <div>
                <div className="mb-2 flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      setCalendarMonth((prev) =>
                        prev.month === 0 ? { year: prev.year - 1, month: 11 } : { year: prev.year, month: prev.month - 1 },
                      )
                    }
                    className="rounded-md border border-line px-2 py-1 text-xs font-medium text-ink hover:bg-canvas"
                  >
                    Prev
                  </button>
                  <p className="text-xs font-semibold uppercase tracking-wider text-ink-subtle">
                    {new Date(calendarMonth.year, calendarMonth.month, 1).toLocaleDateString('en-IN', {
                      month: 'long',
                      year: 'numeric',
                    })}{' '}
                    Check-In Calendar
                  </p>
                  <button
                    type="button"
                    onClick={() =>
                      setCalendarMonth((prev) =>
                        prev.month === 11 ? { year: prev.year + 1, month: 0 } : { year: prev.year, month: prev.month + 1 },
                      )
                    }
                    className="rounded-md border border-line px-2 py-1 text-xs font-medium text-ink hover:bg-canvas"
                  >
                    Next
                  </button>
                </div>
                <div className="grid grid-cols-7 gap-1.5 text-center text-xs">
                  {Array.from(
                    { length: new Date(calendarMonth.year, calendarMonth.month + 1, 0).getDate() },
                    (_, i) => {
                      const monthStr = String(calendarMonth.month + 1).padStart(2, '0');
                      const dayStr = `${calendarMonth.year}-${monthStr}-${String(i + 1).padStart(2, '0')}`;
                      const match = (attendanceQuery.data ?? []).find((a) => a.checkInDate === dayStr);
                      return (
                        <div
                          key={dayStr}
                          className={`rounded-lg border py-1.5 font-medium tabular-nums ${
                            match?.status === 'present'
                              ? 'border-[#157F49] bg-[#D6F3E2] text-[#146C43]'
                              : match?.status === 'voided'
                                ? 'border-[#F5C2C7] bg-[#FFF5F5] text-semantic-error line-through'
                                : 'border-line bg-canvas text-ink-muted'
                          }`}
                        >
                          {i + 1}
                        </div>
                      );
                    },
                  )}
                </div>
              </div>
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
                  {(attendanceQuery.data ?? []).map((att) => (
                    <tr key={att.id}>
                      <td className="py-2 pr-3 font-medium text-ink">{formatShortDate(att.checkInDate)}</td>
                      <td className="py-2 pr-3 uppercase text-ink-muted">{att.method}</td>
                      <td className="py-2 pr-3 text-ink-muted">
                        {att.f1Deducted} F1, {att.afreshDeducted} Afresh
                      </td>
                      <td className="py-2">
                        <Badge variant="success">{att.status}</Badge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </CardContent>
          </Card>
        </div>
      ) : null}

      {/* Member QR Check-In Pass Modal */}
      {showQrPass && myCustomer ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/50 p-4 backdrop-blur-[2px]">
          <Card className="w-full max-w-sm shadow-elevated">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle>Club Check-In QR Pass</CardTitle>
              <button
                type="button"
                aria-label="Close"
                onClick={() => setShowQrPass(false)}
                className="rounded-md p-1.5 text-ink-muted hover:bg-canvas"
              >
                <X className="h-4 w-4" />
              </button>
            </CardHeader>
            <CardContent>
              <QrCodeCard
                value={`svh360://checkin?club=${clubId}&member=${myCustomer.customerCode}`}
                title={myCustomer.fullName}
                subtitle="Scan at club reception or tap Today QR Check-In"
                codeLabel={myCustomer.customerCode}
              />
            </CardContent>
          </Card>
        </div>
      ) : null}

      {/* Full Report History Modal */}
      {showAllReports ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/50 p-4 backdrop-blur-[2px]">
          <Card className="w-full max-w-2xl shadow-elevated">
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle>All Body Analysis Reports</CardTitle>
                <CardDescription>Compare historical reports, inspect values, or export JSON.</CardDescription>
              </div>
              <button
                type="button"
                aria-label="Close"
                onClick={() => setShowAllReports(false)}
                className="rounded-md p-1.5 text-ink-muted hover:bg-canvas"
              >
                <X className="h-4 w-4" />
              </button>
            </CardHeader>
            <CardContent className="max-h-96 overflow-y-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-line text-ink-muted">
                    <th className="py-2 pr-3 font-medium">Date</th>
                    <th className="py-2 pr-3 font-medium">Type</th>
                    <th className="py-2 pr-3 font-medium">Weight</th>
                    <th className="py-2 pr-3 font-medium">BMI</th>
                    <th className="py-2 font-medium">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {(reportsQuery.data ?? []).map((rep) => (
                    <tr key={rep.id}>
                      <td className="py-2.5 pr-3 font-medium text-ink">{formatShortDate(rep.measuredAt)}</td>
                      <td className="py-2.5 pr-3 capitalize">
                        <Badge variant="outline">{rep.reportType}</Badge>
                      </td>
                      <td className="tabular-nums py-2.5 pr-3">{rep.measurements.weightKg} kg</td>
                      <td className="tabular-nums py-2.5 pr-3">{rep.measurements.bmi}</td>
                      <td className="flex gap-2 py-2.5">
                        <Button size="sm" variant="outline" onClick={() => setInspectReport(rep)}>
                          Details
                        </Button>
                        <Button size="sm" variant="ghost" onClick={() => handleExportReport(rep)}>
                          <Download className="h-3.5 w-3.5" />
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </CardContent>
          </Card>
        </div>
      ) : null}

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
                  <div key={m.key} className={`rounded-xl border p-2.5 ${m.tileBg} ${m.tileBorder}`}>
                    <p className="text-xs text-ink-muted">{m.label}</p>
                    <p className="tabular-nums font-bold text-ink">
                      {inspectReport.measurements[m.key]} {m.unit}
                    </p>
                  </div>
                ))}
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <Button variant="outline" onClick={() => handleExportReport(inspectReport)}>
                  <Download className="h-4 w-4" />
                  Export JSON
                </Button>
                <Button onClick={() => setInspectReport(null)}>Close</Button>
              </div>
            </CardContent>
          </Card>
        </div>
      ) : null}

      {/* Comparison Modal (pick any 2 reports) */}
      {comparedPair && comparedPair[0] && comparedPair[1] ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/50 p-4 backdrop-blur-[2px]">
          <Card className="w-full max-w-xl shadow-elevated">
            <CardHeader>
              <CardTitle>Report Comparison</CardTitle>
              <CardDescription>Select any two recorded reports to compare side-by-side.</CardDescription>
              <div className="grid gap-2 pt-2 sm:grid-cols-2">
                <select
                  aria-label="Baseline report"
                  value={compareIds?.[0] ?? ''}
                  onChange={(e) => setCompareIds([e.target.value, compareIds![1]])}
                  className="h-9 rounded-md border border-line bg-surface px-2 text-xs text-ink"
                >
                  {(reportsQuery.data ?? []).map((r) => (
                    <option key={r.id} value={r.id}>
                      Baseline: {formatShortDate(r.measuredAt)} ({r.reportType})
                    </option>
                  ))}
                </select>
                <select
                  aria-label="Comparison report"
                  value={compareIds?.[1] ?? ''}
                  onChange={(e) => setCompareIds([compareIds![0], e.target.value])}
                  className="h-9 rounded-md border border-line bg-surface px-2 text-xs text-ink"
                >
                  {(reportsQuery.data ?? []).map((r) => (
                    <option key={r.id} value={r.id}>
                      Compare: {formatShortDate(r.measuredAt)} ({r.reportType})
                    </option>
                  ))}
                </select>
              </div>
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
