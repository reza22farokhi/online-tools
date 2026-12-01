export interface MatchResult {
  value: string;
  index: number;
  length: number;
  groups?: Record<string, string | undefined>;
}

export interface RegexResult {
  ok: boolean;
  error?: string;
  matches: MatchResult[];
  truncated?: boolean;
}

export const MAX_PATTERN_LENGTH = 500;
export const MAX_INPUT_LENGTH = 100_000;
export const MAX_MATCHES = 1000;
export function testRegex(pattern: string, flags: string, input: string): RegexResult {
  if (pattern === '') return { ok: false, error: 'الگو خالی است', matches: [] };
  if (pattern.length > MAX_PATTERN_LENGTH) {
    return { ok: false, error: 'الگو بیش‌ازحد طولانی', matches: [] };
  }
  if (input.length > MAX_INPUT_LENGTH) {
    return { ok: false, error: 'متن بیش‌ازحد طولانی', matches: [] };
  }
  if (/[^gimsuy]/.test(flags)) {
    return { ok: false, error: 'پرچم نامعتبر است', matches: [] };
  }
  if (new Set(flags).size !== flags.length) {
    return { ok: false, error: 'پرچم تکراری است', matches: [] };
  }

  let regex: RegExp;
  try {
    regex = new RegExp(pattern, flags);
  } catch (e) {
    return { ok: false, error: 'الگوی نامعتبر: ' + (e instanceof Error ? e.message : String(e)), matches: [] };
  }

  const matches: MatchResult[] = [];
  let truncated = false;

  if (flags.includes('g')) {
    let m: RegExpExecArray | null;
    while ((m = regex.exec(input)) !== null) {
      matches.push({
        value: m[0],
        index: m.index,
        length: m[0].length,
        groups: m.groups ? { ...m.groups } : undefined
      });
      if (m[0] === '') regex.lastIndex += regex.unicode && (input.codePointAt(regex.lastIndex) ?? 0) > 0xffff ? 2 : 1;
      if (matches.length >= MAX_MATCHES) {
        truncated = regex.exec(input) !== null;
        break;
      }
    }
  } else {
    const m = regex.exec(input);
    if (m) {
      matches.push({
        value: m[0],
        index: m.index,
        length: m[0].length,
        groups: m.groups ? { ...m.groups } : undefined
      });
    }
  }

  return { ok: true, matches, truncated };
}
