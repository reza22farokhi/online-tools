import { test, expect } from '@playwright/test';

test('URL parser preserves duplicate query values and rebuilds edited parameters', async ({ page }) => {
  await page.goto('/tools/url-parser/');
  await page.locator('#url-input').fill('https://example.com/a?tag=one&tag=two#part');
  await page.locator('#url-parse').click();

  const rows = page.locator('#url-query .url-query-row');
  await expect(page.locator('#url-components')).toBeVisible();
  await expect(page.locator('#url-components h2')).toHaveText('اجزای آدرس');
  await expect(rows).toHaveCount(2);
  await rows.nth(1).locator('input').nth(1).fill('three');
  await expect(page.locator('#url-output')).toHaveValue('https://example.com/a?tag=one&tag=three#part');

  await page.locator('#url-add').click();
  await expect(rows).toHaveCount(3);
  await rows.nth(2).locator('input').nth(0).fill('page');
  await rows.nth(2).locator('input').nth(1).fill('2');
  await expect(page.locator('#url-output')).toHaveValue('https://example.com/a?tag=one&tag=three&page=2#part');

  await rows.nth(2).locator('button').click();
  await expect(rows).toHaveCount(2);
  await expect(page.locator('#url-output')).toHaveValue('https://example.com/a?tag=one&tag=three#part');
});

test('URL parser rejects unsafe schemes and malformed input', async ({ page }) => {
  await page.goto('/tools/url-parser/');
  await page.locator('#url-input').fill('javascript:alert(1)');
  await page.locator('#url-parse').click();
  await expect(page.locator('#url-error')).toBeVisible();
  await expect(page.locator('#url-components')).toBeHidden();

  await page.locator('#url-input').fill('/relative/path');
  await page.locator('#url-parse').click();
  await expect(page.locator('#url-error')).toBeVisible();
  await expect(page.locator('#url-error')).toContainText('valid');
});
