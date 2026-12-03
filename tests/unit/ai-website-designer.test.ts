import { describe, expect, it } from 'vitest';
import { buildPreviewDocument, createZipArchive } from '../../src/tools/code/ai-website-designer/logic';

const files = [
  {
    path: 'index.html',
    content: '<!doctype html><html lang="fa" dir="rtl"><head><link rel="stylesheet" href="styles.css"></head><body><h1>سلام</h1></body></html>'
  },
  { path: 'styles.css', content: 'body { color: #222; }' },
  { path: 'about.html', content: '<!doctype html><html lang="fa" dir="rtl"><body><h1>درباره</h1></body></html>' }
];

describe('AI website designer export helpers', () => {
  it('inlines local CSS and applies a restrictive preview Content Security Policy', () => {
    const preview = buildPreviewDocument(files[0].content, files);

    expect(preview).toContain('<style data-preview-styles>');
    expect(preview).toContain('body { color: #222; }');
    expect(preview).toContain("default-src 'none'");
    expect(preview).toContain("script-src 'none'");
    expect(preview).toContain("connect-src 'none'");
    expect(preview).not.toContain('href="styles.css"');
  });

  it('adds a secure preview policy when the model returns an HTML fragment', () => {
    const preview = buildPreviewDocument('<main>Preview</main>', files);
    expect(preview).toContain('<html>');
    expect(preview).toContain('Preview');
    expect(preview).toContain('Content-Security-Policy');
  });

  it('creates a ZIP archive with the expected ZIP signatures and filenames', () => {
    const archive = createZipArchive(files, new Date('2026-12-03T12:00:00Z'));
    const view = new DataView(archive.buffer, archive.byteOffset, archive.byteLength);
    expect(view.getUint32(0, true)).toBe(0x04034b50);
    expect(view.getUint32(archive.length - 22, true)).toBe(0x06054b50);
    const decoded = new TextDecoder().decode(archive);
    expect(decoded).toContain('index.html');
    expect(decoded).toContain('styles.css');
    expect(decoded).toContain('about.html');
  });

  it('rejects unsafe archive paths and duplicate entries', () => {
    expect(() => createZipArchive([{ path: '../index.html', content: '<html></html>' }])).toThrow();
    expect(() => createZipArchive([
      { path: 'index.html', content: '<html></html>' },
      { path: 'index.html', content: '<html></html>' }
    ])).toThrow();
  });

  it('rejects empty or excessively large archives', () => {
    expect(() => createZipArchive([])).toThrow();
    expect(() => createZipArchive([{ path: 'index.html', content: 'x'.repeat(100_001) }])).toThrow();
  });
});
