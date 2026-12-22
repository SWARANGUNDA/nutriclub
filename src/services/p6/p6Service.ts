import { getSupabaseClient } from '@/lib/supabase';
import { CLUB_A_ID, getSyntheticDb } from '@/services/p0/syntheticStore';
import { getP1Store } from '@/services/p1/p1SyntheticData';
import { getP5Store } from '@/services/p5/p5SyntheticData';
import type { AppLanguage, AppRole } from '@/types/domain';
import type { BodyReport } from '@/types/p1';
import type {
  CoachAppointment,
  CsvImportRow,
  MeasurementDefinition,
  ReportExportRef,
  TransformationPhoto,
} from '@/types/p6';

export interface P6SyntheticStore {
  measurementDefs: MeasurementDefinition[];
  photos: TransformationPhoto[];
  appointments: CoachAppointment[];
  exportRefs: ReportExportRef[];
}

function createInitialP6Store(): P6SyntheticStore {
  return {
    measurementDefs: [
      { id: 'md-1', clubId: CLUB_A_ID, metricKey: 'weightKg', label: 'Weight', unit: 'kg', minValue: 20, maxValue: 300, higherIsBetter: false, isActive: true },
      { id: 'md-2', clubId: CLUB_A_ID, metricKey: 'bodyFatPct', label: 'Body Fat', unit: '%', minValue: 3, maxValue: 70, higherIsBetter: false, isActive: true },
      { id: 'md-3', clubId: CLUB_A_ID, metricKey: 'visceralFat', label: 'Visceral Fat', unit: '', minValue: 1, maxValue: 50, higherIsBetter: false, isActive: true },
      { id: 'md-4', clubId: CLUB_A_ID, metricKey: 'skeletalMusclePct', label: 'Skeletal Muscle', unit: '%', minValue: 10, maxValue: 75, higherIsBetter: true, isActive: true },
      { id: 'md-5', clubId: CLUB_A_ID, metricKey: 'bmrKcal', label: 'BMR', unit: 'kcal', minValue: 600, maxValue: 5000, higherIsBetter: null, isActive: true },
      { id: 'md-6', clubId: CLUB_A_ID, metricKey: 'waistCm', label: 'Waist Circumference', unit: 'cm', minValue: 40, maxValue: 200, higherIsBetter: false, isActive: true },
    ],
    photos: [],
    appointments: [
      {
        id: 'appt-a-1',
        clubId: CLUB_A_ID,
        customerId: 'cust-a-1',
        customerName: 'Aarav Reddy',
        coachId: 'coach-a-1',
        coachName: 'Priya Sharma',
        appointmentType: 'body_analysis',
        scheduledFor: '2026-12-26T08:00:00.000Z',
        durationMinutes: 20,
        status: 'scheduled',
        notes: 'Weekly body composition check-up',
        reminderSent: false,
      },
    ],
    exportRefs: [],
  };
}

let p6Store = createInitialP6Store();
export function getP6Store(): P6SyntheticStore {
  return p6Store;
}
export function resetP6Store(): void {
  p6Store = createInitialP6Store();
}

function hasPhotoConsent(clubId: string, userId: string): boolean {
  const list = getSyntheticDb().consents.filter(
    (c) => c.clubId === clubId && c.userId === userId && c.category === 'before_after_photos',
  );
  if (list.length === 0) return false;
  const latest = [...list].sort((a, b) => b.createdAt.localeCompare(a.createdAt))[0];
  return Boolean(latest?.granted);
}

export function generateVerificationCode(): string {
  return `SVH-VER-${crypto.randomUUID().replace(/-/g, '').slice(0, 8).toUpperCase()}`;
}

