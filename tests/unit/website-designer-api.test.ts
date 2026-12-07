import { afterEach, describe, expect, it, vi } from 'vitest';
import { onRequestPost } from '../../functions/api/website-designer';

const ORIGIN = 'https://abzar-tools.ir';
const MODEL = '@cf/zai-org/glm-4.7-flash';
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
  requestUrl = origin + '/api/website-designer'
): Request {
  return {
    url: requestUrl,
    headers: new Headers({ Origin: origin, 'Content-Type': contentType }),
    text: async () => JSON.stringify(body)
  } as Request;
}

function mockAI(payload: unknown) {
  return {
    run: vi.fn().mockResolvedValue({
      choices: [{ message: { content: JSON.stringify(payload) }, finish_reason: 'stop' }]
    })
  };
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('AI website designer Pages Function', () => {
  it('rejects unapproved origins before contacting the AI binding', async () => {
    const AI = mockAI(generated);
    const response = await onRequestPost({
      request: makeRequest(validPayload, 'https://attacker.example'),
      env: { AI }
    });
    expect(response.status).toBe(403);
    expect(AI.run).not.toHaveBeenCalled();
  });

  it('rejects unsupported content types', async () => {
    const AI = mockAI(generated);
    const response = await onRequestPost({
      request: makeRequest(validPayload, ORIGIN, 'text/plain'),
      env: { AI }
    });
    expect(response.status).toBe(415);
    expect(AI.run).not.toHaveBeenCalled();
  });

  it('allows same-origin Cloudflare Pages preview requests', async () => {
    const previewOrigin = 'https://feature-ai-website-designer.online-tools-c2h.pages.dev';
    const AI = mockAI(generated);
    const response = await onRequestPost({
      request: makeRequest(validPayload, previewOrigin),
      env: { AI }
    });
    expect(response.status).toBe(200);
  });

  it('rejects an Origin that does not match the request URL', async () => {
    const AI = mockAI(generated);
    const request = makeRequest(validPayload, ORIGIN, 'application/json', 'https://attacker.example/api/website-designer');
    const response = await onRequestPost({ request, env: { AI } });
    expect(response.status).toBe(403);
    expect(AI.run).not.toHaveBeenCalled();
  });

  it('requires the Cloudflare AI binding', async () => {
    const response = await onRequestPost({ request: makeRequest(validPayload), env: {} });
    expect(response.status).toBe(503);
  });

  it('validates brief fields before calling the AI model', async () => {
    const AI = mockAI(generated);
    const invalid = { ...validPayload, primaryColor: 'red' };
    const response = await onRequestPost({ request: makeRequest(invalid), env: { AI } });
    expect(response.status).toBe(400);
    expect(AI.run).not.toHaveBeenCalled();
  });

  it('generates a validated multi-page static website through the server AI binding', async () => {
    const AI = mockAI(generated);
    const response = await onRequestPost({ request: makeRequest(validPayload), env: { AI } });
    const data = await response.json() as { title: string; files: Array<{ path: string }>; model: string };
    expect(response.status).toBe(200);
    expect(data.title).toBe('استودیو نمونه');
    expect(data.files.map(file => file.path)).toEqual(['index.html', 'styles.css', 'about.html']);
    expect(data.model).toBe(MODEL);
    expect(AI.run).toHaveBeenCalledTimes(1);
    const [model, sent] = AI.run.mock.calls[0] as [string, Record<string, unknown>];
    expect(model).toBe(MODEL);
    const messages = sent.messages as Array<{ role: string; content: string }>;
    expect(messages[0].role).toBe('system');
    expect(messages[0].content).toContain('No JavaScript, scripts, forms');
    expect(messages[1].content).toContain('استودیو نمونه');
    expect(sent.max_completion_tokens).toBe(3750);
    expect(sent.response_format).toEqual({ type: 'json_object' });
    expect(sent.chat_template_kwargs).toEqual({ enable_thinking: false });
    expect(sent.temperature).toBe(0.25);
  });

  it('normalizes object-shaped file collections without bypassing validation', async () => {
    const objectOutput = {
      ...generated,
      files: Object.fromEntries(generated.files.map(file => [file.path, file.content]))
    };
    const response = await onRequestPost({
      request: makeRequest(validPayload),
      env: { AI: mockAI(objectOutput) }
    });
    const data = await response.json() as { files: Array<{ path: string }> };
    expect(response.status).toBe(200);
    expect(data.files.map(file => file.path)).toEqual(['index.html', 'styles.css', 'about.html']);
  });

  it('uses the single-page output budget for a first draft', async () => {
    const AI = mockAI({ ...generated, files: generated.files.slice(0, 2) });
    const response = await onRequestPost({
      request: makeRequest({ ...validPayload, pages: ['index'] }),
      env: { AI }
    });
    expect(response.status).toBe(200);
    const [, sent] = AI.run.mock.calls[0] as [string, Record<string, unknown>];
    expect(sent.max_completion_tokens).toBe(3200);
  });

  it('rejects output that omits one of the requested pages', async () => {
    const AI = mockAI(generated);
    const response = await onRequestPost({
      request: makeRequest({ ...validPayload, pages: ['index', 'about', 'services'] }),
      env: { AI }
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
    const response = await onRequestPost({ request: makeRequest(validPayload), env: { AI: mockAI(unsafe) } });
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
    const response = await onRequestPost({ request: makeRequest(validPayload), env: { AI: mockAI(unsafe) } });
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
    const response = await onRequestPost({ request: makeRequest(validPayload), env: { AI: mockAI(unsafe) } });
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
    const response = await onRequestPost({ request: makeRequest(validPayload), env: { AI: mockAI(unsafe) } });
    expect(response.status).toBe(502);
  });

  it('maps Workers AI capacity exhaustion to a retryable response', async () => {
    const AI = { run: vi.fn().mockRejectedValue(new Error('Workers AI daily neurons quota exceeded')) };
    const response = await onRequestPost({ request: makeRequest(validPayload), env: { AI } });
    expect(response.status).toBe(503);
    expect(response.headers.get('Retry-After')).toBe('3600');
    expect((await response.json()).error).toContain('سهمیه');
  });

  it('returns an actionable timeout message when the AI model exceeds its deadline', async () => {
    const AI = { run: vi.fn().mockRejectedValue(new DOMException('Timed out', 'TimeoutError')) };
    const response = await onRequestPost({ request: makeRequest(validPayload), env: { AI } });
    const data = await response.json() as { error: string };
    expect(response.status).toBe(504);
    expect(data.error).toContain('زمان پاسخ‌گویی');
  });

  it('rejects empty or incomplete model responses', async () => {
    const AI = { run: vi.fn().mockResolvedValue({ choices: [{ message: { content: '' } }] }) };
    const response = await onRequestPost({ request: makeRequest(validPayload), env: { AI } });
    expect(response.status).toBe(502);
  });

  it('marks generated output as non-cacheable and prevents MIME sniffing', async () => {
    const response = await onRequestPost({ request: makeRequest(validPayload), env: { AI: mockAI(generated) } });
    expect(response.headers.get('Cache-Control')).toContain('no-store');
    expect(response.headers.get('X-Content-Type-Options')).toBe('nosniff');
  });
});
