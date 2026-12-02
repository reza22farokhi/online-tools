import type { ToolMeta } from '../../types';

export const meta: ToolMeta = {
  slug: 'text-to-speech',
  category: 'text',
  name: { fa: 'تبدیل متن به گفتار', en: 'Text to Speech' },
  description: {
    fa: 'متن فارسی و انگلیسی را با صدای موجود در مرورگر به گفتار تبدیل کنید؛ انتخاب صدا، سرعت و زیر و بمی با پردازش محلی، بدون نصب برنامه یا بارگذاری فایل.',
    en: 'Convert Persian and English text into speech using browser voices. Choose a voice, rate, and pitch locally, with no app installation or text upload required.'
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
