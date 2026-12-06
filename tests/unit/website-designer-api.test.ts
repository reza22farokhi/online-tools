import { describe, expect, it, vi } from 'vitest';
import { onRequestPost } from '../../functions/api/website-designer';

const ORIGIN = 'https://abzar-tools.ir';
const MODEL = '@cf/google/gemma-4-26b-a4b-it';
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

function makeAI(payload: unknown = generated) {
  return {
    run: vi.fn().mockResolvedValue({
      choices: [{ message: { content: JSON.stringify(payload) } }]
    })
  };
}

describe('AI website designer Pages Function with Cloudflare Workers AI', () => {
  it('rejects unapproved origins before invoking the AI binding', async () => {
    const AI = makeAI();
    const response = await onRequestPost({
      request: makeRequest(validPayload, 'https://attacker.example'),
      env: { AI }
    });
    expect(response.status).toBe(403);
    expect(AI.run).not.toHaveBeenCalled();
  });

  it('rejects unsupported content types', async () => {
    const AI = makeAI();
    const response = await onRequestPost({
      request: makeRequest(validPayload, ORIGIN, 'text/plain'),
      env: { AI }
    });
    expect(response.status).toBe(415);
    expect(AI.run).not.toHaveBeenCalled();
  });

  it('allows same-origin Cloudflare Pages preview requests', async () => {
    const previewOrigin = 'https://feature-ai-website-designer.online-tools-swz.pages.dev';
    const AI = makeAI();
    const response = await onRequestPost({
      request: makeRequest(validPayload, previewOrigin),
      env: { AI }
    });
    expect(response.status).toBe(200);
    expect(AI.run).toHaveBeenCalledOnce();
  });

  it('rejects an Origin that does not match the request URL', async () => {
    const AI = makeAI();
    const response = await onRequestPost({
      request: makeRequest(validPayload, ORIGIN, 'application/json', {}, 'https://attacker.example/api/website-designer'),
      env: { AI }
    });
    expect(response.status).toBe(403);
    expect(AI.run).not.toHaveBeenCalled();
  });

  it('requires the Workers AI binding', async () => {
    const response = await onRequestPost({ request: makeRequest(validPayload), env: {} });
    expect(response.status).toBe(503);
  });

  it('rejects an oversized streamed request body before parsing it', async () => {
    const AI = makeAI();
    const request = {
      url: `${ORIGIN}/api/website-designer`,
      headers: new Headers({ Origin: ORIGIN, 'Content-Type': 'application/json' }),
      body: new ReadableStream<Uint8Array>({
        start(controller) {
          controller.enqueue(new TextEncoder().encode('x'.repeat(16_001)));
          controller.close();
        }
      }),
      text: async () => { throw new Error('The streaming reader must be used.'); }
    } as unknown as Request;
    const response = await onRequestPost({ request, env: { AI } });
    expect(response.status).toBe(413);
    expect(AI.run).not.toHaveBeenCalled();
  });

  it('validates brief fields before invoking the AI binding', async () => {
    const AI = makeAI();
    const response = await onRequestPost({
      request: makeRequest({ ...validPayload, primaryColor: 'red' }),
      env: { AI }
    });
    expect(response.status).toBe(400);
    expect(AI.run).not.toHaveBeenCalled();
  });

  it('generates validated multi-page static files using the fixed hosted model', async () => {
    const AI = makeAI();
    const response = await onRequestPost({ request: makeRequest(validPayload), env: { AI } });
    const data = await response.json() as { title: string; files: Array<{ path: string }>; model: string };
    expect(response.status).toBe(200);
    expect(data.title).toBe('استودیو نمونه');
    expect(data.files.map(file => file.path)).toEqual(['index.html', 'styles.css', 'about.html']);
    expect(data.model).toBe(MODEL);
    expect(AI.run).toHaveBeenCalledOnce();
    expect(AI.run).toHaveBeenCalledWith(MODEL, expect.objectContaining({
      max_completion_tokens: 6000,
      temperature: 0.45,
      chat_template_kwargs: { enable_thinking: false },
      stream: false,
      store: false
    }));
    const input = AI.run.mock.calls[0][1];
    expect(input.messages[0].role).toBe('system');
    expect(input.messages[0].content).toContain('Never include script');
    expect(input.messages[1].content).toContain('استودیو نمونه');
  });

  it('allocates an output budget sized for the requested pages', async () => {
    const AI = makeAI({ ...generated, files: generated.files.slice(0, 2) });
    const response = await onRequestPost({
      request: makeRequest({ ...validPayload, pages: ['index'] }),
      env: { AI }
    });
    expect(response.status).toBe(200);
    expect(AI.run.mock.calls[0][1].max_completion_tokens).toBe(3600);

    const multiPageAI = makeAI(generated);
    const multiPageResponse = await onRequestPost({
      request: makeRequest({ ...validPayload, pages: ['index', 'about'] }),
      env: { AI: multiPageAI }
    });
    expect(multiPageResponse.status).toBe(200);
    expect(multiPageAI.run.mock.calls[0][1].max_completion_tokens).toBe(6000);
  });

  it('caps the output budget for the maximum six-page site', async () => {
    const pages = ['index', 'about', 'services', 'contact', 'portfolio', 'faq'];
    const pageFiles = pages.slice(1).map(page => ({
      path: `${page}.html`,
      content: `<!doctype html><html lang="fa" dir="rtl"><head><title>${page}</title><link rel="stylesheet" href="styles.css"></head><body><main><h1>${page}</h1></main></body></html>`
    }));
    const AI = makeAI({
      ...generated,
      files: [generated.files[0], generated.files[1], ...pageFiles]
    });
    const response = await onRequestPost({
      request: makeRequest({ ...validPayload, pages }),
      env: { AI }
    });
    expect(response.status).toBe(200);
    expect(AI.run.mock.calls[0][1].max_completion_tokens).toBe(12000);
  });

  it('normalizes model file maps into the validated file array', async () => {
    const fileMap = {
      ...generated,
      files: Object.fromEntries(generated.files.map(file => [file.path, file.content]))
    };
    const AI = makeAI(fileMap);
    const response = await onRequestPost({ request: makeRequest(validPayload), env: { AI } });
    const data = await response.json() as { files: Array<{ path: string }> };
    expect(response.status).toBe(200);
    expect(data.files.map(file => file.path)).toEqual(['index.html', 'styles.css', 'about.html']);
  });

  it('rejects output that omits one of the requested pages', async () => {
    const AI = makeAI(generated);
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
    const AI = makeAI(unsafe);
    const response = await onRequestPost({ request: makeRequest(validPayload), env: { AI } });
    expect(response.status).toBe(502);
  });

  it('rejects directory traversal and external stylesheet references', async () => {
    const unsafe = {
      ...generated,
      files: [
        { path: '../index.html', content: '<html><body>unsafe</body></html>' },
        generated.files[1]
      ]
    };
    const AI = makeAI(unsafe);
    const response = await onRequestPost({ request: makeRequest(validPayload), env: { AI } });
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
    const AI = makeAI(unsafe);
    const response = await onRequestPost({ request: makeRequest(validPayload), env: { AI } });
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
    const AI = makeAI(unsafe);
    const response = await onRequestPost({ request: makeRequest(validPayload), env: { AI } });
    expect(response.status).toBe(502);
  });

  it('maps daily quota or capacity exhaustion to a retryable response', async () => {
    const AI = { run: vi.fn().mockRejectedValue(new Error('quota exceeded')) };
    const response = await onRequestPost({ request: makeRequest(validPayload), env: { AI } });
    expect(response.status).toBe(503);
    expect(response.headers.get('Retry-After')).toBe('60');
  });

  it('rejects an empty or malformed model response', async () => {
    const AI = { run: vi.fn().mockResolvedValue({ choices: [{ message: { content: null } }] }) };
    const response = await onRequestPost({ request: makeRequest(validPayload), env: { AI } });
    expect(response.status).toBe(502);
  });

  it('marks generated output as non-cacheable and prevents MIME sniffing', async () => {
    const response = await onRequestPost({ request: makeRequest(validPayload), env: {} });
    expect(response.headers.get('Cache-Control')).toContain('no-store');
    expect(response.headers.get('X-Content-Type-Options')).toBe('nosniff');
  });
});
