import type { ToolFaqItem } from './types';
export const faqs: ToolFaqItem[] = [
  { q: 'بازرس OpenAPI چه کاری انجام می‌دهد؟', a: 'ساختار OpenAPI 3 را بررسی می‌کند، مسیرها و متدهای HTTP را فهرست می‌کند و خطاهایی مانند نبود info یا تعریف‌نشدن پارامتر مسیر را گزارش می‌دهد.' },
  { q: 'آیا فایل YAML مستقیماً پشتیبانی می‌شود؟', a: 'در این نسخه ورودی JSON پشتیبانی می‌شود. برای سند YAML، ابتدا از مبدل YAML به JSON سایت استفاده کنید و سپس خروجی را وارد کنید.' },
  { q: 'آیا مشخصات API به سرور ارسال می‌شود؟', a: 'خیر. تجزیه و بررسی در مرورگر انجام می‌شود و متن سند به سرور ارسال نمی‌شود. ورودی به یک مگابایت محدود است.' },
  { qEn: 'What does the OpenAPI Inspector check?', aEn: 'It inspects OpenAPI 3 documents, lists HTTP operations, and reports structural issues such as missing required metadata or undeclared path parameters.' },
  { qEn: 'Can I inspect a YAML specification?', aEn: 'This version accepts JSON input. Convert YAML to JSON with the site YAML to JSON converter, then paste the result here.' },
  { qEn: 'Is my API specification uploaded?', aEn: 'No. Parsing and inspection run locally in your browser. Input is limited to 1 MB.' }
];
