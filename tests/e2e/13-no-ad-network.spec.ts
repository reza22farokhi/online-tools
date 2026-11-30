import { test, expect } from '@playwright/test';

const AD_NETWORK_MARKERS = /yektanet|tapsell|mediaad|ynpos-/i;

test('site loads without ad consent and makes no third-party advertising requests', async ({ page }) => {
  const adNetworkRequests: string[] = [];
  page.on('request', request => {
    if (AD_NETWORK_MARKERS.test(request.url())) adNetworkRequests.push(request.url());
  });

  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto('/?lang=fa');
  await expect(page.locator('body')).toBeVisible();

  // The consent-gated local loader is expected; provider scripts and placements are not.
  await expect(page.locator('script[src="/scripts/yektanet-loader.js"]')).toHaveCount(1);
  const providerOrPlacementReferences = await page.locator(
    'script[src], iframe[src], [id], [class]'
  ).evaluateAll(nodes => nodes.flatMap(node =>
    ['src', 'id', 'class'].map(attribute => node.getAttribute(attribute) ?? '')
  ).filter(value =>
    /tapsell|mediaad|ynpos-/i.test(value) ||
    (/yektanet/i.test(value) && !value.endsWith('/scripts/yektanet-loader.js'))
  ));
  expect(providerOrPlacementReferences).toEqual([]);
  expect(adNetworkRequests).toEqual([]);

  const dimensions = await page.evaluate(() => ({
    viewportWidth: document.documentElement.clientWidth,
    documentWidth: document.documentElement.scrollWidth
  }));
  expect(dimensions.documentWidth).toBeLessThanOrEqual(dimensions.viewportWidth);
});

test('explicitly rejected ad consent never requests an advertising provider', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('pot.ad-consent', JSON.stringify({
      version: 1,
      choice: 'rejected',
      timestamp: Date.now()
    }));
  });

  const adNetworkRequests: string[] = [];
  page.on('request', request => {
    if (AD_NETWORK_MARKERS.test(request.url())) adNetworkRequests.push(request.url());
  });

  await page.goto('/?lang=en');
  await expect(page.locator('body')).toBeVisible();
  await expect(page.locator('script[src="/scripts/yektanet-loader.js"]')).toHaveCount(1);
  expect(adNetworkRequests).toEqual([]);
});

test('English and Persian layouts remain usable without advertising placements', async ({ page }) => {
  await page.goto('/?lang=en');
  await expect(page.locator('body')).toBeVisible();
  await expect(page.locator('[data-lang-toggle]').first()).toBeVisible();
  await expect(page.locator('[id*="ynpos"], [class*="yektanet"], [class*="tapsell"], [class*="mediaad"]')).toHaveCount(0);

  await page.locator('[data-lang-toggle]').first().click();
  await expect(page.locator('html')).toHaveAttribute('lang', 'fa');
  await expect(page.locator('[id*="ynpos"], [class*="yektanet"], [class*="tapsell"], [class*="mediaad"]')).toHaveCount(0);
});
