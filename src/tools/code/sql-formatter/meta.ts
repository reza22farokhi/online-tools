import type { ToolMeta } from '../../types';

export const meta: ToolMeta = {
  slug: 'sql-formatter',
  vip: true,
  category: 'code',
  name: { fa: 'فرمت‌کننده SQL', en: 'SQL Formatter' },
  seoTitle: { fa: 'فرمت‌کننده حرفه‌ای آنلاین SQL رایگان', en: 'Free Professional SQL Formatter Online' },
  description: {
    fa: 'کوئری‌های SQL را با تورفتگی و شکست خطوط خوانا کنید. رشته‌ها، شناسه‌های نقل‌قول‌شده و کامنت‌ها حفظ می‌شوند؛ پردازش در مرورگر انجام می‌شود.',
    en: 'Format SQL queries with consistent indentation and line breaks. Strings, quoted identifiers, and comments are preserved. Runs locally in your browser.'
  },
  keywords: ['sql formatter', 'sql beautifier', 'format sql query', 'sql pretty print', 'فرمت sql', 'مرتب سازی کوئری sql'],
  popular: false,
  addedAt: '2026-12-01',
  related: ['json-formatter', 'regex-tester', 'json-schema-validator']
};
