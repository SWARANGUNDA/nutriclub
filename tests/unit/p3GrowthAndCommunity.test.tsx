import { describe, expect, it } from 'vitest';
import { p0Service } from '@/services/p0/p0Service';
import { CLUB_A_ID } from '@/services/p0/syntheticStore';
import { p3Service } from '@/services/p3/p3Service';

describe('P3 Growth, Offers Carousel, Challenges, CRM & Result Stories', () => {
  it('excludes expired offers from active carousel campaigns and prevents duplicate redemptions', async () => {
    const active = await p3Service.listActiveCampaigns(CLUB_A_ID, '2026-12-11');
    expect(active.offers.some((o) => o.id === 'off-a-expired')).toBe(false);
    expect(active.offers.length).toBeGreaterThan(0);

    await p3Service.activateOffer(CLUB_A_ID, 'off-a-1', 'u-cust-a');
    await expect(p3Service.activateOffer(CLUB_A_ID, 'off-a-1', 'u-cust-a')).rejects.toThrow(
      /already activated/,
    );
  });

  it('blocks unsafe rapid weight-loss competitions', async () => {
    await expect(
      p3Service.createChallenge(CLUB_A_ID, 'club_admin', {
        title: 'Rapid Weight Loss 10 kg in 7 days',
        description: 'Crash diet race',
        durationDays: 7,
        rulesText: 'Starve',
        startDate: '2026-12-12',
        endDate: '2026-12-19',
      }),
    ).rejects.toThrow(/prohibited/);
  });

  it('hides published result stories immediately when publication consent is withdrawn', async () => {
    const before = await p3Service.listPublishedStories(CLUB_A_ID);
    expect(before.some((s) => s.userId === 'u-cust-a')).toBe(true);

    await p0Service.setConsent(CLUB_A_ID, 'u-cust-a', 'public_stories', false, null);

    const after = await p3Service.listPublishedStories(CLUB_A_ID);
    expect(after.some((s) => s.userId === 'u-cust-a')).toBe(false);
  });

  it('creates Lead CRM records from public trial bookings and attributes referral codes', async () => {
    const lead = await p3Service.submitPublicTrialBooking({
      clubId: CLUB_A_ID,
      fullName: 'Vikram Joshi',
      phone: '+91-9000008888',
      email: 'vikram@demo.local',
      preferredTrialDate: '2026-12-18',
      referralCode: 'SVH-AARAV10',
    });
    expect(lead.source).toBe('referral');
    expect(lead.status).toBe('trial_booked');

    const ref = await p3Service.getOrCreateReferralCode(CLUB_A_ID, 'u-cust-a', 'Aarav');
    expect(ref.conversionsCount).toBe(2);
  });
});
