export type CronField = 'minute' | 'hour' | 'dayOfMonth' | 'month' | 'dayOfWeek';
export type CronParts = Record<CronField, string>;
export type CronResult = { ok: true; expression: string; nextRuns: string[] } | { ok: false; error: string };
const FIELD_RULES: Record<CronField, { min: number; max: number; label: string }> = {
  minute: { min: 0, max: 59, label: 'minute' },
  hour: { min: 0, max: 23, label: 'hour' },
  dayOfMonth: { min: 1, max: 31, label: 'day of month' },
  month: { min: 1, max: 12, label: 'month' },
  dayOfWeek: { min: 0, max: 7, label: 'day of week' }
};
function expandField(source: string, field: CronField): Set<number> {
  const { min, max } = FIELD_RULES[field];
  const values = new Set<number>();
  const input = source.trim();
  if (!input) throw new Error(`The ${FIELD_RULES[field].label} field is empty.`);
  for (const part of input.split(',')) {
    const [base, stepText, extra] = part.split('/');
    if (extra !== undefined || (stepText !== undefined && !/^\d+$/.test(stepText))) throw new Error(`Invalid step in ${FIELD_RULES[field].label}.`);
    const step = stepText === undefined ? 1 : Number(stepText);
    if (!Number.isSafeInteger(step) || step < 1 || step > max - min + 1) throw new Error(`Step for ${FIELD_RULES[field].label} must be between 1 and ${max - min + 1}.`);
    let start: number, end: number;
    if (base === '*') { start = min; end = max; }
    else if (/^\d+$/.test(base)) { start = Number(base); end = stepText === undefined ? start : max; }
    else {
      const match = /^(\d+)-(\d+)$/.exec(base);
      if (!match) throw new Error(`Invalid value in ${FIELD_RULES[field].label}: ${part}.`);
      start = Number(match[1]); end = Number(match[2]);
    }
    if (start < min || end > max || start > end) throw new Error(`Allowed ${FIELD_RULES[field].label} values are ${min}–${max}.`);
    for (let value = start; value <= end; value += step) values.add(field === 'dayOfWeek' && value === 7 ? 0 : value);
  }
  if (!values.size) throw new Error(`No values selected for ${FIELD_RULES[field].label}.`);
  return values;
}
function matches(date: Date, sets: Record<CronField, Set<number>>, parts: CronParts): boolean {
  const minute = sets.minute.has(date.getMinutes());
  const hour = sets.hour.has(date.getHours());
  const month = sets.month.has(date.getMonth() + 1);
  const dom = sets.dayOfMonth.has(date.getDate());
  const dow = sets.dayOfWeek.has(date.getDay());
  const domRestricted = parts.dayOfMonth !== '*';
  const dowRestricted = parts.dayOfWeek !== '*';
  const day = domRestricted && dowRestricted ? dom || dow : dom && dow;
  return minute && hour && month && day;
}
export function validateCron(parts: CronParts): { ok: true; expression: string } | { ok: false; error: string } {
  try {
    for (const field of Object.keys(FIELD_RULES) as CronField[]) expandField(parts[field], field);
    return { ok: true, expression: [parts.minute, parts.hour, parts.dayOfMonth, parts.month, parts.dayOfWeek].join(' ') };
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : 'Invalid cron expression.' };
  }
}
export function getNextRuns(parts: CronParts, count = 5, from = new Date()): string[] {
  const validation = validateCron(parts);
  if (!validation.ok) return [];
  const sets = Object.fromEntries((Object.keys(FIELD_RULES) as CronField[]).map(field => [field, expandField(parts[field], field)])) as Record<CronField, Set<number>>;
  const cursor = new Date(from);
  cursor.setSeconds(0, 0);
  cursor.setMinutes(cursor.getMinutes() + 1);
  const results: string[] = [];
  const limit = 366 * 24 * 60 * 5;
  for (let i = 0; i < limit && results.length < count; i++, cursor.setMinutes(cursor.getMinutes() + 1)) {
    if (matches(cursor, sets, parts)) results.push(new Date(cursor).toISOString());
  }
  return results;
}
export function buildCron(parts: CronParts, from = new Date()): CronResult {
  const validation = validateCron(parts);
  if (!validation.ok) return validation;
  return { ok: true, expression: validation.expression, nextRuns: getNextRuns(parts, 5, from) };
}
