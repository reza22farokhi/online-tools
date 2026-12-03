import type { ToolFaqItem } from './types';

export const faqs: ToolFaqItem[] = [
  {
    q: 'چطور با این ابزار فاکتور یا پیش‌فاکتور بسازم؟',
    a: 'نوع سند، شماره و تاریخ‌ها را وارد کنید؛ اطلاعات فروشنده و مشتری را تکمیل کنید و ردیف‌های کالا یا خدمات را بیفزایید. مبلغ هر ردیف، جمع کل، تخفیف و مالیات به‌صورت خودکار محاسبه می‌شوند.'
  },
  {
    q: 'چطور فاکتور را به PDF تبدیل کنم؟',
    a: 'روی «چاپ / ذخیره PDF» بزنید و در پنجره چاپ مرورگر گزینه Save as PDF یا ذخیره به‌صورت PDF را انتخاب کنید. چیدمان خروجی برای کاغذ A4 آماده شده است.'
  },
  {
    q: 'آیا مالیات و تخفیف به‌درستی محاسبه می‌شوند؟',
    a: 'تخفیف درصدی ابتدا از جمع ردیف‌ها کم می‌شود و مالیات درصدی روی مبلغ پس از تخفیف محاسبه می‌شود. نرخ هر دو را می‌توانید از صفر تا صد درصد تنظیم کنید. نرخ مالیات را مطابق مقررات محل فعالیت خود وارد کنید.'
  },
  {
    q: 'آیا اطلاعات فاکتور روی سرور ذخیره یا ارسال می‌شود؟',
    a: 'خیر. محاسبات و پیش‌نمایش در مرورگر انجام می‌شوند و این ابزار اطلاعات فاکتور را به سرور پردازش ارسال یا در حساب کاربری ذخیره نمی‌کند. پس از بستن صفحه، اطلاعاتی که ذخیره نکرده‌اید از دست می‌روند.'
  },
  {
    qEn: 'How do I create an invoice or quote?',
    aEn: 'Choose a document type, enter its number and dates, add seller and customer details, then add product or service rows. Line amounts, subtotal, discount, tax, and total update automatically.'
  },
  {
    qEn: 'How do I save the document as a PDF?',
    aEn: 'Select Print / Save PDF. In your browser’s print dialog, choose Save as PDF. The print layout is formatted for A4 paper.'
  },
  {
    qEn: 'How are discounts and taxes calculated?',
    aEn: 'The percentage discount is deducted from the subtotal first. The percentage tax is then calculated on the discounted amount. Both rates can be set from 0 to 100 percent; enter the rate required by your local rules.'
  },
  {
    qEn: 'Is my invoice data uploaded or stored?',
    aEn: 'No. Calculations and the preview run in your browser. This tool does not send invoice fields to a processing server or save them to an account. Unsaved entries are lost when you close the page.'
  }
];
