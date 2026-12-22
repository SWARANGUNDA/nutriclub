import { beforeEach, describe, expect, it } from 'vitest';
import { CLUB_A_ID, resetSyntheticDb } from '@/services/p0/syntheticStore';
import { resetP1Store } from '@/services/p1/p1SyntheticData';
import { resetP5Store } from '@/services/p5/p5SyntheticData';
import {
  buildBrandedPassportHtml,
  p6Service,
  parseMeasurementsCsv,
  resetP6Store,
} from '@/services/p6/p6Service';
import { p1Service } from '@/services/p1/p1Service';

describe('P6 — Digital Wellness Passport', () => {
  beforeEach(() => {
    resetSyntheticDb();
    resetP1Store();
    resetP5Store();
    resetP6Store();
  });

  it('validates CSV/TSV body measurement import rows and flags out-of-range values', () => {
    const csv = [
      'customer_code,weight_kg,height_cm,body_fat_pct,visceral_fat',
      'SVH-M101,79.2,174,25.0,9.5',
      'SVH-M102,999,165,24.0,8',
    ].join('\n');
    const rows = parseMeasurementsCsv(csv);
    expect(rows).toHaveLength(2);
    expect(rows[0]!.valid).toBe(true);
    expect(rows[1]!.valid).toBe(false);
    expect(rows[1]!.error).toMatch(/Weight out of range/);
  });

  it('generates branded English and Telugu report HTML with verification references', async () => {
    const rep = (await p1Service.listBodyReports(CLUB_A_ID, 'u-cust-a', 'customer', 'cust-a-1'))[0]!;
    const expRef = await p6Service.logReportExport({
      clubId: CLUB_A_ID,
      customerId: 'cust-a-1',
      reportId: rep.id,
      userId: 'u-cust-a',
      language: 'te',
      format: 'pdf',
    });
    expect(expRef.verificationCode).toMatch(/^SVH-VER-/);

    const htmlTe = buildBrandedPassportHtml({
      clubName: 'SVH Nutrition Centre',
      customerName: 'Aarav Reddy',
      customerCode: 'SVH-M101',
      report: rep,
      verificationCode: expRef.verificationCode,
      language: 'te',
    });
    expect(htmlTe).toContain('డిజిటల్ వెల్‌నెస్ పాస్‌పోర్ట్');
    expect(htmlTe).toContain(expRef.verificationCode);
  });

  it('enforces photo consent for coach sharing, books/cancels appointments, and converts trials', async () => {
    await expect(
      p6Service.addTransformationPhoto({
        clubId: CLUB_A_ID,
        customerId: 'cust-a-1',
        ownerUserId: 'u-cust-a',
        label: 'progress',
        previewDataUrl: 'data:image/webp;base64,AAA',
        caption: 'Month 1',
        visibility: 'coach_consented',
      }),
    ).rejects.toThrow(/Before-and-After Photographs consent/);

    const appt = await p6Service.bookAppointment({
      clubId: CLUB_A_ID,
      customerId: 'cust-a-1',
      customerName: 'Aarav Reddy',
      coachId: 'coach-a-1',
      coachName: 'Priya Sharma',
      userId: 'u-cust-a',
      appointmentType: 'trial_day4',
      scheduledFor: '2026-12-28T08:30:00.000Z',
      notes: 'Day 4 check-up',
    });
    const cancelled = await p6Service.updateAppointmentStatus(CLUB_A_ID, appt.id, 'cancelled');
    expect(cancelled.status).toBe('cancelled');

    const conv = await p6Service.convertTrialToMonthly(
      CLUB_A_ID,
      'club_admin',
      'cust-a-1',
      'mem-a-1',
      'plan-a-monthly',
    );
    expect(conv.newMembershipId).toBeTruthy();
  });
});
