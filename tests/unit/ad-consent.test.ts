import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const baseLayout = readFileSync('src/layouts/BaseLayout.astro', 'utf8');
const footer = readFileSync('src/components/layout/Footer.astro', 'utf8');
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
    expect(providerLoader).not.toContain('pot.ad-consent');
    expect(providerLoader).not.toContain('consent.choice');
    expect(providerLoader).toContain('script.async = true');
    expect(providerLoader).toContain('if (loaded || document.getElementById(SCRIPT_ID)) return;');
    expect(providerLoader).toContain('https://cdn.yektanet.ir/superscript-v2/Cg1anVr4/native-49280/yn_pub.js');
  });
});
