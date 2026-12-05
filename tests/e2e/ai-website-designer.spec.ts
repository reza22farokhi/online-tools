import { expect, test } from '@playwright/test';

const generated = {
  title: 'Studio Demo',
  summary: 'A clean multi-page studio website preview.',
  files: [
    {
      path: 'index.html',
      content: '<!doctype html><html lang="en" dir="ltr"><head><meta charset="utf-8"><title>Studio Demo</title><link rel="stylesheet" href="styles.css"></head><body><main><h1>Studio Demo</h1><p>Thoughtful design for growing teams.</p></main></body></html>'
    },
    { path: 'styles.css', content: 'body { font-family: sans-serif; color: #222; } h1 { color: #4f46e5; }' },
    {
      path: 'about.html',
      content: '<!doctype html><html lang="en" dir="ltr"><head><link rel="stylesheet" href="styles.css"></head><body><main><h1>About Studio Demo</h1></main></body></html>'
    }
  ]
};

for (const pagePath of ['/tools/ai-website-designer/', '/en/tools/ai-website-designer/']) {
  test('AI website designer generates, previews and exports on ' + pagePath, async ({ page }) => {
    await page.route('**/api/website-designer', async route => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(generated)
      });
    });

    await page.goto(pagePath);
    const tool = page.locator('[data-website-designer]');
    await expect(tool).toBeVisible();
    await expect(tool.locator('[data-designer-form]')).toBeVisible();
    await expect(tool.locator('[data-page-selection]:checked')).toHaveCount(0);
    await tool.locator('[data-page-selection][value="about"]').check();

    await tool.locator('[name="siteName"]').fill('Studio Demo');
    await tool.locator('[name="description"]').fill('A design studio website for growing teams.');
    await tool.locator('[data-generate-button]').click();

    await expect(tool.locator('[data-workspace]')).toBeVisible();
    await expect(tool.locator('[data-file-select] option')).toHaveCount(3);
    const frame = tool.locator('[data-preview-frame]');
    await expect(frame).toHaveAttribute('sandbox', '');
    await expect(frame).toHaveAttribute('referrerpolicy', 'no-referrer');
    await expect(tool.frameLocator('[data-preview-frame]').locator('h1')).toHaveText('Studio Demo');

    await tool.locator('[data-file-select]').selectOption('about.html');
    await expect(tool.frameLocator('[data-preview-frame]').locator('h1')).toHaveText('About Studio Demo');

    await tool.locator('[data-view="code"]').click();
    await expect(tool.locator('[data-code-output]')).toHaveValue(/About Studio Demo/);
    await tool.locator('[data-view="preview"]').click();

    const downloadPromise = page.waitForEvent('download');
    await tool.locator('[data-download-zip]').click();
    const download = await downloadPromise;
    expect(download.suggestedFilename()).toBe('studio-demo.zip');

    await expect(tool.locator('[data-status]')).toContainText(/Website generated|وب‌سایت ساخته شد/);
  });

  test('AI website designer reports provider errors on ' + pagePath, async ({ page }) => {
    await page.route('**/api/website-designer', async route => {
      await route.fulfill({
        status: 503,
        contentType: 'application/json',
        body: JSON.stringify({ error: 'The free AI capacity is temporarily exhausted.' })
      });
    });
    await page.goto(pagePath);
    const tool = page.locator('[data-website-designer]');
    await tool.locator('[name="siteName"]').fill('Studio Demo');
    await tool.locator('[name="description"]').fill('A design studio website.');
    await tool.locator('[data-generate-button]').click();
    await expect(tool.locator('[data-status]')).toContainText('The free AI capacity is temporarily exhausted.');
  });
}
