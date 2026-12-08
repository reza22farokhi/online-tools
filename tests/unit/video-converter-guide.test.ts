import { describe, expect, it } from 'vitest';
import { blogTranslationsEn } from '../../src/data/blog-translations-en';
import { faqs } from '../../src/data/faqs/video-converter';

describe('video converter editorial coverage', () => {
  it('provides a complete English guide with practical workflow and local-processing details', () => {
    const guide = blogTranslationsEn['video-converter-guide'];
    expect(guide).toBeDefined();
    expect(guide.description.length).toBeGreaterThan(100);
    expect(guide.body).toContain('/tools/video-converter/');
    expect(guide.body).toContain('FFmpeg.wasm');
    expect(guide.body).toContain('500 MB');
    expect(guide.body).toContain('MP4');
    expect(guide.body).toContain('WebM');
    expect(guide.body).toContain('MP3');
    expect(guide.faqs.length).toBeGreaterThanOrEqual(4);
  });

  it('keeps tool FAQs bilingual and accurately discloses CDN runtime downloads', () => {
    expect(faqs.length).toBeGreaterThanOrEqual(4);
    expect(faqs.every(item => item.qEn && item.aEn)).toBe(true);
    expect(faqs[0].a).toContain('CDN');
    expect(faqs[0].aEn).toContain('CDN');
  });
});
