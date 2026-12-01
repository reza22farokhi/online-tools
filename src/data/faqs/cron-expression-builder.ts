import type { ToolFaqItem } from './types';

export const faqs: ToolFaqItem[] = [
  { q: 'عبارت Cron چیست؟', a: 'عبارت Cron یک الگوی پنج‌فیلدی برای تعیین دقیقه، ساعت، روز ماه، ماه و روز هفته اجرای یک کار زمان‌بندی‌شده است.', qEn: 'What is a cron expression?', aEn: 'A cron expression is a five-field schedule for minute, hour, day of month, month, and day of week.' },
  { q: 'آیا این ابزار زمان اجرا را بر اساس منطقه زمانی من نشان می‌دهد؟', a: 'بله. زمان‌های بعدی بر اساس منطقه زمانی محلی مرورگر نمایش داده می‌شوند؛ عبارت خروجی به‌تنهایی منطقه زمانی را تعیین نمی‌کند.', qEn: 'Does it use my time zone?', aEn: 'Yes. Upcoming times are displayed in your browser time zone; the cron expression itself does not define a time zone.' },
  { q: 'آیا سینتکس Quartz پشتیبانی می‌شود؟', a: 'خیر. این ابزار از قالب استاندارد پنج‌فیلدی Cron پشتیبانی می‌کند و پسوندهای اختصاصی Quartz را پردازش نمی‌کند.', qEn: 'Does it support Quartz syntax?', aEn: 'No. It supports standard five-field cron syntax, not Quartz-specific extensions.' },
  { q: 'آیا اطلاعات ورودی به سرور ارسال می‌شود؟', a: 'خیر. اعتبارسنجی و محاسبه زمان‌های بعدی به‌صورت محلی در مرورگر انجام می‌شود.', qEn: 'Is my schedule uploaded?', aEn: 'No. Validation and next-run calculations happen locally in your browser.' }
];
