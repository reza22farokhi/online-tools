import { describe, expect, it } from 'vitest';
import { evaluateJsonPath } from '../../src/tools/code/jsonpath-explorer/engine';

const data = { store: { books: [{ title: 'A', price: 12 }, { title: 'B', price: 8 }], nested: { price: 5 } } };

describe('JSONPath Explorer', () => {
  it('selects nested properties and wildcard array values', () => {
    expect(evaluateJsonPath(data, '$.store.books[*].title').map(x => x.value)).toEqual(['A', 'B']);
  });
  it('filters array entries with numeric comparisons', () => {
    expect(evaluateJsonPath(data, '$.store.books[?(@.price < 10)]').map(x => x.value)).toEqual([{ title: 'B', price: 8 }]);
  });
  it('finds matching properties recursively', () => {
    expect(evaluateJsonPath(data, '$..price').map(x => x.value)).toEqual([12, 8, 5]);
  });
  it('supports negative array indexes', () => {
    expect(evaluateJsonPath(data, '$.store.books[-1].title')[0].value).toBe('B');
  });
  it('rejects executable or unsupported filter expressions', () => {
    expect(() => evaluateJsonPath(data, '$.store.books[?(@.price < 10 && true)]')).toThrow();
  });
  it('stops recursive traversal at a safe nesting depth', () => {
    let nested: unknown = 'leaf';
    for (let i = 0; i < 66; i++) nested = { child: nested };
    expect(() => evaluateJsonPath(nested, '$..child')).toThrow('عمق داده');
  });
  it('requires a root selector and bounds expression length', () => {
    expect(() => evaluateJsonPath(data, 'store.books')).toThrow();
    expect(() => evaluateJsonPath(data, '$' + '.a'.repeat(300))).toThrow();
  });
});
