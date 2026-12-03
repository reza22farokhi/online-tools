import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const privacy = readFileSync('src/pages/privacy.astro', 'utf8');
const about = readFileSync('src/pages/about.astro', 'utf8');
const toolLayout = readFileSync('src/layouts/ToolLayout.astro', 'utf8');

describe('privacy disclosures', () => {
  it('explains local tool-input processing and separately discloses advertising', () => {
    expect(privacy).toContain('محتوای واردشده در ابزارها');
    expect(privacy).toMatch(/یکتانت|Yektanet/);
    expect(privacy).toMatch(/نشانی IP/);
    expect(privacy).toMatch(/cookie or device identifiers/);
    expect(privacy).toMatch(/سیاست حریم خصوصی یکتانت/);
  });

  it('discloses the limited advertising funding model in the platform charter', () => {
    expect(about).toMatch(/هزینه‌های میزبانی، نگهداری، امنیت و توسعه پلتفرم/);
    expect(about).toMatch(/نمایش محدود و کنترل‌شده تبلیغات/);
    expect(about).toMatch(/Hosting, maintenance, security, and development costs/);
    expect(about).toMatch(/limited, carefully placed advertising/i);
    expect(about).toMatch(/یکتانت|Yektanet/);
    expect(about).not.toContain('این وب‌سایت تبلیغات نمایشی یا تبلیغات شبکه‌ای نمایش نمی‌دهد');
  });

  it('keeps tool privacy statements accurate and advertising-free', () => {
    expect(toolLayout).toContain('برای انجام پردازش به سرورهای ما ارسال نمی‌شود');
    expect(toolLayout).not.toContain('تبلیغاتی شخص ثالث');
  });
  it('visually distinguishes privacy links within explanatory text', () => {
    expect(toolLayout).toContain('.tool-privacy a { text-decoration: underline;');
  });
  it('discloses default Yektanet loading and possible technical data processing', () => {
    expect(privacy).toContain('به‌صورت پیش‌فرض');
    expect(privacy).toContain('نیازی به انتخاب یا پذیرش جداگانه');
    expect(privacy).toContain('loads by default with page views');
    expect(privacy).toContain('does not require a separate on-site acceptance choice');
    expect(privacy).toContain('تنظیمات مرورگر');
  });

  it('discloses third-party AI processing for the website designer', () => {
    expect(privacy).toContain('TokenRouter');
    expect(privacy).toContain('مدل DeepSeek');
    expect(privacy).toContain('third-party AI provider');
    expect(privacy).toContain('Do not enter confidential information');
  });

  it('discloses local Cache Storage use and excludes tool inputs from the cache', () => {
    expect(privacy).toContain('Cache Storage');
    expect(privacy).toContain('پارامتر پرس‌وجو (query string)');
    expect(privacy).toContain('text, files, images, or keys you enter into tools are not stored');
  });
  it('discloses infrastructure request metadata processing in both languages', () => {
    expect(privacy).toContain('Cloudflare Pages');
    expect(privacy).toContain('نشانی IP');
    expect(privacy).toContain('Cloudflare\'s Privacy Policy');
    expect(privacy).toContain('داده‌های فنی درخواست');
  });

});
