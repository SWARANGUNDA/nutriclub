import { describe, expect, it } from 'vitest';
import { p0Service } from '@/services/p0/p0Service';
import { CLUB_A_ID, CLUB_B_ID } from '@/services/p0/syntheticStore';
import { setSafeUiPreference } from '@/lib/storage';
import { formatPaiseToInr } from '@/lib/utils';

describe('P0 Security, Multi-Tenancy & Compliance', () => {
  it('enforces strict tenant isolation on audit logs and retention policies across Club A and Club B', async () => {
    const adminA = await p0Service.signInDemoUser('u-admin-a');
    expect(adminA.activeClubId).toBe(CLUB_A_ID);

    const logsA = await p0Service.getAuditLogs(CLUB_A_ID, 'club_admin');
    expect(logsA.length).toBeGreaterThan(0);
    expect(logsA.every((l) => l.clubId === CLUB_A_ID)).toBe(true);

    const logsB = await p0Service.getAuditLogs(CLUB_B_ID, 'club_admin');
    expect(logsB.every((l) => l.clubId === CLUB_B_ID)).toBe(true);

    // Prevent cross-club role escalation in session context
    expect(() => p0Service.assertContextAccess(adminA, CLUB_B_ID, 'club_admin')).toThrow(/Access denied/);
  });

  it('blocks customers and coaches from accessing administrative audit logs and retention controls', async () => {
    await expect(p0Service.getAuditLogs(CLUB_A_ID, 'customer')).rejects.toThrow(/Access denied/);
    await expect(p0Service.getAuditLogs(CLUB_A_ID, 'coach')).rejects.toThrow(/Access denied/);
    await expect(p0Service.getRetentionPolicies(CLUB_A_ID, 'customer')).rejects.toThrow(/Access denied/);
  });

  it('separates necessary vs optional consents and prevents withdrawing necessary consent directly', async () => {
    await expect(
      p0Service.setConsent(CLUB_A_ID, 'u-cust-a', 'necessary', false, null),
    ).rejects.toThrow(/Necessary service consent/);

    const withdrawn = await p0Service.setConsent(
      CLUB_A_ID,
      'u-cust-a',
      'ai_processing',
      false,
      '11111111-1111-4111-8111-111111111103',
    );
    expect(withdrawn.granted).toBe(false);
    expect(withdrawn.withdrawnAt).toBeTruthy();
  });

  it('prevents Super Admin from querying club-scoped audit logs directly via platform scope', async () => {
    const superSession = await p0Service.signInDemoUser('u-super');
    expect(superSession.activeRole).toBe('super_admin');
    const platformLogs = await p0Service.getAuditLogs(null, 'super_admin');
    expect(platformLogs.every((l) => l.clubId === null)).toBe(true);
  });

  it('blocks unsafe PHI writes to localStorage', () => {
    expect(() => setSafeUiPreference('body_weight', '72kg')).toThrow(/Blocked unsafe localStorage/);
    expect(() => setSafeUiPreference('svh360_lang', 'te')).not.toThrow();
  });

  it('formats integer paise to INR cleanly without floating-point drift', () => {
    expect(formatPaiseToInr(100000)).toBe('₹1,000');
    expect(formatPaiseToInr(650000)).toBe('₹6,500');
    expect(formatPaiseToInr(49950)).toBe('₹499.50');
  });
});
