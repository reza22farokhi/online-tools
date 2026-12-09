export type JsonPathMatch = { path: string; value: unknown };

type Selector =
  | { kind: 'key'; key: string }
  | { kind: 'index'; index: number }
  | { kind: 'wildcard' }
  | { kind: 'recursive-key'; key: string | null }
  | { kind: 'filter'; source: string };

function parsePath(expression: string): Selector[] {
  const input = expression.trim();
  if (!input || input.length > 512 || input[0] !== '$') throw new Error('عبارت باید با $ شروع شود و حداکثر ۵۱۲ نویسه باشد.');
  const selectors: Selector[] = [];
  let i = 1;
  while (i < input.length) {
    if (input.startsWith('..', i)) {
      i += 2;
      if (input[i] === '*') { selectors.push({ kind: 'recursive-key', key: null }); i++; continue; }
      const match = /^[A-Za-z_$][\w$-]*/.exec(input.slice(i));
      if (!match) throw new Error('نام ویژگی پس از .. معتبر نیست.');
      selectors.push({ kind: 'recursive-key', key: match[0] }); i += match[0].length; continue;
    }
    if (input[i] === '.') {
      i++;
      if (input[i] === '*') { selectors.push({ kind: 'wildcard' }); i++; continue; }
      const match = /^[A-Za-z_$][\w$-]*/.exec(input.slice(i));
      if (!match) throw new Error('نام ویژگی پس از نقطه معتبر نیست.');
      selectors.push({ kind: 'key', key: match[0] }); i += match[0].length; continue;
    }
    if (input[i] === '[') {
      const end = findBracketEnd(input, i + 1);
      if (end < 0) throw new Error('براکت بسته نشده است.');
      const body = input.slice(i + 1, end).trim();
      if (body === '*') selectors.push({ kind: 'wildcard' });
      else if (/^-?\d+$/.test(body)) selectors.push({ kind: 'index', index: Number(body) });
      else if (/^(['"]).*\1$/.test(body)) selectors.push({ kind: 'key', key: body.slice(1, -1) });
      else if (body.startsWith('?(') && body.endsWith(')')) selectors.push({ kind: 'filter', source: body.slice(2, -1).trim() });
      else throw new Error('این انتخابگر پشتیبانی نمی‌شود؛ از کلید، اندیس، * یا فیلتر ساده استفاده کنید.');
      i = end + 1; continue;
    }
    throw new Error('نحو JSONPath در موقعیت ' + i + ' معتبر نیست.');
  }
  return selectors;
}

function findBracketEnd(input: string, start: number): number {
  let quote = '';
  let escaped = false;
  let depth = 0;
  for (let i = start; i < input.length; i++) {
    const char = input[i];
    if (quote) {
      if (escaped) escaped = false;
      else if (char === '\\') escaped = true;
      else if (char === quote) quote = '';
    } else if (char === '"' || char === "'") quote = char;
    else if (char === '(') depth++;
    else if (char === ')') depth--;
    else if (char === ']' && depth === 0) return i;
  }
  return -1;
}

function children(value: unknown): Array<[string, unknown]> {
  if (Array.isArray(value)) return value.map((item, index) => [String(index), item]);
  if (value !== null && typeof value === 'object') return Object.entries(value as Record<string, unknown>);
  return [];
}

function filterMatches(value: unknown, source: string): boolean {
  const match = /^@(?:\.([A-Za-z_$][\w$-]*)|\[['"]([^'"]+)['"]\])\s*(===|!==|==|!=|>=|<=|>|<)\s*(.+)$/.exec(source);
  if (!match || value === null || typeof value !== 'object') throw new Error('فیلتر پشتیبانی‌شده: ?(@.field < 10) یا ?(@.name == "Ali")');
  const actual = (value as Record<string, unknown>)[match[1] ?? match[2]];
  const raw = match[4].trim();
  let expected: unknown;
  if (raw === 'true') expected = true;
  else if (raw === 'false') expected = false;
  else if (raw === 'null') expected = null;
  else if (/^-?\d+(?:\.\d+)?$/.test(raw)) expected = Number(raw);
  else if (/^(['"]).*\1$/.test(raw)) expected = raw.slice(1, -1);
  else throw new Error('مقدار فیلتر باید رشته، عدد، true، false یا null باشد.');
  switch (match[3]) {
    case '==': case '===': return actual === expected;
    case '!=': case '!==': return actual !== expected;
    case '>': return typeof actual === 'number' && typeof expected === 'number' && actual > expected;
    case '<': return typeof actual === 'number' && typeof expected === 'number' && actual < expected;
    case '>=': return typeof actual === 'number' && typeof expected === 'number' && actual >= expected;
    case '<=': return typeof actual === 'number' && typeof expected === 'number' && actual <= expected;
    default: return false;
  }
}

export function evaluateJsonPath(document: unknown, expression: string, maxResults = 1000): JsonPathMatch[] {
  const selectors = parsePath(expression);
  let current: JsonPathMatch[] = [{ path: '$', value: document }];
  let visitedNodes = 0;
  for (const selector of selectors) {
    const next: JsonPathMatch[] = [];
    for (const item of current) {
      if (selector.kind === 'key') {
        if (item.value !== null && typeof item.value === 'object' && Object.hasOwn(item.value, selector.key)) {
          next.push({ path: item.path + '.' + selector.key, value: (item.value as Record<string, unknown>)[selector.key] });
        }
      } else if (selector.kind === 'index') {
        if (Array.isArray(item.value)) {
          const index = selector.index < 0 ? item.value.length + selector.index : selector.index;
          if (index >= 0 && index < item.value.length) next.push({ path: item.path + '[' + index + ']', value: item.value[index] });
        }
      } else if (selector.kind === 'wildcard') {
        for (const [key, value] of children(item.value)) next.push({ path: Array.isArray(item.value) ? item.path + '[' + key + ']' : item.path + '.' + key, value });
      } else if (selector.kind === 'filter') {
        if (Array.isArray(item.value)) item.value.forEach((value, index) => { if (filterMatches(value, selector.source)) next.push({ path: item.path + '[' + index + ']', value }); });
      } else {
        const visit = (value: unknown, path: string, depth: number): void => {
          if (depth > 64) throw new Error('عمق داده از سقف ۶۴ سطح بیشتر است.');
          for (const [key, child] of children(value)) {
            visitedNodes++;
            if (visitedNodes > 100000) throw new Error('تعداد گره‌های پیمایش‌شده بیش از حد مجاز است؛ داده را محدودتر کنید.');
            const childPath = Array.isArray(value) ? path + '[' + key + ']' : path + '.' + key;
            if (selector.key === null || key === selector.key) next.push({ path: childPath, value: child });
            visit(child, childPath, depth + 1);
            if (next.length > maxResults) throw new Error('تعداد نتایج از سقف مجاز بیشتر شد؛ عبارت را محدودتر کنید.');
          }
        };
        visit(item.value, item.path, 0);
      }
      if (next.length > maxResults) throw new Error('تعداد نتایج از سقف ' + maxResults + ' بیشتر شد؛ عبارت را محدودتر کنید.');
    }
    current = next;
    if (!current.length) break;
  }
  return current;
}
