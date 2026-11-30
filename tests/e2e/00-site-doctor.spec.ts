import { test, expect } from '@playwright/test';
import { registry, categories, getToolsByCategory } from '../../src/tools/registry';

for (const tool of registry) {
  test(`site doctor [tool:${tool.slug}] checks localized tool pages`, async ({ page }) => {
    const runtimeErrors: string[] = [];
    page.on('pageerror', error => runtimeErrors.push(error.message));
    for (const route of [`/tools/${tool.slug}/`, `/en/tools/${tool.slug}/`]) {
      const response = await page.goto(route, { waitUntil: 'domcontentloaded' });
      expect(response?.status(), route).toBe(200);
      const article = page.locator(`article[data-tool-slug="${tool.slug}"]`);
      await expect(article).toBeVisible();
      await expect(article.locator('h1')).toBeVisible();
      await expect(article.locator('.tool-body')).toBeVisible();
      await expect(article.locator('.tool-privacy')).toBeVisible();
      expect(runtimeErrors, route).toEqual([]);
      runtimeErrors.length = 0;
    }
  });
}
for (const category of categories) {
  test(`site doctor [category:${category.slug}] checks category pages`, async ({ page }) => {
    const tools = getToolsByCategory(category.slug);
    expect(tools.length).toBeGreaterThan(0);
    for (const route of [`/categories/${category.slug}/`, `/en/categories/${category.slug}/`]) {
      const response = await page.goto(route, { waitUntil: 'domcontentloaded' });
      expect(response?.status(), route).toBe(200);
      await expect(page.locator('main h1, .container h1').first()).toBeVisible();
      for (const tool of tools) await expect(page.locator(`a[href*="/tools/${tool.slug}/"]`).first()).toBeVisible();
    }
  });
}
