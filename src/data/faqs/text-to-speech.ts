import type { ToolFaqItem } from './types';

export const faqs: ToolFaqItem[] = [
  { q: 'چگونه متن را به گفتار تبدیل کنم؟', a: 'متن را وارد کنید، صدای دلخواه را از صداهای پشتیبانی‌شده مرورگر انتخاب کنید و دکمه پخش را بزنید. خواندن متن در همان مرورگر انجام می‌شود.', qEn: 'How do I convert text to speech?', aEn: 'Enter your text, choose an available browser voice, and press Play. Speech is generated and played locally by your browser.' },
  { q: 'آیا می‌توانم صدای فارسی و سرعت خواندن را تغییر دهم؟', a: 'اگر مرورگر صدای فارسی داشته باشد می‌توانید آن را انتخاب کنید. سرعت و زیر و بمی صدا نیز از کنترل‌های ابزار قابل تنظیم است.', qEn: 'Can I change the voice and speaking rate?', aEn: 'You can select any voice provided by your browser and adjust the speaking rate and pitch with the available controls.' },
  { q: 'آیا متن من به سرور ارسال می‌شود؟', a: 'خیر. این ابزار از قابلیت گفتار مرورگر استفاده می‌کند و متن را برای پردازش به سرور سایت آپلود نمی‌کند.', qEn: 'Is my text uploaded to a server?', aEn: 'No. The tool uses your browser speech synthesis API and does not upload your text to this website for processing.' }
];
