import { test, expect } from '@playwright/test';

test('password checker starts empty and evaluates a common password as very weak', async ({ page }) => {
  await page.goto('/tools/password-strength-checker/?lang=en');
  await expect(page.locator('#psc-rating')).toHaveText('Enter a password');
  await page.locator('#psc-password').fill('password');
  await expect(page.locator('#psc-rating')).toHaveText('Very weak');
  await expect(page.locator('#psc-score')).toHaveText('0/100');
  await expect(page.locator('[data-check="common"]')).toHaveClass(/is-fail/);
});

test('password checker rewards long unique passwords and updates accessible meter', async ({ page }) => {
  await page.goto('/tools/password-strength-checker/?lang=en');
  await page.locator('#psc-password').fill('Correct-Horse-Battery-42!');
  await expect(page.locator('#psc-rating')).toHaveText('Very strong');
  await expect(page.locator('#psc-meter-fill')).toHaveCSS('width', /.+/);
  await expect(page.locator('.psc-meter')).toHaveAttribute('aria-valuenow', '96');
  await expect(page.locator('[data-check="length"]')).toHaveClass(/is-pass/);
  await expect(page.locator('[data-check="variety"]')).toHaveClass(/is-pass/);
});

test('password checker flags predictable sequences and excessive repetition', async ({ page }) => {
  await page.goto('/tools/password-strength-checker/?lang=en');
  await page.locator('#psc-password').fill('Abcd1234!!!!xxxx');
  await expect(page.locator('[data-check="sequence"]')).toHaveClass(/is-fail/);
  await expect(page.locator('[data-check="repeat"]')).toHaveClass(/is-fail/);
});

test('password checker supports show, hide, clear, and Persian language', async ({ page }) => {
  await page.goto('/tools/password-strength-checker/?lang=en');
  const input = page.locator('#psc-password');
  await input.fill('MyLong-Unique-Passphrase-2030');
  await page.locator('#psc-toggle').click();
  await expect(input).toHaveAttribute('type', 'text');
  await page.locator('#psc-toggle').click();
  await expect(input).toHaveAttribute('type', 'password');
  await page.locator('#psc-clear').click();
  await expect(input).toHaveValue('');
  await expect(page.locator('#psc-rating')).toHaveText('Enter a password');
  await page.locator('[data-lang-toggle]').first().click();
  await expect(page.locator('html')).toHaveAttribute('lang', 'fa');
  await expect(page.locator('#psc-rating')).toHaveText('رمز وارد کنید');
});
