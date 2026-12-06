import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
const privacy = readFileSync('src/pages/privacy.astro', 'utf8');
const homepage = readFileSync('src/pages/index.astro', 'utf8');
const faDictionary = JSON.parse(readFileSync('src/i18n/fa.json', 'utf8')) as Record<string, string>;
const enDictionary = JSON.parse(readFileSync('src/i18n/en.json', 'utf8')) as Record<string, string>;
const about = readFileSync('src/pages/about.astro', 'utf8');
const toolLayout = readFileSync('src/layouts/ToolLayout.astro', 'utf8');
const textToSpeechTool = readFileSync('src/tools/text/text-to-speech/Tool.astro', 'utf8');
const textToSpeechFaq = readFileSync('src/data/faqs/text-to-speech.ts', 'utf8');
describe('privacy disclosures', () => {
  it('does not claim that every tool processes locally when AI features use external providers', () => {
    expect(homepage).not.toContain('data-lang-fa="۱۰۰٪"');
    expect(homepage).not.toContain('data-lang-en="100%"');
    expect(faDictionary['site.heroSubtitle']).toContain('سرویس‌های بیرونی');
    expect(enDictionary['site.heroSubtitle']).toContain('external services');
    expect(faDictionary['tools.localProcessing']).toContain('بسیاری از ابزارها');
    expect(enDictionary['tools.localProcessing']).toContain('many tools');
  });
  it('explains local tool-input processing and accurately states the no-ad policy', () => {
    expect(privacy).toContain('محتوای واردشده در ابزارها');
    expect(privacy).toContain('این وب‌سایت تبلیغات نمایشی یا تبلیغات شبکه‌ای ارائه نمی‌کند');
    expect(privacy).toContain('does not display ads or use advertising networks');
    expect(privacy).not.toMatch(/یکتانت|Yektanet|تپسل|Tapsell|MediaAd/i);
    expect(privacy).toMatch(/نشانی IP/);
    expect(privacy).toContain('browser and device information');
  });
  it('discloses that browser speech synthesis may use a remote voice provider', () => {
    expect(privacy).toContain('موتور گفتار مرورگر یا سیستم‌عامل');
    expect(privacy).toContain('سرویس بیرونی');
    expect(privacy).toContain('browser or operating system speech engine');
    expect(privacy).toContain('remote service');
  });
  it('explains that browser speech voices may use remote services', () => {
    expect(textToSpeechTool).toContain('پردازش ممکن است محلی یا بیرونی باشد');
    expect(textToSpeechTool).toContain('processing may be local or remote');
    expect(textToSpeechFaq).toContain('سرویس بیرونی');
    expect(textToSpeechFaq).toContain('remote service');
    expect(textToSpeechFaq).not.toContain('generated and played locally by your browser');
  });
  it('does not promise ad-funded operation in the platform charter', () => {
    expect(about).not.toMatch(/یکتانت|Yektanet|تپسل|Tapsell|MediaAd|نمایش محدود و کنترل‌شده تبلیغات|limited, carefully placed advertising/i);
  });
  it('keeps tool privacy statements accurate and advertising-free', () => {
    expect(toolLayout).toContain('برای انجام پردازش به سرورهای ما ارسال نمی‌شود');
    expect(toolLayout).not.toContain('تبلیغاتی شخص ثالث');
  });
  it('visually distinguishes privacy links within explanatory text', () => {
    expect(toolLayout).toContain('.tool-privacy a { text-decoration: underline;');
  });
  it('discloses Cloudflare Workers AI processing and its data-handling limits', () => {
    expect(privacy).toContain('Cloudflare Workers AI');
    expect(privacy).toContain('Gemma 4 26B A4B');
    expect(privacy).toContain('Workers AI data usage policy');
    expect(privacy).toContain('pricing and allocation');
    expect(privacy).toContain('10,000 Neurons per day');
    expect(privacy).toContain('10٬۰۰۰ واحد Neurons در روز');
    expect(privacy).toContain('Cloudflare may retain operational metadata');
    expect(privacy).toContain('10 most recent conversation messages');
    expect(privacy).toContain('Do not submit confidential information');
    expect(privacy).not.toContain('Google Gemini API');
    expect(privacy).not.toContain('TokenRouter API');
    expect(privacy).not.toContain('gemini-3.8-flash');
    expect(privacy).not.toContain('deepseek/deepseek-v4.1-flash-1017-free');
  });
  it('discloses local Cache Storage use and excludes tool inputs from the cache', () => {
    expect(privacy).toContain('Cache Storage');
    expect(privacy).toContain('پارامتر پرس‌وجو (query string)');
    expect(privacy).toContain('text, files, images, or keys you enter into tools are not stored');
  });
  it('discloses infrastructure request metadata processing in both languages', () => {
    expect(privacy).toContain('Cloudflare Pages');
    expect(privacy).toContain('نشانی IP');
    expect(privacy).toContain("Cloudflare's Privacy Policy");
    expect(privacy).toContain('داده‌های فنی درخواست');
  });
});
