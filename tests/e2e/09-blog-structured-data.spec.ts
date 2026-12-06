import { test, expect } from '@playwright/test';

const blogSlugs = [
  'age-calculation-guide',
  'base64-guide',
  'best-online-tools-2026',
  'color-palette-guide',
  'color-palette-selection-guide',
  'color-picker-guide',
  'csv-to-json-guide',
  'date-calculation-guide',
  'date-conversion-guide',
  'hashing-vs-base64',
  'image-compression-guide',
  'image-formats-comparison',
  'image-optimization-guide',
  'json-guide',
  'jwt-security-guide',
  'mastering-date-and-time',
  'online-security-guide',
  'percentage-calculation-guide',
  'qr-code-guide',
  'regex-guide',
  'seo-meta-tags-guide',
  'slug-generation-guide',
  'strong-password-guide',
  'unit-converter-guide',
  'website-speed-optimization',
  'what-is-json-guide',
  'what-is-jwt-guide',
  'why-client-side-tools-matter',
  'word-count-guide',
];

test.describe('blog structured data', () => {
  for (const slug of blogSlugs) {
    for (const lang of ['fa', 'en'] as const) {
      test(`${slug} publishes localized BlogPosting and FAQ data (${lang})`, async ({ page }) => {
        const route = lang === 'en' ? `/en/blog/${slug}/` : `/blog/${slug}/`;
        const response = await page.goto(route, { waitUntil: 'domcontentloaded' });
        expect(response?.status()).toBe(200);
        await expect(page.locator('html')).toHaveAttribute('lang', lang);

        const scripts = await page.locator('script[type="application/ld+json"]').allTextContents();
        const schemas = scripts.map((raw) => JSON.parse(raw));
        const articles = schemas.filter((schema) => schema['@type'] === 'BlogPosting');
        expect(articles).toHaveLength(1);
        expect(articles[0].datePublished).toMatch(/^\d{4}-\d{2}-\d{2}$/);
        expect(articles[0].inLanguage).toBe(lang);
        expect(articles[0].mainEntityOfPage).toBe(`https://abzar-tools.ir${route}`);

        const breadcrumb = schemas.find((schema) => schema['@type'] === 'BreadcrumbList');
        expect(breadcrumb).toBeTruthy();
        expect(breadcrumb.inLanguage).toBe(lang);

        const articleText = JSON.stringify(articles[0]);
        if (lang === 'en') expect(articleText).not.toMatch(/[\u0600-\u06FF]/);
        else expect(articleText).toMatch(/[\u0600-\u06FF]/);

        const faq = schemas.find((schema) => schema['@type'] === 'FAQPage');
        const visibleFaqCount = await page.locator(`.blog-faq[data-lang-only="${lang}"]`).count();
        expect(Boolean(faq)).toBe(visibleFaqCount > 0);
        if (faq) {
          expect(faq.inLanguage).toBe(lang);
          const faqText = JSON.stringify(faq.mainEntity);
          if (lang === 'en') expect(faqText).not.toMatch(/[\u0600-\u06FF]/);
          else expect(faqText).toMatch(/[\u0600-\u06FF]/);
        }
      });
    }
  }
});
