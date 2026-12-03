import { test, expect } from '@playwright/test';

test('invoice generator calculates line items, percentage discount, and tax', async ({ page }) => {
  await page.goto('/tools/invoice-generator/?lang=en');
  await page.locator('#ig-seller').fill('Reza Studio');
  await page.locator('#ig-customer').fill('Acme Ltd');
  await page.locator('#ig-number').fill('INV-2026-0042');
  await page.locator('#ig-currency').selectOption('USD');

  const rows = page.locator('#ig-items .ig-item-row');
  await rows.nth(0).locator('[data-field="description"]').fill('Website audit');
  await rows.nth(0).locator('[data-field="quantity"]').fill('2');
  await rows.nth(0).locator('[data-field="unit-price"]').fill('100');

  await page.locator('#ig-add-item').click();
  await rows.nth(1).locator('[data-field="description"]').fill('SEO report');
  await rows.nth(1).locator('[data-field="quantity"]').fill('1');
  await rows.nth(1).locator('[data-field="unit-price"]').fill('50');
  await page.locator('#ig-discount').fill('10');
  await page.locator('#ig-tax').fill('9');

  await expect(page.locator('#ig-p-seller')).toHaveText('Reza Studio');
  await expect(page.locator('#ig-p-customer')).toHaveText('Acme Ltd');
  await expect(page.locator('#ig-p-items')).toContainText('Website audit');
  await expect(page.locator('#ig-p-subtotal')).toContainText('250.00');
  await expect(page.locator('#ig-p-discount')).toContainText('25.00');
  await expect(page.locator('#ig-p-tax')).toContainText('20.25');
  await expect(page.locator('#ig-p-total')).toContainText('245.25');
  await expect(page.locator('#ig-error')).toBeHidden();
});

test('invoice generator rejects out-of-range tax and discount values', async ({ page }) => {
  await page.goto('/tools/invoice-generator/?lang=en');
  await page.locator('#ig-discount').fill('101');
  await expect(page.locator('#ig-error')).toContainText('Discount must be between 0 and 100 percent');
  await expect(page.locator('#ig-p-total')).toHaveText('—');

  await page.locator('#ig-discount').fill('0');
  await page.locator('#ig-tax').fill('-1');
  await expect(page.locator('#ig-error')).toContainText('Tax must be between 0 and 100 percent');
  await expect(page.locator('#ig-p-total')).toHaveText('—');
});

test('invoice generator supports line removal and browser PDF printing', async ({ page }) => {
  await page.goto('/tools/invoice-generator/?lang=en');
  await page.locator('#ig-items .ig-item-row').nth(0).locator('[data-field="description"]').fill('Consulting');
  await page.locator('#ig-add-item').click();
  await expect(page.locator('#ig-items .ig-item-row')).toHaveCount(2);

  await page.locator('#ig-items .ig-item-row').nth(1).getByRole('button', { name: 'Remove line' }).click();
  await expect(page.locator('#ig-items .ig-item-row')).toHaveCount(1);

  await page.evaluate(() => {
    window.print = () => { document.documentElement.dataset.printRequested = 'true'; };
  });
  await page.locator('#ig-print').click();
  await expect(page.locator('html')).toHaveAttribute('data-print-requested', 'true');
});

test('invoice preview stays within a narrow mobile viewport and localizes to Persian', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto('/tools/invoice-generator/?lang=fa');
  await expect(page.locator('h1')).toContainText('فاکتور');
  await expect(page.locator('#ig-print')).toContainText('چاپ');
  await page.locator('#ig-seller').fill('فروشگاه نمونه');
  await page.locator('#ig-items .ig-item-row').nth(0).locator('[data-field="description"]').fill('خدمات طراحی');
  await page.locator('#ig-items .ig-item-row').nth(0).locator('[data-field="unit-price"]').fill('125000');
  await expect(page.locator('#ig-p-seller')).toHaveText('فروشگاه نمونه');
  const dimensions = await page.evaluate(() => ({
    viewport: document.documentElement.clientWidth,
    document: document.documentElement.scrollWidth
  }));
  expect(dimensions.document).toBeLessThanOrEqual(dimensions.viewport);
});

test('invoice generator initializes dynamic fields in the requested language and preserves edits', async ({ page }) => {
  await page.goto('/tools/invoice-generator/?lang=en');
  const description = page.locator('#ig-items [data-field="description"]');

  await expect(description).toHaveValue('Service');
  await expect(description).toHaveAttribute('aria-label', 'Item or service description');
  await expect(page.locator('.ig-remove-item')).toHaveAttribute('aria-label', 'Remove line');

  await page.evaluate(() => {
    window.history.replaceState({}, '', '/tools/invoice-generator/');
    localStorage.setItem('pot.lang', 'fa');
    document.documentElement.lang = 'fa';
    document.documentElement.dir = 'rtl';
    document.dispatchEvent(new Event('app:languagechange'));
  });
  await expect(description).toHaveValue('خدمات');
  await expect(description).toHaveAttribute('aria-label', 'شرح کالا یا خدمات');

  await description.fill('خدمت سفارشی');
  await page.evaluate(() => {
    localStorage.setItem('pot.lang', 'en');
    document.documentElement.lang = 'en';
    document.documentElement.dir = 'ltr';
    document.dispatchEvent(new Event('app:languagechange'));
  });
  await expect(description).toHaveValue('خدمت سفارشی');
  await expect(description).toHaveAttribute('aria-label', 'Item or service description');
});
