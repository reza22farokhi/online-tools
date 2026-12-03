import { describe, it, expect } from 'vitest';
import { parseUrl, buildUrl, MAX_URL_LENGTH } from '../../src/tools/code/url-parser/logic';

describe('URL parser', () => {
  it('extracts URL components and duplicate query parameters', () => {
    const result = parseUrl('https://example.com:8443/a?tag=one&tag=two#part');
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.value.protocol).toBe('https:');
    expect(result.value.port).toBe('8443');
    expect(result.value.query).toEqual([{key:'tag',value:'one'},{key:'tag',value:'two'}]);
    expect(result.value.hash).toBe('#part');
  });
  it('rejects relative and malformed URLs', () => {
    expect(parseUrl('/relative/path').ok).toBe(false);
    expect(parseUrl('not a URL').ok).toBe(false);
    expect(parseUrl('').ok).toBe(false);
  });
  it('rejects unsupported schemes', () => {
    expect(parseUrl('javascript:alert(1)').ok).toBe(false);
    expect(parseUrl('data:text/plain,hello').ok).toBe(false);
  });
  it('enforces the URL length limit', () => {
    expect(parseUrl('https://example.com/' + 'a'.repeat(MAX_URL_LENGTH)).ok).toBe(false);
  });
  it('accepts internationalized paths and query values', () => {
    const result = parseUrl('https://example.com/سلام?جستجو=تهران');
    expect(result.ok).toBe(true);
    if (result.ok) expect(result.value.query[0]).toEqual({key:'جستجو',value:'تهران'});
  });
  it('rebuilds duplicate and empty query values safely', () => {
    const url = buildUrl({protocol:'https:',hostname:'example.com',pathname:'/search',query:[
      {key:'q',value:'hello world'},{key:'q',value:''}
    ]});
    expect(url).toBe('https://example.com/search?q=hello+world&q=');
  });
  it('rejects invalid hostname during rebuild', () => {
    expect(() => buildUrl({protocol:'https:',hostname:'',pathname:'/'})).toThrow();
  });
});
