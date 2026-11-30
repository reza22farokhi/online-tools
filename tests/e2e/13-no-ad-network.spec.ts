import { test, expect } from '@playwright/test';

const AD_NETWORK_MARKERS = /yektanet|tapsell|mediaad|ynpos-/i;
const LOCAL_CONSENT_LOADER = '/scripts/yektanet-loader.js';

function isThirdPartyAdRequest(url: string): boolean {
  const parsed = new URL(url);
  return AD_NETWORK_MARKERS.test(url) && parsed.pathname !== LOCAL_CONSENT_LOADER;
}

test('site loads without ad consent and makes no third-party advertising requests', async ({ page }) => {
  const adNetworkRequests: string[] = [];
  page.on('request', request => {
    if (isThirdPartyAdRequest(request.url())) adNetworkRequests.push(request.url());
  });

  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto('/?lang=fa');
  await expect(page.locator('body')).toBeVisible();

  // Local placement containers are allowed; provider resources must remain absent until consent.
  await expect(page.locator(`script[src="${LOCAL_CONSENT_LOADER}"]`)).toHaveCount(1);
  const providerResourceReferences = await page.locator('script[src], iframe[src]').evaluateAll(nodes =>
    nodes.map(node => (node as HTMLScriptElement | HTMLIFrameElement).src)
      .filter(src => /yektanet|tapsell|mediaad/i.test(src) && !src.includes('/scripts/yektanet-loader.js'))
  );
  expect(providerResourceReferences).toEqual([]);
  await expect(page.locator('#ynpos-21471')).toHaveCount(1);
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
    if (isThirdPartyAdRequest(request.url())) adNetworkRequests.push(request.url());
  });

  await page.goto('/?lang=en');
  await expect(page.locator('body')).toBeVisible();
  await expect(page.locator(`script[src="${LOCAL_CONSENT_LOADER}"]`)).toHaveCount(1);
  expect(adNetworkRequests).toEqual([]);
});

test('English and Persian layouts remain usable with consent-gated ad slots', async ({ page }) => {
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

test('explicit acceptance requests the Yektanet bootstrap exactly once', async ({ page }) => {
  const providerRequests: string[] = [];
  await page.route('https://cdn.yektanet.ir/**', route => route.abort());
  page.on('request', request => {
    if (request.url().startsWith('https://cdn.yektanet.ir/superscript-v2/Cg1anVr4/')) {
      providerRequests.push(request.url());
    }
  });

  await page.goto('/?lang=en');
  await expect(page.locator('#ad-consent')).toBeVisible();
  await page.locator('#ad-consent-accept').click();

  await expect.poll(() => providerRequests.length).toBe(1);
  expect(providerRequests[0]).toContain('/native-49280/yn_pub.js');
  await page.evaluate(() => window.dispatchEvent(new CustomEvent('ad-consent-change', {
    detail: { choice: 'accepted' }
  })));
  expect(providerRequests).toHaveLength(1);
});
