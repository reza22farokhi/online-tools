import type { ToolMeta } from '../../types';

export const meta: ToolMeta = {
  slug: 'pdf-splitter',
  vip: true,
  category: 'file',
  name: { fa: 'تقسیم‌کننده فایل‌های PDF', en: 'PDF Splitter' },
  description: {
    fa: 'صفحات دلخواه PDF را با بازه‌های سفارشی استخراج کنید و هر بازه را به‌صورت یک فایل جداگانه دانلود کنید؛ پردازش در مرورگر و بدون آپلود.',
    en: 'Extract PDF page ranges and download each as a separate file. Runs locally in your browser without uploading the document.'
  },
  seoTitle: {
    fa: 'تقسیم PDF آنلاین رایگان؛ استخراج صفحات و بازه‌های دلخواه',
    en: 'Free Online PDF Splitter – Extract Pages and Page Ranges'
  },
  keywords: ['تقسیم pdf', 'جدا کردن صفحات pdf', 'استخراج صفحات pdf', 'pdf splitter', 'split pdf', 'extract pdf pages', 'separate pdf pages'],
  popular: false,
  addedAt: '2026-12-08',
  related: ['pdf-merger', 'file-info', 'file-to-base64']
};
