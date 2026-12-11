import { expect, test } from '@playwright/test';

test.describe('SVH 360 End-to-End Smoke & Responsive Layout', () => {
  test('public website loads cleanly and allows trial booking without horizontal overflow', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByRole('heading', { name: /Daily nutrition club guidance/i })).toBeVisible();

    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
    expect(overflow).toBe(false);

    await page.getByRole('link', { name: /Book a 4-Day Trial/i }).click();
    await expect(page.getByRole('heading', { name: /Book a 4-Day Club Trial/i })).toBeVisible();
  });

  test('customer demo sign-in displays strict 3-section dashboard and carousel', async ({ page }) => {
    await page.goto('/login');
    await page.getByRole('button', { name: /Aarav Reddy/i }).click();
    await expect(page.getByText(/1\. Progress Tracking/i)).toBeVisible();
    await expect(page.getByText(/2\. Attendance & Serving Balance/i)).toBeVisible();
    await expect(page.getByText(/3\. Body Analysis Report History/i)).toBeVisible();
    await expect(page.getByRole('region', { name: /Promotional Carousel/i })).toBeVisible();
  });
});
