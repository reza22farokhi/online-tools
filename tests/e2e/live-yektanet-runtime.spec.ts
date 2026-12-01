import { test, expect } from '@playwright/test';

const SITE = 'https://abzar-tools.ir';
const BOOTSTRAP = 'https://cdn.yektanet.ir/superscript-v2/Cg1anVr4/native-49280/yn_pub.js';

function isYektanetHost(value: string): boolean {
  try {
    const hostname = new URL(value).hostname.toLowerCase();
    return hostname === 'yektanet.ir' || hostname.endsWith('.yektanet.ir') ||
      hostname === 'yektanet.com' || hostname.endsWith('.yektanet.com');
  } catch {
    return false;
  }
}

for (const route of [
  { path: '/', slot: '#ynpos-21471' },
  { path: '/tools/json-formatter/', slot: '#ynpos-21471' },
]) {
  test(`production ${route.path} loads Yektanet bootstrap without Yektanet-host CSP violations`, async ({ page }) => {
    const providerResponses: number[] = [];
    const yektanetCspViolations: string[] = [];
    const otherBlockedHosts = new Set<string>();

    page.on('response', response => {
      if (response.url().startsWith(BOOTSTRAP)) providerResponses.push(response.status());
    });
    page.on('console', message => {
      const value = message.text();
      // Match the blocked destination, not the full policy text (which lists allowed Yektanet hosts).
      if (message.type() !== 'error' || !/content security policy|refused to (load|connect|frame)/i.test(value)) return;
      const blockedUrl = value.match(/'(https?:\\/\\/[^']+)'/)?.[1];
      if (!blockedUrl) return;
      if (isYektanetHost(blockedUrl)) yektanetCspViolations.push(value);
      else {
        // Keep unrelated third parties denied; report their hostnames for review instead of allowlisting them.
        try { otherBlockedHosts.add(new URL(blockedUrl).hostname); } catch { /* Ignore malformed CSP URLs. */ }
      }
    });

    const response = await page.goto(`${SITE}${route.path}`, { waitUntil: 'domcontentloaded' });
    expect(response?.status(), `${route.path} must be available in production`).toBe(200);
    await expect(page.locator(route.slot)).toBeAttached();
    await expect(page.locator('#yektanet-provider-script')).toHaveAttribute('src', /^https:\\/\\/cdn\\.yektanet\\.ir\\/superscript-v2\\/Cg1anVr4\\/native-49280\\/yn_pub\\.js/);

    await expect.poll(() => providerResponses.length, {
      message: 'The real production browser must receive the Yektanet bootstrap response',
      timeout: 30_000,
    }).toBeGreaterThan(0);
    expect(providerResponses[0], 'Yektanet bootstrap must return HTTP 200').toBe(200);

    await page.waitForTimeout(5_000);
    expect(yektanetCspViolations, 'Yektanet-owned runtime hosts must not be blocked by the production CSP').toEqual([]);
    if (otherBlockedHosts.size) console.info(`[CSP] Other third-party hosts remain blocked: ${[...otherBlockedHosts].sort().join(', ')}`);
    console.info(`[Yektanet] ${route.path} rendered iframe count: ${await page.locator(`${route.slot} iframe`).count()}`);
  });
}
