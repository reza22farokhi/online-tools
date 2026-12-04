import { afterEach, describe, expect, it, vi } from 'vitest';
import { onRequestPost } from '../../functions/api/website-designer';

const ORIGIN = 'https://abzar-tools.ir';
const validPayload = {
  siteName: 'استودیو نمونه',
  description: 'یک وب‌سایت برای معرفی خدمات طراحی و نمونه‌کارها.',
  audience: 'مشتریان کسب‌وکارهای کوچک',
  siteType: 'business',
  language: 'fa',
  style: 'modern',
  primaryColor: '#4f46e5',
  accentColor: '#0f766e',
  pages: ['index', 'about'],
  notes: ''
};
const generated = {
  title: 'استودیو نمونه',
  summary: 'وب‌سایت فارسی چندصفحه‌ای',
  files: [
    { path: 'index.html', content: '<!doctype html><html lang="fa" dir="rtl"><head><link rel="stylesheet" href="styles.css"></head><body><h1>سلام</h1></body></html>' },
    { path: 'styles.css', content: 'body { color: #222; }' },
    { path: 'about.html', content: '<!doctype html><html lang="fa" dir="rtl"><body><h1>درباره</h1></body></html>' }
  ]
};

function makeRequest(
  body: unknown,
  origin = ORIGIN,
  contentType = 'application/json',
  headers: Record<string, string> = {},
  requestUrl = origin + '/api/website-designer'
): Request {
  return {
    url: requestUrl,
    headers: new Headers({ Origin: origin, 'Content-Type': contentType, ...headers }),
    text: async () => JSON.stringify(body)
  } as Request;
}

