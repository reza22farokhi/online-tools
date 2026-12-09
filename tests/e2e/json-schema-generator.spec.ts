import { test, expect } from '@playwright/test';

test('JSON Schema Generator infers nested properties and required fields', async ({ page }) => {
  await page.goto('/tools/json-schema-generator/');
  await expect(page.locator('#jsg-output')).toContainText('https://json-schema.org/draft/2020-12/schema');
  await expect(page.locator('#jsg-output')).toContainText('required');
  await expect(page.locator('#jsg-output')).toContainText('lastLogin');
  await expect(page.locator('#jsg-output')).toContainText('profile');
});

test('JSON Schema Generator supports enum inference and JSON download', async ({ page }) => {
  await page.goto('/tools/json-schema-generator/');
  await page.locator('#jsg-input').fill('{"status":["new","done","new"]}');
  await page.locator('#jsg-enums').check();
  await expect(page.locator('#jsg-output')).toContainText('"enum"');
  const download = page.waitForEvent('download');
  await page.locator('#jsg-download').click();
  expect((await download).suggestedFilename()).toBe('schema.json');
});

test('JSON Schema Generator safely reports invalid JSON and clears previous output', async ({ page }) => {
  await page.goto('/tools/json-schema-generator/');
  await page.locator('#jsg-input').fill('{invalid');
  await page.locator('#jsg-generate').click();
  await expect(page.locator('#jsg-error')).toBeVisible();
  await expect(page.locator('#jsg-output')).toBeEmpty();
  await expect(page.locator('#jsg-download')).toBeDisabled();
});

test('JSON Schema Generator English route has translated UI and guide link', async ({ page }) => {
  await page.goto('/en/tools/json-schema-generator/');
  await expect(page.locator('#jsg-generate')).toHaveText('Generate JSON Schema');
  await expect(page.locator('body')).toContainText('Read the JSON Schema guide');
  await expect(page.locator('[data-lang-only="fa"].tool-faq')).toBeHidden();
  await expect(page.locator('[data-lang-only="en"].tool-faq')).toBeVisible();
  const visibleText = await page.locator('body').innerText();
  expect(visibleText).not.toMatch(/[\u0600-\u06FF]/);
});
