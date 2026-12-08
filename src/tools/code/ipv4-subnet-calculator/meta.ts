import type { ToolMeta } from '../../types';

export const meta: ToolMeta = {
  slug: 'ipv4-subnet-calculator',
  vip: true,
  category: 'code',
  name: { fa: 'ماشین‌حساب شبکه IPv4 و CIDR', en: 'IPv4 Subnet & CIDR Calculator' },
  seoTitle: {
    fa: 'ماشین‌حساب IP و CIDR؛ محاسبه Subnet و Broadcast',
    en: 'IPv4 Subnet Calculator: CIDR, Network and Broadcast'
  },
  description: {
    fa: 'با واردکردن IP و پیشوند CIDR، ماسک شبکه، آدرس شبکه، Broadcast و محدوده میزبان‌های قابل‌استفاده را فوری محاسبه کنید؛ مناسب طراحی و عیب‌یابی شبکه.',
    en: 'Calculate IPv4 network, subnet mask, broadcast, wildcard, usable host range and address counts from an IP address and CIDR prefix.'
  },
  keywords: [
    'ipv4 subnet calculator', 'cidr calculator', 'ip calculator',
    'subnet mask calculator', 'network address calculator', 'broadcast address',
    'ماشین حساب subnet', 'محاسبه CIDR', 'محاسبه IP', 'محاسبه ماسک شبکه',
    'آدرس شبکه', 'آدرس برودکست'
  ],
  popular: true,
  addedAt: '2026-12-03',
  related: ['url-parser', 'percentage', 'unit-converter']
};
