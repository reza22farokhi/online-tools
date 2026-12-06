import type { ToolMeta } from '../../types';

export const meta: ToolMeta = {
  slug: 'password-strength-checker',
  category: 'code',
  name: { fa: 'بررسی قدرت رمز عبور', en: 'Password Strength Checker' },
  description: {
    fa: 'قدرت رمز عبور را با بررسی طول، تنوع نویسه‌ها و الگوهای قابل حدس بسنجید؛ تحلیل در مرورگر انجام می‌شود و رمز شما به سرور ارسال یا ذخیره نمی‌شود.',
    en: 'Estimate password strength from length, character variety, and predictable patterns. Analysis runs locally without sending or storing your password.'
  },
  keywords: ['password strength', 'password checker', 'password security', 'رمز عبور', 'قدرت پسورد', 'بررسی رمز'],
  addedAt: '2026-12-03',
  related: ['password-generator', 'hash-generator']
};
