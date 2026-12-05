export type SupportedLocale = 'fa' | 'en';

export interface LocaleSeoUrls {
  canonical: string;
  fa: string;
  en: string;
  xDefault: string;
}

/**
 * Build canonical and hreflang URLs for the site's query-based language variants.
 * Persian uses the clean canonical URL; English uses the explicit ?lang=en URL.
 */
export function getLocaleSeoUrls(
  canonical: string | URL,
  site: string | URL,
  locale: SupportedLocale = 'fa'
): LocaleSeoUrls {
  const input = new URL(canonical.toString(), site);
  const siteUrl = new URL(site);
  // Canonical URLs must always use the configured production origin, even when
  // Astro is rendered by a local preview server (localhost).
  const source = new URL(`${input.pathname}${input.search}${input.hash}`, siteUrl);
  const canonicalUrl = new URL(source);
  canonicalUrl.searchParams.delete('lang');

  // Use one stable path per language. Query-selected English views are
  // duplicates of the prerendered /en/ route, not separate indexable pages.
  const fa = new URL(canonicalUrl);
  fa.pathname = fa.pathname.replace(/^\\/en(?=\\/|$)/, '') || '/';
  const en = new URL(fa);
  en.pathname = '/en' + (fa.pathname === '/' ? '/' : fa.pathname);

  return {
    canonical: (locale === 'en' ? en : fa).toString(),
    fa: fa.toString(),
    en: en.toString(),
    xDefault: fa.toString()
  };
}
