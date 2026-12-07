export type Theme = 'light' | 'dark';
export type Lang = 'fa' | 'en';

const THEME_KEY = 'pot.theme';
const LANG_KEY = 'pot.lang';
const FAV_KEY = 'pot.favorites';
const RECENT_KEY = 'pot.recent';
const RECENT_MAX = 6;

let toolTranslationPromise: Promise<typeof import('./tool-translation')> | null = null;

export function getStoredTheme(): Theme | null {
  try {
    const v = localStorage.getItem(THEME_KEY);
    return v === 'light' || v === 'dark' ? v : null;
  } catch { return null; }
}

export function applyTheme(theme: Theme) {
  document.documentElement.setAttribute('data-theme', theme);
}

export function setTheme(theme: Theme) {
  try { localStorage.setItem(THEME_KEY, theme); } catch {}
  applyTheme(theme);
}

export function toggleTheme() {
  const cur = (document.documentElement.getAttribute('data-theme') as Theme) || 'light';
  setTheme(cur === 'light' ? 'dark' : 'light');
}

export function getStoredLang(): Lang | null {
  try {
    const v = localStorage.getItem(LANG_KEY);
    return v === 'fa' || v === 'en' ? v : null;
  } catch { return null; }
}

function updateLocaleCanonical(lang: Lang): void {
  const canonicalLink = document.querySelector<HTMLLinkElement>('link[rel="canonical"]');
  if (!canonicalLink) return;
  const localized = new URL(canonicalLink.href, window.location.origin);
  const pathIsEnglish = /^\/en(?:\/|$)/.test(window.location.pathname);
  if (pathIsEnglish) {
    localized.pathname = window.location.pathname;
    localized.searchParams.delete('lang');
  } else if (lang === 'en') {
    localized.searchParams.set('lang', 'en');
  } else {
    localized.searchParams.delete('lang');
  }
  canonicalLink.href = localized.href;
  const faPath = localized.pathname.replace(/^\/en(?=\/|$)/, '') || '/';
  const enPath = '/en' + (faPath === '/' ? '/' : faPath);
  document.querySelectorAll<HTMLLinkElement>('link[rel="alternate"][hreflang]').forEach(link => {
    const locale = link.hreflang;
    const alternate = new URL(localized.href);
    alternate.pathname = locale === 'en' ? enPath : faPath;
    alternate.searchParams.delete('lang');
    link.href = alternate.href;
  });
  const ogUrl = document.querySelector<HTMLMetaElement>('meta[property="og:url"]');
  if (ogUrl) ogUrl.content = localized.href;
  document.querySelectorAll<HTMLAnchorElement>('a[href]').forEach(anchor => {
    const raw = anchor.getAttribute('href');
    if (!raw || raw.startsWith('#') || /^(mailto:|tel:|javascript:)/i.test(raw)) return;
    try {
      const target = new URL(raw, window.location.origin);
      if (target.origin !== window.location.origin) return;
      if (lang === 'en' && !/^\/en(?:\/|$)/.test(target.pathname)) {
        target.pathname = '/en' + (target.pathname === '/' ? '/' : target.pathname);
      } else if (lang === 'fa' && /^\/en(?:\/|$)/.test(target.pathname)) {
        target.pathname = target.pathname.replace(/^\/en(?=\/|$)/, '') || '/';
      }
      anchor.setAttribute('href', target.pathname + target.search + target.hash);
    } catch {}
  });
  const ogLocale = document.querySelector<HTMLMetaElement>('meta[property="og:locale"]');
  if (ogLocale) ogLocale.content = lang === 'fa' ? 'fa_IR' : 'en_US';
}

