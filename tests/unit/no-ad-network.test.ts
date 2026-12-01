import { readdirSync, readFileSync } from 'node:fs';
import { join, extname } from 'node:path';
import { describe, expect, it } from 'vitest';

const roots = ['src', 'public'];
const textExtensions = new Set(['.astro', '.css', '.html', '.js', '.json', '.md', '.svg', '.ts', '.txt', '.xml']);
const retiredThirdPartyMarkers = /mediaad|tapsell|counterapi\\.dev|live-count|VisitorCounter/i;

function collectTextFiles(directory: string): string[] {
  return readdirSync(directory, { withFileTypes: true }).flatMap(entry => {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) return collectTextFiles(path);
    return textExtensions.has(extname(entry.name).toLowerCase()) ? [path] : [];
  });
}

describe('third-party integrations', () => {
  it('leaves no retired advertising provider or visitor-counter code in shipped source and assets', () => {
    const matches = roots.flatMap(root => collectTextFiles(root)).flatMap(path => {
      const content = readFileSync(path, 'utf8');
      return retiredThirdPartyMarkers.test(content) ? [path] : [];
    });
    expect(matches).toEqual([]);
  });

  it('allows Yektanet bootstrap and provider runtime while excluding other ad networks', () => {
    const headers = readFileSync('public/_headers', 'utf8');
    const policy = headers.match(/Content-Security-Policy:\s*([^\r\n]+)/)?.[1] ?? '';
    const directive = (name: string) => policy.match(new RegExp('(?:^|;)\\s*' + name + '\\s+([^;]+)'))?.[1]?.trim() ?? '';

    expect(directive('script-src')).toContain('https://cdn.yektanet.ir');
    expect(directive('script-src')).not.toContain('*');
    expect(directive('connect-src')).toContain("'self' https://staticimgly.com https://cdn.jsdelivr.net");
    expect(directive('connect-src')).toContain('https://jamssp.yektanet.com');
    expect(directive('connect-src')).toContain('https://event.yektanet.com');
    expect(directive('connect-src')).not.toMatch(/tapsell|mediaad|triboon|counterapi|\*/i);
    expect(directive('img-src')).toContain("'self' data: blob:");
    expect(directive('font-src')).toContain("'self' data:");
    expect(directive('frame-src')).toContain('blob:');
    expect(directive('frame-src')).toContain('https://cdn.yektanet.com');
    expect(policy).not.toMatch(/tapsell|mediaad|triboon/i);
    expect(policy).not.toContain('*');
  });

  it('denies framing, cross-origin document isolation escapes, and unsafe script sources', () => {
    const headers = readFileSync('public/_headers', 'utf8');
    const policy = headers.match(/Content-Security-Policy:\s*([^\r\n]+)/)?.[1] ?? '';
    const scriptSources = policy.match(/(?:^|;)\s*script-src\s+([^;]+)/)?.[1] ?? '';
    const scriptTokens = scriptSources.split(/\s+/);
    expect(policy).toContain("frame-ancestors 'none'");
    expect(policy).toContain('upgrade-insecure-requests');
    expect(scriptTokens).not.toContain("'unsafe-inline'");
    expect(scriptTokens).not.toContain("'unsafe-eval'");
    expect(scriptTokens).not.toContain('*');
    expect(headers).toContain('Cross-Origin-Opener-Policy: same-origin');
    expect(headers).toContain('Cross-Origin-Resource-Policy: same-origin');
    expect(headers).toContain('Origin-Agent-Cluster: ?1');
  });
});
