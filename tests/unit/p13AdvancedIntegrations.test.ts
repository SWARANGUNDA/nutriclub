import { beforeEach, describe, expect, it } from 'vitest';
import { buildTallyLedgerCsv, INTEGRATION_ADAPTERS, p13Service, resetP13Store } from '@/services/p13/p13Service';
import { getBluetoothScaleAvailability } from '@/services/p13/bluetoothScaleAdapter';
import { CLUB_A_ID } from '@/services/p0/syntheticStore';

describe('P13 Advanced Integrations', () => {
  beforeEach(() => resetP13Store());

  it('searches regional Indian food reference DB accurately and reports honest adapter statuses', () => {
    const telugu = p13Service.searchIndianFoods('pesarattu');
    expect(telugu.length).toBe(1);
    expect(telugu[0]?.proteinG).toBeGreaterThan(7);

    const ble = getBluetoothScaleAvailability();
    expect(typeof ble.supported).toBe('boolean');
    expect(INTEGRATION_ADAPTERS.some((a) => a.adapterKey === 'webhook_api' && a.status === 'external_dependency_pending')).toBe(true);
  });

  it('generates Tally-compatible CSV rows safely from integer paise and supports family/messages', async () => {
    const csv = buildTallyLedgerCsv([
      { date: '2026-12-22', voucherType: 'Receipt', ledgerName: 'Monthly Plan', amountPaise: 650000, reference: 'SVH-01' },
    ]);
    expect(csv).toContain('6500.00');
    expect(csv).toContain('"Monthly Plan"');

    const group = await p13Service.addFamilyMember(CLUB_A_ID, 'fam-1', 'Kiran Jr', 'Son');
    expect(group.members.length).toBe(3);

    const msg = await p13Service.sendMessage(CLUB_A_ID, 'u-coach-a', 'Priya', 'u-cust-a', 'Stay hydrated!');
    expect(msg.bodyText).toBe('Stay hydrated!');
  });
});
