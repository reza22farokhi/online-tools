import { describe, expect, it } from 'vitest';
import { getLocaleSeoUrls, getLocalizedCanonicalUrl } from '../../src/lib/locale-seo';

describe('locale SEO URLs', () => {
  it('creates self-referencing canonical URLs for Persian and English', () => {
    const urls = getLocaleSeoUrls('/tools/json-formatter/', 'https://abzar-tools.ir/');
    expect(urls.canonical).toBe('https://abzar-tools.ir/tools/json-formatter/');
    expect(urls.fa).toBe('https://abzar-tools.ir/tools/json-formatter/');
    expect(urls.en).toBe('https://abzar-tools.ir/en/tools/json-formatter/');
    expect(urls.xDefault).toBe(urls.canonical);
  });

  it('uses the English URL as canonical for English documents', () => {
    const urls = getLocaleSeoUrls('/tools/json-formatter/?campaign=summer', 'https://abzar-tools.ir/', 'en');
    expect(urls.canonical).toBe('https://abzar-tools.ir/en/tools/json-formatter/?campaign=summer');
    expect(urls.fa).toBe('https://abzar-tools.ir/tools/json-formatter/?campaign=summer');
    expect(urls.en).toBe('https://abzar-tools.ir/en/tools/json-formatter/?campaign=summer');
    expect(urls.xDefault).toBe('https://abzar-tools.ir/tools/json-formatter/?campaign=summer');
  });

  it('preserves an explicitly supplied canonical path and its query parameters', () => {
    const urls = getLocaleSeoUrls('https://abzar-tools.ir/blog/example/?page=2', 'https://abzar-tools.ir/');
    expect(urls.canonical).toBe('https://abzar-tools.ir/blog/example/?page=2');
    expect(urls.fa).toBe('https://abzar-tools.ir/blog/example/?page=2');
    expect(urls.en).toBe('https://abzar-tools.ir/en/blog/example/?page=2');
  });
});


describe('localized canonical URLs for query-selected language views', () => {
  it('maps an English query view to its dedicated /en/ canonical path', () => {
    expect(getLocalizedCanonicalUrl(
      'https://abzar-tools.ir/categories/calc/',
      '/categories/calc/',
      'en'
    )).toBe('https://abzar-tools.ir/en/categories/calc/');
  });

  it('removes the language query while preserving unrelated canonical parameters', () => {
    expect(getLocalizedCanonicalUrl(
      'https://abzar-tools.ir/tools/line-sorter/?lang=en&campaign=spring',
      '/tools/line-sorter/',
      'en'
    )).toBe('https://abzar-tools.ir/en/tools/line-sorter/?campaign=spring');
  });
});
