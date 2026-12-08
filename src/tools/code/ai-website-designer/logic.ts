export interface WebsiteFile {
  path: string;
  content: string;
}

export interface BlobDownloadEnvironment {
  createObjectURL(blob: Blob): string;
  revokeObjectURL(url: string): void;
  createAnchor(): { href: string; download: string; hidden: boolean; click(): void; remove(): void };
  appendAnchor(anchor: ReturnType<BlobDownloadEnvironment['createAnchor']>): void;
  schedule(callback: () => void, delayMs: number): unknown;
}

/** Trigger a browser download and clean up its temporary DOM node and object URL. */
export function triggerBlobDownload(
  blob: Blob,
  filename: string,
  environment: BlobDownloadEnvironment
): void {
  let url: string | undefined;
  let anchor: ReturnType<BlobDownloadEnvironment['createAnchor']> | undefined;
  let clicked = false;
  try {
    url = environment.createObjectURL(blob);
    anchor = environment.createAnchor();
    anchor.href = url;
    anchor.download = filename;
    anchor.hidden = true;
    environment.appendAnchor(anchor);
    anchor.click();
    clicked = true;
  } finally {
    anchor?.remove();
    if (url) {
      if (clicked) {
        try {
          environment.schedule(() => environment.revokeObjectURL(url!), 60_000);
        } catch {
          environment.revokeObjectURL(url);
        }
      } else {
        environment.revokeObjectURL(url);
      }
    }
  }
}

export interface WebsiteDesignerApiResponse {
  title?: string;
  summary?: string;
  files?: WebsiteFile[];
  error?: string;
}

export async function parseWebsiteDesignerResponse(
  response: Response,
  fallbackError: string
): Promise<WebsiteDesignerApiResponse> {
  const body = await response.text();
  let data: WebsiteDesignerApiResponse;
  try {
    const parsed: unknown = JSON.parse(body);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      throw new Error('Invalid API response.');
    }
    data = parsed as WebsiteDesignerApiResponse;
  } catch {
    throw new Error(fallbackError);
  }
  if (!response.ok) throw new Error(
    typeof data.error === 'string' && data.error.trim() ? data.error : fallbackError
  );
  return data;
}

const encoder = new TextEncoder();
const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let index = 0; index < 256; index++) {
    let value = index;
    for (let bit = 0; bit < 8; bit++) {
      value = (value & 1) ? (0xedb88320 ^ (value >>> 1)) : (value >>> 1);
    }
    table[index] = value >>> 0;
  }
  return table;
})();

