import type { ToolFaqItem } from './types';

export const faqs: ToolFaqItem[] = [
  {
    q: 'آیا فایل‌های PDF من به سرور آپلود می‌شوند؟',
    a: 'خیر. فایل‌ها با کتابخانه pdf-lib در حافظه مرورگر شما خوانده و ادغام می‌شوند. محتوای فایل‌ها برای پردازش به سرور ارسال نمی‌شود؛ کد موتور پردازش هنگام شروع ادغام از CDN بارگیری می‌شود.',
    qEn: 'Are my PDF files uploaded to a server?',
    aEn: 'No. The files are read and merged in your browser memory using pdf-lib. Their contents are not uploaded to a server for processing. The PDF engine code is fetched from a CDN when merging starts.'
  },
  {
    q: 'چطور ترتیب صفحات فایل نهایی را تغییر بدهم؟',
    a: 'ترتیب فایل‌ها در فهرست، ترتیب قرارگیری صفحات در سند نهایی است. از دکمه‌های بالا و پایین کنار هر فایل برای جابه‌جایی استفاده کنید.',
    qEn: 'How do I change the page order in the merged PDF?',
    aEn: 'The file list order determines the order of pages in the final document. Use the Move up and Move down controls beside each file.'
  },
  {
    q: 'چه فایل‌هایی قابل ادغام هستند؟',
    a: 'فقط فایل‌های PDF معتبر و بدون رمز عبور پشتیبانی می‌شوند. فایل خراب، خالی یا رمزگذاری‌شده قابل ادغام نیست.',
    qEn: 'Which files can I merge?',
    aEn: 'Only valid, unencrypted PDF files are supported. Empty, damaged, or password-protected documents cannot be merged.'
  },
  {
    q: 'محدودیت حجم فایل‌ها چقدر است؟',
    a: 'حداکثر حجم هر فایل ۲۵ مگابایت و مجموع فایل‌ها ۵۰ مگابایت است. ادغام اسناد بزرگ به حافظه دستگاه نیاز دارد؛ در گوشی‌های کم‌حافظه از فایل‌های کوچک‌تر استفاده کنید.',
    qEn: 'What are the file size limits?',
    aEn: 'Each file can be up to 25 MB and the combined input size can be up to 50 MB. Merging large documents needs device memory, so use smaller files on low-memory phones.'
  }
];
