import { getSupabaseClient } from '@/lib/supabase';
import { getP1Store } from '@/services/p1/p1SyntheticData';
import { calculateBmi } from '@/services/p1/p1Math';
import { assertClubAdmin, hasCoachHealthConsent, mapReportRow } from '@/services/p1/p1Shared';
import { p1Customers } from '@/services/p1/p1Customers';
import type { AppRole } from '@/types/domain';
import type { BodyMeasurements, BodyReport } from '@/types/p1';
import type { BodyReportInput } from '@/schemas/p1';

export const p1Reports = {
  // ---- Body Analysis Reports & Revisions ----
  async listBodyReports(
    clubId: string,
    actorUserId: string,
    role: Exclude<AppRole, 'public'>,
    customerIdFilter?: string,
  ): Promise<BodyReport[]> {
    if (role === 'super_admin') {
      throw new Error('Access denied: Super Admin cannot access customer body composition records.');
    }
    const supabase = getSupabaseClient();
    if (supabase) {
      let query = supabase
        .from('body_reports')
        .select('*, report_measurements(*), report_revisions(*)')
        .eq('club_id', clubId)
        .order('measured_at', { ascending: false });
      if (customerIdFilter) {
        query = query.eq('customer_id', customerIdFilter);
      }
      const { data, error } = await query;
      if (error) throw new Error(error.message);
      return (data ?? []).map((row) => mapReportRow(row as Record<string, unknown>));
    }

    const store = getP1Store();
    const visibleCustomers = await p1Customers.listCustomers(clubId, actorUserId, role);

    const allowedIds = new Set(
      visibleCustomers
        .filter((c) => {
          if (role !== 'coach') return true;
          return hasCoachHealthConsent(clubId, c.userId);
        })
        .map((c) => c.id),
    );

    return store.bodyReports
      .filter(
        (r) =>
          r.clubId === clubId &&
          allowedIds.has(r.customerId) &&
          (!customerIdFilter || r.customerId === customerIdFilter),
      )
      .sort((a, b) => b.measuredAt.localeCompare(a.measuredAt));
  },

  async createBodyReport(
    clubId: string,
    actorUserId: string,
    actorName: string,
    role: Exclude<AppRole, 'public'>,
    input: BodyReportInput,
    source: 'manual' | 'ocr_confirmed' = 'manual',
  ): Promise<BodyReport> {
    if (role !== 'club_admin' && role !== 'coach') {
      throw new Error('Only Club Admin or permitted Coach can record official body reports.');
    }
    const supabase = getSupabaseClient();
    if (supabase) {
      const { data, error } = await supabase.rpc('confirm_body_report', {
        p_club_id: clubId,
        p_customer_id: input.customerId,
        p_report_type: input.reportType,
        p_source: source,
        p_device_model: input.deviceModel,
        p_weight_kg: input.weightKg,
        p_height_cm: input.heightCm,
        p_body_fat_pct: input.bodyFatPct,
        p_visceral_fat: input.visceralFat,
        p_subcutaneous_fat_pct: input.subcutaneousFatPct,
        p_bmr_kcal: input.bmrKcal,
        p_metabolic_age: input.metabolicAge,
        p_skeletal_muscle_pct: input.skeletalMusclePct,
      });
      if (error) throw new Error(error.message);
      return {
        id: data as string,
        clubId,
        customerId: input.customerId,
        measuredAt: new Date().toISOString(),
        reportType: input.reportType,
        source,
        deviceModel: input.deviceModel,
        recordedBy: actorName,
        validationStatus: 'confirmed',
        measurements: {
          weightKg: input.weightKg,
          heightCm: input.heightCm,
          bmi: calculateBmi(input.weightKg, input.heightCm),
          bodyFatPct: input.bodyFatPct,
          visceralFat: input.visceralFat,
          subcutaneousFatPct: input.subcutaneousFatPct,
          bmrKcal: input.bmrKcal,
          metabolicAge: input.metabolicAge,
          skeletalMusclePct: input.skeletalMusclePct,
        },
        revisions: [],
      };
    }

    const store = getP1Store();
    const customer = store.customers.find((c) => c.id === input.customerId && c.clubId === clubId);
    if (!customer) throw new Error('Customer not found in this club.');

    if (role === 'coach') {
      const coach = store.coaches.find((co) => co.clubId === clubId && co.userId === actorUserId);
      if (!coach || !coach.canAddReports || customer.assignedCoachId !== coach.id) {
        throw new Error('Coach is not authorised to add reports for this customer.');
      }
      if (!hasCoachHealthConsent(clubId, customer.userId)) {
        throw new Error('Customer has not granted Coach Health Access consent.');
      }
    }

    const bmi = calculateBmi(input.weightKg, input.heightCm);
    const report: BodyReport = {
      id: `rep-${crypto.randomUUID().slice(0, 8)}`,
      clubId,
      customerId: input.customerId,
      measuredAt: new Date().toISOString(),
      reportType: input.reportType,
      source,
      deviceModel: input.deviceModel,
      recordedBy: actorName,
      validationStatus: 'confirmed',
      measurements: {
        weightKg: input.weightKg,
        heightCm: input.heightCm,
        bmi,
        bodyFatPct: input.bodyFatPct,
        visceralFat: input.visceralFat,
        subcutaneousFatPct: input.subcutaneousFatPct,
        bmrKcal: input.bmrKcal,
        metabolicAge: input.metabolicAge,
        skeletalMusclePct: input.skeletalMusclePct,
      },
      revisions: [],
    };
    store.bodyReports.unshift(report);
    return report;
  },

  async reviseBodyReport(
    clubId: string,
    reportId: string,
    actorName: string,
    role: Exclude<AppRole, 'public'>,
    updated: BodyMeasurements,
    reason: string,
  ): Promise<BodyReport> {
    assertClubAdmin(role);
    if (reason.trim().length < 4) {
      throw new Error('A clear revision reason is required when correcting historical measurements.');
    }
    const supabase = getSupabaseClient();
    if (supabase) {
      const { error } = await supabase.rpc('revise_body_report', {
        p_club_id: clubId,
        p_report_id: reportId,
        p_weight_kg: updated.weightKg,
        p_body_fat_pct: updated.bodyFatPct,
        p_reason: reason.trim(),
      });
      if (error) throw new Error(error.message);
      const { data: refreshed } = await supabase
        .from('body_reports')
        .select('*, report_measurements(*), report_revisions(*)')
        .eq('id', reportId)
        .eq('club_id', clubId)
        .single();
      if (refreshed) return mapReportRow(refreshed as Record<string, unknown>);
      throw new Error('Report revised but could not reload.');
    }
    const store = getP1Store();
    const report = store.bodyReports.find((r) => r.id === reportId && r.clubId === clubId);
    if (!report) throw new Error('Report not found');

    const previous = { ...report.measurements };
    const nextBmi = calculateBmi(updated.weightKg, updated.heightCm);
    const nextValues = { ...updated, bmi: nextBmi };

    report.revisions.unshift({
      id: `rev-${crypto.randomUUID().slice(0, 8)}`,
      editedBy: actorName,
      editedAt: new Date().toISOString(),
      reason: reason.trim(),
      previousValues: previous,
      newValues: nextValues,
    });
    report.measurements = nextValues;
    return { ...report };
  },
};
