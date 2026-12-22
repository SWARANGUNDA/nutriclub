import { beforeEach, describe, expect, it } from 'vitest';
import {
  buildDigitalCertificateHtml,
  computeAttendanceStreak,
  computeLoyaltyTier,
  p9Service,
  resetP9Store,
} from '@/services/p9/p9Service';
import { CLUB_A_ID } from '@/services/p0/syntheticStore';

describe('P9 Customer Engagement', () => {
  beforeEach(() => resetP9Store());

  it('computes loyalty tiers and consecutive attendance streaks deterministically', () => {
    expect(computeLoyaltyTier(40).tier).toBe('Starter');
    expect(computeLoyaltyTier(120).tier).toBe('Silver');
    expect(computeLoyaltyTier(300).tier).toBe('Gold');
    expect(computeLoyaltyTier(550).tier).toBe('Platinum');
    expect(computeAttendanceStreak(['2026-12-10', '2026-12-11', '2026-12-12', '2026-12-08'])).toBe(3);
  });

  it('awards daily habit points idempotently (once per day)', async () => {
    const first = await p9Service.saveHabitLog(CLUB_A_ID, 'u-cust-a', {
      logDate: '2026-12-22',
      waterGlasses: 8,
      sleepHours: 7.5,
      stepsCount: 7000,
      mealNotes: 'Balanced meal',
    });
    expect(first.pointsAwarded).toBe(10);

    const replay = await p9Service.saveHabitLog(CLUB_A_ID, 'u-cust-a', {
      logDate: '2026-12-22',
      waterGlasses: 9,
      sleepHours: 8,
      stepsCount: 8000,
      mealNotes: 'Updated',
    });
    expect(replay.pointsAwarded).toBe(0);
  });

  it('builds XSS-safe digital certificates without exposing body metrics', () => {
    const html = buildDigitalCertificateHtml({
      memberName: 'Aarav <script>alert(1)</script>',
      clubName: 'SVH Nutrition Centre',
      achievement: '21-Day Consistency',
      issuedOn: '2026-12-22',
      verificationCode: 'SVH-CERT-TEST1',
    });
    expect(html).not.toContain('<script>');
    expect(html).toContain('SVH-CERT-TEST1');
    expect(html).toContain('no body metrics disclosed');
  });
});
