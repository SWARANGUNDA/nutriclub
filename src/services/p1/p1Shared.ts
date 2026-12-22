import { getSyntheticDb } from '@/services/p0/syntheticStore';
import type { AppRole } from '@/types/domain';
import type { BodyMeasurements, BodyReport } from '@/types/p1';

export function assertClubAdmin(role: Exclude<AppRole, 'public'>): void {
  if (role !== 'club_admin') {
    throw new Error('Access denied: Confidential club operation requires Club Admin role.');
  }
}

export function hasCoachHealthConsent(clubId: string, customerUserId: string): boolean {
  const consents = getSyntheticDb().consents.filter(
    (c) => c.clubId === clubId && c.userId === customerUserId && c.category === 'coach_health_access',
  );
  if (consents.length === 0) return false;
  const latest = [...consents].sort((a, b) => b.createdAt.localeCompare(a.createdAt))[0];
  return Boolean(latest?.granted);
}

export function mapReportRow(row: Record<string, unknown>, customerNameMap?: Map<string, string>): BodyReport {
  const rawMeas = Array.isArray(row.report_measurements)
    ? (row.report_measurements[0] as Record<string, unknown> | undefined)
    : (row.report_measurements as Record<string, unknown> | undefined);
  const rawRevs = (row.report_revisions as Array<Record<string, unknown>> | undefined) ?? [];

  const toMeas = (obj: Record<string, unknown> | undefined): BodyMeasurements => ({
    weightKg: Number(obj?.weight_kg ?? 0),
    heightCm: Number(obj?.height_cm ?? 0),
    bmi: Number(obj?.bmi ?? 0),
    bodyFatPct: Number(obj?.body_fat_pct ?? 0),
    visceralFat: Number(obj?.visceral_fat ?? 0),
    subcutaneousFatPct: Number(obj?.subcutaneous_fat_pct ?? 0),
    bmrKcal: Number(obj?.bmr_kcal ?? 0),
    metabolicAge: Number(obj?.metabolic_age ?? 0),
    skeletalMusclePct: Number(obj?.skeletal_muscle_pct ?? 0),
  });

  return {
    id: row.id as string,
    clubId: row.club_id as string,
    customerId: row.customer_id as string,
    measuredAt: (row.measured_at as string) ?? new Date().toISOString(),
    reportType: row.report_type as BodyReport['reportType'],
    source: row.source as BodyReport['source'],
    deviceModel: (row.device_model as string) ?? 'BIA Scale',
    recordedBy: customerNameMap?.get(row.recorded_by as string) ?? 'Authorised Staff',
    validationStatus: row.validation_status as BodyReport['validationStatus'],
    measurements: toMeas(rawMeas),
    revisions: rawRevs.map((rev) => ({
      id: rev.id as string,
      editedBy: (rev.edited_by as string) ?? 'Club Admin',
      editedAt: (rev.created_at as string) ?? new Date().toISOString(),
      reason: (rev.reason as string) ?? '',
      previousValues: toMeas(rev.previous_values_json as Record<string, unknown> | undefined),
      newValues: toMeas(rev.new_values_json as Record<string, unknown> | undefined),
    })),
  };
}
