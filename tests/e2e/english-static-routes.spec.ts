import { expect, test } from '@playwright/test';

test('English tool routes ship translated content before client scripts run', async ({ request }) => {
  const response = await request.get('/en/tools/case-converter/');
  expect(response.status()).toBe(200);

  const html = await response.text();
  expect(html).toMatch(/<html[^>]*lang="en"[^>]*dir="ltr"/);
  expect(html).toContain('Case Converter');
  expect(html).toContain('Maximum 100,000 characters. Processing stays entirely in your browser.');
  expect(html).toContain('placeholder="Type or paste your text here..."');
  expect(html).toContain('aria-label="Conversion type"');
  expect(html).toContain('Frequently asked questions about Case Converter');
  expect(html).toMatch(/data-lang-only="fa"[^>]*hidden/);
});
