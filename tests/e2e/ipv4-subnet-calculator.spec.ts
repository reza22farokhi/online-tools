import { test, expect } from '@playwright/test';

test('IPv4 calculator derives a /24 network and host range', async ({ page }) => {
  await page.goto('/tools/ipv4-subnet-calculator/?lang=en');
  await page.locator('#ipcalc-address').fill('192.168.1.10/24');
  await page.locator('#ipcalc-form button[type="submit"]').click();

  await expect(page.locator('#ipcalc-results')).toBeVisible();
  await expect(page.locator('#ipcalc-network-title')).toHaveText('192.168.1.0/24');
  await expect(page.locator('#ipcalc-network')).toHaveText('192.168.1.0');
  await expect(page.locator('#ipcalc-mask')).toHaveText('255.255.255.0');
  await expect(page.locator('#ipcalc-broadcast')).toHaveText('192.168.1.255');
  await expect(page.locator('#ipcalc-wildcard')).toHaveText('0.0.0.255');
  await expect(page.locator('#ipcalc-first')).toHaveText('192.168.1.1');
  await expect(page.locator('#ipcalc-last')).toHaveText('192.168.1.254');
  await expect(page.locator('#ipcalc-total')).toHaveText('256');
  await expect(page.locator('#ipcalc-usable')).toHaveText('254');
  await expect(page.locator('#ipcalc-role')).toHaveText('Usable host');
  await expect(page.locator('#ipcalc-class')).toHaveText('Private');
});

test('IPv4 calculator handles /31 point-to-point subnets and /32 host routes', async ({ page }) => {
  await page.goto('/tools/ipv4-subnet-calculator/?lang=en');

  await page.locator('#ipcalc-address').fill('192.0.2.10/31');
  await page.locator('#ipcalc-form button[type="submit"]').click();
  await expect(page.locator('#ipcalc-network')).toHaveText('192.0.2.10');
  await expect(page.locator('#ipcalc-broadcast')).toHaveText('None (RFC 3021)');
  await expect(page.locator('#ipcalc-first')).toHaveText('192.0.2.10');
  await expect(page.locator('#ipcalc-last')).toHaveText('192.0.2.11');
  await expect(page.locator('#ipcalc-usable')).toHaveText('2');

  await page.locator('#ipcalc-address').fill('203.0.113.7/32');
  await page.locator('#ipcalc-form button[type="submit"]').click();
  await expect(page.locator('#ipcalc-network-title')).toHaveText('203.0.113.7/32');
  await expect(page.locator('#ipcalc-broadcast')).toHaveText('None (/32)');
  await expect(page.locator('#ipcalc-first')).toHaveText('203.0.113.7');
  await expect(page.locator('#ipcalc-last')).toHaveText('203.0.113.7');
  await expect(page.locator('#ipcalc-total')).toHaveText('1');
  await expect(page.locator('#ipcalc-usable')).toHaveText('1');
});

test('IPv4 calculator handles the /0 boundary without signed integer errors', async ({ page }) => {
  await page.goto('/tools/ipv4-subnet-calculator/?lang=en');
  await page.locator('#ipcalc-address').fill('0.0.0.0/0');
  await page.locator('#ipcalc-form button[type="submit"]').click();

  await expect(page.locator('#ipcalc-network')).toHaveText('0.0.0.0');
  await expect(page.locator('#ipcalc-mask')).toHaveText('0.0.0.0');
  await expect(page.locator('#ipcalc-broadcast')).toHaveText('255.255.255.255');
  await expect(page.locator('#ipcalc-total')).toHaveText('4,294,967,296');
  await expect(page.locator('#ipcalc-usable')).toHaveText('4,294,967,294');
});

test('IPv4 calculator rejects malformed octets and invalid prefixes', async ({ page }) => {
  await page.goto('/tools/ipv4-subnet-calculator/?lang=en');
  await page.locator('#ipcalc-address').fill('256.1.2.3');
  await page.locator('#ipcalc-form button[type="submit"]').click();
  await expect(page.locator('#ipcalc-error')).toContainText('Each IPv4 octet must be between 0 and 255');
  await expect(page.locator('#ipcalc-results')).toBeHidden();

  await page.locator('#ipcalc-address').fill('192.168.1.1');
  await page.locator('#ipcalc-prefix').fill('33');
  await page.locator('#ipcalc-form button[type="submit"]').click();
  await expect(page.locator('#ipcalc-error')).toContainText('prefix must be a whole number from 0 to 32');

  await page.locator('#ipcalc-address').fill('192.168.1.01');
  await page.locator('#ipcalc-prefix').fill('24');
  await page.locator('#ipcalc-form button[type="submit"]').click();
  await expect(page.locator('#ipcalc-error')).toContainText('valid IPv4 address');
});

test('IPv4 calculator converts Persian digits and handles prefix entered separately', async ({ page }) => {
  await page.goto('/tools/ipv4-subnet-calculator/?lang=en');
  await page.locator('#ipcalc-address').fill('۱۹۲.۱۶۸.۵.۷');
  await page.locator('#ipcalc-prefix').fill('۲۴');
  await page.locator('#ipcalc-form button[type="submit"]').click();
  await expect(page.locator('#ipcalc-network')).toHaveText('192.168.5.0');
  await expect(page.locator('#ipcalc-broadcast')).toHaveText('192.168.5.255');
});

test('IPv4 calculator applies quick examples, updates on language switch and copies a report', async ({ page }) => {
  await page.goto('/tools/ipv4-subnet-calculator/?lang=en');
  await page.locator('[data-ipcalc-example="10.20.30.40/20"]').click();
  await expect(page.locator('#ipcalc-network-title')).toHaveText('10.20.16.0/20');
  await expect(page.locator('#ipcalc-copy')).toBeEnabled();

  await page.evaluate(() => {
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText: async () => Promise.resolve() }
    });
  });
  await page.locator('[data-lang-toggle]').first().click();
  await expect(page.locator('html')).toHaveAttribute('lang', 'fa');
  await expect(page.locator('.ipcalc-field').first()).toContainText('آدرس IPv4 یا CIDR');
  await page.locator('#ipcalc-copy').click();
  await expect(page.locator('#ipcalc-copy-status')).toHaveText('گزارش کپی شد.');
});
