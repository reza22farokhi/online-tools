import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { describe, expect, it } from 'vitest';

const headers = readFileSync('public/_headers', 'utf8');
const baseLayout = readFileSync('src/layouts/BaseLayout.astro', 'utf8');
const blogLayout = readFileSync('src/layouts/BlogLayout.astro', 'utf8');
const offlinePage = readFileSync('src/pages/offline.astro', 'utf8');
const inlineScriptTools = [
  'src/tools/text/text-to-speech/Tool.astro',
  'src/tools/code/url-parser/Tool.astro',
  'src/tools/calc/invoice-generator/Tool.astro',
  'src/tools/calc/loan-calculator/Tool.astro',
  'src/tools/code/ipv4-subnet-calculator/Tool.astro'
].map(path => readFileSync(path, 'utf8'));
const passwordChecker = readFileSync('src/tools/code/password-strength-checker/Tool.astro', 'utf8');
const csp = headers.match(/^\s*Content-Security-Policy:\s*(.+)$/m)?.[1] ?? '';
function directive(name: string): string {
  return csp.split(';').map(part => part.trim()).find(part => part.startsWith(name + ' '))?.slice(name.length).trim() ?? '';
}
describe('Content Security Policy allowlist', () => {
  it('allows only required first-party and processing dependencies', () => {
    expect(directive('script-src')).toContain("'self'");
    expect(directive('script-src')).toContain('https://cdn.jsdelivr.net');
    expect(directive('connect-src')).toContain('https://staticimgly.com');
    expect(directive('connect-src')).toContain('https://cdn.jsdelivr.net');
    expect(directive('frame-src')).toContain('blob:');
    expect(directive('img-src')).toContain("'self' data: blob:");
    expect(directive('font-src')).toContain("'self' data:");
    expect(directive('media-src')).toContain("'self' blob:");
    expect(csp).not.toMatch(/yektanet|tapsell|mediaad|triboon|adservice|doubleclick/i);
    expect(baseLayout).not.toMatch(/yektanet|tapsell|mediaad/i);
    expect(blogLayout).not.toMatch(/yektanet|tapsell|mediaad|ynpos-|pos-article-/i);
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
    expect(passwordChecker).not.toMatch(/<script\s+is:inline(?:\s|>)/i);
    expect(passwordChecker).toMatch(/<script>/);
  });
  it('allows only exact hashes for trusted first-party inline tool scripts', () => {
    const hashes = inlineScriptTools.flatMap(source =>
      [...source.matchAll(/<script\s+is:inline[^>]*>([\s\S]*?)<\/script>/gi)]
        .map(([, body]) => createHash('sha256').update(body).digest('base64'))
    );
    expect(hashes).toHaveLength(5);
    for (const hash of hashes) {
      expect(directive('script-src')).toContain(`'sha256-${hash}'`);
    }
  });
  it('keeps the offline retry action compatible with the strict script CSP', () => {
    expect(offlinePage).not.toMatch(/\son[a-z]+\s*=/i);
    expect(offlinePage).toContain('<a href="/');
  });
});
