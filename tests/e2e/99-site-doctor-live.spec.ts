import { test, expect } from '@playwright/test';

const productionBase = (process.env.SITE_DOCTOR_PRODUCTION_URL || 'https://abzar-tools.ir').replace(/\/$/, '');

test('site doctor [production] checks live domain and sitemap routes', async ({ request }) => {
  test.skip(process.env.SITE_DOCTOR_LIVE !== '1', 'Live production checks run only in the scheduled Site Doctor workflow.');

  for (const route of ['/', '/en/', '/robots.txt', '/sitemap-index.xml']) {
    const response = await request.get(`${productionBase}${route}`, { timeout: 30_000 });
    expect(response.status(), `production route ${route}`).toBe(200);
    if (route.endsWith('.txt') || route.endsWith('.xml')) {
      expect(response.headers()['content-type'] || '', route).toMatch(/text|xml/i);
    }
  }

  const homepage = await request.get(productionBase, { timeout: 30_000 });
  expect(homepage.headers()['content-type'] || '').toMatch(/text\/html/i);
  expect(await homepage.text()).toMatch(/<html[\s>]/i);

  const sitemapIndex = await request.get(`${productionBase}/sitemap-index.xml`, { timeout: 30_000 });
  const indexText = await sitemapIndex.text();
  expect(indexText).toMatch(/<sitemapindex[\s>]/i);

  const sitemapUrl = indexText.match(/<loc>([^<]+)<\/loc>/i)?.[1]?.trim();
  expect(sitemapUrl, 'sitemap index must include at least one sitemap').toBeTruthy();
  const sitemap = await request.get(sitemapUrl!, { timeout: 30_000 });
  expect(sitemap.status(), 'first sitemap status').toBe(200);
  const sitemapText = await sitemap.text();
  expect(sitemapText).toMatch(/<urlset[\s>]/i);

  const sampleUrls = [...sitemapText.matchAll(/<loc>([^<]+)<\/loc>/gi)]
    .slice(0, 5)
    .map(match => match[1].trim());
  expect(sampleUrls.length).toBeGreaterThan(0);
  for (const url of sampleUrls) {
    const response = await request.get(url, { timeout: 30_000 });
    expect(response.status(), `sitemap URL ${url}`).toBe(200);
  }
});
