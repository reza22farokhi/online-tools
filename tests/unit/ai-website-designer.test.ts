import { describe, expect, it } from 'vitest';
import { buildPreviewDocument, createZipArchive, createWebsiteExportArchive, parseWebsiteDesignerResponse, triggerBlobDownload } from '../../src/tools/code/ai-website-designer/logic';

const files = [
  {
    path: 'index.html',
    content: '<!doctype html><html lang="fa" dir="rtl"><head><link rel="stylesheet" href="styles.css"></head><body><h1>سلام</h1></body></html>'
  },
  { path: 'styles.css', content: 'body { color: #222; }' },
  { path: 'about.html', content: '<!doctype html><html lang="fa" dir="rtl"><body><h1>درباره</h1></body></html>' }
];

describe('browser download lifecycle', () => {
  function setup(options: { clickFails?: boolean; appendFails?: boolean; scheduleFails?: boolean } = {}) {
    const events: string[] = [];
    const anchor = {
      href: '', download: '', hidden: false,
      click() { events.push('click'); if (options.clickFails) throw new Error('click failed'); },
      remove() { events.push('remove'); }
    };
    const environment = {
      createObjectURL(blob: Blob) { expect(blob.size).toBeGreaterThan(0); events.push('create-url'); return 'blob:test'; },
      revokeObjectURL(url: string) { events.push('revoke:' + url); },
      createAnchor() { events.push('create-anchor'); return anchor; },
      appendAnchor() { events.push('append'); if (options.appendFails) throw new Error('append failed'); },
      schedule(callback: () => void, delay: number) {
        events.push('schedule:' + delay);
        if (options.scheduleFails) throw new Error('timer failed');
        callback();
      }
    };
    return { events, anchor, environment };
  }

  it('clicks a hidden anchor, removes it, and defers URL revocation', () => {
    const { events, anchor, environment } = setup();
    triggerBlobDownload(new Blob(['site']), 'site.zip', environment);
    expect(anchor.download).toBe('site.zip');
    expect(anchor.hidden).toBe(true);
    expect(events).toEqual(['create-url', 'create-anchor', 'append', 'click', 'remove', 'schedule:60000', 'revoke:blob:test']);
  });

  it('removes the anchor and immediately revokes the URL when clicking fails', () => {
    const { events, environment } = setup({ clickFails: true });
    expect(() => triggerBlobDownload(new Blob(['site']), 'site.zip', environment)).toThrow('click failed');
    expect(events).toContain('remove');
    expect(events).toContain('revoke:blob:test');
    expect(events).not.toContain('schedule:60000');
  });

  it('revokes the URL when anchor insertion fails', () => {
    const { events, environment } = setup({ appendFails: true });
    expect(() => triggerBlobDownload(new Blob(['site']), 'site.zip', environment)).toThrow('append failed');
    expect(events).toContain('remove');
    expect(events).toContain('revoke:blob:test');
  });

  it('falls back to immediate revocation if scheduling cleanup fails', () => {
    const { events, environment } = setup({ scheduleFails: true });
    triggerBlobDownload(new Blob(['site']), 'site.zip', environment);
    expect(events.filter(event => event === 'revoke:blob:test')).toHaveLength(1);
  });
});

