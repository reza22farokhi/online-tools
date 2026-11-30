import { describe, expect, it } from 'vitest';
import { buildSiteDoctorReport } from '../../scripts/site-doctor-reporter.mjs';

describe('buildSiteDoctorReport', () => {
  it('counts interrupted tests as failures and records skipped separately', () => {
    const report = buildSiteDoctorReport([
      { status: 'passed' }, { status: 'skipped' }, { status: 'interrupted' }
    ], '2026-11-30T00:00:00.000Z');
    expect(report).toMatchObject({ total: 3, passed: 1, failed: 1, skipped: 1, interrupted: 1 });
    expect(report.failures).toHaveLength(1);
  });
  it('counts failed and timed out tests as failures', () => {
    const report = buildSiteDoctorReport([{ status: 'failed' }, { status: 'timedOut' }]);
    expect(report.failed).toBe(2);
  });
});
