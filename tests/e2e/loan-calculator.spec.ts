import { test, expect } from '@playwright/test';

test('loan calculator computes a fixed payment and amortization schedule', async ({ page }) => {
  await page.goto('/tools/loan-calculator/?lang=en');
  await expect(page.locator('#lc-results')).toBeHidden();
  await page.locator('#lc-principal').fill('100000');
  await page.locator('#lc-rate').fill('12');
  await page.locator('#lc-months').fill('12');

  await expect(page.locator('#lc-results')).toBeVisible();
  await expect(page.locator('#lc-payment')).toContainText('8,884.88');
  await expect(page.locator('#lc-payoff-months')).toHaveText('12');
  await expect(page.locator('#lc-schedule tbody tr')).toHaveCount(12);
  await expect(page.locator('#lc-total-interest')).not.toHaveText('—');
});

test('loan calculator shows the effect of extra monthly principal payments', async ({ page }) => {
  await page.goto('/tools/loan-calculator/?lang=en');
  await page.locator('#lc-principal').fill('100000');
  await page.locator('#lc-rate').fill('12');
  await page.locator('#lc-months').fill('60');
  const standardPayoff = Number(await page.locator('#lc-payoff-months').textContent());

  await page.locator('#lc-extra').fill('1000');
  const acceleratedPayoff = Number(await page.locator('#lc-payoff-months').textContent());
  expect(acceleratedPayoff).toBeLessThan(standardPayoff);
  await expect(page.locator('#lc-interest-saved')).not.toHaveText('—');
  await expect(page.locator('#lc-schedule tbody tr').last()).toContainText('0.00');
});

test('loan calculator exports the complete schedule and rejects invalid values', async ({ page }) => {
  await page.goto('/tools/loan-calculator/?lang=en');
  await page.locator('#lc-principal').fill('100000');
  await page.locator('#lc-rate').fill('12');
  await page.locator('#lc-months').fill('12');

  const downloadPromise = page.waitForEvent('download');
  await page.locator('#lc-export').click();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toMatch(/loan-amortization.*\.csv$/);

  await page.locator('#lc-principal').fill('0');
  await expect(page.locator('#lc-error')).toContainText('greater than zero');
  await expect(page.locator('#lc-results')).toBeHidden();
});

test('loan calculator localizes in Persian and stays within a mobile viewport', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto('/tools/loan-calculator/?lang=fa');
  await expect(page.locator('h1')).toContainText('وام');
  await page.locator('#lc-principal').fill('100000');
  await page.locator('#lc-rate').fill('0');
  await page.locator('#lc-months').fill('10');
  await expect(page.locator('#lc-payment')).toContainText('۱۰٬۰۰۰');
  const dimensions = await page.evaluate(() => ({
    viewport: document.documentElement.clientWidth,
    document: document.documentElement.scrollWidth
  }));
  expect(dimensions.document).toBeLessThanOrEqual(dimensions.viewport);
});
