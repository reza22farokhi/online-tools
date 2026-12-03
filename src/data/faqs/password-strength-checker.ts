import type { ToolFaqItem } from './types';

export const faqs: ToolFaqItem[] = [
  { q: 'آیا رمز عبور من به سرور ارسال می‌شود؟', a: 'خیر. تحلیل در مرورگر انجام می‌شود و ابزار رمز را به سرور ارسال یا در حافظه دائمی ذخیره نمی‌کند.', qEn: 'Is my password sent to a server?', aEn: 'No. Analysis runs in your browser. The tool does not send your password to a server or save it to persistent storage.' },
  { q: 'امتیاز قدرت رمز چگونه محاسبه می‌شود؟', a: 'امتیاز بر اساس طول، تنوع نویسه‌ها، تکرارهای غیرعادی و چند الگوی قابل پیش‌بینی محاسبه می‌شود. این امتیاز تخمینی است و جایگزین ممیزی امنیتی تخصصی نیست.', qEn: 'How is the strength score calculated?', aEn: 'The estimate considers length, character variety, repeated characters, and a small set of predictable patterns. It is not a definitive security audit.' },
  { q: 'آیا امتیاز ۱۰۰ به معنی غیرقابل‌شکستن بودن رمز است؟', a: 'خیر. هیچ امتیازی امنیت مطلق را تضمین نمی‌کند. از رمز طولانی، تصادفی و یکتا استفاده کنید و آن را در حساب‌های مختلف تکرار نکنید.', qEn: 'Does a score of 100 mean the password cannot be cracked?', aEn: 'No. No score guarantees absolute security. Use long, random, unique passwords and never reuse them across accounts.' }
];