describe('complete website export contract', () => {
  it('packages all source files and the safety notice into one consistent ZIP', () => {
    const notice = 'Review generated files before publishing.';
    const archive = createWebsiteExportArchive(files, notice, new Date('2026-12-03T12:00:00Z'));
    const view = new DataView(archive.buffer, archive.byteOffset, archive.byteLength);
    const end = archive.length - 22;
    expect(view.getUint32(end, true)).toBe(0x06054b50);
    expect(view.getUint16(end + 10, true)).toBe(4);
    const centralOffset = view.getUint32(end + 16, true);
    const names: string[] = [];
    let cursor = centralOffset;
    for (let i = 0; i < 4; i++) {
      const nameLength = view.getUint16(cursor + 28, true);
      const extraLength = view.getUint16(cursor + 30, true);
      const commentLength = view.getUint16(cursor + 32, true);
      names.push(new TextDecoder().decode(archive.subarray(cursor + 46, cursor + 46 + nameLength)));
      cursor += 46 + nameLength + extraLength + commentLength;
    }
    expect(names).toEqual(['index.html', 'styles.css', 'about.html', 'README.txt']);
    const bytes = new TextDecoder().decode(archive);
    expect(bytes).toContain('سلام');
    expect(bytes).toContain('body { color: #222; }');
    expect(bytes).toContain(notice);
  });

  it('rejects missing entry page, missing stylesheet, and duplicate source paths', () => {
    expect(() => createWebsiteExportArchive([{ path: 'styles.css', content: 'body{}' }], 'Review')).toThrow();
    expect(() => createWebsiteExportArchive([{ path: 'index.html', content: '<html></html>' }], 'Review')).toThrow();
    expect(() => createWebsiteExportArchive([
      { path: 'index.html', content: '<html></html>' },
      { path: 'styles.css', content: 'body{}' },
      { path: 'INDEX.HTML', content: '<html></html>' }
    ], 'Review')).toThrow();
  });
});

describe('AI website designer preview DOM contract', () => {
  it('renders a parseable document with a restrictive CSP and inlined local stylesheet', () => {
    const preview = buildPreviewDocument(files[0].content, files);
    const parsed = new DOMParser().parseFromString(preview, 'text/html');
    const policy = parsed.querySelector<HTMLMetaElement>('meta[http-equiv="Content-Security-Policy"]');
    const style = parsed.querySelector<HTMLStyleElement>('style[data-preview-styles]');

    expect(parsed.documentElement.getAttribute('dir')).toBe('rtl');
    expect(parsed.querySelector('h1')?.textContent).toBe('سلام');
    expect(policy?.content).toContain("default-src 'none'");
    expect(policy?.content).toContain("script-src 'none'");
    expect(policy?.content).toContain("connect-src 'none'");
    expect(policy?.content).toContain("form-action 'none'");
    expect(style?.textContent).toContain('body { color: #222; }');
    expect(parsed.querySelector('link[rel="stylesheet"]')).toBeNull();
  });

  it('wraps HTML fragments in a valid document and retains the isolated preview policy', () => {
    const preview = buildPreviewDocument('<main><h1>Preview</h1></main>', files);
    const parsed = new DOMParser().parseFromString(preview, 'text/html');

    expect(parsed.querySelector('main h1')?.textContent).toBe('Preview');
    expect(parsed.querySelector('meta[http-equiv="Content-Security-Policy"]')?.getAttribute('content'))
      .toContain("connect-src 'none'");
  });
});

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

  it('keeps local headers and the central directory consistent with UTF-8 filenames', () => {
    const archive = createZipArchive([
      { path: 'index.html', content: '<html>سلام 🌍</html>' },
      { path: 'about.html', content: '<h1>درباره</h1>' }
    ], new Date('2026-12-03T12:00:00Z'));
    const view = new DataView(archive.buffer, archive.byteOffset, archive.byteLength);
    const decode = new TextDecoder();
    const endOffset = archive.length - 22;
    expect(view.getUint32(endOffset, true)).toBe(0x06054b50);
    const count = view.getUint16(endOffset + 10, true);
    const centralSize = view.getUint32(endOffset + 12, true);
    const centralOffset = view.getUint32(endOffset + 16, true);
    expect(count).toBe(2);
    expect(centralOffset + centralSize).toBe(endOffset);

    let cursor = centralOffset;
    for (let index = 0; index < count; index++) {
      expect(view.getUint32(cursor, true)).toBe(0x02014b50);
      expect(view.getUint16(cursor + 8, true) & 0x0800).toBe(0x0800);
      const crc = view.getUint32(cursor + 16, true);
      const compressedSize = view.getUint32(cursor + 20, true);
      const uncompressedSize = view.getUint32(cursor + 24, true);
      const nameLength = view.getUint16(cursor + 28, true);
      const extraLength = view.getUint16(cursor + 30, true);
      const commentLength = view.getUint16(cursor + 32, true);
      const localOffset = view.getUint32(cursor + 42, true);
      const name = decode.decode(archive.subarray(cursor + 46, cursor + 46 + nameLength));
      expect(view.getUint32(localOffset, true)).toBe(0x04034b50);
      expect(view.getUint16(localOffset + 6, true) & 0x0800).toBe(0x0800);
      expect(view.getUint32(localOffset + 14, true)).toBe(crc);
      expect(view.getUint32(localOffset + 18, true)).toBe(compressedSize);
      expect(view.getUint32(localOffset + 22, true)).toBe(uncompressedSize);
      const localNameLength = view.getUint16(localOffset + 26, true);
      expect(decode.decode(archive.subarray(localOffset + 30, localOffset + 30 + localNameLength))).toBe(name);
      cursor += 46 + nameLength + extraLength + commentLength;
    }
    expect(cursor).toBe(endOffset);
  });

  it('includes a readable safety notice in the ZIP export', () => {
    const archive = createZipArchive([...files, { path: 'README.txt', content: 'Review before publishing.' }]);
    expect(new TextDecoder().decode(archive)).toContain('README.txt');
    expect(new TextDecoder().decode(archive)).toContain('Review before publishing.');
  });

  it('rejects unsafe archive paths and duplicate entries, including case-only collisions', () => {
    expect(() => createZipArchive([{ path: '../index.html', content: '<html></html>' }])).toThrow();
    expect(() => createZipArchive([
      { path: 'index.html', content: '<html></html>' },
      { path: 'index.html', content: '<html></html>' }
    ])).toThrow();
    expect(() => createZipArchive([
      { path: 'index.html', content: '<html></html>' },
      { path: 'INDEX.HTML', content: '<html></html>' }
    ])).toThrow();
    expect(() => createZipArchive([{ path: 'notes.txt', content: 'Not an allowed export file.' }])).toThrow();
    expect(() => createZipArchive([
      { path: 'README.txt', content: 'Safety notice.' },
      { path: 'readme.TXT', content: 'Duplicate safety notice.' }
    ])).toThrow();
  });

  it('rejects empty or excessively large archives', () => {
    expect(() => createZipArchive([])).toThrow();
    expect(() => createZipArchive([{ path: 'index.html', content: 'x'.repeat(100_001) }])).toThrow();
  });
});


