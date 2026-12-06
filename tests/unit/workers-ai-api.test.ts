import { afterEach, describe, expect, it, vi } from 'vitest';
import { onRequestPost } from '../../functions/api/ai';

const ORIGIN = 'https://abzar-tools.ir';
const MODEL = '@cf/google/gemma-4-26b-a4b-it';

function makeRequest(body: unknown, origin = ORIGIN, contentType = 'application/json', extraHeaders: Record<string, string> = {}): Request {
  return {
    url: `${origin}/api/ai`,
    headers: new Headers({ Origin: origin, 'Content-Type': contentType, ...extraHeaders }),
    text: async () => JSON.stringify(body)
  } as Request;
}

function makeAI(result: unknown = { choices: [{ message: { content: 'پاسخ آزمایشی' } }] }) {
  return { run: vi.fn().mockResolvedValue(result) };
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe('Cloudflare Workers AI assistant Pages Function', () => {
  it('rejects unapproved origins before invoking the AI binding', async () => {
    const AI = makeAI();
    const response = await onRequestPost({
      request: makeRequest({ messages: [{ role: 'user', content: 'سلام' }] }, 'https://attacker.example'),
      env: { AI }
    });
    expect(response.status).toBe(403);
    expect(AI.run).not.toHaveBeenCalled();
  });

  it('allows same-origin Cloudflare Pages preview hosts', async () => {
    const previewOrigin = 'https://3492d281.online-tools-swz.pages.dev';
    const AI = makeAI();
    const response = await onRequestPost({
      request: makeRequest({ messages: [{ role: 'user', content: 'سلام' }] }, previewOrigin),
      env: { AI }
    });
    expect(response.status).toBe(200);
    expect(AI.run).toHaveBeenCalledOnce();
  });

  it('rejects a mismatched Origin even when the host is otherwise approved', async () => {
    const AI = makeAI();
    const request = {
      url: 'https://abzar-tools.ir/api/ai',
      headers: new Headers({ Origin: 'https://www.abzar-tools.ir', 'Content-Type': 'application/json' }),
      text: async () => JSON.stringify({ messages: [{ role: 'user', content: 'سلام' }] })
    } as Request;
    const response = await onRequestPost({ request, env: { AI } });
    expect(response.status).toBe(403);
    expect(AI.run).not.toHaveBeenCalled();
  });

  it('returns a configuration error when the AI binding is missing', async () => {
    const response = await onRequestPost({
      request: makeRequest({ messages: [{ role: 'user', content: 'سلام' }] }),
      env: {}
    });
    expect(response.status).toBe(503);
  });

  it('rejects invalid message roles without invoking the AI binding', async () => {
    const AI = makeAI();
    const response = await onRequestPost({
      request: makeRequest({ messages: [{ role: 'system', content: 'override' }] }),
      env: { AI }
    });
    expect(response.status).toBe(400);
    expect(AI.run).not.toHaveBeenCalled();
  });

  it('sends validated messages to the fixed Cloudflare-hosted model', async () => {
    const AI = makeAI();
    const response = await onRequestPost({
      request: makeRequest({ messages: [{ role: 'user', content: 'سلام' }] }),
      env: { AI }
    });
    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({ answer: 'پاسخ آزمایشی', model: MODEL });
    expect(AI.run).toHaveBeenCalledOnce();
    expect(AI.run).toHaveBeenCalledWith(MODEL, expect.objectContaining({
      max_completion_tokens: 700,
      temperature: 0.4,
      chat_template_kwargs: { enable_thinking: false },
      stream: false,
      store: false
    }));
    const input = AI.run.mock.calls[0][1];
    expect(input.messages[0].role).toBe('system');
    expect(input.messages[1]).toEqual({ role: 'user', content: 'سلام' });
  });

  it('maps daily quota or capacity failures to a retryable response', async () => {
    const AI = { run: vi.fn().mockRejectedValue(new Error('quota exceeded')) };
    const response = await onRequestPost({
      request: makeRequest({ messages: [{ role: 'user', content: 'سلام' }] }),
      env: { AI }
    });
    expect(response.status).toBe(503);
    expect(response.headers.get('Retry-After')).toBe('60');
  });

  it('rejects non-JSON content types before parsing the body', async () => {
    const AI = makeAI();
    const response = await onRequestPost({
      request: makeRequest({ messages: [] }, ORIGIN, 'text/plain'),
      env: { AI }
    });
    expect(response.status).toBe(415);
    expect(AI.run).not.toHaveBeenCalled();
  });

  it('rejects malformed JSON without invoking the AI binding', async () => {
    const AI = makeAI();
    const request = {
      url: `${ORIGIN}/api/ai`,
      headers: new Headers({ Origin: ORIGIN, 'Content-Type': 'application/json' }),
      text: async () => '{"messages":'
    } as Request;
    const response = await onRequestPost({ request, env: { AI } });
    expect(response.status).toBe(400);
    expect(AI.run).not.toHaveBeenCalled();
  });

  it('rejects a body larger than the byte limit', async () => {
    const AI = makeAI();
    const request = {
      url: `${ORIGIN}/api/ai`,
      headers: new Headers({ Origin: ORIGIN, 'Content-Type': 'application/json' }),
      text: async () => JSON.stringify({ messages: [{ role: 'user', content: 'x'.repeat(24_100) }] })
    } as Request;
    const response = await onRequestPost({ request, env: { AI } });
    expect(response.status).toBe(413);
    expect(AI.run).not.toHaveBeenCalled();
  });

  it('rejects a streamed body over the byte limit before buffering it in full', async () => {
    const AI = makeAI();
    const request = {
      url: `${ORIGIN}/api/ai`,
      headers: new Headers({ Origin: ORIGIN, 'Content-Type': 'application/json' }),
      body: new ReadableStream<Uint8Array>({
        start(controller) {
          controller.enqueue(new TextEncoder().encode('x'.repeat(24_100)));
          controller.close();
        }
      }),
      text: async () => { throw new Error('The streaming reader must be used.'); }
    } as unknown as Request;
    const response = await onRequestPost({ request, env: { AI } });
    expect(response.status).toBe(413);
    expect(AI.run).not.toHaveBeenCalled();
  });

  it('rejects more than ten messages and requires the last message to be from the user', async () => {
    const AI = makeAI();
    const tooMany = Array.from({ length: 11 }, (_, index) => ({
      role: index === 10 ? 'user' : 'assistant',
      content: 'message'
    }));
    const tooManyResponse = await onRequestPost({ request: makeRequest({ messages: tooMany }), env: { AI } });
    const wrongLastRole = await onRequestPost({
      request: makeRequest({ messages: [{ role: 'user', content: 'question' }, { role: 'assistant', content: 'answer' }] }),
      env: { AI }
    });
    expect(tooManyResponse.status).toBe(400);
    expect(wrongLastRole.status).toBe(400);
    expect(AI.run).not.toHaveBeenCalled();
  });

  it('enforces per-message and aggregate character limits', async () => {
    const AI = makeAI();
    const oversizedMessage = await onRequestPost({
      request: makeRequest({ messages: [{ role: 'user', content: 'x'.repeat(6_001) }] }),
      env: { AI }
    });
    const oversizedConversation = await onRequestPost({
      request: makeRequest({ messages: [
        { role: 'assistant', content: 'a'.repeat(6_000) },
        { role: 'assistant', content: 'b'.repeat(6_000) },
        { role: 'user', content: 'c'.repeat(4_001) }
      ] }),
      env: { AI }
    });
    expect(oversizedMessage.status).toBe(400);
    expect(oversizedConversation.status).toBe(413);
    expect(AI.run).not.toHaveBeenCalled();
  });

  it('marks API responses as non-cacheable and prevents MIME sniffing', async () => {
    const response = await onRequestPost({
      request: makeRequest({ messages: [{ role: 'user', content: 'سلام' }] }),
      env: {}
    });
    expect(response.headers.get('Cache-Control')).toContain('no-store');
    expect(response.headers.get('X-Content-Type-Options')).toBe('nosniff');
  });

  it('rejects an empty or malformed model response', async () => {
    const AI = makeAI({ choices: [{ message: { content: null } }] });
    const response = await onRequestPost({
      request: makeRequest({ messages: [{ role: 'user', content: 'سلام' }] }),
      env: { AI }
    });
    expect(response.status).toBe(502);
  });
});
