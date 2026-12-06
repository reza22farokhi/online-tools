import type { ToolMeta } from '../../types';

export const meta: ToolMeta = {
  slug: 'text-to-speech',
  category: 'text',
  name: { fa: 'تبدیل متن به گفتار', en: 'Text to Speech' },
  description: {
    fa: 'متن فارسی و انگلیسی را با صداهای مرورگر یا سیستم‌عامل بخوانید؛ بسته به صدای انتخاب‌شده، پردازش ممکن است محلی یا از طریق سرویس بیرونی باشد.',
    en: 'Read Persian and English text with browser or system voices; processing may be local or use a remote service depending on the selected voice.'
  },
  seoTitle: {
    fa: 'تبدیل متن به گفتار آنلاین رایگان | پخش صوت فارسی',
    en: 'Free Online Text to Speech | Browser Speech Reader'
  },
  keywords: ['text to speech', 'tts', 'speech reader', 'تبدیل متن به گفتار', 'خواندن متن فارسی'],
  popular: true,
  addedAt: '2026-12-02',
  related: ['word-counter', 'persian-text-refiner']
};
