import { test, expect } from '@playwright/test';

const productionBase = (process.env.SITE_DOCTOR_PRODUCTION_URL || 'https://abzar-tools.ir').replace(/\/$/, '');
const productionOrigin = new URL(productionBase).origin;

function assertSameProductionOrigin(rawUrl: string, label: string): string {
  const parsed = new URL(rawUrl, productionBase);
  expect(parsed.protocol, `${label} must use HTTPS`).toBe('https:');
  expect(parsed.origin, `${label} must stay on the production origin`).toBe(productionOrigin);
  expect(parsed.username, `${label} must not contain URL credentials`).toBe('');
  expect(parsed.password, `${label} must not contain URL credentials`).toBe('');
  return parsed.href;
}

test('site doctor rejects external sitemap targets', () => {
  expect(() => assertSameProductionOrigin('https://attacker.example/payload', 'sitemap URL')).toThrow();
  expect(() => assertSameProductionOrigin('http://abzar-tools.ir/private', 'sitemap URL')).toThrow();
  expect(() => assertSameProductionOrigin('https://user:pass@abzar-tools.ir/', 'sitemap URL')).toThrow();
});

test('site doctor [production] checks live domain and sitemap routes', async ({ request }) => {
  test.skip(process.env.SITE_DOCTOR_LIVE !== '1', 'Live production checks run only in the Site Doctor workflow.');

  for (const route of ['/', '/en/', '/robots.txt', '/sitemap-index.xml']) {
    const response = await request.get(`${productionBase}${route}`, { timeout: 30_000 });
    expect(response.status(), `production route ${route}`).toBe(200);
    if (route.endsWith('.txt') || route.endsWith('.xml')) {
      expect(response.headers()['content-type'] || '', route).toMatch(/text|xml/i);
    }
    if (route === '/') {
      expect(response.headers()['content-type'] || '').toMatch(/text\/html/i);
      expect(await response.text()).toMatch(/<html[\s>]/i);
    }
  }

  const sitemapIndex = await request.get(`${productionBase}/sitemap-index.xml`, { timeout: 30_000 });
  const indexText = await sitemapIndex.text();
  expect(indexText).toMatch(/<sitemapindex[\s>]/i);

  const rawSitemapUrl = indexText.match(/<loc>([^<]+)<\/loc>/i)?.[1]?.trim();
  expect(rawSitemapUrl, 'sitemap index must include at least one sitemap').toBeTruthy();
  const sitemapUrl = assertSameProductionOrigin(rawSitemapUrl!, 'sitemap URL');
  const sitemap = await request.get(sitemapUrl, { timeout: 30_000 });
  expect(sitemap.status(), 'first sitemap status').toBe(200);
  const sitemapText = await sitemap.text();
  expect(sitemapText).toMatch(/<urlset[\s>]/i);

  const sampleUrls = [...sitemapText.matchAll(/<loc>([^<]+)<\/loc>/gi)]
    .slice(0, 5)
    .map(match => assertSameProductionOrigin(match[1].trim(), 'sitemap page URL'));
  expect(sampleUrls.length).toBeGreaterThan(0);
  for (const url of sampleUrls) {
    const response = await request.get(url, { timeout: 30_000 });
    expect(response.status(), `sitemap URL ${url}`).toBe(200);
  }
});
