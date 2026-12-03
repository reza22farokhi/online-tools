import { test, expect } from '@playwright/test';
for (const path of ['/', '/tools/json-formatter/', '/blog/']) {
  test(`${path} does not load advertising or tracking providers`, async ({ page }) => {
    const thirdPartyRequests: string[] = [];
    page.on('request', request => {
      try {
        const url = new URL(request.url());
        if (/yektanet|tapsell|mediaad|triboon|doubleclick|googlesyndication|adservice/i.test(url.hostname + url.pathname)) thirdPartyRequests.push(request.url());
      } catch { /* Ignore malformed request URLs. */ }
    });
    await page.goto(path);
    await expect(page.locator('body')).toBeVisible();
    await expect(page.locator('[aria-label="Advertisement"], [id^="ynpos-"], [class*="yektanet-slot"]')).toHaveCount(0);
    await page.waitForTimeout(1200);
    expect(thirdPartyRequests).toEqual([]);
  });
}