export async function applyLang(lang: Lang, dicts?: Record<Lang, Record<string, string>>): Promise<void> {
  updateLocaleCanonical(lang);
  document.documentElement.setAttribute('lang', lang);
  document.documentElement.setAttribute('dir', lang === 'fa' ? 'rtl' : 'ltr');
  document.documentElement.dataset.activeLang = lang;
  document.querySelectorAll<HTMLScriptElement>('script[data-jsonld-lang]').forEach(el => {
    el.type = el.dataset.jsonldLang === lang ? 'application/ld+json' : 'application/json';
  });
  // Keep dynamic accessibility labels synchronized with the active locale.
  initFavoriteButtons();
  document.querySelectorAll<HTMLElement>('[data-lang-only]').forEach(el => {
    el.hidden = el.dataset.langOnly !== lang;
  });
  document.querySelectorAll<HTMLElement>('[data-lang-fa][data-lang-en]').forEach(el => {
    const value = lang === 'en' ? el.dataset.langEn : el.dataset.langFa;
    if (value !== undefined) el.textContent = value;
  });
  document.querySelectorAll<HTMLMetaElement>('meta[data-lang-fa][data-lang-en]').forEach(el => {
    const value = lang === 'en' ? el.dataset.langEn : el.dataset.langFa;
    if (value !== undefined) el.content = value;
  });
  document.querySelectorAll<HTMLElement>('title[data-lang-fa][data-lang-en]').forEach(el => {
    const value = lang === 'en' ? el.dataset.langEn : el.dataset.langFa;
    if (value !== undefined) document.title = value;
  });
  document.querySelectorAll<HTMLElement>('[data-lang-aria-fa][data-lang-aria-en]').forEach(el => {
    const value = lang === 'en' ? el.dataset.langAriaEn : el.dataset.langAriaFa;
    if (value !== undefined) el.setAttribute('aria-label', value);
  });
  document.querySelectorAll<HTMLElement>('[data-lang-title-fa][data-lang-title-en]').forEach(el => {
    const value = lang === 'en' ? el.dataset.langTitleEn : el.dataset.langTitleFa;
    if (value !== undefined) el.setAttribute('title', value);
  });
  if (!dicts) return;
  document.querySelectorAll<HTMLElement>('[data-i18n]').forEach(el => {
    const key = el.dataset.i18n;
    if (key && dicts[lang][key]) el.textContent = dicts[lang][key];
  });
  document.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>('[data-i18n-placeholder]').forEach(el => {
    const key = el.dataset.i18nPlaceholder;
    if (key && dicts[lang][key]) el.placeholder = dicts[lang][key];
  });
  document.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>('[data-lang-placeholder-fa][data-lang-placeholder-en]').forEach(el => {
    const value = lang === 'en' ? el.dataset.langPlaceholderEn : el.dataset.langPlaceholderFa;
    if (value !== undefined) el.placeholder = value;
  });
  document.querySelectorAll<HTMLElement>('[data-i18n-aria-label]').forEach(el => {
    const key = el.dataset.i18nAriaLabel;
    if (key && dicts[lang][key]) el.setAttribute('aria-label', dicts[lang][key]);
  });
  if (lang === 'en' || toolTranslationPromise) {
    toolTranslationPromise ??= import('./tool-translation');
    try {
      const { translateToolUi } = await toolTranslationPromise;
      if (document.documentElement.lang === lang) translateToolUi(lang);
    } catch (error) {
      toolTranslationPromise = null;
      console.warn('[i18n] Tool translation module could not be loaded.', error);
    }
  }
  if (document.documentElement.lang === lang) {
    document.dispatchEvent(new Event('app:languagechange'));
  }
}

export function setLang(lang: Lang, dicts?: Record<Lang, Record<string, string>>): Promise<void> {
  try { localStorage.setItem(LANG_KEY, lang); } catch {}
  try {
    const url = new URL(window.location.href);
    const noindexPage = document.querySelector('meta[name="robots"]')?.getAttribute('content')?.toLowerCase().includes('noindex') ?? false;
    const pathIsEnglish = /^\/en(?:\/|$)/.test(url.pathname);
    if (noindexPage) {
      url.searchParams.set('lang', lang);
    } else {
      if (lang === 'en' && !pathIsEnglish) url.pathname = '/en' + (url.pathname === '/' ? '/' : url.pathname);
      if (lang === 'fa' && pathIsEnglish) url.pathname = url.pathname.replace(/^\/en(?=\/|$)/, '') || '/';
      url.searchParams.delete('lang');
      const canonicalLink = document.querySelector<HTMLLinkElement>('link[rel="canonical"]');
      const canonicalBase = canonicalLink?.href ? new URL(canonicalLink.href) : new URL(url.origin);
      canonicalBase.pathname = url.pathname;
      canonicalBase.search = url.search;
      canonicalBase.hash = '';
      const canonicalUrl = canonicalBase.toString();
      canonicalLink?.setAttribute('href', canonicalUrl);
      document.querySelector('meta[property="og:url"]')?.setAttribute('content', canonicalUrl);
    }
    window.history.replaceState({}, '', url);
  } catch {}
  return applyLang(lang, dicts);
}

export function toggleLang(dicts?: Record<Lang, Record<string, string>>): Promise<void> {
  const cur = (document.documentElement.getAttribute('lang') as Lang) || 'fa';
  return setLang(cur === 'fa' ? 'en' : 'fa', dicts);
}

export function getFavorites(): string[] {
  try {
    const raw = localStorage.getItem(FAV_KEY);
    if (!raw) return [];
    const arr = JSON.parse(raw);
    return Array.isArray(arr) ? arr.filter((x): x is string => typeof x === 'string') : [];
  } catch { return []; }
}

export function isFavorite(slug: string): boolean {
  return getFavorites().includes(slug);
}

export function toggleFavorite(slug: string): boolean {
  const set = new Set(getFavorites());
  if (set.has(slug)) set.delete(slug);
  else set.add(slug);
  try { localStorage.setItem(FAV_KEY, JSON.stringify([...set])); } catch {}
  return set.has(slug);
}

export function getRecent(): string[] {
  try {
    const raw = localStorage.getItem(RECENT_KEY);
    if (!raw) return [];
    const arr = JSON.parse(raw);
    return Array.isArray(arr) ? arr.filter((x): x is string => typeof x === 'string') : [];
  } catch { return []; }
}

