import { expect, test } from '@playwright/test';

test.describe('SVH 360 Multi-Tenant E2E, Role Boundaries & Responsive Suite', () => {
  test('public website loads cleanly with landmarks and allows trial booking without overflow', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByRole('heading', { name: /Daily nutrition club guidance/i })).toBeVisible();
    await expect(page.getByRole('banner')).toBeVisible();
    await expect(page.getByRole('main')).toBeVisible();

    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
    expect(overflow).toBe(false);

    await page.getByRole('link', { name: /Book a 4-Day Trial/i }).click();
    await expect(page.getByRole('heading', { name: /Book a 4-Day Club Trial/i })).toBeVisible();
  });

  test('customer in Club A sees strict 3-section dashboard, carousel, and no confidential admin routes', async ({ page }) => {
    await page.goto('/login');
    await page.getByRole('button', { name: /Aarav Reddy/i }).click();
    await expect(page.getByText(/1\. Progress Tracking/i)).toBeVisible();
    await expect(page.getByText(/2\. Attendance & Serving Balance/i)).toBeVisible();
    await expect(page.getByText(/3\. Body Analysis Report History/i)).toBeVisible();
    await expect(page.getByRole('region', { name: /Promotional Carousel/i })).toBeVisible();

    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
    expect(overflow).toBe(false);

    // Verify route guard redirects Customer away from confidential Club Admin business ledger
    await page.goto('/admin/business');
    await expect(page).toHaveURL(/\/app\/dashboard/);
  });

  test('customer in Club B is isolated from Club A offers and products', async ({ page }) => {
    await page.goto('/login');
    await page.getByRole('button', { name: /Rohit Verma/i }).click();
    await expect(page.getByText(/VitalGreen Wellness Club/i)).toBeVisible();
    await page.getByRole('link', { name: /Products/i }).click();
    await expect(page.getByText(/Formula 1 Nutritional Shake Mix/i)).toBeVisible();
    await expect(page.getByText(/Personalised Protein Powder/i)).toHaveCount(0);
  });

  test('coach accesses My Network and Food Plate Scanner inside AI Wellness hub', async ({ page }) => {
    await page.goto('/login');
    await page.getByRole('button', { name: /Priya Sharma/i }).click();
    await page.getByRole('link', { name: /My Network/i }).click();
    await expect(page.getByRole('heading', { name: /My Coach Network/i })).toBeVisible();

    await page.getByRole('link', { name: /AI Wellness/i }).click();
    await page.getByRole('tab', { name: /Food Plate Analyser/i }).click();
    await expect(page.getByText(/Cross-Device Food Plate Scanner/i)).toBeVisible();
  });

  test('club admin completes MFA gate and manages club operations & business ledger', async ({ page }) => {
    await page.goto('/login');
    await page.getByRole('button', { name: /Kiran Rao/i }).click();
    await expect(page.getByLabel(/6-digit Authenticator Code/i)).toBeVisible();
    await page.getByLabel(/6-digit Authenticator Code/i).fill('123456');
    await page.getByRole('button', { name: /Verify & Continue/i }).click();

    await expect(page.getByRole('heading', { name: /Club Admin Dashboard/i })).toBeVisible();
    await page.getByRole('link', { name: /Management/i }).click();
    await expect(page.getByRole('heading', { name: /Club Operations Management/i })).toBeVisible();
    await page.getByRole('link', { name: /Business/i }).click();
    await expect(page.getByRole('heading', { name: /Confidential Club Business/i })).toBeVisible();
  });

  test('super admin completes MFA gate, sees SaaS analytics, and is blocked from private club business routes', async ({ page }) => {
    await page.goto('/login');
    await page.getByRole('button', { name: /Super Admin/i }).click();
    await expect(page.getByLabel(/6-digit Authenticator Code/i)).toBeVisible();
    await page.getByLabel(/6-digit Authenticator Code/i).fill('654321');
    await page.getByRole('button', { name: /Verify & Continue/i }).click();

    await expect(page.getByRole('heading', { name: /Platform Overview \(Super Admin\)/i })).toBeVisible();
    await expect(page.getByText(/Zero Health-Data Access/i)).toBeVisible();

    await page.evaluate(() => {
      window.history.pushState({}, '', '/admin/business');
      window.dispatchEvent(new PopStateEvent('popstate'));
    });
    await expect(page).toHaveURL(/\/platform\/overview/);
  });
});
