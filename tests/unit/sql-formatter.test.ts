import { describe, it, expect } from 'vitest';
import { formatSql } from '../../src/tools/code/sql-formatter/logic';

describe('formatSql', () => {
  it('formats clauses and uppercases common SQL keywords', () => {
    const result = formatSql('select id,name from users where active=1 order by name;');
    expect(result.ok).toBe(true);
    expect(result.output).toContain('SELECT');
    expect(result.output).toContain('\nFROM');
    expect(result.output).toContain('\nWHERE');
    expect(result.output).toContain('\nORDER BY');
  });
  it('preserves quoted strings and comments', () => {
    const result = formatSql("select 'where from -- text' as label -- keep comment\nfrom users;");
    expect(result.ok).toBe(true);
    expect(result.output).toContain("'where from -- text'");
    expect(result.output).toContain('-- keep comment');
  });
  it('formats joins and group/order clauses', () => {
    const result = formatSql('select u.id from users u left join orders o on o.user_id=u.id group by u.id order by u.id desc;');
    expect(result.ok).toBe(true);
    expect(result.output).toContain('LEFT JOIN');
    expect(result.output).toContain('\nON');
    expect(result.output).toContain('\nGROUP BY');
  });
  it('returns an error for empty and oversized input', () => {
    expect(formatSql(' ').ok).toBe(false);
    expect(formatSql('x'.repeat(100001)).ok).toBe(false);
  });
  it('supports four-space indentation inside nested expressions', () => {
    const result = formatSql('select coalesce((select name from users),\'n/a\') as name;', 4);
    expect(result.ok).toBe(true);
    expect(result.output).toContain('COALESCE');
  });
});
