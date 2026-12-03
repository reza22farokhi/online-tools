import type { ToolFaqItem } from './types';

export const faqs: ToolFaqItem[] = [
  {
    q: 'قسط ماهانه وام چگونه محاسبه می‌شود؟',
    a: 'قسط ثابت با فرمول بازپرداخت اقساطی و بر اساس اصل وام، نرخ سود سالانه و تعداد ماه‌ها محاسبه می‌شود. در صورت صفر بودن نرخ سود، اصل وام بر تعداد اقساط تقسیم می‌شود.'
  },
  {
    q: 'پرداخت اضافه ماهانه چه اثری دارد؟',
    a: 'مبلغ اضافه در هر ماه مستقیماً از مانده اصل بدهی کم می‌شود. در نتیجه معمولاً مدت بازپرداخت و سود کل کاهش می‌یابد؛ قسط پایه برای مقایسه جداگانه نمایش داده می‌شود.'
  },
  {
    q: 'آیا جدول بازپرداخت قابل دانلود است؟',
    a: 'بله. پس از وارد کردن اطلاعات معتبر، می‌توانید جدول کامل شامل مانده اول دوره، پرداخت، اصل قسط، سود و مانده پایان دوره را در قالب CSV دریافت کنید.'
  },
  {
    q: 'آیا اطلاعات وام به سرور ارسال می‌شود؟',
    a: 'خیر. محاسبات به‌طور کامل در مرورگر انجام می‌شوند و مبلغ وام، نرخ سود و سایر ورودی‌ها برای پردازش به سرور ارسال یا در حساب کاربری ذخیره نمی‌شوند.'
  },
  {
    qEn: 'How is the monthly loan payment calculated?',
    aEn: 'The fixed payment uses the standard amortizing-loan formula based on principal, nominal annual interest rate, and the number of monthly payments. At zero interest, principal is divided evenly across the term.'
  },
  {
    qEn: 'What does an extra monthly payment do?',
    aEn: 'The extra amount is applied to principal each month. This usually shortens the payoff period and reduces total interest. The original scheduled payment is shown separately for comparison.'
  },
  {
    qEn: 'Can I download the amortization schedule?',
    aEn: 'Yes. After entering valid loan details, export the complete CSV schedule with opening balance, payment, principal, interest, and closing balance for each month.'
  },
  {
    qEn: 'Is my loan information uploaded to a server?',
    aEn: 'No. All calculations run locally in your browser. The principal, interest rate, and other inputs are not sent to a processing server or saved to an account.'
  }
];