function crc32(bytes: Uint8Array): number {
  let crc = 0xffffffff;
  for (const byte of bytes) {
    crc = (crc >>> 8) ^ CRC_TABLE[(crc ^ byte) & 0xff];
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function concatenate(chunks: Uint8Array[]): Uint8Array {
  const total = chunks.reduce((sum, chunk) => sum + chunk.length, 0);
  const output = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    output.set(chunk, offset);
    offset += chunk.length;
  }
  return output;
}

function dosDateTime(date: Date): { date: number; time: number } {
  const year = Math.max(1980, date.getFullYear());
  return {
    date: ((year - 1980) << 9) | ((date.getMonth() + 1) << 5) | date.getDate(),
    time: (date.getHours() << 11) | (date.getMinutes() << 5) | Math.floor(date.getSeconds() / 2)
  };
}

export function buildPreviewDocument(html: string, files: WebsiteFile[]): string {
  if (!html || html.length > 100_000) throw new Error('Invalid preview document.');
  const cssByName = new Map(
    files.filter(file => file.path.endsWith('.css')).map(file => [file.path, file.content])
  );

  let document = html.replace(/<link\b[^>]*>/gi, (tag) => {
    if (!/\brel\s*=\s*["']?stylesheet["']?/i.test(tag)) return tag;
    const href = tag.match(/\bhref\s*=\s*["']([^"']+)["']/i)?.[1];
    if (!href || /^(?:[a-z]+:|\/\/)/i.test(href)) return '';
    const name = href.replace(/^\.\/+/, '').split(/[?#]/, 1)[0];
    const css = cssByName.get(name);
    if (!css) return '';
    return '<style data-preview-styles>\n' +
      css.replace(/<\/style/gi, '<\\/style') +
      '\n</style>';
  });

  const policy = '<meta http-equiv="Content-Security-Policy" content="default-src ' +
    "'none'; img-src data: blob:; style-src 'unsafe-inline' data:; font-src data:; " +
    "script-src 'none'; connect-src 'none'; media-src data: blob:; object-src 'none'; " +
    "frame-src 'none'; form-action 'none'; base-uri 'none'\">";

  if (/<head\b[^>]*>/i.test(document)) {
    document = document.replace(/<head\b[^>]*>/i, match => match + policy);
  } else {
    document = '<!doctype html><html><head><meta charset="utf-8">' + policy +
      '<meta name="viewport" content="width=device-width, initial-scale=1"></head><body>' +
      document + '</body></html>';
  }
  return document;
}

/** Build a standards-compliant ZIP archive using STORE (no compression) and no dependencies. */
export function createZipArchive(files: WebsiteFile[], now = new Date()): Uint8Array {
  if (!Array.isArray(files) || files.length < 1 || files.length > 9) {
    throw new Error('The archive must contain between 1 and 9 files.');
  }

  const seen = new Set<string>();
  const localParts: Uint8Array[] = [];
  const centralParts: Uint8Array[] = [];
  const stamp = dosDateTime(now);
  let localOffset = 0;

  for (const file of files) {
    if (!file || typeof file.path !== 'string' || typeof file.content !== 'string') {
      throw new Error('The archive contains an invalid file entry.');
    }
    const normalizedPath = file.path.toLowerCase();
    const isWebsiteFile = /^[a-z0-9][a-z0-9-]{0,40}\.(?:html|css)$/.test(normalizedPath);
    const isSafetyReadme = normalizedPath === 'readme.txt';
    if ((!isWebsiteFile && !isSafetyReadme) || seen.has(normalizedPath)) {
      throw new Error('The archive contains an invalid file entry.');
    }
    seen.add(normalizedPath);

    const name = encoder.encode(file.path);
    const data = encoder.encode(file.content);
    if (data.length > 100_000) throw new Error('A file exceeds the export limit.');
    const checksum = crc32(data);

    const localHeader = new Uint8Array(30 + name.length);
    const localView = new DataView(localHeader.buffer);
    localView.setUint32(0, 0x04034b50, true);
    localView.setUint16(4, 20, true);
    localView.setUint16(6, 0x0800, true);
    localView.setUint16(8, 0, true);
    localView.setUint16(10, stamp.time, true);
    localView.setUint16(12, stamp.date, true);
    localView.setUint32(14, checksum, true);
    localView.setUint32(18, data.length, true);
    localView.setUint32(22, data.length, true);
    localView.setUint16(26, name.length, true);
    localView.setUint16(28, 0, true);
    localHeader.set(name, 30);

    const centralHeader = new Uint8Array(46 + name.length);
    const centralView = new DataView(centralHeader.buffer);
    centralView.setUint32(0, 0x02014b50, true);
    centralView.setUint16(4, 20, true);
    centralView.setUint16(6, 20, true);
    centralView.setUint16(8, 0x0800, true);
    centralView.setUint16(10, 0, true);
    centralView.setUint16(12, stamp.time, true);
    centralView.setUint16(14, stamp.date, true);
    centralView.setUint32(16, checksum, true);
    centralView.setUint32(20, data.length, true);
    centralView.setUint32(24, data.length, true);
    centralView.setUint16(28, name.length, true);
    centralView.setUint16(30, 0, true);
    centralView.setUint16(32, 0, true);
    centralView.setUint16(34, 0, true);
    centralView.setUint16(36, 0, true);
    centralView.setUint32(38, 0, true);
    centralView.setUint32(42, localOffset, true);
    centralHeader.set(name, 46);

    localParts.push(localHeader, data);
    centralParts.push(centralHeader);
    localOffset += localHeader.length + data.length;
  }

  const centralDirectory = concatenate(centralParts);
  const end = new Uint8Array(22);
  const endView = new DataView(end.buffer);
  endView.setUint32(0, 0x06054b50, true);
  endView.setUint16(4, 0, true);
  endView.setUint16(6, 0, true);
  endView.setUint16(8, files.length, true);
  endView.setUint16(10, files.length, true);
  endView.setUint32(12, centralDirectory.length, true);
  endView.setUint32(16, localOffset, true);
  endView.setUint16(20, 0, true);

  return concatenate([...localParts, centralDirectory, end]);
}


/** Validate the complete website export contract before producing a downloadable archive. */
export function createWebsiteExportArchive(
  files: WebsiteFile[],
  safetyNotice: string,
  now = new Date()
): Uint8Array {
  if (!Array.isArray(files) || files.length < 2 || files.length > 8) {
    throw new Error('The website export must contain between 2 and 8 source files.');
  }
  const paths = new Set<string>();
  for (const file of files) {
    if (!file || typeof file.path !== 'string' || typeof file.content !== 'string') {
      throw new Error('The website export contains an invalid source file.');
    }
    const path = file.path.toLowerCase();
    if (!/^[a-z0-9][a-z0-9-]{0,40}\.(?:html|css)$/.test(path) || paths.has(path)) {
      throw new Error('The website export contains an invalid or duplicate path.');
    }
    paths.add(path);
  }
  if (!paths.has('index.html') || !paths.has('styles.css')) {
    throw new Error('The website export is missing its entry page or stylesheet.');
  }
  if (typeof safetyNotice !== 'string' || !safetyNotice.trim()) {
    throw new Error('The website export safety notice is missing.');
  }
  return createZipArchive([...files, { path: 'README.txt', content: safetyNotice }], now);
}