export function pushRecent(slug: string) {
  const list = getRecent().filter(s => s !== slug);
  list.unshift(slug);
  try { localStorage.setItem(RECENT_KEY, JSON.stringify(list.slice(0, RECENT_MAX))); } catch {}
}

export async function copyText(text: string): Promise<boolean> {
  if (!text || !window.isSecureContext || !navigator.clipboard?.writeText) return false;
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch { return false; }
}

let toastContainer: HTMLElement | null = null;
function ensureToastContainer(): HTMLElement {
  if (toastContainer && document.body.contains(toastContainer)) return toastContainer;
  toastContainer = document.createElement('div');
  toastContainer.className = 'toast-container';
  toastContainer.setAttribute('role', 'status');
  toastContainer.setAttribute('aria-live', 'polite');
  toastContainer.setAttribute('aria-atomic', 'true');
  document.body.appendChild(toastContainer);
  return toastContainer;
}

export function toast(message: string, type: 'success' | 'error' | 'info' = 'info', duration = 2500) {
  if (!message) return;
  const container = ensureToastContainer();
  const el = document.createElement('div');
  el.className = `toast toast-${type}`;
  el.textContent = message;
  container.appendChild(el);
  requestAnimationFrame(() => el.classList.add('visible'));
  setTimeout(() => {
    el.classList.remove('visible');
    setTimeout(() => el.remove(), 250);
  }, duration);
}

export function initFavoriteButtons(root: ParentNode = document): void {
  root.querySelectorAll<HTMLButtonElement>(".fav-btn").forEach(btn => {
    const slug = btn.dataset.favSlug;
    if (!slug) return;
    const fav = isFavorite(slug);
    btn.classList.toggle("favorited", fav);
    btn.setAttribute("aria-pressed", fav ? "true" : "false");
    const isEnglish = document.documentElement.lang === 'en';
    const label = isEnglish
      ? (fav ? "Remove from favorites" : "Add to favorites")
      : (fav ? "حذف از علاقه‌مندی‌ها" : "افزودن به علاقه‌مندی‌ها");
    btn.setAttribute("aria-label", label);
    btn.setAttribute("title", label);
  });
}

let __favDelegationSetup = false;
export function setupFavoriteDelegation(): void {
  if (__favDelegationSetup) return;
  __favDelegationSetup = true;
  document.addEventListener("click", (e) => {
    const target = e.target as HTMLElement | null;
    if (!target) return;
    const btn = target.closest(".fav-btn") as HTMLButtonElement | null;
    if (!btn) return;
    e.preventDefault();
    e.stopPropagation();
    const slug = btn.dataset.favSlug;
    if (!slug) return;
    toggleFavorite(slug);
    initFavoriteButtons(document);
    populateHomeSections();
  });
}

export function populateHomeSections(): void {
  if (typeof document === "undefined") return;
  const populate = (sectionId: string, gridId: string, slugs: string[]): void => {
    const section = document.getElementById(sectionId);
    const grid = document.getElementById(gridId);
    if (!section || !grid) return;
    grid.textContent = "";
    let count = 0;
    const toolLinks = new Map<string, HTMLElement>();
    document.querySelectorAll<HTMLElement>('#all-tools-grid [data-slug]').forEach(link => {
      const slug = link.dataset.slug;
      if (slug) toolLinks.set(slug, link);
    });
    for (const slug of slugs) {
      const link = toolLinks.get(slug);
      if (link) {
        const wrapper = link.closest(".tool-card-wrap");
        if (wrapper) {
          const clone = wrapper.cloneNode(true) as HTMLElement;
          grid.appendChild(clone);
          count++;
        }
      }
    }
    section.hidden = count === 0;
    if (count > 0) initFavoriteButtons(grid);
  };
  populate("favorites-section", "favorites-grid", getFavorites());
  populate("recent-section", "recent-grid", getRecent());
}

export function initUI(dicts?: Record<Lang, Record<string, string>>): Promise<void> {
  setupFavoriteDelegation();
  const queryLang = new URLSearchParams(window.location.search).get('lang');
  const pathLang: Lang | null = /^\/en(?:\/|$)/.test(window.location.pathname) ? 'en' : null;
  const initialLang: Lang = pathLang ?? (queryLang === 'fa' || queryLang === 'en' ? queryLang : (getStoredLang() ?? 'fa'));
  if (queryLang === 'fa' || queryLang === 'en') {
    try { localStorage.setItem(LANG_KEY, queryLang); } catch {}
  }
  const initialLanguageReady = applyLang(initialLang, dicts);
  document.querySelectorAll<HTMLButtonElement>('[data-theme-toggle]').forEach(btn => {
    btn.addEventListener('click', () => toggleTheme());
  });
  document.querySelectorAll<HTMLButtonElement>('[data-lang-toggle]').forEach(btn => {
    btn.addEventListener('click', () => { void toggleLang(dicts); });
  });
  return initialLanguageReady;
}

