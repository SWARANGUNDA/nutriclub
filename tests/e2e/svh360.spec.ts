import { expect, test, type Page } from '@playwright/test';

async function clickNavLink(page: Page, pattern: RegExp) {
  const direct = page.getByRole('link', { name: pattern }).first();
  if (await direct.isVisible().catch(() => false)) {
    await direct.click();
    return;
  }
  const menuBtn = page.getByRole('button', { name: /Toggle mobile menu/i });
  if (await menuBtn.isVisible().catch(() => false)) {
    await menuBtn.click();
  }
  await page.getByRole('link', { name: pattern }).first().click();
}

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

  test('customer in Club A sees strict 3-section dashboard, carousel, SmartServe wallet & route guards', async ({ page }) => {
    await page.goto('/login');
    await page.getByRole('button', { name: /Aarav Reddy/i }).click();
    await expect(page.getByText(/1\. Progress Tracking/i)).toBeVisible();
    await expect(page.getByText(/2\. Attendance & Serving Balance/i)).toBeVisible();
    await expect(page.getByText(/3\. Body Analysis Report History/i)).toBeVisible();
    await expect(page.getByRole('region', { name: /Promotional Carousel/i })).toBeVisible();

    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
    expect(overflow).toBe(false);

    // SmartServe Digital Wallet contextual button works
    await page.getByRole('link', { name: /Wallet & Order Token/i }).click();
    await expect(page.getByRole('heading', { name: /SVH SmartServe/i })).toBeVisible();
    await expect(page.getByText(/MEM-AARAV01/i)).toBeVisible();

    // Verify route guard redirects Customer away from confidential Club Admin business ledger
    await page.goto('/admin/business');
    await expect(page).toHaveURL(/\/app\/dashboard/);
  });

  test('customer in Club B (Hindi UI) is isolated from Club A products', async ({ page }) => {
    await page.goto('/login');
    await page.getByRole('button', { name: /Rohit Verma/i }).click();
    await expect(page.getByText(/Welcome, Rohit Verma/i)).toBeVisible();
    // V2 P11: Products lives inside Quick Member Actions FAB (keeping primary nav strictly 3 items)
    await page.getByRole('button', { name: /Quick member actions/i }).click();
    await page.getByRole('link', { name: /Products Catalog/i }).click();
    await expect(page.getByText(/Formula 1 Nutritional Shake Mix/i)).toBeVisible();
    await expect(page.getByText(/Personalised Protein Powder/i)).toHaveCount(0);
  });

  test('coach (Telugu UI) accesses My Network and Food Plate Scanner inside AI Wellness hub', async ({ page }) => {
    await page.goto('/login');
    await page.getByRole('button', { name: /Priya Sharma/i }).click();
    await expect(page.getByText(/Welcome, Priya Sharma/i)).toBeVisible();
    // Telugu label "నా నెట్‌వర్క్" for My Network nav link
    await clickNavLink(page, /My Network|నా నెట్‌వర్క్|मेरा नेटवर्क/i);
    await expect(page.getByRole('heading', { name: /My Coach Network/i })).toBeVisible();

    // Telugu label "ఏఐ వెల్‌నెస్" for AI Wellness nav link
    await clickNavLink(page, /AI Wellness|ఏఐ వెల్‌నెస్|एआई वेलनेस/i);
    await page.getByRole('tab', { name: /Food Plate Analyser/i }).click();
    await expect(page.getByText(/Cross-Device Food Plate Scanner/i)).toBeVisible();
  });

  test('club admin completes MFA gate and navigates Action Centre, SmartServe queue & business ledger', async ({ page }) => {
    await page.goto('/login');
    await page.getByRole('button', { name: /Kiran Rao/i }).click();
    await expect(page.getByLabel(/6-digit Authenticator Code/i)).toBeVisible();
    await page.getByLabel(/6-digit Authenticator Code/i).fill('123456');
    await page.getByRole('button', { name: /Verify & Continue/i }).click();

    await expect(page.getByRole('heading', { name: /Daily Admin Action Centre/i })).toBeVisible();
    await page.getByRole('link', { name: /SmartServe Queue/i }).click();
    await expect(page.getByRole('heading', { name: /SVH SmartServe/i })).toBeVisible();

    await clickNavLink(page, /Management|నిర్వహణ|प्रबंधन/i);
    await expect(page.getByRole('heading', { name: /Club Operations Management/i })).toBeVisible();
    await clickNavLink(page, /Business|వ్యాపారం|व्यवसाय/i);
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
