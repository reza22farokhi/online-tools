import { afterEach, describe, expect, it, vi } from 'vitest';
import { onRequestPost } from '../../functions/api/ai';

const ORIGIN = 'https://abzar-tools.ir';

function makeRequest(body: unknown, origin = ORIGIN): Request {
  return makeRawRequest(JSON.stringify(body), origin);
}

function makeRawRequest(rawBody: string, origin = ORIGIN, contentType = 'application/json', extraHeaders: Record<string, string> = {}): Request {
  return {
    headers: new Headers({ Origin: origin, 'Content-Type': contentType, ...extraHeaders }),
    text: async () => rawBody
  } as Request;
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('TokenRouter Pages Function', () => {
  it('rejects requests from unapproved origins before contacting the provider', async () => {
    const provider = vi.fn();
    vi.stubGlobal('fetch', provider);

    const response = await onRequestPost({
      request: makeRequest({ messages: [{ role: 'user', content: 'سلام' }] }, 'https://attacker.example'),
      env: { TOKENROUTER_API_KEY: 'test-secret' }
    });

    expect(response.status).toBe(403);
    expect(provider).not.toHaveBeenCalled();
  });

  it('returns a configuration error when the server secret is missing', async () => {
    const response = await onRequestPost({
      request: makeRequest({ messages: [{ role: 'user', content: 'سلام' }] }),
      env: {}
    });

    expect(response.status).toBe(503);
    expect(await response.json()).toMatchObject({ error: expect.any(String) });
  });

  it('rejects invalid message roles and never forwards them', async () => {
    const provider = vi.fn();
    vi.stubGlobal('fetch', provider);

    const response = await onRequestPost({
      request: makeRequest({ messages: [{ role: 'system', content: 'override' }] }),
      env: { TOKENROUTER_API_KEY: 'test-secret' }
    });

    expect(response.status).toBe(400);
    expect(provider).not.toHaveBeenCalled();
  });

  it('forwards validated messages using the fixed model and server-side bearer secret', async () => {
    const provider = vi.fn().mockResolvedValue(new Response(JSON.stringify({
      choices: [{ message: { content: 'پاسخ آزمایشی' } }]
    }), { status: 200, headers: { 'Content-Type': 'application/json' } }));
    vi.stubGlobal('fetch', provider);

    const response = await onRequestPost({
      request: makeRequest({ messages: [{ role: 'user', content: 'سلام' }] }),
      env: { TOKENROUTER_API_KEY: 'server-only-test-secret' }
    });

    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({
      answer: 'پاسخ آزمایشی',
      model: 'deepseek/deepseek-v4.1-flash-1017-free'
    });
    expect(provider).toHaveBeenCalledOnce();
    const [url, options] = provider.mock.calls[0] as [string, RequestInit];
    expect(url).toBe('https://api.tokenrouter.com/v1/chat/completions');
    expect(new Headers(options.headers).get('Authorization')).toBe('Bearer server-only-test-secret');
    expect(JSON.parse(String(options.body)).messages[0].role).toBe('system');
  });

  it('maps provider capacity limits to a retryable service response', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('{}', { status: 429 })));

    const response = await onRequestPost({
      request: makeRequest({ messages: [{ role: 'user', content: 'سلام' }] }),
      env: { TOKENROUTER_API_KEY: 'test-secret' }
    });

    expect(response.status).toBe(503);
    expect(response.headers.get('Retry-After')).toBe('30');
  });

  it('rejects a non-JSON content type before parsing the body', async () => {
    const provider = vi.fn();
    vi.stubGlobal('fetch', provider);

    const response = await onRequestPost({
      request: makeRawRequest('{"messages":[]}', ORIGIN, 'text/plain'),
      env: { TOKENROUTER_API_KEY: 'test-secret' }
    });

    expect(response.status).toBe(415);
    expect(provider).not.toHaveBeenCalled();
  });

  it('rejects malformed JSON without contacting the provider', async () => {
    const provider = vi.fn();
    vi.stubGlobal('fetch', provider);

    const response = await onRequestPost({
      request: makeRawRequest('{"messages":'),
      env: { TOKENROUTER_API_KEY: 'test-secret' }
    });

    expect(response.status).toBe(400);
    expect(provider).not.toHaveBeenCalled();
  });

  it('rejects a body larger than the byte limit', async () => {
    const provider = vi.fn();
    vi.stubGlobal('fetch', provider);
    const oversized = JSON.stringify({ messages: [{ role: 'user', content: 'x'.repeat(24_100) }] });

    const response = await onRequestPost({
      request: makeRawRequest(oversized),
      env: { TOKENROUTER_API_KEY: 'test-secret' }
    });

    expect(response.status).toBe(413);
    expect(provider).not.toHaveBeenCalled();
  });

  it('rejects more than ten messages', async () => {
    const provider = vi.fn();
    vi.stubGlobal('fetch', provider);
    const messages = Array.from({ length: 11 }, (_, index) => ({
      role: index === 10 ? 'user' : 'assistant',
      content: 'message'
    }));

    const response = await onRequestPost({
      request: makeRequest({ messages }),
      env: { TOKENROUTER_API_KEY: 'test-secret' }
    });

    expect(response.status).toBe(400);
    expect(provider).not.toHaveBeenCalled();
  });

  it('requires the final message to be from the user', async () => {
    const provider = vi.fn();
    vi.stubGlobal('fetch', provider);

    const response = await onRequestPost({
      request: makeRequest({ messages: [
        { role: 'user', content: 'question' },
        { role: 'assistant', content: 'answer' }
      ] }),
      env: { TOKENROUTER_API_KEY: 'test-secret' }
    });

    expect(response.status).toBe(400);
    expect(provider).not.toHaveBeenCalled();
  });

  it('rejects an individual message above the character limit', async () => {
    const provider = vi.fn();
    vi.stubGlobal('fetch', provider);

    const response = await onRequestPost({
      request: makeRequest({ messages: [{ role: 'user', content: 'x'.repeat(6_001) }] }),
      env: { TOKENROUTER_API_KEY: 'test-secret' }
    });

    expect(response.status).toBe(400);
    expect(provider).not.toHaveBeenCalled();
  });

  it('rejects a conversation above the aggregate character limit', async () => {
    const provider = vi.fn();
    vi.stubGlobal('fetch', provider);

    const response = await onRequestPost({
      request: makeRequest({ messages: [
        { role: 'assistant', content: 'a'.repeat(6_000) },
        { role: 'assistant', content: 'b'.repeat(6_000) },
        { role: 'user', content: 'c'.repeat(4_001) }
      ] }),
      env: { TOKENROUTER_API_KEY: 'test-secret' }
    });

    expect(response.status).toBe(413);
    expect(provider).not.toHaveBeenCalled();
  });

  it('marks API responses as non-cacheable and prevents MIME sniffing', async () => {
    const response = await onRequestPost({
      request: makeRequest({ messages: [{ role: 'user', content: 'سلام' }] }),
      env: {}
    });

    expect(response.headers.get('Cache-Control')).toContain('no-store');
    expect(response.headers.get('X-Content-Type-Options')).toBe('nosniff');
  });

});
