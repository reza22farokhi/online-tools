import type { ToolFaqItem } from './types';

export const faqs: ToolFaqItem[] = [
  {
    q: 'چطور صفحات دلخواه PDF را جدا کنم؟',
    a: 'فایل PDF را انتخاب کنید، تعداد صفحات را ببینید و بازه‌ها را با کاما جدا کنید؛ برای نمونه ۱-۳،۵،۸-۱۰ سه فایل جداگانه می‌سازد. هر بازه یک فایل PDF مستقل خواهد بود.',
    qEn: 'How do I extract selected pages from a PDF?',
    aEn: 'Choose a PDF, check its page count, and enter comma-separated ranges. For example, 1-3, 5, 8-10 creates three separate PDF files, one for each range.'
  },
  {
    q: 'آیا می‌توانم یک صفحه را جداگانه استخراج کنم؟',
    a: 'بله. شماره صفحه را به‌تنهایی وارد کنید؛ مثلاً ۴. برای استخراج چند صفحه غیرمتوالی، شماره‌ها را با کاما جدا کنید؛ مانند ۲،۴،۷.',
    qEn: 'Can I extract a single page?',
    aEn: 'Yes. Enter a page number by itself, such as 4. To extract several non-consecutive pages, separate page numbers with commas, such as 2, 4, 7.'
  },
  {
    q: 'آیا فایل PDF من روی سرور بارگذاری می‌شود؟',
    a: 'خیر. محتوای سند در حافظه مرورگر و با pdf-lib پردازش می‌شود. کد موتور PDF هنگام انتخاب فایل از CDN دریافت می‌شود، اما فایل PDF برای پردازش به سرور سایت ارسال نمی‌شود.',
    qEn: 'Is my PDF uploaded to a server?',
    aEn: 'No. The document is processed in browser memory using pdf-lib. The PDF engine code is fetched from a CDN when you select a file, but the PDF itself is not uploaded to the website server.'
  },
  {
    q: 'چه محدودیت‌هایی برای فایل وجود دارد؟',
    a: 'حداکثر حجم فایل ۵۰ مگابایت و سقف تعداد صفحات ۵۰۰۰ است. حداکثر ۱۰۰ بازه خروجی در هر عملیات پشتیبانی می‌شود. فایل رمزدار یا خراب قابل پردازش نیست.',
    qEn: 'What are the file limits?',
    aEn: 'The file limit is 50 MB and the page limit is 5,000. Up to 100 output ranges are supported per operation. Damaged or password-protected PDFs cannot be processed.'
  },
  {
    q: 'آیا ترتیب صفحات اصلی حفظ می‌شود؟',
    a: 'بله. صفحات هر بازه به همان ترتیب سند اصلی استخراج می‌شوند. بازه‌ها باید هم‌پوشانی نداشته باشند و ترتیب بازه‌های خروجی مطابق ورودی شما حفظ می‌شود.',
    qEn: 'Is the original page order preserved?',
    aEn: 'Yes. Pages within each range keep their original order. Ranges must not overlap, and output files follow the order in which you enter the ranges.'
  }
];
