import { test, expect } from '@playwright/test';

test.describe('VIP Lab category gateway', () => {
  for (const route of ['/categories/vip/', '/en/categories/vip/']) {
    test(`${route} is localized, indexable and lists the curated tools`, async ({ page }) => {
      const response = await page.goto(route, { waitUntil: 'domcontentloaded' });
      expect(response?.status()).toBe(200);
      await expect(page.locator('main h1, .container h1').first()).toBeVisible();
      await expect(page.locator('.vip-intro')).toBeVisible();
      await expect(page.locator('.tools-grid a[href*="/tools/"]')).toHaveCount(7);
      await expect(page.locator('.vip-faq details')).toHaveCount(3);
      await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', `https://abzar-tools.ir${route}`);
      const vipColors = await page.locator('.tool-card-vip').evaluateAll((nodes) => nodes.map((node) => ({
        badge: getComputedStyle(node).color,
        title: getComputedStyle(node.closest('.tool-card-body')!.querySelector('.tool-card-title')!).color
      })));
      expect(vipColors.length).toBeGreaterThan(0);
      for (const colors of vipColors) expect(colors.badge).toBe(colors.title);
      const faq = await page.locator('script[type="application/ld+json"]').evaluateAll((scripts) => scripts.map((node) => {
        try { return JSON.parse(node.textContent || '{}'); } catch { return {}; }
      }));
      const faqPage = faq.find((item: any) => item['@type'] === 'FAQPage');
      expect(faqPage?.mainEntity?.length).toBe(3);
      expect(faqPage?.mainEntity?.[0]?.name).toBe(route.startsWith('/en/') ? 'What is the VIP Lab?' : 'آزمایشگاه VIP چیست؟');
    });
  }

  test('VIP navigation link uses the accessible brand text color', async ({ page }) => {
    await page.goto('/');
    const colors = await page.evaluate(() => ({
      vip: getComputedStyle(document.querySelector('header .nav-vip')!).color,
      brand: getComputedStyle(document.querySelector('header .brand')!).color
    }));
    expect(colors.vip).toBe(colors.brand);
  });

  test('homepage and footer expose the VIP gateway', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('a[href="/categories/vip/"]').first()).toBeVisible();
    await expect(page.locator('footer a[href="/categories/vip/"]')).toBeVisible();
    await expect(page.locator('header a[href="/categories/vip/"]')).toBeVisible();
  });
});
