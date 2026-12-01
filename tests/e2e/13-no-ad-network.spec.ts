import { test, expect } from '@playwright/test';

const YEKTA_NET_BOOTSTRAP = 'https://cdn.yektanet.ir/superscript-v2/Cg1anVr4/native-49280/yn_pub.js';

test('Yektanet bootstrap is requested by default without a consent interaction', async ({ page }) => {
  const providerRequests: string[] = [];
  await page.route('https://cdn.yektanet.ir/**', route => route.abort());
  page.on('request', request => {
    if (request.url() === YEKTA_NET_BOOTSTRAP) providerRequests.push(request.url());
  });

  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto('/?lang=fa');
  await expect(page.locator('body')).toBeVisible();
  await expect(page.locator('#ad-consent')).toHaveCount(0);
  await expect(page.locator('#ynpos-21471')).toHaveCount(1);
  await expect.poll(() => providerRequests.length).toBe(1);

  const dimensions = await page.evaluate(() => ({
    viewportWidth: document.documentElement.clientWidth,
    documentWidth: document.documentElement.scrollWidth
  }));
  expect(dimensions.documentWidth).toBeLessThanOrEqual(dimensions.viewportWidth);
});

test('local Lighthouse flag skips third-party ad runtime while retaining the ad slot', async ({ page }) => {
  const providerRequests: string[] = [];
  page.on('request', request => {
    if (request.url() === YEKTA_NET_BOOTSTRAP) providerRequests.push(request.url());
  });

  await page.goto('/?lang=fa&lhci=1');
  await expect(page.locator('body')).toBeVisible();
  await expect(page.locator('#ynpos-21471')).toHaveCount(1);
  await expect.poll(() => providerRequests.length).toBe(0);
});

test('legacy rejected consent does not suppress default advertising bootstrap', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('pot.ad-consent', JSON.stringify({ version: 1, choice: 'rejected' }));
  });
  const providerRequests: string[] = [];
  await page.route('https://cdn.yektanet.ir/**', route => route.abort());
  page.on('request', request => {
    if (request.url() === YEKTA_NET_BOOTSTRAP) providerRequests.push(request.url());
  });
  await page.goto('/?lang=en');
  await expect(page.locator('body')).toBeVisible();
  await expect.poll(() => providerRequests.length).toBe(1);
});

test('English and Persian layouts retain accessible ad placement slots', async ({ page }) => {
  await page.goto('/?lang=en');
  await expect(page.locator('body')).toBeVisible();
  await expect(page.locator('[data-lang-toggle]').first()).toBeVisible();
  await expect(page.locator('#ynpos-21471')).toBeAttached();
  await expect(page.locator('#ynpos-21471')).toHaveAttribute('aria-label', 'Advertisement');

  await page.locator('[data-lang-toggle]').first().click();
  await expect(page.locator('html')).toHaveAttribute('lang', 'fa');
  await expect(page.locator('#ynpos-21471')).toBeAttached();
  await expect(page.locator('#ynpos-21471')).toHaveAttribute('data-lang-fa', 'تبلیغ');
});
