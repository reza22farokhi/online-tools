import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const baseLayout = readFileSync('src/layouts/BaseLayout.astro', 'utf8');
const footer = readFileSync('src/components/layout/Footer.astro', 'utf8');
const consentScript = readFileSync('public/scripts/ad-consent.js', 'utf8');
const providerLoader = readFileSync('public/scripts/yektanet-loader.js', 'utf8');

describe('advertising consent controls', () => {
  it('offers an explicit accept and reject choice in both languages', () => {
    expect(baseLayout).toContain('id="ad-consent-accept"');
    expect(baseLayout).toContain('id="ad-consent-reject"');
    expect(baseLayout).toContain('data-lang-fa="پذیرش تبلیغات"');
    expect(baseLayout).toContain('data-lang-en="Accept ads"');
    expect(baseLayout).toContain('data-lang-fa="رد تبلیغات"');
    expect(baseLayout).toContain('data-lang-en="Reject ads"');
  });

  it('persists consent choice and allows reopening preferences', () => {
    expect(consentScript).toContain("'pot.ad-consent'");
    expect(consentScript).toContain("saveChoice('accepted')");
    expect(consentScript).toContain("saveChoice('rejected')");
    expect(consentScript).toContain("dispatchEvent(new CustomEvent('ad-consent-change'");
    expect(footer).toContain('id="ad-preferences-open"');
  });

  it('loads the provider only for a valid accepted consent record', () => {
    expect(baseLayout).toContain('scripts/ad-consent.js');
    expect(baseLayout).toContain('scripts/yektanet-loader.js');
    expect(baseLayout).not.toContain('https://cdn.yektanet.ir');
    expect(providerLoader).toContain("consent.choice === 'accepted'");
    expect(providerLoader).toContain('consent.version === CONSENT_VERSION');
    expect(providerLoader).toContain("event.detail.choice === 'accepted'");
    expect(providerLoader).toContain('script.async = true');
    expect(providerLoader).toContain('if (loaded || !hasConsent()');
    expect(providerLoader).toContain('https://cdn.yektanet.ir/superscript-v2/Cg1anVr4/native-49280/yn_pub.js');
  });
});
