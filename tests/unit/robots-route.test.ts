import { describe, expect, it } from 'vitest';
import { GET } from '../../src/pages/robots.txt';

describe('robots.txt route', () => {
  it('blocks Cloudflare-managed endpoints while keeping the sitemap discoverable', async () => {
    const response = GET({ site: new URL('https://abzar-tools.ir/') } as never);
    const body = await response.text();

    expect(response.headers.get('Content-Type')).toContain('text/plain');
    expect(body).toContain('Allow: /');
    expect(body).toContain('Disallow: /cdn-cgi/');
    expect(body).toContain('Disallow: /404/');
    expect(body).toContain('Sitemap: https://abzar-tools.ir/sitemap-index.xml');
  });
});
