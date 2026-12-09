import { expect, test } from '@playwright/test';

test.describe('OpenAPI Inspector', () => {
  test('inspects YAML and lists endpoints with response codes', async ({ page }) => {
    await page.goto('/tools/openapi-inspector/');
    await page.locator('#oa-example').click();
    await page.locator('#oa-inspect').click();
    await expect(page.locator('#oa-results')).toBeVisible();
    await expect(page.locator('#oa-operations tr')).toHaveCount(2);
    await expect(page.locator('#oa-operations')).toContainText('/pets');
    await expect(page.locator('#oa-operations')).toContainText('GET');
    await expect(page.locator('#oa-operations')).toContainText('200');
  });

  test('reports missing path parameters without executing document content', async ({ page }) => {
    await page.goto('/tools/openapi-inspector/');
    await page.locator('#oa-source').fill(JSON.stringify({ openapi: '3.0.0', info: { title: 'Demo', version: '1' }, paths: { '/users/{id}': { get: { responses: { '200': { description: 'OK' } } } } } }));
    await page.locator('#oa-inspect').click();
    await expect(page.locator('#oa-issues')).toContainText('missing-path-parameter');
  });

  test('localizes the English tool and exposes report download', async ({ page }) => {
    await page.goto('/en/tools/openapi-inspector/');
    await expect(page.getByRole('button', { name: 'Inspect specification' })).toBeVisible();
    await page.locator('#oa-inspect').click();
    await expect(page.locator('#oa-download')).toHaveText('Download JSON report');
  });
});
