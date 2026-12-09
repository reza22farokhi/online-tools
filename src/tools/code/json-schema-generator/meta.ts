import type { ToolMeta } from '../../types';
export const meta: ToolMeta = {
  slug: 'json-schema-generator',
  category: 'code',
  name: { fa: 'تولیدکننده JSON Schema', en: 'JSON Schema Generator' },
  seoTitle: { fa: 'تولید JSON Schema آنلاین از نمونه JSON | Draft 2020-12', en: 'JSON Schema Generator from JSON Sample | Draft 2020-12' },
  description: {
    fa: 'از نمونه JSON، استاندارد JSON Schema 2020-12 بسازید؛ نوع داده، ساختار تو‌در‌تو، آرایه‌ها و فیلدهای الزامی را در مرورگر تشخیص دهید.',
    en: 'Generate JSON Schema Draft 2020-12 from JSON samples. Infer nested types, arrays, required fields, and optional enums locally in your browser.'
  },
  keywords: ['json schema generator', 'generate json schema from json', 'json schema draft 2020-12', 'json schema builder', 'تولید json schema', 'ساخت اسکیمای json'],
  popular: true,
  addedAt: '2026-12-09',
  related: ['json-schema-validator', 'json-to-typescript', 'json-formatter', 'openapi-inspector']
};
