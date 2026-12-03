export type QueryEntry = { key: string; value: string };
export type ParsedUrl = {
  href: string; protocol: string; username: string; password: string;
  hostname: string; port: string; pathname: string; search: string; hash: string;
  origin: string; query: QueryEntry[];
};
export type ParseResult = { ok: true; value: ParsedUrl } | { ok: false; error: string };
export const MAX_URL_LENGTH = 8192;
export function parseUrl(input: string): ParseResult {
  const source = input.trim();
  if (!source) return { ok: false, error: 'URL is required.' };
  if (source.length > MAX_URL_LENGTH) return { ok: false, error: 'URL exceeds the 8,192-character limit.' };
  try {
    const url = new URL(source);
    if (!['http:', 'https:', 'ftp:'].includes(url.protocol)) {
      return { ok: false, error: 'Unsupported URL scheme.' };
    }
    return { ok: true, value: {
      href: url.href, protocol: url.protocol, username: url.username, password: url.password,
      hostname: url.hostname, port: url.port, pathname: url.pathname, search: url.search,
      hash: url.hash, origin: url.origin,
      query: Array.from(url.searchParams.entries(), ([key, value]) => ({ key, value }))
    }};
  } catch {
    return { ok: false, error: 'Enter a valid absolute URL, including its scheme (for example https://).' };
  }
}
export function buildUrl(parts: {
  protocol: string; username?: string; password?: string; hostname: string; port?: string;
  pathname?: string; hash?: string; query?: QueryEntry[];
}): string {
  const protocol = parts.protocol.endsWith(':') ? parts.protocol : parts.protocol + ':';
  if (!['http:', 'https:', 'ftp:'].includes(protocol.toLowerCase())) throw new Error('Unsupported URL scheme.');
  if (!parts.hostname || parts.hostname.length > 253 || /[\\s\\/?#@]/.test(parts.hostname)) throw new Error('Invalid hostname.');
  if (parts.port && (!/^\\d{1,5}$/.test(parts.port) || Number(parts.port) < 1 || Number(parts.port) > 65535)) throw new Error('Invalid port.');
  if ((parts.query?.length ?? 0) > 500) throw new Error('Too many query parameters.');
  const url = new URL(protocol + '//' + parts.hostname);
  if (parts.username || parts.password) {
    url.username = parts.username ?? '';
    url.password = parts.password ?? '';
  }
  if (parts.port) url.port = parts.port;
  url.pathname = parts.pathname?.startsWith('/') ? parts.pathname : '/' + (parts.pathname ?? '');
  url.hash = parts.hash ? (parts.hash.startsWith('#') ? parts.hash : '#' + parts.hash) : '';
  url.search = '';
  for (const item of parts.query ?? []) url.searchParams.append(item.key, item.value);
  if (url.href.length > MAX_URL_LENGTH) throw new Error('Rebuilt URL exceeds the 8,192-character limit.');
  return url.href;
}
