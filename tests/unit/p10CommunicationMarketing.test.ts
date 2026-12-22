import { beforeEach, describe, expect, it } from 'vitest';
import {
  buildWhatsappDeepLink,
  p10Service,
  renderWhatsappTemplate,
  resetP10Store,
} from '@/services/p10/p10Service';
import { CLUB_A_ID } from '@/services/p0/syntheticStore';

describe('P10 Communication & Marketing', () => {
  beforeEach(() => resetP10Store());

  it('builds free assisted wa.me deep-links with normalized Indian numbers and placeholder interpolation', () => {
    const rendered = renderWhatsappTemplate('Hi {{name}}, welcome to {{club}}!', {
      name: 'Aarav',
      club: 'SVH Nutrition Centre',
    });
    expect(rendered).toBe('Hi Aarav, welcome to SVH Nutrition Centre!');
    const url = buildWhatsappDeepLink('9000001001', rendered);
    expect(url.startsWith('https://wa.me/919000001001?text=')).toBe(true);
    expect(url).toContain('SVH%20Nutrition%20Centre');
  });

  it('enforces mandatory manual approval before marketing drafts can be published', async () => {
    const draft = await p10Service.createDraft(CLUB_A_ID, 'club_admin', {
      channel: 'instagram_post',
      language: 'en',
      title: 'Test Post',
      contentText: 'Healthy active morning community.',
    });
    expect(draft.approvalStatus).toBe('draft');

    await expect(
      p10Service.setDraftStatus(CLUB_A_ID, 'club_admin', 'u-admin-a', draft.id, 'published'),
    ).rejects.toThrow(/Manual approval is required/i);

    const approved = await p10Service.setDraftStatus(CLUB_A_ID, 'club_admin', 'u-admin-a', draft.id, 'approved');
    expect(approved.approvalStatus).toBe('approved');
    const published = await p10Service.setDraftStatus(CLUB_A_ID, 'club_admin', 'u-admin-a', draft.id, 'published');
    expect(published.approvalStatus).toBe('published');
  });
});
