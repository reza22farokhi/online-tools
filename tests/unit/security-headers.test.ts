import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const headers = readFileSync('public/_headers', 'utf8');
const baseLayout = readFileSync('src/layouts/BaseLayout.astro', 'utf8');
const blogLayout = readFileSync('src/layouts/BlogLayout.astro', 'utf8');
const offlinePage = readFileSync('src/pages/offline.astro', 'utf8');
const passwordChecker = readFileSync('src/tools/code/password-strength-checker/Tool.astro', 'utf8');
const csp = headers.match(/^\s*Content-Security-Policy:\s*(.+)$/m)?.[1] ?? '';

function directive(name: string): string {
  return csp.split(';').map(part => part.trim())
    .find(part => part.startsWith(name + ' '))
    ?.slice(name.length).trim() ?? '';
}

describe('Content Security Policy allowlist', () => {
  it('allows Yektanet bootstrap and narrowly scoped runtime origins', () => {
    expect(directive('script-src')).toBe(
      "'self' https://cdn.jsdelivr.net https://cdn.yektanet.ir https://cdn.yektanet.com https://super-script-cdn.yektanet.com https://native-scripts.yektanet.com https://audience-scripts.yektanet.com 'wasm-unsafe-eval' 'sha256-feMt1N4YpWxmeS0EtHyuyChvwWkgbfB5LJvGAma7jzo=' 'sha256-PaqSNyGFkkCfhNK7zr4Zdw/6ul3MbCJFJwnC2lSES7A='"
    );
    for (const origin of ['https://audience.yektanet.com', 'https://event.yektanet.com', 'https://ua.yektanet.com', 'https://jamssp.yektanet.com', 'https://biscotti.yektanet.com', 'https://script-monitoring.yektanet.com']) {
      expect(directive('connect-src')).toContain(origin);
    }
    for (const origin of ['https://cdn.yektanet.com', 'https://panel-cdn.yektanet.com', 'https://tasvir.yektanet.com', 'https://biscotti.yektanet.com']) {
      expect(directive('img-src')).toContain(origin);
    }
    expect(directive('frame-src')).toContain('https://cdn.yektanet.com');
    expect(directive('frame-src')).toContain('https://ua.yektanet.com');
    expect(directive('script-src')).toContain('https://super-script-cdn.yektanet.com');
    expect(directive('script-src')).toContain('https://native-scripts.yektanet.com');
    expect(directive('style-src')).toContain('https://cdn.yektanet.com');
    expect(baseLayout).not.toMatch(/https:\/\/cdn\.yektanet\.ir|tapsell|ynpos|AdSlot/i);
    expect(blogLayout).not.toMatch(/https:\/\/cdn\.yektanet\.ir|tapsell|<script[^>]*yektanet/i);
    expect(blogLayout).toContain('pos-article-display-card-124132');
    expect(blogLayout).toContain('pos-article-text-124135');
  });

  it('keeps provider access explicit without wildcard origins', () => {
    expect(directive('connect-src')).toContain("'self' https://staticimgly.com https://cdn.jsdelivr.net");
    expect(directive('frame-src')).toContain('blob:');
    expect(directive('img-src')).toContain("'self' data: blob:");
    expect(directive('font-src')).toContain("'self' data:");
    expect(directive('media-src')).toContain('https://cdn.yektanet.com');
    expect(csp).not.toContain('*');
  });

  it('enforces HTTPS transport for one year without assuming all subdomains are HTTPS', () => {
    expect(headers).toMatch(/^\s*Strict-Transport-Security: max-age=31536000$/m);
    expect(headers).not.toMatch(/^\s*Strict-Transport-Security:.*includeSubDomains/m);
  });

  it('does not ship inline blog scripts blocked by script-src self', () => {
    expect(blogLayout).not.toMatch(/<script\s+is:inline(?:\s|>)/i);
  });

  it('keeps restrictive baseline directives', () => {
    expect(csp).toContain("object-src 'none'");
    expect(csp).toContain("base-uri 'self'");
    expect(csp).toContain("form-action 'self'");
    expect(csp).not.toContain('*');
    expect(directive('script-src')).not.toContain("'unsafe-inline'");
    expect(directive('script-src')).not.toContain("'unsafe-eval'");
    expect(directive('style-src')).toContain("'self' 'unsafe-inline'");
  });

  it('bundles the password checker script instead of shipping CSP-blocked inline JavaScript', () => {
    expect(passwordChecker).not.toMatch(/<script\\s+is:inline(?:\\s|>)/i);
    expect(passwordChecker).toMatch(/<script>/);
  });
  it('keeps the offline retry action compatible with the strict script CSP', () => {
    expect(offlinePage).not.toMatch(/\son[a-z]+\s*=/i);
    expect(offlinePage).toContain('<a href="/');
  });
});
