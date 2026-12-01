import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const baseLayout = readFileSync('src/layouts/BaseLayout.astro', 'utf8');
const footer = readFileSync('src/components/layout/Footer.astro', 'utf8');
const blogLayout = readFileSync('src/layouts/BlogLayout.astro', 'utf8');
const toolLayout = readFileSync('src/layouts/ToolLayout.astro', 'utf8');
const providerLoader = readFileSync('public/scripts/yektanet-loader.js', 'utf8');

describe('default advertising integration', () => {
  it('loads the Yektanet bootstrap on page load without an acceptance banner', () => {
    expect(baseLayout).toContain('scripts/yektanet-loader.js');
    expect(baseLayout).not.toContain('id="ad-consent"');
    expect(baseLayout).not.toContain('scripts/ad-consent.js');
    expect(baseLayout).not.toContain('id="ad-consent-accept"');
    expect(baseLayout).not.toContain('id="ad-consent-reject"');
    expect(footer).not.toContain('id="ad-preferences-open"');
    expect(providerLoader).toContain('loadProvider();');
    expect(providerLoader).toContain("window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1'");
    expect(providerLoader).toContain('lhci=1');
    expect(providerLoader).toContain('if (isLocalLighthouse) return;');
    expect(providerLoader).not.toContain('pot.ad-consent');
    expect(providerLoader).not.toContain('consent.choice');
    expect(providerLoader).toContain('script.async = true');
    expect(providerLoader).toContain('MAX_ATTEMPTS = 2');
    expect(providerLoader).toContain('window.setTimeout(loadProvider, 1500)');
    expect(providerLoader).toContain('if (loaded || document.getElementById(SCRIPT_ID)) return;');
    expect(providerLoader).toContain('https://cdn.yektanet.ir/superscript-v2/Cg1anVr4/native-49280/yn_pub.js');
  });

  it('keeps article ads outside the text flow and before related FAQ content', () => {
    const headlineAd = blogLayout.indexOf('pos-article-display-card-124132');
    const articleBody = blogLayout.indexOf('class=\"post-content card\"');
    const inlineNativeAd = blogLayout.indexOf('pos-article-text-card-124153');\n    const inlineAd = blogLayout.indexOf('pos-article-text-124135');
    const faq = blogLayout.indexOf('<BlogFAQ');
    expect(headlineAd).toBeGreaterThan(-1);
    expect(headlineAd).toBeLessThan(articleBody);
    expect(articleBody).toBeLessThan(inlineNativeAd);\n    expect(inlineNativeAd).toBeLessThan(inlineAd);
    expect(inlineAd).toBeLessThan(faq);
    expect(blogLayout).toContain('yektanet-slot--article-text { min-height: 120px');
  });

  it('places tool-page ads after the tool UI and before privacy/SEO sections', () => {
    expect(toolLayout.indexOf('class=\"tool-body card\"')).toBeLessThan(toolLayout.indexOf('ynpos-21471'));
    expect(toolLayout.indexOf('ynpos-21471')).toBeLessThan(toolLayout.indexOf('class=\"tool-privacy card\"'));
    expect(toolLayout).not.toContain('ynpos-21470');\n    expect(toolLayout).toContain('class=\"yn-bnr yektanet-slot yektanet-slot--tool\"');\n    expect(blogLayout).toContain('pos-article-display-card-124132');\n    expect(blogLayout).toContain('pos-article-text-card-124153');\n    expect(blogLayout).toContain('pos-article-text-124135');
  });
});
