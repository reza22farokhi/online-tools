import type { ToolFaqItem } from './types';
export const faqs: ToolFaqItem[] = [
  { q: 'JSON Schema Generator چه کاری انجام می‌دهد؟', a: 'از نمونه JSON یک قرارداد ساختاری JSON Schema در استاندارد Draft 2020-12 تولید می‌کند و نوع داده‌ها، ویژگی‌های تو‌در‌تو، آرایه‌ها و فیلدهای الزامی را تشخیص می‌دهد.' },
  { q: 'چرا می‌توانم چند نمونه را به‌صورت آرایه وارد کنم؟', a: 'با واردکردن چند شیء در یک آرایه، ابزار ویژگی‌های مشترک و اختیاری را مقایسه می‌کند؛ فقط ویژگی‌هایی که در تمام نمونه‌ها وجود دارند الزامی می‌شوند.' },
  { q: 'آیا می‌توانم Enum و ممنوعیت ویژگی‌های اضافی را فعال کنم؟', a: 'بله. گزینه Enum مقادیر یکتای آرایه‌های ساده را به فهرست مجاز تبدیل می‌کند و گزینه ویژگی‌های اضافی، additionalProperties را برای اشیای تولیدشده false قرار می‌دهد.' },
  { q: 'آیا JSON من به سرور ارسال می‌شود؟', a: 'خیر. تجزیه و تولید JSON Schema در مرورگر انجام می‌شود و ورودی به سرور ارسال یا ذخیره نمی‌شود. سقف اندازه ورودی یک مگابایت است.' },
  { qEn: 'What does the JSON Schema Generator do?', aEn: 'It creates a JSON Schema Draft 2020-12 contract from a JSON sample, inferring data types, nested properties, arrays, and required fields.' },
  { qEn: 'Why can I provide an array of samples?', aEn: 'Providing multiple objects lets the generator compare their properties. Only fields present in every sample are marked as required.' },
  { qEn: 'Can I infer enums and disallow extra properties?', aEn: 'Yes. Enum inference collects unique primitive array values, while the additional-properties option sets additionalProperties to false on generated objects.' },
  { qEn: 'Is my JSON uploaded?', aEn: 'No. Parsing and schema generation run locally in your browser. Input is not uploaded or stored, and the maximum input size is 1 MB.' }
];
