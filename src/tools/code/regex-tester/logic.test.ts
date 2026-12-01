import { describe, expect, it } from 'vitest';
import { MAX_INPUT_LENGTH, MAX_MATCHES, MAX_PATTERN_LENGTH, testRegex } from './logic';

describe('regex tester', () => {
  it('returns global matches with indexes and named capture groups', () => {
    const result = testRegex('(?<word>[a-z]+)', 'g', 'one 2 two');
    expect(result.ok).toBe(true);
    expect(result.matches.map(match => match.value)).toEqual(['one', 'two']);
    expect(result.matches[1].groups?.word).toBe('two');
    expect(result.matches[1].index).toBe(6);
  });

  it('returns only the first match without the global flag', () => {
    const result = testRegex('a', '', 'aba');
    expect(result.matches.map(match => match.index)).toEqual([0]);
  });

  it('rejects unsupported and duplicate flags instead of silently ignoring them', () => {
    expect(testRegex('a', 'z', 'a').ok).toBe(false);
    expect(testRegex('a', 'gg', 'a').ok).toBe(false);
  });

  it('reports invalid regular-expression syntax', () => {
    expect(testRegex('[', 'g', 'abc').ok).toBe(false);
  });

  it('advances zero-width Unicode matches by a full code point', () => {
    const result = testRegex('(?=.)', 'gu', '😀a');
    expect(result.matches.map(match => match.index)).toEqual([0, 2]);
  });

  it('enforces pattern and input size limits', () => {
    expect(testRegex('a'.repeat(MAX_PATTERN_LENGTH + 1), 'g', 'a').ok).toBe(false);
    expect(testRegex('a', 'g', 'a'.repeat(MAX_INPUT_LENGTH + 1)).ok).toBe(false);
  });

  it('caps result size and reports when more matches remain', () => {
    const result = testRegex('a', 'g', 'a'.repeat(MAX_MATCHES + 1));
    expect(result.matches).toHaveLength(MAX_MATCHES);
    expect(result.truncated).toBe(true);
  });

  it('does not report truncation when the result count is exactly the limit', () => {
    const result = testRegex('a', 'g', 'a'.repeat(MAX_MATCHES));
    expect(result.matches).toHaveLength(MAX_MATCHES);
    expect(result.truncated).toBe(false);
  });
});
