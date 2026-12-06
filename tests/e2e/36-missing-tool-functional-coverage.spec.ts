import { test, expect } from '@playwright/test';

test('XML formatter formats, validates, minifies, and rejects malformed input', async ({ page }) => {
  await page.goto('/tools/xml-formatter/?lang=en');
  await expect(page.locator('.xf-mode[data-mode="format"]')).toHaveText('Format');
  await expect(page.locator('.xf-mode[data-mode="minify"]')).toHaveText('Minify');
  await expect(page.locator('.xf-mode[data-mode="validate"]')).toHaveText('Validate');
  const input = page.locator('#xf-input');
  const output = page.locator('#xf-output');
  await input.fill('<root><item>value</item></root>');
  await expect(output).toHaveValue(/<\?xml version="1.0"\?>/);
  await expect(output).toHaveValue(/<item>value<\/item>/);
  await expect(page.locator('#xf-status')).toHaveText('Done.');

  await page.locator('.xf-mode[data-mode="validate"]').click();
  await expect(page.locator('#xf-status')).toHaveText('Valid XML.');
  await expect(page.locator('#xf-copy')).toBeDisabled();

  await page.locator('.xf-mode[data-mode="minify"]').click();
  await expect(output).toHaveValue(/<root><item>value<\/item><\/root>/);

  await input.fill('<root>');
  await page.locator('.xf-mode[data-mode="format"]').click();
  await expect(page.locator('#xf-status')).toHaveClass(/error/);
  await expect(page.locator('#xf-status')).not.toContainText(/[\u0600-\u06FF]/);

  await page.goto('/tools/xml-formatter/?lang=fa');
  await expect(page.locator('.xf-mode[data-mode="format"]')).toHaveText('قالب‌بندی');
  await expect(page.locator('.xf-mode[data-mode="validate"]')).toHaveText('اعتبارسنجی');
});

test('JSON to TypeScript generates nested types and optional properties', async ({ page }) => {
  await page.goto('/tools/json-to-typescript/?lang=en');
  await page.locator('#jts-input').fill('{"user":{"id":1,"name":"Ada"},"roles":["admin"]}');
  await page.locator('#jts-name').fill('ApiResponse');
  await page.locator('#jts-generate').click();

  const output = page.locator('#jts-output');
  await expect(output).toContainText('export interface ApiResponse');
  await expect(output).toContainText('id: number;');
  await expect(output).toContainText('name: string;');

  await page.locator('#jts-optional').check();
  await expect(output).toContainText('id?: number;');

  await page.locator('#jts-alias').check();
  await expect(output).toContainText('export type ApiResponse =');

  await page.locator('#jts-input').fill('{invalid');
  await page.locator('#jts-generate').click();
  await expect(page.locator('#jts-error')).toContainText('Could not parse JSON. Check the input syntax.');
  await expect(page.locator('#jts-error')).not.toContainText(/[\u0600-\u06FF]/);
});

test('JSON Schema validator accepts valid data and reports invalid data', async ({ page }) => {
  await page.goto('/tools/json-schema-validator/?lang=en');
  const result = page.locator('#jsv-result');
  await expect(result).toContainText('Valid: data matches the supported schema rules.');

  await page.locator('#jsv-schema').fill(JSON.stringify({ type: 'object', required: ['name', 'age'], properties: { name: { type: 'string' }, age: { type: 'integer', minimum: 0 } } }));
  await page.locator('#jsv-data').fill('{"name":"Ada","age":-1}');
  await page.locator('#jsv-validate').click();
  await expect(result).toContainText('Invalid: 1 issue(s) found.');
  await expect(result.locator('.jsv-issue')).toHaveCount(1);
  await expect(result.locator('.jsv-issue')).not.toContainText(/[\u0600-\u06FF]/);
});

test('JSON diff identifies changed, added, and removed values', async ({ page }) => {
  await page.goto('/tools/json-diff/?lang=en');
  await page.locator('#jd-before').fill('{"name":"Ada","age":36,"city":"London"}');
  await page.locator('#jd-after').fill('{"name":"Ada Lovelace","age":36,"active":true}');
  await page.locator('#jd-compare').click();

  const result = page.locator('#jd-result');
  await expect(result).toContainText('Found 3 difference(s)');
  await expect(result).toContainText('Changed');
  await expect(result).toContainText('Added');
  await expect(result).toContainText('Removed');
  await expect(page.locator('#jd-copy')).toBeEnabled();

  await page.locator('#jd-before').fill('{');
  await page.locator('#jd-compare').click();
  await expect(page.locator('.jd-error')).toHaveText('The first JSON document is invalid.');
  await expect(page.locator('.jd-error')).not.toContainText(/[\u0600-\u06FF]/);
});

