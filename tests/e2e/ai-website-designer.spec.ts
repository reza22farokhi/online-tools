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

  test('AI website designer keeps hostile generated HTML isolated on ' + pagePath, async ({ page }) => {
    const blockedExternalRequests: string[] = [];
    const externalResponses: string[] = [];
    page.on('requestfailed', request => {
      if (request.url().includes('tracker.invalid')) {
        blockedExternalRequests.push(request.failure()?.errorText ?? 'unknown failure');
      }
    });
    page.on('response', response => {
      if (response.url().includes('tracker.invalid')) externalResponses.push(response.url());
    });
    await page.route('**/api/website-designer', async route => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          title: 'Untrusted preview',
          summary: 'Isolation regression fixture.',
          files: [
            {
              path: 'index.html',
              content: '<!doctype html><html><head><title>Untrusted</title></head><body><h1>Isolated</h1><script>parent.document.body.dataset.previewPwned="yes"</script><img src="https://tracker.invalid/pixel"></body></html>'
            },
            { path: 'styles.css', content: 'body { color: #222; }' }
          ]
        })
      });
    });

    await page.goto(pagePath);
    const tool = page.locator('[data-website-designer]');
    await tool.locator('[name="siteName"]').fill('Isolation Test');
    await tool.locator('[name="description"]').fill('A security isolation test.');
    await tool.locator('[data-generate-button]').click();
    const frame = tool.locator('[data-preview-frame]');
    await expect(tool.frameLocator('[data-preview-frame]').locator('h1')).toHaveText('Isolated');
    await expect(frame).toHaveAttribute('sandbox', '');

    const preview = page.frameLocator('[data-preview-frame]');
    const isolation = await preview.locator('html').evaluate(() => {
      let storageBlocked = false;
      let parentAccessBlocked = false;
      try { void localStorage; } catch { storageBlocked = true; }
      try { void parent.document.body; } catch { parentAccessBlocked = true; }
      return { origin: location.origin, storageBlocked, parentAccessBlocked };
    });
    const csp = await preview.locator('meta[http-equiv="Content-Security-Policy"]')
      .getAttribute('content');
    expect(isolation.origin).toBe('null');
    expect(isolation.storageBlocked).toBe(true);
    expect(isolation.parentAccessBlocked).toBe(true);
    expect(await page.locator('body').getAttribute('data-preview-pwned')).toBeNull();
    expect(csp).toContain("default-src 'none'");
    expect(csp).toContain("connect-src 'none'");
    await expect.poll(() => blockedExternalRequests.length).toBe(1);
    expect(blockedExternalRequests[0]).toContain('ERR_BLOCKED_BY_CSP');
    expect(externalResponses).toEqual([]);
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
