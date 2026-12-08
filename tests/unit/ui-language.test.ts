import { beforeEach, describe, expect, it } from 'vitest';
import { applyLang, initUI, setLang } from '../../src/lib/ui';

const dicts = {
  fa: {
    'nav.home': 'خانه',
    'accessibility.skip': 'پرش به محتوا'
  },
  en: {
    'nav.home': 'Home',
    'accessibility.skip': 'Skip to content'
  }
};

describe('language switching', () => {
  beforeEach(() => {
    document.documentElement.innerHTML = '<head><link rel="canonical" href="https://abzar-tools.ir/"><link rel="alternate" hreflang="fa" href="https://abzar-tools.ir/"><link rel="alternate" hreflang="en" href="https://abzar-tools.ir/en/"><meta property="og:url" content="https://abzar-tools.ir/"><title data-lang-fa="عنوان فارسی" data-lang-en="English title">عنوان فارسی</title><meta name="description" data-lang-fa="توضیح فارسی" data-lang-en="English description" content="توضیح فارسی"></head><body><a id="home" href="/" data-i18n="nav.home">خانه</a><span id="tool" data-lang-fa="ابزار" data-lang-en="Tool">ابزار</span><input id="search" data-i18n-placeholder="nav.home" placeholder="خانه"><textarea id="localized-placeholder" data-lang-placeholder-fa="متن فارسی" data-lang-placeholder-en="English text" placeholder="متن فارسی"></textarea><button id="skip" data-i18n-aria-label="accessibility.skip" aria-label="پرش به محتوا"></button><button id="language" data-lang-aria-fa="تغییر زبان" data-lang-aria-en="Change language" data-lang-title-fa="تغییر زبان" data-lang-title-en="Change language" aria-label="تغییر زبان" title="تغییر زبان"></button><aside id="notice" data-lang-only="en" hidden></aside><div id="tool-text">پاک کردن</div><div id="tool-dynamic"></div><div id="user-output" data-user-content="true">روز</div><div id="date-output" data-date-output>۱ فروردین ۱۴۰۳</div><div id="date-output-mehr" data-date-output>۱ مهر ۱۴۰۳</div><input id="tool-placeholder" placeholder="متن خود را وارد کنید..." /></body>';
    localStorage.clear();
    window.history.replaceState({}, '', '/');
  });

  it('updates text, direction, title, metadata, placeholders and language-only notices', async () => {
    await applyLang('en', dicts);

    expect(document.documentElement.lang).toBe('en');
    expect(document.documentElement.dir).toBe('ltr');
    expect(document.getElementById('home')?.textContent).toBe('Home');
    expect(document.getElementById('tool')?.textContent).toBe('Tool');
    expect((document.getElementById('search') as HTMLInputElement).placeholder).toBe('Home');
    expect((document.getElementById('localized-placeholder') as HTMLTextAreaElement).placeholder).toBe('English text');
    expect(document.getElementById('skip')?.getAttribute('aria-label')).toBe('Skip to content');
    expect(document.getElementById('language')?.getAttribute('aria-label')).toBe('Change language');
    expect(document.getElementById('language')?.getAttribute('title')).toBe('Change language');
    expect(document.title).toBe('English title');
    expect(document.querySelector('meta[name="description"]')?.getAttribute('content')).toBe('English description');
    expect((document.getElementById('notice') as HTMLElement).hidden).toBe(false);
  });

  it('restores Persian text and right-to-left direction', async () => {
    await applyLang('en', dicts);
    await applyLang('fa', dicts);

    expect(document.documentElement.lang).toBe('fa');
    expect(document.documentElement.dir).toBe('rtl');
    expect(document.getElementById('home')?.textContent).toBe('خانه');
    expect(document.getElementById('tool')?.textContent).toBe('ابزار');
    expect(document.getElementById('language')?.getAttribute('aria-label')).toBe('تغییر زبان');
    expect(document.getElementById('language')?.getAttribute('title')).toBe('تغییر زبان');
    expect(document.title).toBe('عنوان فارسی');
    expect((document.getElementById('localized-placeholder') as HTMLTextAreaElement).placeholder).toBe('متن فارسی');
    expect((document.getElementById('notice') as HTMLElement).hidden).toBe(true);
  });

  it('translates shared tool controls, placeholders, and dynamically generated status messages', async () => {
    await applyLang('en', dicts);

    expect(document.getElementById('tool-text')?.textContent).toBe('Clear');
    expect(document.getElementById('user-output')?.textContent).toBe('روز');
    expect(document.getElementById('date-output')?.textContent).toBe('1 Farvardin 1403');
    expect(document.getElementById('date-output-mehr')?.textContent).toBe('1 Mehr 1403');
    expect((document.getElementById('tool-placeholder') as HTMLInputElement).placeholder).toBe('Enter your text...');

    const dynamic = document.getElementById('tool-dynamic');
    if (dynamic) dynamic.textContent = 'خطا: نامشخص';
    await new Promise<void>(resolve => queueMicrotask(resolve));
    expect(dynamic?.textContent).toBe('Error: Unknown');
    // Let MutationObserver callbacks run and verify they do not starve the event loop.
    await new Promise<void>(resolve => setTimeout(resolve, 0));

    if (dynamic) dynamic.textContent = '۱۲ تطابق پیدا شد';
    await new Promise<void>(resolve => queueMicrotask(resolve));
    expect(dynamic?.textContent).toBe('12 matches found');

    if (dynamic) dynamic.textContent = '20٪ از 500 = 100';
    await new Promise<void>(resolve => queueMicrotask(resolve));
    expect(dynamic?.textContent).toBe('20% of 500 = 100');

    if (dynamic) dynamic.textContent = 'WCAG AA (متن معمولی) (حداقل 4.5:1)';
    await new Promise<void>(resolve => queueMicrotask(resolve));
    expect(dynamic?.textContent).toBe('WCAG AA (normal text, minimum 4.5:1)');

    await applyLang('fa', dicts);
    expect(document.getElementById('tool-text')?.textContent).toBe('پاک کردن');
    expect((document.getElementById('tool-placeholder') as HTMLInputElement).placeholder).toBe('متن خود را وارد کنید...');
  });

  it('persists the language and updates the dedicated English path', async () => {
    await setLang('en', dicts);

    expect(localStorage.getItem('pot.lang')).toBe('en');
    expect(new URL(window.location.href).pathname).toBe('/en/');
    expect(new URL(window.location.href).searchParams.has('lang')).toBe(false);
    expect(document.querySelector<HTMLLinkElement>('link[rel="canonical"]')?.href).toBe('https://abzar-tools.ir/en/');
    expect(document.getElementById('home')?.getAttribute('href')).toBe('/en/');
  });

  it('uses the dedicated English canonical for query-selected English pages', async () => {
    window.history.replaceState({}, '', '/categories/calc/?lang=en');
    const canonical = document.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (canonical) canonical.href = 'https://abzar-tools.ir/categories/calc/';

    await initUI(dicts);

    expect(document.documentElement.lang).toBe('en');
    expect(canonical?.href).toBe('https://abzar-tools.ir/en/categories/calc/');
    expect(document.querySelector<HTMLMetaElement>('meta[property="og:url"]')?.content)
      .toBe('https://abzar-tools.ir/en/categories/calc/');
  });

  it('prefers a valid URL language over a previously stored language', async () => {
    localStorage.setItem('pot.lang', 'fa');
    window.history.replaceState({}, '', '/?lang=en');

    await initUI(dicts);

    expect(document.documentElement.lang).toBe('en');
    expect(document.getElementById('home')?.textContent).toBe('Home');
    expect(localStorage.getItem('pot.lang')).toBe('en');
  });
});
