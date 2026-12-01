import type { ToolFaqItem } from './types';

export const faqs: ToolFaqItem[] = [
  { q: 'این ابزار چه کاری انجام می‌دهد؟', a: 'کوئری SQL را با حروف کلیدی استاندارد، تورفتگی و شکست خطوط خواناتر می‌کند. این ابزار کوئری را اجرا یا اعتبارسنجی نمی‌کند.', qEn: 'What does this tool do?', aEn: 'It improves SQL readability with keyword casing, indentation, and line breaks. It does not execute or validate the query.' },
  { q: 'آیا داده‌ها به سرور ارسال می‌شوند؟', a: 'خیر. قالب‌بندی در مرورگر انجام می‌شود و متن کوئری به سرور ارسال نمی‌شود.', qEn: 'Is my query uploaded?', aEn: 'No. Formatting runs in your browser; the query text is not uploaded.' },
  { q: 'کدام گویش SQL پشتیبانی می‌شود؟', a: 'قالب‌بندی عمومی SQL و دستورات رایج انجام می‌شود؛ قواعد اختصاصی همه پایگاه‌های داده تضمین نشده است.', qEn: 'Which SQL dialects are supported?', aEn: 'Common SQL syntax is formatted. Dialect-specific syntax for every database is not guaranteed.' }
];
