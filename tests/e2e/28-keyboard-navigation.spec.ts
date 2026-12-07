import { test, expect } from '@playwright/test';

async function expectSkipLinkAligned(page: import('@playwright/test').Page, direction: 'rtl' | 'ltr') {
  const skipLink = page.locator('.skip-link');
  await expect(skipLink).toBeVisible();
  const alignment = await skipLink.evaluate((element) => {
    const rect = element.getBoundingClientRect();
    return {
      leftGap: rect.left,
      rightGap: window.innerWidth - rect.right,
      direction: getComputedStyle(element).direction
    };
  });
  expect(alignment.direction).toBe(direction);
  if (direction === 'rtl') expect(alignment.rightGap).toBeLessThan(48);
  else expect(alignment.leftGap).toBeLessThan(48);
}

test('keyboard skip link focuses the main landmark and respects RTL/LTR inline start', async ({ page }) => {
  await page.goto('/?lang=fa');
  const skipLink = page.locator('.skip-link');
  const main = page.locator('main#main');

  await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
  await page.keyboard.press('Tab');
  await expect(skipLink).toBeFocused();
  await expectSkipLinkAligned(page, 'rtl');
  await page.keyboard.press('Enter');
  await expect(main).toBeFocused();

  await page.goto('/en/');
  await expect(page.locator('html')).toHaveAttribute('dir', 'ltr');
  await page.keyboard.press('Tab');
  await expect(skipLink).toBeFocused();
  await expectSkipLinkAligned(page, 'ltr');
  await page.keyboard.press('Enter');
  await expect(main).toBeFocused();
});

test('video and image upload controls are native, named, and keyboard reachable', async ({ page }) => {
  await page.goto('/tools/video-converter/?lang=en');
  const videoFile = page.locator('#vc-file');
  await expect(videoFile).toHaveAccessibleName(/Drop a video or audio file here/);
  await page.keyboard.press('Tab');
  await expect(page.locator('.skip-link')).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.locator('main#main')).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(page.locator('.breadcrumb a').first()).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(page.locator('.breadcrumb a').nth(1)).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(videoFile).toBeFocused();

  await page.goto('/tools/background-remover/?lang=en');
  const imageFile = page.locator('#br-file');
  await expect(imageFile).toHaveAccessibleName(/Drop an image here or click to choose/);
  await imageFile.focus();
  await expect(imageFile).toBeFocused();
  await expect(page.locator('#br-dropzone')).not.toHaveAttribute('role');
});
