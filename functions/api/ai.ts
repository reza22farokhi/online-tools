type ChatMessage = {
  role: 'user' | 'assistant';
  content: string;
};

type AiRunInput = {
  messages: Array<{ role: 'system' | 'user' | 'assistant'; content: string }>;
  max_completion_tokens: number;
  temperature: number;
  chat_template_kwargs: { enable_thinking: boolean };
  stream: false;
  store: false;
};

type WorkersAI = {
  run(model: string, input: AiRunInput): Promise<unknown>;
};

type PagesContext = {
  request: Request;
  env: { AI?: WorkersAI };
};

const MODEL = '@cf/google/gemma-4-26b-a4b-it';
const ALLOWED_ORIGINS = new Set([
  'abzar-tools.ir',
  'www.abzar-tools.ir'
]);
const ALLOWED_PREVIEW_SUFFIXES = [
  '.online-tools-swz.pages.dev',
  '.online-tools-c2h.pages.dev'
];
const MAX_BODY_BYTES = 24_000;
const MAX_MESSAGES = 10;
const MAX_MESSAGE_CHARS = 6_000;
const MAX_TOTAL_CHARS = 16_000;

function json(data: unknown, status = 200, extraHeaders: HeadersInit = {}): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store, max-age=0',
      'X-Content-Type-Options': 'nosniff',
      ...extraHeaders
    }
  });
}

function isAllowedSameOrigin(request: Request): boolean {
  const origin = request.headers.get('Origin');
  if (!origin) return false;

  try {
    const originUrl = new URL(origin);
    const requestUrl = new URL(request.url);
    if (originUrl.protocol !== 'https:' || originUrl.origin !== requestUrl.origin) return false;

    const host = originUrl.hostname.toLowerCase();
    return ALLOWED_ORIGINS.has(host) || ALLOWED_PREVIEW_SUFFIXES.some((suffix) => host.endsWith(suffix));
  } catch {
    return false;
  }
}

function isChatMessage(value: unknown): value is ChatMessage {
  if (!value || typeof value !== 'object') return false;
  const message = value as Record<string, unknown>;
  return (
    (message.role === 'user' || message.role === 'assistant') &&
    typeof message.content === 'string' &&
    message.content.trim().length > 0 &&
    message.content.length <= MAX_MESSAGE_CHARS
  );
}

async function readLimitedBody(request: Request, maxBytes: number): Promise<string | null> {
  const reader = request.body?.getReader();
  if (!reader) {
    const body = await request.text();
    return new TextEncoder().encode(body).byteLength > maxBytes ? null : body;
  }

  const decoder = new TextDecoder();
  let totalBytes = 0;
  let body = '';
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      totalBytes += value.byteLength;
      if (totalBytes > maxBytes) {
        await reader.cancel();
        return null;
      }
      body += decoder.decode(value, { stream: true });
    }
    return body + decoder.decode();
  } catch (error) {
    await reader.cancel().catch(() => undefined);
    throw error;
  } finally {
    reader.releaseLock();
  }
}

export async function onRequestPost(context: PagesContext): Promise<Response> {
  const { request, env } = context;

  if (!isAllowedSameOrigin(request)) {
    return json({ error: 'درخواست از مبدأ مجاز ارسال نشده است.' }, 403);
  }

  if (!request.headers.get('Content-Type')?.toLowerCase().includes('application/json')) {
    return json({ error: 'فرمت درخواست باید JSON باشد.' }, 415);
  }

  const declaredLength = Number(request.headers.get('Content-Length') || 0);
  if (declaredLength > MAX_BODY_BYTES) {
    return json({ error: 'حجم درخواست بیش از حد مجاز است.' }, 413);
  }

  if (!env.AI) {
    return json({ error: 'سرویس هوش مصنوعی موقتاً پیکربندی نشده است.' }, 503);
  }

  let payload: unknown;
  try {
    const rawBody = await readLimitedBody(request, MAX_BODY_BYTES);
    if (rawBody === null) {
      return json({ error: 'حجم درخواست بیش از حد مجاز است.' }, 413);
    }
    payload = JSON.parse(rawBody);
  } catch {
    return json({ error: 'بدنه درخواست معتبر نیست.' }, 400);
  }

  if (!payload || typeof payload !== 'object' || !Array.isArray((payload as { messages?: unknown }).messages)) {
    return json({ error: 'فهرست پیام‌ها معتبر نیست.' }, 400);
  }

  const messages = (payload as { messages: unknown[] }).messages;
  if (
    messages.length < 1 ||
    messages.length > MAX_MESSAGES ||
    !messages.every(isChatMessage) ||
    messages[messages.length - 1]?.role !== 'user'
  ) {
    return json({ error: 'ساختار یا تعداد پیام‌ها معتبر نیست.' }, 400);
  }

  const totalChars = messages.reduce((total, message) => total + (message as ChatMessage).content.length, 0);
  if (totalChars > MAX_TOTAL_CHARS) {
    return json({ error: 'طول مجموع پیام‌ها بیش از حد مجاز است.' }, 413);
  }

  try {
    const result = await env.AI.run(MODEL, {
      messages: [
        {
          role: 'system',
          content: 'You are the Abzar Tools assistant. Answer accurately and concisely. Support Persian and English, reply in the language used by the user, and never claim to have performed actions you have not performed.'
        },
        ...messages
      ],
      max_completion_tokens: 700,
      temperature: 0.4,
      chat_template_kwargs: { enable_thinking: false },
      stream: false,
      store: false
    }) as {
      choices?: Array<{ message?: { content?: unknown } }>;
    };

    const answer = result.choices?.[0]?.message?.content;
    if (typeof answer !== 'string' || !answer.trim()) {
      return json({ error: 'پاسخ معتبری از سرویس هوش مصنوعی دریافت نشد.' }, 502);
    }

    return json({ answer: answer.trim(), model: MODEL });
  } catch (error) {
    const errorName = error instanceof Error ? error.name : 'UnknownError';
    console.warn('[ai-assistant] Workers AI request failed', { errorName });
    return json(
      { error: 'ظرفیت روزانه یا ظرفیت فعلی سرویس هوش مصنوعی تکمیل شده است؛ کمی بعد دوباره تلاش کنید.' },
      503,
      { 'Retry-After': '60' }
    );
  }
}
