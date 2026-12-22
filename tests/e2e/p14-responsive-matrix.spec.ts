import { expect, test } from '@playwright/test';

const VIEWPORTS = [
  { width: 320, height: 640 },
  { width: 360, height: 740 },
  { width: 393, height: 851 },
  { width: 430, height: 932 },
  { width: 768, height: 1024 },
  { width: 1024, height: 768 },
  { width: 1366, height: 768 },
  { width: 1920, height: 1080 },
];

test.describe('P14.5 Responsive 8-Viewport, Theme, Large-Text & Accessibility Matrix', () => {
  test('public home and customer dashboard have zero horizontal overflow across 320px-1920px', async ({ page }) => {
    for (const vp of VIEWPORTS) {
      await page.setViewportSize(vp);
      await page.goto('/');
      await expect(page.getByRole('banner')).toBeVisible();
      const pubOverflow = await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth + 1,
      );
      expect(pubOverflow, `Public home overflow at ${vp.width}px`).toBe(false);
    }

    // Login as Customer and sweep all 8 viewports
    await page.setViewportSize({ width: 1366, height: 768 });
    await page.goto('/login');
    await page.getByRole('button', { name: /Aarav Reddy/i }).click();
    await expect(page.getByText(/1\. Progress Tracking/i)).toBeVisible();

    for (const vp of VIEWPORTS) {
      await page.setViewportSize(vp);
      const result = await page.evaluate(() => {
        const overflow = document.documentElement.scrollWidth > window.innerWidth + 1;
        if (!overflow) return { overflow: false, offenders: [] as string[] };
        const w = window.innerWidth;
        const offenders = Array.from(document.querySelectorAll('*'))
          .filter((el) => el.getBoundingClientRect().right > w + 2)
          .slice(0, 5)
          .map((el) => `${el.tagName}.${String(el.className).slice(0, 50)} (r=${Math.round(el.getBoundingClientRect().right)})`);
        return { overflow: true, scrollWidth: document.documentElement.scrollWidth, innerWidth: w, offenders };
      });
      expect(result.overflow, `Customer dashboard overflow at ${vp.width}px: ${JSON.stringify(result)}`).toBe(false);
    }

    // Verify Dark theme & Large-Text mode toggles apply classes cleanly
    await page.setViewportSize({ width: 1366, height: 768 });
    await page.getByRole('button', { name: /Toggle dark theme/i }).click();
    const isDark = await page.evaluate(() => document.documentElement.classList.contains('dark'));
    expect(isDark).toBe(true);
    await page.getByRole('button', { name: /Toggle large text/i }).click();
    const isLarge = await page.evaluate(() => document.documentElement.classList.contains('text-scale-lg'));
    expect(isLarge).toBe(true);

    // Check core public SEO/accessibility meta tags & landmarks (wait for lazy PublicHomePage H1!)
    await page.goto('/');
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    const seo = await page.evaluate(() => ({
      title: document.title.length > 0,
      description: Boolean(document.querySelector('meta[name="description"]')?.getAttribute('content')),
      lang: document.documentElement.getAttribute('lang'),
      h1Count: document.querySelectorAll('h1').length,
      imgsWithoutAlt: Array.from(document.querySelectorAll('img')).filter((i) => !i.hasAttribute('alt')).length,
    }));
    expect(seo.title).toBe(true);
    expect(seo.description).toBe(true);
    expect(seo.lang).toBe('en');
    expect(seo.h1Count).toBeGreaterThanOrEqual(1);
    expect(seo.imgsWithoutAlt).toBe(0);
  });
});
