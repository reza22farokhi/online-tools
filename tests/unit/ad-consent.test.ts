import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const baseLayout = readFileSync('src/layouts/BaseLayout.astro', 'utf8');
const footer = readFileSync('src/components/layout/Footer.astro', 'utf8');
const blogLayout = readFileSync('src/layouts/BlogLayout.astro', 'utf8');
const toolLayout = readFileSync('src/layouts/ToolLayout.astro', 'utf8');
const home = readFileSync('src/pages/index.astro', 'utf8');

describe('advertising-free site shell', () => {
  it('does not load advertising scripts or consent widgets', () => {
    expect(baseLayout).not.toMatch(/ad-network|ad-provider|advertising|yektanet|tapsell|mediaad/i);
    expect(baseLayout).not.toMatch(/<script[^>]+(?:ad|yektanet|tapsell)/i);
    expect(footer).not.toMatch(/ad-preferences|ad-consent|advertis/i);
  });
  it('contains no advertising placements on home, tool, or article pages', () => {
    for (const source of [home, toolLayout, blogLayout]) {
      expect(source).not.toMatch(/ynpos-|yektanet-slot|pos-article-(?:display|text)|aria-label="Advertisement"/i);
    }
  });
});
