import type { ToolFaqItem } from './types';

export const faqs: ToolFaqItem[] = [
  { q: 'ابزار تجزیه‌گر URL چه اطلاعاتی استخراج می‌کند؟', a: 'پروتکل، نام میزبان، درگاه، مسیر، بخش انتهایی و پارامترهای Query را جداگانه نمایش می‌دهد تا ساختار آدرس را بررسی کنید.' },
  { q: 'آیا می‌توان پارامترهای تکراری را ویرایش کرد؟', a: 'بله. هر مقدار به‌صورت یک ردیف مستقل نمایش داده می‌شود و هنگام بازسازی URL، ترتیب و مقادیر تکراری حفظ می‌شوند.' },
  { q: 'آیا آدرس‌ها به سرور ارسال می‌شوند؟', a: 'خیر. تجزیه و بازسازی URL در مرورگر انجام می‌شود و ابزار هیچ آدرس یا پارامتری را آپلود نمی‌کند.' },
  { qEn: 'Which URL components can this tool inspect?', aEn: 'It separates the scheme, username, password, hostname, port, path, fragment, origin, and query parameters so you can inspect each part independently.' },
  { qEn: 'Can I edit duplicate query parameters?', aEn: 'Yes. Query entries are handled individually, so repeated keys and their values are preserved when the URL is rebuilt.' },
  { qEn: 'Is my URL sent to a server?', aEn: 'No. Parsing, editing, and rebuilding happen locally in your browser. The tool does not upload your URL or query values.' },
];
