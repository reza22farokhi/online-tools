import type { ToolFaqItem } from './types';

export const faqs: ToolFaqItem[] = [
  {
    q: 'این ابزار چه نوع وب‌سایتی تولید می‌کند؟',
    a: 'با توجه به توضیحات و صفحات انتخاب‌شده، یک وب‌سایت ایستا و واکنش‌گرا با فایل‌های HTML و CSS تولید می‌کند. خروجی را می‌توانید ویرایش و روی میزبانی استاتیک منتشر کنید.',
    qEn: 'What kind of website does this tool generate?',
    aEn: 'It generates a responsive static website with HTML and CSS files based on your brief and selected pages. You can edit the files and publish them on static hosting.'
  },
  {
    q: 'آیا پیش‌نمایش کد تولیدشده امن است؟',
    a: 'پیش‌نمایش در iframe ایزوله، بدون اجازه اجرای اسکریپت و بدون دسترسی شبکه نمایش داده می‌شود. بااین‌حال، پیش از انتشار فایل‌های دانلودشده باید آن‌ها را بازبینی کنید.',
    qEn: 'Is the generated code preview isolated?',
    aEn: 'The preview runs in a sandboxed iframe with scripts and network access disabled. You should still review downloaded files before publishing them.'
  },
  {
    q: 'آیا فرم تماس و پرداخت در خروجی کار می‌کنند؟',
    a: 'خیر. نسخه فعلی صفحات و ظاهر رابط را تولید می‌کند. فرم تماس، پرداخت، ورود کاربران و دیتابیس به سرویس سمت سرور و اتصال جداگانه نیاز دارند.',
    qEn: 'Do contact forms and payments work in the export?',
    aEn: 'No. The current version generates page layouts and interface styling. Contact submissions, payments, user accounts, and databases need separate server-side integrations.'
  },
  {
    q: 'آیا اطلاعات پروژه برای هوش مصنوعی ارسال می‌شود؟',
    a: 'بله. نام و شرح پروژه، تنظیمات طراحی و فهرست صفحات برای تولید کد به Cloudflare Workers AI ارسال می‌شود. Cloudflare می‌گوید محتوای درخواست‌های استنتاج معمولی پس از پردازش نگهداری نمی‌شود و برای آموزش مدل استفاده نمی‌شود؛ فراداده فنی ممکن است نگهداری شود. اطلاعات حساس، رمز عبور یا کلید API وارد نکنید.',
    qEn: 'Is my project brief sent to an AI provider?',
    aEn: 'Yes. Your project name, description, design settings, and selected pages are sent to Cloudflare Workers AI to generate the website. Cloudflare states that standard inference content is not retained after processing or used to train models; operational metadata may be retained. Do not submit sensitive information, passwords, or API keys.'
  }
];
