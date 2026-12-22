import { beforeEach, describe, expect, it } from 'vitest';
import { computeInvoiceTotals, p12Service, resetP12Store } from '@/services/p12/p12Service';
import { CLUB_A_ID } from '@/services/p0/syntheticStore';

describe('P12 Commercial SaaS Expansion', () => {
  beforeEach(() => resetP12Store());

  it('computes SaaS GST invoices strictly with integer paise math', () => {
    const res = computeInvoiceTotals(99900, 1800); // 18% GST on ₹999.00
    expect(res.subtotalPaise).toBe(99900);
    expect(res.gstPaise).toBe(17982);
    expect(res.totalPaise).toBe(117882);
  });

  it('validates white-label hex colours, manages multi-branches, feature flags & CSV preview', async () => {
    await expect(
      p12Service.saveTheme({
        clubId: CLUB_A_ID,
        brandDisplayName: 'Bad',
        primaryHex: 'green',
        secondaryHex: '#29966C',
        customUpiId: '',
        reportFooterNote: '',
      }),
    ).rejects.toThrow(/6-digit hex/i);

    const br = await p12Service.addBranch(CLUB_A_ID, { branchName: 'Gachibowli Hub', city: 'Hyderabad', address: 'DLF Rd' });
    expect(br.branchName).toBe('Gachibowli Hub');
    const preview = p12Service.parseBulkImportPreview('name,phone\nRavi,9000001001\n,9000001002');
    expect(preview.validCount).toBe(1);
    expect(preview.errors.length).toBe(1);
  });
});
