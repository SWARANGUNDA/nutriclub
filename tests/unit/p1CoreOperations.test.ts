import { describe, expect, it } from 'vitest';
import { p0Service } from '@/services/p0/p0Service';
import { CLUB_A_ID, CLUB_B_ID } from '@/services/p0/syntheticStore';
import { p1Service } from '@/services/p1/p1Service';
import { calculateBmi, calculateCommissionPaise, calculateSaleTotalPaise, interpretMetricDelta } from '@/services/p1/p1Math';

describe('P1 Core Nutrition Club Operations', () => {
  it('records atomic attendance, deducts servings, and blocks duplicate daily check-ins', async () => {
    const beforeMem = (await p1Service.listMemberships(CLUB_A_ID, 'u-cust-a', 'customer', 'cust-a-1'))[0]!;
    const initialF1 = beforeMem.f1Remaining;
    const initialAfresh = beforeMem.afreshRemaining;

    await p1Service.recordAttendance(CLUB_A_ID, 'u-cust-a', 'customer', 'cust-a-1', 'qr', 1, 1, '2026-12-11');

    const afterMem = (await p1Service.listMemberships(CLUB_A_ID, 'u-cust-a', 'customer', 'cust-a-1'))[0]!;
    expect(afterMem.f1Remaining).toBe(initialF1 - 1);
    expect(afterMem.afreshRemaining).toBe(initialAfresh - 1);

    await expect(
      p1Service.recordAttendance(CLUB_A_ID, 'u-cust-a', 'customer', 'cust-a-1', 'qr', 1, 1, '2026-12-11'),
    ).rejects.toThrow(/Duplicate check-in blocked/);
  });

  it('enforces Coach Health Access consent before returning assigned customer body reports', async () => {
    const withConsent = await p1Service.listBodyReports(CLUB_A_ID, 'u-coach-a', 'coach', 'cust-a-1');
    expect(withConsent.length).toBeGreaterThan(0);

    // Withdraw coach health access consent
    await p0Service.setConsent(CLUB_A_ID, 'u-cust-a', 'coach_health_access', false, null);

    const withoutConsent = await p1Service.listBodyReports(CLUB_A_ID, 'u-coach-a', 'coach', 'cust-a-1');
    expect(withoutConsent).toHaveLength(0);
  });

  it('preserves historical report revision audit history on edits', async () => {
    const reports = await p1Service.listBodyReports(CLUB_A_ID, 'u-admin-a', 'club_admin', 'cust-a-1');
    const target = reports[0]!;
    const prevWeight = target.measurements.weightKg;

    const revised = await p1Service.reviseBodyReport(
      CLUB_A_ID,
      target.id,
      'Kiran Rao',
      'club_admin',
      { ...target.measurements, weightKg: 79.8 },
      'Calibrated scale reading correction',
    );

    expect(revised.revisions).toHaveLength(1);
    expect(revised.revisions[0]!.previousValues.weightKg).toBe(prevWeight);
    expect(revised.revisions[0]!.newValues.weightKg).toBe(79.8);
    expect(revised.measurements.bmi).toBe(calculateBmi(79.8, target.measurements.heightCm));
  });

  it('computes integer-paise sales, commissions, and reverses commissions on refund', async () => {
    expect(calculateSaleTotalPaise(2, 100000, 15000)).toBe(185000);
    expect(calculateCommissionPaise(650000, 500)).toBe(32500);

    const beforeComms = await p1Service.listCommissionsAndPayouts(CLUB_A_ID, 'u-admin-a', 'club_admin');
    expect(beforeComms.commissions[0]!.status).toBe('accrued');

    await p1Service.processRefund(CLUB_A_ID, 'club_admin', 'sale-a-1', 6500);

    const afterComms = await p1Service.listCommissionsAndPayouts(CLUB_A_ID, 'u-admin-a', 'club_admin');
    expect(afterComms.commissions[0]!.status).toBe('reversed');
  });

  it('prevents Super Admin and cross-tenant reads of club financials & health reports', async () => {
    await expect(p1Service.listSales(CLUB_A_ID, 'u-super', 'super_admin')).rejects.toThrow(/Access denied/);
    await expect(p1Service.listBodyReports(CLUB_A_ID, 'u-super', 'super_admin')).rejects.toThrow(/Access denied/);
    await expect(p1Service.listExpenses(CLUB_A_ID, 'customer')).rejects.toThrow(/Access denied/);

    // Customer in Club A sees zero Club B reports
    const crossReports = await p1Service.listBodyReports(CLUB_B_ID, 'u-cust-a', 'customer');
    expect(crossReports).toHaveLength(0);
  });

  it('interprets metric deltas contextually according to wellness goal', () => {
    const muscleGainDrop = interpretMetricDelta('weightKg', -2.0, 'muscle_gain');
    expect(muscleGainDrop.tone).toBe('attention');

    const fatLossDrop = interpretMetricDelta('weightKg', -2.0, 'fat_loss');
    expect(fatLossDrop.tone).toBe('positive');
  });
});
