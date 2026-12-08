import { describe, expect, it } from 'vitest';
import { categories, getVipTools } from '../../src/tools/registry';

describe('VIP tools category', () => {
  it('publishes a dedicated bilingual VIP category', () => {
    const category = categories.find((item) => item.slug === 'vip');
    expect(category).toMatchObject({ slug: 'vip', fa: 'آزمایشگاه VIP', en: 'VIP Lab' });
  });

  it('curates advanced tools without changing their functional categories', () => {
    const tools = getVipTools();
    const slugs = tools.map((tool) => tool.slug);
    expect(slugs).toEqual(expect.arrayContaining([
      'ai-website-designer', 'video-converter', 'pdf-merger', 'pdf-splitter',
      'csv-analyzer', 'ipv4-subnet-calculator', 'sql-formatter'
    ]));
    expect(new Set(slugs).size).toBe(slugs.length);
    expect(tools.every((tool) => tool.vip === true)).toBe(true);
    expect(tools.find((tool) => tool.slug === 'pdf-merger')?.category).toBe('file');
  });
});
