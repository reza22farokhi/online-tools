import type { ToolFaqItem } from './types';
export const faqs: ToolFaqItem[] = [
  { q: 'JSONPath چیست؟', a: 'JSONPath زبانی برای انتخاب و استخراج مقادیر از ساختارهای JSON تو‌در‌تو است. برای نمونه، $.users[*].name نام همه کاربران را انتخاب می‌کند.' },
  { q: 'چه عبارت‌هایی پشتیبانی می‌شوند؟', a: 'مسیر ریشه $، ویژگی‌های نقطه‌ای، کلیدهای براکتی، اندیس آرایه، انتخابگر همه اعضا، جست‌وجوی بازگشتی و فیلترهای ساده عددی و متنی پشتیبانی می‌شوند.' },
  { q: 'آیا داده JSON به سرور ارسال می‌شود؟', a: 'خیر. تجزیه JSON و اجرای عبارت‌ها در حافظه مرورگر انجام می‌شود و محتوای ورودی به سرور ارسال نمی‌شود.' },
  { qEn: 'What is JSONPath used for?', aEn: 'JSONPath is a query syntax for selecting values from nested JSON documents. For example, $.users[*].name selects the name field from every user.' },
  { qEn: 'Which JSONPath features are supported?', aEn: 'The explorer supports root paths, dot and bracket properties, array indexes, wildcards, recursive descent, and simple comparison filters.' },
  { qEn: 'Is my JSON uploaded?', aEn: 'No. Parsing and querying happen locally in your browser. The JSON document is not sent to the website server.' }
];
