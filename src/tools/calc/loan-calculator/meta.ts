import type { ToolMeta } from '../../types';

export const meta: ToolMeta = {
  slug: 'loan-calculator',
  category: 'calc',
  name: { fa: 'ماشین‌حساب وام و اقساط', en: 'Loan & Mortgage Calculator' },
  seoTitle: {
    fa: 'ماشین‌حساب آنلاین وام و اقساط با جدول بازپرداخت',
    en: 'Free Loan Calculator with Amortization Schedule'
  },
  description: {
    fa: 'قسط ماهانه، سود کل و مبلغ بازپرداخت وام را محاسبه کنید؛ اثر پرداخت اضافه را ببینید و جدول کامل اقساط را به‌صورت CSV دریافت کنید.',
    en: 'Calculate monthly loan payments, total interest, and payoff time. Model extra monthly payments and export the full amortization schedule as CSV.'
  },
  keywords: [
    'loan calculator', 'mortgage calculator', 'loan payment calculator',
    'amortization schedule', 'extra payment calculator', 'قسط وام',
    'ماشین حساب وام', 'محاسبه سود وام', 'جدول اقساط', 'بازپرداخت وام'
  ],
  popular: true,
  addedAt: '2026-12-03',
  related: ['percentage', 'invoice-generator', 'unit-converter']
};
