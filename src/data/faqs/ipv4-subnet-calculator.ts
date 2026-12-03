import type { ToolFaqItem } from './types';

export const faqs: ToolFaqItem[] = [
  {
    q: 'چطور شبکه را با CIDR محاسبه کنم؟',
    a: 'آدرس IPv4 را همراه پیشوندی مانند 192.168.1.10/24 وارد کنید یا IP و پیشوند را در دو فیلد جدا بنویسید، سپس محاسبه را بزنید.'
  },
  {
    q: 'چه اطلاعاتی نمایش داده می‌شود؟',
    a: 'آدرس شبکه، Broadcast، Subnet Mask، Wildcard Mask، اولین و آخرین میزبان قابل‌استفاده، تعداد کل آدرس‌ها و تعداد میزبان‌ها نمایش داده می‌شود.'
  },
  {
    q: 'با شبکه‌های /31 و /32 چه رفتاری دارد؟',
    a: 'برای /31 هر دو آدرس به‌عنوان میزبان نقطه‌به‌نقطه قابل‌استفاده محاسبه می‌شوند. برای /32 یک آدرس میزبان تکی در نظر گرفته می‌شود و Broadcast جداگانه ندارد.'
  },
  {
    q: 'آیا آدرس IP به سرور ارسال می‌شود؟',
    a: 'خیر. تمام محاسبات در مرورگر انجام می‌شوند و آدرس واردشده به سرور ارسال یا ذخیره نمی‌شود.'
  },
  {
    qEn: 'How do I calculate a subnet with CIDR?',
    aEn: 'Enter an IPv4 address with a prefix such as 192.168.1.10/24, or enter the address and prefix separately, then select Calculate.'
  },
  {
    qEn: 'Which network details are included?',
    aEn: 'The result includes network address, broadcast, subnet mask, wildcard mask, first and last usable addresses, total addresses, and usable host count.'
  },
  {
    qEn: 'How are /31 and /32 networks handled?',
    aEn: 'A /31 is treated as a point-to-point subnet with both addresses usable. A /32 is treated as one host address with no separate broadcast address.'
  },
  {
    qEn: 'Is my IP address uploaded?',
    aEn: 'No. All calculations run locally in your browser. The entered address is not sent to or stored on a processing server.'
  }
];
