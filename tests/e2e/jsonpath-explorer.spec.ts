import { test, expect } from '@playwright/test';

test('JSONPath explorer extracts nested values, filters arrays and shows paths', async ({ page }) => {
  await page.goto('/tools/jsonpath-explorer/');
  await expect(page.locator('#jp-output .jp-match')).toHaveCount(3);
  await expect(page.locator('#jp-output')).toContainText('The Hobbit');
  await page.locator('#jp-query').fill('$.store.book[?(@.price < 10)]');
  await page.locator('#jp-run').click();
  await expect(page.locator('#jp-output .jp-match')).toHaveCount(1);
  await expect(page.locator('#jp-output')).toContainText('Dune');
  await expect(page.locator('#jp-output')).toContainText('$.store.book[1]');
});

test('JSONPath explorer supports recursive descent and safely reports invalid input', async ({ page }) => {
  await page.goto('/tools/jsonpath-explorer/?lang=en');
  await page.locator('#jp-query').fill('$..price');
  await page.locator('#jp-run').click();
  await expect(page.locator('#jp-output .jp-match')).toHaveCount(3);
  await page.locator('#jp-json').fill('{broken');
  await page.locator('#jp-run').click();
  await expect(page.locator('#jp-error')).toBeVisible();
  await expect(page.locator('#jp-output .jp-match')).toHaveCount(0);
});