describe('AI website designer API response handling', () => {
  it('parses a successful JSON response', async () => {
    const response = new Response(JSON.stringify({ title: 'نمونه', files }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' }
    });
    await expect(parseWebsiteDesignerResponse(response, 'fallback')).resolves.toMatchObject({
      title: 'نمونه',
      files
    });
  });

  it('uses the server error when a non-success JSON response is returned', async () => {
    const response = new Response(JSON.stringify({ error: 'سهمیه سرویس تمام شده است.' }), {
      status: 503,
      headers: { 'Content-Type': 'application/json' }
    });
    await expect(parseWebsiteDesignerResponse(response, 'fallback'))
      .rejects.toThrow('سهمیه سرویس تمام شده است.');
  });

  it('handles Cloudflare HTML and plain-text error responses without a JSON parse exception', async () => {
    for (const body of ['<!DOCTYPE html><html><body>Bad gateway</body></html>', 'error code: 502']) {
      const response = new Response(body, {
        status: 502,
        headers: { 'Content-Type': 'text/html' }
      });
      await expect(parseWebsiteDesignerResponse(response, 'خطای ارتباط با سرور'))
        .rejects.toThrow('خطای ارتباط با سرور');
    }
  });

  it('rejects malformed JSON even when the response status is successful', async () => {
    const response = new Response('{not-json', {
      status: 200,
      headers: { 'Content-Type': 'application/json' }
    });
    await expect(parseWebsiteDesignerResponse(response, 'پاسخ نامعتبر'))
      .rejects.toThrow('پاسخ نامعتبر');
  });
});