export function parseMeasurementsCsv(rawText: string): CsvImportRow[] {
  const lines = rawText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  if (lines.length === 0) return [];
  const startIdx = /customer/i.test(lines[0]!) ? 1 : 0;

  return lines.slice(startIdx).map((line, i) => {
    const cols = line.split(/[,\t]/).map((c) => c.trim());
    const customerCode = cols[0] ?? '';
    const weightKg = Number(cols[1]);
    const heightCm = Number(cols[2]);
    const bodyFatPct = Number(cols[3]);
    const visceralFat = Number(cols[4]);

    let error: string | undefined;
    if (!customerCode) error = 'Missing customer code';
    else if (!Number.isFinite(weightKg) || weightKg < 20 || weightKg > 300) error = 'Weight out of range (20–300 kg)';
    else if (!Number.isFinite(heightCm) || heightCm < 50 || heightCm > 250) error = 'Height out of range (50–250 cm)';
    else if (!Number.isFinite(bodyFatPct) || bodyFatPct < 2 || bodyFatPct > 75) error = 'Body fat out of range (2–75%)';
    else if (!Number.isFinite(visceralFat) || visceralFat < 1 || visceralFat > 60) error = 'Visceral fat out of range (1–60)';

    return {
      rowNumber: startIdx + i + 1,
      customerCode,
      weightKg,
      heightCm,
      bodyFatPct,
      visceralFat,
      valid: !error,
      error,
    };
  });
}

export function buildBrandedPassportHtml(params: {
  clubName: string;
  customerName: string;
  customerCode: string;
  report: BodyReport;
  baselineReport?: BodyReport | null;
  verificationCode: string;
  language: AppLanguage;
}): string {
  const { report, baselineReport, language } = params;
  const heading =
    language === 'te'
      ? 'ఎస్‌విహెచ్ 360 — డిజిటల్ వెల్‌నెస్ పాస్‌పోర్ట్ నివేదిక'
      : language === 'hi'
        ? 'एसवीएच 360 — डिजिटल वेलनेस पासपोर्ट रिपोर्ट'
        : 'SVH 360 — Digital Wellness Passport Report';
  const disclaimer =
    language === 'te'
      ? 'ఈ నివేదిక విద్యా అవగాహన కోసం మాత్రమే. వైద్య నిర్ధారణ లేదా చికిత్సకు ప్రత్యామ్నాయం కాదు.'
      : language === 'hi'
        ? 'यह रिपोर्ट केवल शैक्षिक जानकारी के लिए है। यह चिकित्सकीय निदान या उपचार नहीं है।'
        : 'Educational wellness tracking only. Not a medical diagnosis or treatment plan. Readings vary with hydration and device conditions.';

  const delta = (curr: number, base?: number) => {
    if (base === undefined) return '—';
    const d = Number((curr - base).toFixed(2));
    return d > 0 ? `+${d}` : String(d);
  };

  const rows: Array<[string, string, number, number | undefined]> = [
    ['Weight / బరువు', 'kg', report.measurements.weightKg, baselineReport?.measurements.weightKg],
    ['BMI', '', report.measurements.bmi, baselineReport?.measurements.bmi],
    ['Body Fat / శరీర కొవ్వు', '%', report.measurements.bodyFatPct, baselineReport?.measurements.bodyFatPct],
    ['Visceral Fat', '', report.measurements.visceralFat, baselineReport?.measurements.visceralFat],
    ['Skeletal Muscle', '%', report.measurements.skeletalMusclePct, baselineReport?.measurements.skeletalMusclePct],
    ['BMR', 'kcal', report.measurements.bmrKcal, baselineReport?.measurements.bmrKcal],
    ['Metabolic Age', 'yrs', report.measurements.metabolicAge, baselineReport?.measurements.metabolicAge],
  ];

  return `<!doctype html>
<html lang="${language}">
<head>
<meta charset="utf-8" />
<title>${heading}</title>
<style>
  body { font-family: Inter, "Noto Sans Telugu", "Noto Sans Devanagari", system-ui, sans-serif; color: #17251F; margin: 32px; }
  .header { background: #153F32; color: #fff; padding: 20px 24px; border-radius: 12px; display: flex; justify-content: space-between; align-items: center; }
  .ref { background: rgba(255,255,255,.15); padding: 6px 12px; border-radius: 8px; font-family: monospace; font-size: 12px; }
  table { width: 100%; border-collapse: collapse; margin-top: 20px; }
  th, td { border-bottom: 1px solid #DCE7E0; padding: 10px 12px; text-align: left; font-size: 13px; }
  th { background: #EEF9F3; color: #153F32; }
  .note { margin-top: 20px; padding: 12px 16px; background: #FFF4EB; border-left: 4px solid #D95D14; font-size: 12px; }
  @media print { button { display: none; } }
</style>
</head>
<body>
  <div class="header">
    <div>
      <div style="font-size:12px;color:#F7E5AE;letter-spacing:1px;">${params.clubName}</div>
      <h1 style="margin:4px 0 0;font-size:20px;">${heading}</h1>
    </div>
    <div class="ref">${params.verificationCode}</div>
  </div>
  <p style="margin-top:16px;font-size:13px;">
    <strong>Member:</strong> ${params.customerName} (${params.customerCode}) &nbsp;|&nbsp;
    <strong>Report Date:</strong> ${report.measuredAt.slice(0, 10)} &nbsp;|&nbsp;
    <strong>Type:</strong> ${report.reportType.toUpperCase()}
  </p>
  <table>
    <thead><tr><th>Metric</th><th>Current</th><th>Baseline</th><th>Change</th></tr></thead>
    <tbody>
      ${rows.map(([label, unit, curr, base]) => `<tr><td>${label}</td><td><strong>${curr} ${unit}</strong></td><td>${base !== undefined ? `${base} ${unit}` : '—'}</td><td>${delta(curr, base)} ${unit}</td></tr>`).join('')}
    </tbody>
  </table>
  <div class="note">${disclaimer}</div>
  <p style="margin-top:20px;font-size:11px;color:#52665D;">Verified reference: <code>${params.verificationCode}</code> • Print or Save as PDF using your browser dialog.</p>
  <button onclick="window.print()" style="margin-top:12px;padding:10px 18px;background:#153F32;color:#fff;border:0;border-radius:8px;cursor:pointer;">Print / Save PDF</button>
</body>
</html>`;
}

