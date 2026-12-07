type ChatMessage = { role: 'user' | 'assistant'; content: string };
type AiBinding = { run: (model: string, input: Record<string, unknown>) => Promise<unknown> };
type PagesContext = { request: Request; env: { AI?: AiBinding } };
type ModelResult = { choices?: Array<{ message?: { content?: unknown } }> };

// Reuse the Workers AI model already configured and used by the website designer.
const MODEL = '@cf/zai-org/glm-4.7-flash';
const ALLOWED_PRODUCTION_HOSTS = new Set(['abzar-tools.ir', 'www.abzar-tools.ir']);
const ALLOWED_PREVIEW_SUFFIXES = ['.online-tools-c2h.pages.dev', '.online-tools-swz.pages.dev'];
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
      'Referrer-Policy': 'no-referrer',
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
    return ALLOWED_PRODUCTION_HOSTS.has(host) || ALLOWED_PREVIEW_SUFFIXES.some((suffix) => host.endsWith(suffix));
  } catch {
    return false;
  }
}

async function readLimitedBody(request: Request, maximumBytes: number): Promise<string | null> {
  if (!request.body) return '';
  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      total += value.byteLength;
      if (total > maximumBytes) {
        await reader.cancel();
        return null;
      }
      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }
  const bytes = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return new TextDecoder().decode(bytes);
}

function isChatMessage(value: unknown): value is ChatMessage {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
  const message = value as Record<string, unknown>;
  return (
    (message.role === 'user' || message.role === 'assistant') &&
    typeof message.content === 'string' &&
    message.content.trim().length > 0 &&
    message.content.length <= MAX_MESSAGE_CHARS
  );
}

export async function onRequestPost(context: PagesContext): Promise<Response> {
  const { request, env } = context;
  if (!isAllowedSameOrigin(request)) return json({ error: 'درخواست از مبدأ مجاز ارسال نشده است.' }, 403);
  if (!request.headers.get('Content-Type')?.toLowerCase().includes('application/json')) {
    return json({ error: 'فرمت درخواست باید JSON باشد.' }, 415);
  }

  const declaredLength = Number(request.headers.get('Content-Length') || 0);
  if (declaredLength > MAX_BODY_BYTES) return json({ error: 'حجم درخواست بیش از حد مجاز است.' }, 413);
  if (!env.AI || typeof env.AI.run !== 'function') {
    return json({ error: 'موتور هوش مصنوعی روی سرور فعال نیست؛ پیکربندی Cloudflare بررسی شود.' }, 503);
  }

  let payload: unknown;
  try {
    const rawBody = await readLimitedBody(request, MAX_BODY_BYTES);
    if (rawBody === null) return json({ error: 'حجم درخواست بیش از حد مجاز است.' }, 413);
    payload = JSON.parse(rawBody);
  } catch {
    return json({ error: 'بدنه درخواست معتبر نیست.' }, 400);
  }

  if (!payload || typeof payload !== 'object' || Array.isArray(payload) || !Array.isArray((payload as { messages?: unknown }).messages)) {
    return json({ error: 'فهرست پیام‌ها معتبر نیست.' }, 400);
  }
  const messages = (payload as { messages: unknown[] }).messages;
  if (messages.length < 1 || messages.length > MAX_MESSAGES || !messages.every(isChatMessage) || messages[messages.length - 1]?.role !== 'user') {
    return json({ error: 'ساختار یا تعداد پیام‌ها معتبر نیست.' }, 400);
  }
  const totalChars = messages.reduce((total, message) => total + (message as ChatMessage).content.length, 0);
  if (totalChars > MAX_TOTAL_CHARS) return json({ error: 'طول مجموع پیام‌ها بیش از حد مجاز است.' }, 413);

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
      stream: false
    }) as ModelResult;

    const answer = result.choices?.[0]?.message?.content;
    if (typeof answer !== 'string' || !answer.trim()) return json({ error: 'پاسخ معتبری از سرویس هوش مصنوعی دریافت نشد.' }, 502);
    return json({ answer: answer.trim(), model: MODEL });
  } catch (error) {
    const errorName = error instanceof Error ? error.name : 'UnknownError';
    const detail = error instanceof Error ? error.message : '';
    console.warn('[ai-assistant] Workers AI request failed', { errorName });
    if (/quota|neuron|capacity|rate.?limit|429/i.test(detail)) {
      return json({ error: 'سهمیه رایگان یا ظرفیت فعلی هوش مصنوعی تکمیل شده است؛ کمی بعد دوباره تلاش کنید.' }, 503, { 'Retry-After': '3600' });
    }
    if (errorName === 'TimeoutError' || errorName === 'AbortError') {
      return json({ error: 'زمان پاسخ‌گویی هوش مصنوعی پایان یافت؛ دوباره تلاش کنید.' }, 504, { 'Retry-After': '30' });
    }
    return json({ error: 'موتور هوش مصنوعی موقتاً پاسخ‌گو نیست؛ کمی بعد دوباره تلاش کنید.' }, 503, { 'Retry-After': '30' });
  }
}