test('YAML and JSON converter works in both directions', async ({ page }) => {
  await page.goto('/tools/yaml-json-converter/?lang=en');
  const mode = page.locator('#yjc-mode');
  const input = page.locator('#yjc-input');
  const output = page.locator('#yjc-output');

  await expect(mode.locator('option[value="yaml-json"]')).toHaveText('YAML to JSON');
  await expect(mode.locator('option[value="json-yaml"]')).toHaveText('JSON to YAML');
  await mode.selectOption('yaml-json');
  await input.fill('name: Ada\nage: 36\nactive: true');
  await page.locator('#yjc-convert').click();
  expect(JSON.parse(await output.inputValue())).toEqual({ name: 'Ada', age: 36, active: true });

  await mode.selectOption('json-yaml');
  await input.fill('{"name":"Ada","age":36}');
  await page.locator('#yjc-convert').click();
  await expect(output).toHaveValue(/name: "Ada"/);
  await expect(output).toHaveValue(/age: 36/);
  await expect(page.locator('#yjc-status')).toContainText('Conversion completed locally.');

  await mode.selectOption('yaml-json');
  await input.fill('name: Ada\nname: Grace');
  await page.locator('#yjc-convert').click();
  await expect(page.locator('#yjc-status')).toContainText('Conversion failed.');
  await expect(page.locator('#yjc-status')).not.toContainText(/[\u0600-\u06FF]/);

  await page.goto('/tools/yaml-json-converter/?lang=fa');
  await expect(page.locator('#yjc-mode option[value="yaml-json"]')).toHaveText('YAML به JSON');
  await expect(page.locator('#yjc-mode option[value="json-yaml"]')).toHaveText('JSON به YAML');
});

test('SQL formatter produces readable SQL and supports indentation settings', async ({ page }) => {
  await page.goto('/tools/sql-formatter/?lang=en');
  await page.locator('#sqlf-input').fill('select id,name from users where active=1 order by id;');
  await page.locator('#sqlf-indent').selectOption('4');
  await page.locator('#sqlf-format').click();

  const output = await page.locator('#sqlf-output').inputValue();
  expect(output).toContain('SELECT');
  expect(output).toContain('FROM');
  expect(output).toContain('WHERE');
  expect(output).toContain('ORDER BY');
  expect(output.split('\n').length).toBeGreaterThan(2);
  await expect(page.locator('#sqlf-copy')).toBeEnabled();
  await page.locator('#sqlf-input').fill('');
  await page.locator('#sqlf-format').click();
  await expect(page.locator('#sqlf-error')).toHaveText('Enter a SQL query.');
});

test('Cron builder updates the expression, previews five runs, and rejects invalid fields', async ({ page }) => {
  await page.goto('/tools/cron-expression-builder/?lang=en');
  await expect(page.locator('#cron-expression')).toHaveText('*/5 * * * *');
  await expect(page.locator('#cron-runs li')).toHaveCount(5);

  await page.locator('#cron-minute').fill('60');
  await expect(page.locator('#cron-error')).toBeVisible();
  await expect(page.locator('#cron-error')).toContainText('Invalid cron expression.');
  await expect(page.locator('#cron-copy')).toBeDisabled();

  await page.locator('#cron-minute').fill('0');
  await page.locator('#cron-hour').fill('9');
  await expect(page.locator('#cron-expression')).toHaveText('0 9 * * *');
  await expect(page.locator('#cron-error')).toBeHidden();
});

test('Text to Speech uses browser speech synthesis and clears local text', async ({ page }) => {
  await page.addInitScript(() => {
    const synth = {
      paused: false,
      getVoices: () => [{ name: 'Test English Voice', lang: 'en-US' }],
      addEventListener: () => undefined,
      cancel: () => undefined,
      speak: (utterance: any) => {
        queueMicrotask(() => {
          utterance.onstart?.();
          queueMicrotask(() => utterance.onend?.());
        });
      },
      pause() { this.paused = true; },
      resume() { this.paused = false; }
    };
    Object.defineProperty(window, 'speechSynthesis', { configurable: true, value: synth });
    Object.defineProperty(window, 'SpeechSynthesisUtterance', {
      configurable: true,
      value: class { text: string; constructor(text: string) { this.text = text; } }
    });
  });

  await page.goto('/tools/text-to-speech/?lang=en');
  const input = page.locator('#tts-input');
  await input.fill('Hello from a local speech synthesis test.');
  await expect(page.locator('#tts-play')).toBeEnabled();
  await page.locator('#tts-play').click();
  await expect(page.locator('#tts-status')).toHaveText('Reading complete.');
  await expect(page.locator('#tts-progress-bar')).toHaveAttribute('style', /width:\\s*100%/);

  await page.locator('#tts-clear').click();
  await expect(input).toHaveValue('');
  await expect(page.locator('#tts-status')).toHaveText('Text cleared.');
});
