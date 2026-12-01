import { describe, expect, it } from 'vitest';
import { buildCron, getNextRuns, validateCron, type CronParts } from './logic';
const everyMinute: CronParts = { minute: '*', hour: '*', dayOfMonth: '*', month: '*', dayOfWeek: '*' };
describe('cron expression builder', () => {
  it('builds a valid five-field expression', () => {
    expect(validateCron({ ...everyMinute, minute: '*/15' })).toEqual({ ok: true, expression: '*/15 * * * *' });
  });
  it('rejects out-of-range values and malformed steps', () => {
    expect(validateCron({ ...everyMinute, minute: '60' }).ok).toBe(false);
    expect(validateCron({ ...everyMinute, hour: '*/0' }).ok).toBe(false);
    expect(validateCron({ ...everyMinute, month: '2-13' }).ok).toBe(false);
  });
  it('supports lists, ranges, and steps', () => {
    expect(validateCron({ ...everyMinute, minute: '0,15,30-45/15' }).ok).toBe(true);
  });
  it('maps Sunday 7 to Sunday 0 when matching', () => {
    const sunday: CronParts = { minute: '0', hour: '0', dayOfMonth: '*', month: '*', dayOfWeek: '7' };
    const next = getNextRuns(sunday, 1, new Date('2026-11-30T23:59:00'));
    expect(new Date(next[0]).getUTCDay()).toBe(0);
  });
  it('returns upcoming instants in ISO format', () => {
    const result = buildCron({ ...everyMinute, minute: '0', hour: '12' },  new Date('2026-01-01T11:59:00'));
    expect(result.ok).toBe(true);
    if (result.ok) expect(result.nextRuns[0]).toBe('2026-01-01T12:00:00.000Z');
  });
});
