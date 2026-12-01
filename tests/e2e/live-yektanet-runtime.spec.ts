import { test, expect } from '@playwright/test';

const SITE = 'https://abzar-tools.ir';
const BOOTSTRAP = 'https://cdn.yektanet.ir/superscript-v2/Cg1anVr4/native-49280/yn_pub.js';

for (const route of [
  { path: '/', slot: '#ynpos-21471' },
  { path: '/tools/json-formatter/', slot: '#ynpos-21470' },
]) {
  test(`production ${route.path} loads Yektanet bootstrap without CSP violations`, async ({ page }) => {
    const providerResponses: number[] = [];
    const yektanetCspViolations: string[] = [];

    page.on('response', response => {
      if (response.url().startsWith(BOOTSTRAP)) providerResponses.push(response.status());
    });
    page.on('console', message => {
      const value = message.text();
      if (
        message.type() === 'error' &&
        /content security policy|refused to (load|connect|frame)/i.test(value) &&
        /yektanet/i.test(value)
      ) {
        yektanetCspViolations.push(value);
      }
    });

    const response = await page.goto(`${SITE}${route.path}`, { waitUntil: 'domcontentloaded' });
    expect(response?.status(), `${route.path} must be available in production`).toBe(200);
    await expect(page.locator(route.slot)).toBeAttached();
    await expect(page.locator('#yektanet-provider-script')).toHaveAttribute('src', /^https:\/\/cdn\.yektanet\.ir\/superscript-v2\/Cg1anVr4\/native-49280\/yn_pub\.js/);

    await expect.poll(() => providerResponses.length, {
      message: 'The real production browser must receive the Yektanet bootstrap response',
      timeout: 30_000,
    }).toBeGreaterThan(0);
    expect(providerResponses[0], 'Yektanet bootstrap must return HTTP 200').toBe(200);

    await page.waitForTimeout(5_000);
    expect(yektanetCspViolations, 'Yektanet runtime must not be blocked by the production CSP').toEqual([]);
  });
}
