import { readdirSync, readFileSync } from 'node:fs';
import { join, extname } from 'node:path';
import { describe, expect, it } from 'vitest';
const roots = ['src', 'public'];
const textExtensions = new Set(['.astro', '.css', '.html', '.js', '.json', '.md', '.svg', '.ts', '.txt', '.xml']);
const adMarkers = /yektanet|tapsell|mediaad|triboon|doubleclick|googlesyndication|adservice|counterapi\.dev|live-count|VisitorCounter/i;
function collectTextFiles(directory: string): string[] {
  return readdirSync(directory, { withFileTypes: true }).flatMap(entry => {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) return collectTextFiles(path);
    return textExtensions.has(extname(entry.name).toLowerCase()) ? [path] : [];
  });
}
describe('third-party integrations', () => {
  it('ships no advertising network, tracking integration, or visitor counter', () => {
    const matches = roots.flatMap(root => collectTextFiles(root)).flatMap(path => adMarkers.test(readFileSync(path, 'utf8')) ? [path] : []);
    expect(matches).toEqual([]);
  });
  it('keeps CSP free of advertising and tracking origins', () => {
    const headers = readFileSync('public/_headers', 'utf8');
    const policy = headers.match(/Content-Security-Policy:\s*([^\r\n]+)/)?.[1] ?? '';
    expect(policy).not.toMatch(adMarkers);
    expect(policy).not.toContain('*');
    expect(policy).toContain("frame-ancestors 'none'");
    expect(policy).toContain("object-src 'none'");
  });
});