function mockProvider(payload: unknown) {
  return vi.fn().mockResolvedValue(new Response(JSON.stringify({
    choices: [{ message: { content: JSON.stringify(payload) } }]
  }), { status: 200, headers: { 'Content-Type': 'application/json' } }));
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('AI website designer Pages Function', () => {
  it('rejects unapproved origins before contacting the provider', async () => {
    const provider = vi.fn();
    vi.stubGlobal('fetch', provider);
    const response = await onRequestPost({
      request: makeRequest(validPayload, 'https://attacker.example'),
      env: { TOKENROUTER_API_KEY: 'test-secret' }
    });
    expect(response.status).toBe(403);
    expect(provider).not.toHaveBeenCalled();
  });

  it('rejects unsupported content types', async () => {
    const provider = vi.fn();
    vi.stubGlobal('fetch', provider);
    const response = await onRequestPost({
      request: makeRequest(validPayload, ORIGIN, 'text/plain'),
      env: { TOKENROUTER_API_KEY: 'test-secret' }
    });
    expect(response.status).toBe(415);
    expect(provider).not.toHaveBeenCalled();
  });

  it('allows same-origin Cloudflare Pages preview requests so preview builds remain testable', async () => {
    const previewOrigin = 'https://feature-ai-website-designer.online-tools-c2h.pages.dev';
    vi.stubGlobal('fetch', mockProvider(generated));
    const response = await onRequestPost({
      request: makeRequest(validPayload, previewOrigin),
      env: { TOKENROUTER_API_KEY: 'test-secret' }
    });
    expect(response.status).toBe(200);
  });

  it('rejects an Origin that does not match the request URL', async () => {
    const provider = vi.fn();
    vi.stubGlobal('fetch', provider);
    const request = makeRequest(
      validPayload,
      ORIGIN,
      'application/json',
      {},
      'https://attacker.example/api/website-designer'
    );
    const response = await onRequestPost({
      request,
      env: { TOKENROUTER_API_KEY: 'test-secret' }
    });
    expect(response.status).toBe(403);
    expect(provider).not.toHaveBeenCalled();
  });

  it('requires the server-side provider secret', async () => {
    const response = await onRequestPost({
      request: makeRequest(validPayload),
      env: {}
    });
    expect(response.status).toBe(503);
  });

  it('validates brief fields before calling the AI provider', async () => {
    const provider = vi.fn();
    vi.stubGlobal('fetch', provider);
    const invalid = { ...validPayload, primaryColor: 'red' };
    const response = await onRequestPost({
      request: makeRequest(invalid),
      env: { TOKENROUTER_API_KEY: 'test-secret' }
    });
    expect(response.status).toBe(400);
    expect(provider).not.toHaveBeenCalled();
  });

  it('generates a validated multi-page static website with a server-only API key', async () => {
    const provider = mockProvider(generated);
    vi.stubGlobal('fetch', provider);
    const response = await onRequestPost({
      request: makeRequest(validPayload),
      env: { TOKENROUTER_API_KEY: 'server-only-secret' }
    });
    const data = await response.json() as { title: string; files: Array<{ path: string }>; model: string };
    expect(response.status).toBe(200);
    expect(data.title).toBe('استودیو نمونه');
    expect(data.files.map(file => file.path)).toEqual(['index.html', 'styles.css', 'about.html']);
    expect(data.model).toBe('deepseek/deepseek-v4.1-flash-1017-free');
    const [url, options] = provider.mock.calls[0] as [string, RequestInit];
    expect(url).toBe('https://api.tokenrouter.com/v1/chat/completions');
    expect(new Headers(options.headers).get('Authorization')).toBe('Bearer server-only-secret');
    const sent = JSON.parse(String(options.body));
    expect(sent.messages[0].role).toBe('system');
    expect(sent.messages[0].content).toContain('Never include script');
    expect(sent.messages[1].content).toContain('استودیو نمونه');
    expect(sent.max_tokens).toBe(2200);
    expect(sent.temperature).toBe(0.45);
  });

  it('uses a smaller output budget for a single-page first draft', async () => {
    const provider = mockProvider({ ...generated, files: generated.files.slice(0, 2) });
    vi.stubGlobal('fetch', provider);
    const response = await onRequestPost({
      request: makeRequest({ ...validPayload, pages: ['index'] }),
      env: { TOKENROUTER_API_KEY: 'test-secret' }
    });
    expect(response.status).toBe(200);
    const [, options] = provider.mock.calls[0] as [string, RequestInit];
    expect(JSON.parse(String(options.body)).max_tokens).toBe(1800);
  });

  it('rejects output that omits one of the requested pages', async () => {
    vi.stubGlobal('fetch', mockProvider(generated));
    const response = await onRequestPost({
      request: makeRequest({ ...validPayload, pages: ['index', 'about', 'services'] }),
      env: { TOKENROUTER_API_KEY: 'test-secret' }
    });
    expect(response.status).toBe(502);
  });

  it('rejects model output containing scripts or active event handlers', async () => {
    const unsafe = {
      ...generated,
      files: [
        { path: 'index.html', content: '<html><body><script>alert(1)</script></body></html>' },
        generated.files[1]
      ]
    };
    vi.stubGlobal('fetch', mockProvider(unsafe));
    const response = await onRequestPost({
      request: makeRequest(validPayload),
      env: { TOKENROUTER_API_KEY: 'test-secret' }
    });
    expect(response.status).toBe(502);
  });

  it('rejects directory traversal and external stylesheet references', async () => {
    const unsafe = {
      ...generated,
      files: [
        { path: '../index.html', content: '<html><body>unsafe</body></html>' },
        { path: 'styles.css', content: 'body { color: red; }' }
      ]
    };
    vi.stubGlobal('fetch', mockProvider(unsafe));
    const response = await onRequestPost({
      request: makeRequest(validPayload),
      env: { TOKENROUTER_API_KEY: 'test-secret' }
    });
    expect(response.status).toBe(502);
  });

  it('rejects real form elements because static exports cannot submit data safely', async () => {
    const unsafe = {
      ...generated,
      files: [
        { path: 'index.html', content: '<html><body><form><input name="email"><button>Send</button></form></body></html>' },
        generated.files[1]
      ]
    };
    vi.stubGlobal('fetch', mockProvider(unsafe));
    const response = await onRequestPost({
      request: makeRequest(validPayload),
      env: { TOKENROUTER_API_KEY: 'test-secret' }
    });
    expect(response.status).toBe(502);
  });

  it('rejects generated pages that load remote images or other remote assets', async () => {
    const unsafe = {
      ...generated,
      files: [
        { path: 'index.html', content: '<html><body><img src="https://tracker.example/pixel.png"></body></html>' },
        generated.files[1]
      ]
    };
    vi.stubGlobal('fetch', mockProvider(unsafe));
    const response = await onRequestPost({
      request: makeRequest(validPayload),
      env: { TOKENROUTER_API_KEY: 'test-secret' }
    });
    expect(response.status).toBe(502);
  });

  it('maps provider capacity exhaustion to a retryable response', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('{}', { status: 429 })));
    const response = await onRequestPost({
      request: makeRequest(validPayload),
      env: { TOKENROUTER_API_KEY: 'test-secret' }
    });
    expect(response.status).toBe(503);
    expect(response.headers.get('Retry-After')).toBe('60');
  });


  it('returns an actionable timeout message when the AI provider exceeds the deadline', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new DOMException('Timed out', 'TimeoutError')));
    const response = await onRequestPost({
      request: makeRequest(validPayload),
      env: { TOKENROUTER_API_KEY: 'test-secret' }
    });
    const data = await response.json() as { error: string };
    expect(response.status).toBe(504);
    expect(data.error).toContain('دو مدل رایگان');
  });


  it('falls back to the second free model when the primary model times out', async () => {
    const provider = vi.fn()
      .mockRejectedValueOnce(new DOMException('Timed out', 'TimeoutError'))
      .mockResolvedValueOnce(new Response(JSON.stringify({
        choices: [{ message: { content: JSON.stringify(generated) } }]
      }), { status: 200, headers: { 'Content-Type': 'application/json' } }));
    vi.stubGlobal('fetch', provider);
    const response = await onRequestPost({
      request: makeRequest(validPayload),
      env: { TOKENROUTER_API_KEY: 'test-secret' }
    });
    const data = await response.json() as { model: string };
    expect(response.status).toBe(200);
    expect(provider).toHaveBeenCalledTimes(2);
    expect(JSON.parse(String(provider.mock.calls[1][1].body)).model)
      .toBe('nvidia/nemotron-3-nano-omni-30b-a3b-reasoning:free');
    expect(data.model).toBe('nvidia/nemotron-3-nano-omni-30b-a3b-reasoning:free');
  });

  it('maps provider authentication failures to a server configuration error', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('{}', { status: 401 })));
    const response = await onRequestPost({
      request: makeRequest(validPayload),
      env: { TOKENROUTER_API_KEY: 'test-secret' }
    });
    expect(response.status).toBe(503);
    expect((await response.json()).error).toContain('احراز هویت');
  });

  it('marks generated output as non-cacheable and prevents MIME sniffing', async () => {
    const response = await onRequestPost({
      request: makeRequest(validPayload),
      env: {}
    });
    expect(response.headers.get('Cache-Control')).toContain('no-store');
    expect(response.headers.get('X-Content-Type-Options')).toBe('nosniff');
  });
});
