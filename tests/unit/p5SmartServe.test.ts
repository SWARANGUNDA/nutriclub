import { beforeEach, describe, expect, it } from 'vitest';
import { CLUB_A_ID, resetSyntheticDb } from '@/services/p0/syntheticStore';
import { resetP1Store } from '@/services/p1/p1SyntheticData';
import { p5Service } from '@/services/p5/p5Service';
import { resetP5Store } from '@/services/p5/p5SyntheticData';

describe('P5 — SVH SmartServe (Wallet, Deferred Tokens, Concurrency, Offline & Action Centre)', () => {
  beforeEach(() => {
    resetSyntheticDb();
    resetP1Store();
    resetP5Store();
  });

  it('never deducts servings prematurely on token creation and deducts exactly once on SERVED replay', async () => {
    const before = (await p5Service.listWallets(CLUB_A_ID, 'u-cust-a', 'customer', 'cust-a-1'))[0]!;
    const ord = await p5Service.createServingOrder(
      CLUB_A_ID,
      'u-cust-a',
      'customer',
      {
        customerId: 'cust-a-1',
        orderType: 'dine_in',
        sessionSlot: 'morning',
        f1Servings: 1,
        afreshServings: 1,
        shakeFlavour: 'Mango',
        afreshFlavour: 'Ginger',
        specialInstructions: 'Less ice',
      },
      'idem-test-001',
    );

    // Idempotent replay returns same order
    const replay = await p5Service.createServingOrder(
      CLUB_A_ID,
      'u-cust-a',
      'customer',
      {
        customerId: 'cust-a-1',
        orderType: 'dine_in',
        sessionSlot: 'morning',
        f1Servings: 1,
        afreshServings: 1,
        shakeFlavour: 'Mango',
        afreshFlavour: 'Ginger',
      },
      'idem-test-001',
    );
    expect(replay.id).toBe(ord.id);

    // Still ZERO deduction before SERVED
    const mid = (await p5Service.listWallets(CLUB_A_ID, 'u-cust-a', 'customer', 'cust-a-1'))[0]!;
    expect(mid.f1Remaining).toBe(before.f1Remaining);
    expect(mid.afreshRemaining).toBe(before.afreshRemaining);

    await p5Service.advanceOrderStatus(CLUB_A_ID, 'coach', ord.id, 'PREPARING');
    await p5Service.advanceOrderStatus(CLUB_A_ID, 'coach', ord.id, 'READY');
    await p5Service.advanceOrderStatus(CLUB_A_ID, 'coach', ord.id, 'SERVED');
    // Double-SERVED replay must be idempotent
    await p5Service.advanceOrderStatus(CLUB_A_ID, 'coach', ord.id, 'SERVED');

    const after = (await p5Service.listWallets(CLUB_A_ID, 'u-cust-a', 'customer', 'cust-a-1'))[0]!;
    expect(after.f1Remaining).toBe(before.f1Remaining - 1);
    expect(after.afreshRemaining).toBe(before.afreshRemaining - 1);
  });

  it('supports cancellation without deduction and guest orders without membership link', async () => {
    const before = (await p5Service.listWallets(CLUB_A_ID, 'u-cust-a', 'customer', 'cust-a-1'))[0]!;
    const pre = await p5Service.createServingOrder(CLUB_A_ID, 'u-cust-a', 'customer', {
      customerId: 'cust-a-1',
      orderType: 'pre_arrival',
      sessionSlot: 'evening',
      f1Servings: 1,
      afreshServings: 0,
      shakeFlavour: 'Kulfi',
      afreshFlavour: '',
    });
    const cancelled = await p5Service.advanceOrderStatus(CLUB_A_ID, 'club_admin', pre.id, 'CANCELLED', 'Member late');
    expect(cancelled.status).toBe('CANCELLED');
    expect((await p5Service.listWallets(CLUB_A_ID, 'u-cust-a', 'customer', 'cust-a-1'))[0]!.f1Remaining).toBe(
      before.f1Remaining,
    );

    const guest = await p5Service.createServingOrder(CLUB_A_ID, 'u-admin-a', 'club_admin', {
      guestName: 'Walk-in Guest',
      orderType: 'guest',
      sessionSlot: 'morning',
      f1Servings: 1,
      afreshServings: 1,
      shakeFlavour: 'French Vanilla',
      afreshFlavour: 'Lemon',
    });
    expect(guest.membershipId).toBeNull();
    const servedGuest = await p5Service.advanceOrderStatus(CLUB_A_ID, 'club_admin', guest.id, 'SERVED');
    expect(servedGuest.status).toBe('SERVED');
  });

  it('handles membership freeze/resume validity extension and partial payment dues', async () => {
    const initial = (await p5Service.listWallets(CLUB_A_ID, 'u-admin-a', 'club_admin', 'cust-a-1'))[0]!;
    const frozen = await p5Service.freezeMembership(CLUB_A_ID, 'club_admin', initial.membershipId, 'Out of town');
    expect(frozen.frozenAt).toBeTruthy();

    await expect(
      p5Service.createServingOrder(CLUB_A_ID, 'u-cust-a', 'customer', {
        customerId: 'cust-a-1',
        orderType: 'takeaway',
        sessionSlot: 'morning',
        f1Servings: 1,
        afreshServings: 1,
        shakeFlavour: 'Mango',
        afreshFlavour: 'Lemon',
      }),
    ).rejects.toThrow(/frozen/);

    const resumed = await p5Service.resumeMembership(CLUB_A_ID, 'club_admin', initial.membershipId, 3);
    expect(resumed.daysExtended).toBe(3);
    expect(resumed.wallet.totalFrozenDays).toBe(3);

    await p5Service.recordPartialPayment(CLUB_A_ID, 'club_admin', initial.membershipId, {
      amountRupees: 1500,
      method: 'upi_manual',
      referenceNo: 'UTR-CLEAR-1500',
    });
    const cleared = (await p5Service.listWallets(CLUB_A_ID, 'u-admin-a', 'club_admin', 'cust-a-1'))[0]!;
    expect(cleared.amountDuePaise).toBe(0);
    expect(cleared.paidPaise).toBe(650000);
  });

  it('queues offline check-ins, detects duplicate session conflicts, and syncs cleanly', async () => {
    p5Service.queueOfflineCheckIn({
      idempotencyKey: 'off-key-1',
      clubId: CLUB_A_ID,
      customerId: 'cust-a-1',
      customerName: 'Aarav',
      sessionSlot: 'evening',
      attendanceType: 'member',
    });
    const dup = p5Service.queueOfflineCheckIn({
      idempotencyKey: 'off-key-2',
      clubId: CLUB_A_ID,
      customerId: 'cust-a-1',
      customerName: 'Aarav',
      sessionSlot: 'evening',
      attendanceType: 'member',
    });
    expect(dup.syncStatus).toBe('conflict');

    const res = await p5Service.syncOfflineQueue(CLUB_A_ID, 'u-admin-a', 'club_admin');
    expect(res.synced).toBe(1);
    p5Service.resolveOfflineConflict('off-key-2', 'discard');
    expect(p5Service.listOfflineQueue(CLUB_A_ID).some((q) => q.idempotencyKey === 'off-key-2')).toBe(false);
  });

  it('computes real Daily Admin Action Centre metrics strictly for club_admin', async () => {
    await expect(p5Service.getDailyActionCentre(CLUB_A_ID, 'customer')).rejects.toThrow(/Access denied/);
    const stats = await p5Service.getDailyActionCentre(CLUB_A_ID, 'club_admin');
    expect(stats.activeMemberships).toBeGreaterThanOrEqual(2);
    expect(stats.outstandingDuesPaise).toBe(150000);
    expect(stats.pendingPrepOrders).toBeGreaterThanOrEqual(1);
  });
});
