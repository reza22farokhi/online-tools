import { expect, test } from '@playwright/test';

for (const pagePath of ['/ai-assistant/', '/en/ai-assistant/']) {
  test(`AI assistant renders and completes a mocked chat on ${pagePath}`, async ({ page }) => {
    await page.route('**/api/ai', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ answer: '<img src=x onerror=alert(1)> Safe text' }),
      });
    });

    await page.goto(pagePath);

    const assistant = page.locator('[data-ai-assistant]');
    await expect(assistant).toBeVisible();
    await expect(assistant.locator('[data-chat-log]')).toBeVisible();
    await expect(assistant.locator('[data-chat-form]')).toBeVisible();

    const input = assistant.locator('[name="message"]');
    await input.fill('Test message');
    await assistant.locator('[data-send-button]').click();

    await expect(assistant.locator('.user-message')).toContainText('Test message');
    const reply = assistant.locator('.assistant-message').last();
    await expect(reply).toContainText('<img src=x onerror=alert(1)> Safe text');
    await expect(reply.locator('img')).toHaveCount(0);

    await assistant.locator('[data-clear-chat]').click();
    await expect(assistant.locator('.user-message')).toHaveCount(0);
    await expect(assistant.locator('.assistant-message')).toHaveCount(1);
  });

  test(`AI assistant handles an HTML error response without exposing a JSON parse error on ${pagePath}`, async ({ page }) => {
    await page.route('**/api/ai', async (route) => {
      await route.fulfill({
        status: 403,
        contentType: 'text/html',
        body: '<!doctype html><html><body>Forbidden</body></html>',
      });
    });

    await page.goto(pagePath);
    const assistant = page.locator('[data-ai-assistant]');
    await assistant.locator('[name="message"]').fill('HTML error test');
    await assistant.locator('[data-send-button]').click();

    const status = assistant.locator('[data-chat-status]');
    await expect(status).toHaveAttribute('data-error', 'true');
    await expect(status).toContainText(/unreadable response|قابل پردازش نیست/);
    await expect(status).not.toContainText('Unexpected token');
  });

  test(`AI assistant displays a clear rate-limit message on ${pagePath}`, async ({ page }) => {
    await page.route('**/api/ai', async (route) => {
      await route.fulfill({
        status: 429,
        contentType: 'application/json',
        body: JSON.stringify({ error: 'Too many requests. Please wait and try again.' }),
      });
    });

    await page.goto(pagePath);
    const assistant = page.locator('[data-ai-assistant]');
    await assistant.locator('[name="message"]').fill('Rate limit test');
    await assistant.locator('[data-send-button]').click();

    await expect(assistant.locator('[data-chat-status]')).toContainText('Too many requests. Please wait and try again.');
    await expect(assistant.locator('[data-chat-status]')).toHaveAttribute('data-error', 'true');
  });
}