export const p6Service = {
  async listMeasurementDefinitions(clubId: string): Promise<MeasurementDefinition[]> {
    const supabase = getSupabaseClient();
    if (supabase) {
      const { data, error } = await supabase.from('measurement_definitions').select('*').eq('club_id', clubId).order('sort_order');
      if (error) throw new Error(error.message);
      return (data ?? []).map((m) => ({
        id: m.id as string,
        clubId: m.club_id as string,
        metricKey: m.metric_key as string,
        label: m.label as string,
        unit: (m.unit as string) ?? '',
        minValue: Number(m.min_value),
        maxValue: Number(m.max_value),
        higherIsBetter: (m.higher_is_better as boolean | null) ?? null,
        isActive: Boolean(m.is_active),
      }));
    }
    return getP6Store().measurementDefs.filter((m) => m.clubId === clubId);
  },

  async addMeasurementDefinition(
    clubId: string,
    role: Exclude<AppRole, 'public'>,
    input: { metricKey: string; label: string; unit: string; minValue: number; maxValue: number },
  ): Promise<MeasurementDefinition> {
    if (role !== 'club_admin') throw new Error('Club Admin role required');
    const supabase = getSupabaseClient();
    if (supabase) {
      const { data, error } = await supabase
        .from('measurement_definitions')
        .insert({
          club_id: clubId,
          metric_key: input.metricKey.trim(),
          label: input.label.trim(),
          unit: input.unit.trim(),
          min_value: input.minValue,
          max_value: input.maxValue,
        })
        .select('*')
        .single();
      if (error || !data) throw new Error(error?.message ?? 'Failed to add metric');
      return {
        id: data.id as string,
        clubId,
        metricKey: data.metric_key as string,
        label: data.label as string,
        unit: (data.unit as string) ?? '',
        minValue: Number(data.min_value),
        maxValue: Number(data.max_value),
        higherIsBetter: null,
        isActive: true,
      };
    }
    const created: MeasurementDefinition = {
      id: `md-${crypto.randomUUID().slice(0, 8)}`,
      clubId,
      metricKey: input.metricKey.trim(),
      label: input.label.trim(),
      unit: input.unit.trim(),
      minValue: input.minValue,
      maxValue: input.maxValue,
      higherIsBetter: null,
      isActive: true,
    };
    getP6Store().measurementDefs.push(created);
    return created;
  },

  async logReportExport(params: {
    clubId: string;
    customerId: string;
    reportId: string | null;
    userId: string;
    language: AppLanguage;
    format: 'pdf' | 'json' | 'csv';
  }): Promise<ReportExportRef> {
    const verificationCode = generateVerificationCode();
    const supabase = getSupabaseClient();
    if (supabase) {
      const { data, error } = await supabase
        .from('report_exports')
        .insert({
          club_id: params.clubId,
          customer_id: params.customerId,
          report_id: params.reportId,
          verification_code: verificationCode,
          language: params.language,
          format: params.format,
          exported_by: params.userId,
        })
        .select('*')
        .single();
      if (error || !data) throw new Error(error?.message ?? 'Failed to record export ref');
      return {
        id: data.id as string,
        clubId: params.clubId,
        customerId: params.customerId,
        reportId: params.reportId,
        verificationCode,
        language: params.language,
        format: params.format,
        exportedAt: data.exported_at as string,
      };
    }
    const entry: ReportExportRef = {
      id: `expref-${crypto.randomUUID().slice(0, 8)}`,
      clubId: params.clubId,
      customerId: params.customerId,
      reportId: params.reportId,
      verificationCode,
      language: params.language,
      format: params.format,
      exportedAt: new Date().toISOString(),
    };
    getP6Store().exportRefs.unshift(entry);
    return entry;
  },

  async listTransformationPhotos(
    clubId: string,
    actorUserId: string,
    role: Exclude<AppRole, 'public'>,
    customerId: string,
  ): Promise<TransformationPhoto[]> {
    const supabase = getSupabaseClient();
    if (supabase) {
      const { data, error } = await supabase
        .from('transformation_photos')
        .select('*')
        .eq('club_id', clubId)
        .eq('customer_id', customerId)
        .order('taken_on', { ascending: false });
      if (error) throw new Error(error.message);
      return (data ?? []).map((p) => ({
        id: p.id as string,
        clubId: p.club_id as string,
        customerId: p.customer_id as string,
        ownerUserId: p.owner_user_id as string,
        label: p.label as TransformationPhoto['label'],
        previewDataUrl: '',
        caption: (p.caption as string) ?? '',
        takenOn: p.taken_on as string,
        visibility: p.visibility as TransformationPhoto['visibility'],
      }));
    }
    return getP6Store().photos.filter((p) => {
      if (p.clubId !== clubId || p.customerId !== customerId) return false;
      if (role === 'club_admin' || p.ownerUserId === actorUserId) return true;
      return role === 'coach' && p.visibility === 'coach_consented' && hasPhotoConsent(clubId, p.ownerUserId);
    });
  },

  async addTransformationPhoto(params: {
    clubId: string;
    customerId: string;
    ownerUserId: string;
    label: TransformationPhoto['label'];
    previewDataUrl: string;
    caption: string;
    visibility: TransformationPhoto['visibility'];
  }): Promise<TransformationPhoto> {
    if (params.visibility === 'coach_consented' && !hasPhotoConsent(params.clubId, params.ownerUserId)) {
      throw new Error('Grant Before-and-After Photographs consent in Privacy & Consent before sharing photos with your coach.');
    }
    const photo: TransformationPhoto = {
      id: `tph-${crypto.randomUUID().slice(0, 8)}`,
      clubId: params.clubId,
      customerId: params.customerId,
      ownerUserId: params.ownerUserId,
      label: params.label,
      previewDataUrl: params.previewDataUrl,
      caption: params.caption.trim(),
      takenOn: new Date().toISOString().slice(0, 10),
      visibility: params.visibility,
    };
    getP6Store().photos.unshift(photo);
    return photo;
  },

  async listAppointments(clubId: string, actorUserId: string, role: Exclude<AppRole, 'public'>): Promise<CoachAppointment[]> {
    const supabase = getSupabaseClient();
    if (supabase) {
      const { data, error } = await supabase
        .from('appointments')
        .select('*, customers(profiles(full_name)), coaches(profiles(full_name))')
        .eq('club_id', clubId)
        .order('scheduled_for', { ascending: true });
      if (error) throw new Error(error.message);
      return (data ?? []).map((a) => {
        const cust = a.customers as unknown as { profiles?: { full_name?: string } } | null;
        const co = a.coaches as unknown as { profiles?: { full_name?: string } } | null;
        return {
          id: a.id as string,
          clubId: a.club_id as string,
          customerId: a.customer_id as string,
          customerName: cust?.profiles?.full_name ?? 'Member',
          coachId: a.coach_id as string,
          coachName: co?.profiles?.full_name ?? 'Coach',
          appointmentType: a.appointment_type as CoachAppointment['appointmentType'],
          scheduledFor: a.scheduled_for as string,
          durationMinutes: Number(a.duration_minutes),
          status: a.status as CoachAppointment['status'],
          notes: (a.notes as string) ?? '',
          reminderSent: Boolean(a.reminder_sent),
        };
      });
    }
    const cust = getP1Store().customers.find((c) => c.clubId === clubId && c.userId === actorUserId);
    return getP6Store()
      .appointments.filter((a) => a.clubId === clubId && (role !== 'customer' || a.customerId === cust?.id))
      .map((a) => ({ ...a }));
  },

  async bookAppointment(params: {
    clubId: string;
    customerId: string;
    customerName: string;
    coachId: string;
    coachName: string;
    userId: string;
    appointmentType: CoachAppointment['appointmentType'];
    scheduledFor: string;
    notes: string;
  }): Promise<CoachAppointment> {
    const supabase = getSupabaseClient();
    if (supabase) {
      const { data, error } = await supabase
        .from('appointments')
        .insert({
          club_id: params.clubId,
          customer_id: params.customerId,
          coach_id: params.coachId,
          appointment_type: params.appointmentType,
          scheduled_for: params.scheduledFor,
          notes: params.notes,
          created_by: params.userId,
        })
        .select('*')
        .single();
      if (error || !data) throw new Error(error?.message ?? 'Failed to book appointment');
      return {
        id: data.id as string,
        clubId: params.clubId,
        customerId: params.customerId,
        customerName: params.customerName,
        coachId: params.coachId,
        coachName: params.coachName,
        appointmentType: params.appointmentType,
        scheduledFor: data.scheduled_for as string,
        durationMinutes: Number(data.duration_minutes),
        status: 'scheduled',
        notes: params.notes,
        reminderSent: false,
      };
    }
    const appt: CoachAppointment = {
      id: `appt-${crypto.randomUUID().slice(0, 8)}`,
      clubId: params.clubId,
      customerId: params.customerId,
      customerName: params.customerName,
      coachId: params.coachId,
      coachName: params.coachName,
      appointmentType: params.appointmentType,
      scheduledFor: params.scheduledFor,
      durationMinutes: 20,
      status: 'scheduled',
      notes: params.notes,
      reminderSent: false,
    };
    getP6Store().appointments.unshift(appt);
    return { ...appt };
  },

  async updateAppointmentStatus(
    clubId: string,
    appointmentId: string,
    status: CoachAppointment['status'],
    newScheduledFor?: string,
  ): Promise<CoachAppointment> {
    const supabase = getSupabaseClient();
    if (supabase) {
      const patch: Record<string, unknown> = { status };
      if (newScheduledFor) patch.scheduled_for = newScheduledFor;
      const { data, error } = await supabase
        .from('appointments')
        .update(patch)
        .eq('id', appointmentId)
        .eq('club_id', clubId)
        .select('*')
        .single();
      if (error || !data) throw new Error(error?.message ?? 'Failed to update appointment');
      return {
        id: data.id as string,
        clubId,
        customerId: data.customer_id as string,
        customerName: 'Member',
        coachId: data.coach_id as string,
        coachName: 'Coach',
        appointmentType: data.appointment_type as CoachAppointment['appointmentType'],
        scheduledFor: data.scheduled_for as string,
        durationMinutes: Number(data.duration_minutes),
        status: data.status as CoachAppointment['status'],
        notes: (data.notes as string) ?? '',
        reminderSent: Boolean(data.reminder_sent),
      };
    }
    const appt = getP6Store().appointments.find((a) => a.id === appointmentId && a.clubId === clubId);
    if (!appt) throw new Error('Appointment not found');
    appt.status = status;
    if (newScheduledFor) appt.scheduledFor = newScheduledFor;
    return { ...appt };
  },

  async convertTrialToMonthly(
    clubId: string,
    role: Exclude<AppRole, 'public'>,
    customerId: string,
    trialMembershipId: string,
    monthlyPlanId: string,
  ): Promise<{ newMembershipId: string }> {
    if (role !== 'club_admin') throw new Error('Club Admin role required');
    const supabase = getSupabaseClient();
    if (supabase) {
      const { data, error } = await supabase.rpc('convert_trial_to_monthly', {
        p_club_id: clubId,
        p_customer_id: customerId,
        p_trial_membership_id: trialMembershipId,
        p_monthly_plan_id: monthlyPlanId,
      });
      if (error) throw new Error(error.message);
      return { newMembershipId: data as string };
    }
    const p1 = getP1Store();
    const p5 = getP5Store();
    const plan = p1.membershipPlans.find((p) => p.id === monthlyPlanId && p.clubId === clubId);
    if (!plan) throw new Error('Monthly plan not found');
    const trial = p1.memberships.find((m) => m.id === trialMembershipId && m.clubId === clubId);
    if (trial) trial.status = 'expired';
    const cust = p1.customers.find((c) => c.id === customerId && c.clubId === clubId);
    if (cust) cust.status = 'active';
    const newId = `mem-${crypto.randomUUID().slice(0, 8)}`;
    const startsOn = new Date().toISOString().slice(0, 10);
    const endsOn = new Date(Date.now() + plan.durationDays * 86400_000).toISOString().slice(0, 10);
    p1.memberships.unshift({
      id: newId,
      clubId,
      customerId,
      planId: plan.id,
      planName: plan.name,
      status: 'active',
      startsOn,
      endsOn,
      f1Total: plan.f1Servings,
      f1Remaining: plan.f1Servings,
      afreshTotal: plan.afreshServings,
      afreshRemaining: plan.afreshServings,
      paymentStatus: 'pending',
    });
    p5.wallets.unshift({
      membershipId: newId,
      clubId,
      customerId,
      customerName: cust?.fullName ?? 'Member',
      planName: plan.name,
      membershipCode: `MEM-${newId.slice(4).toUpperCase()}`,
      membershipQrCode: `svh360://wallet/${clubId}/${newId}`,
      status: 'active',
      startsOn,
      endsOn,
      f1Total: plan.f1Servings,
      f1Remaining: plan.f1Servings,
      afreshTotal: plan.afreshServings,
      afreshRemaining: plan.afreshServings,
      frozenAt: null,
      freezeReason: null,
      totalFrozenDays: 0,
      carryForwardEnabled: false,
      amountDuePaise: plan.pricePaise,
      paidPaise: 0,
    });
    return { newMembershipId: newId };
  },
};
