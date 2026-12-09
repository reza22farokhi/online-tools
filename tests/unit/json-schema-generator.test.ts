import { describe, expect, it } from 'vitest';
import { generateJsonSchema } from '../../src/tools/code/json-schema-generator/engine';

describe('JSON Schema Generator', () => {
  it('generates a draft 2020-12 schema for nested objects and arrays', () => {
    const result = generateJsonSchema('{"user":{"id":7,"name":"Ada"},"roles":["admin","editor"],"active":true}');
    expect(result.schema.$schema).toBe('https://json-schema.org/draft/2020-12/schema');
    expect(result.schema.type).toBe('object');
    expect(result.schema.properties.user.properties.id.type).toBe('integer');
    expect(result.schema.properties.roles.items.type).toBe('string');
    expect(result.schema.required).toEqual(['user', 'roles', 'active']);
  });

  it('merges object samples and marks only consistently present fields as required', () => {
    const result = generateJsonSchema('[{"id":1,"name":"A"},{"id":2,"active":true}]');
    const item = result.schema.items;
    expect(item.properties.id.type).toBe('integer');
    expect(item.properties.name.type).toBe('string');
    expect(item.properties.active.type).toBe('boolean');
    expect(item.required).toEqual(['id']);
  });

  it('supports nullable and mixed array item types', () => {
    const result = generateJsonSchema('{"values":[1,"two",null]}');
    expect(result.schema.properties.values.items.anyOf).toHaveLength(3);
  });

  it('represents nullable nested objects and arrays as valid unions', () => {
    const result = generateJsonSchema('[{\"profile\":{\"id\":1}},{\"profile\":null}]');
    expect(result.schema.items?.properties?.profile?.anyOf).toEqual([{ type: 'object', properties: { id: { type: 'integer' } }, required: ['id'] }, { type: 'null' }]);
  });

  it('can infer enums from primitive arrays', () => {
    const result = generateJsonSchema('{"status":["new","done","new"]}', { inferEnums: true });
    expect(result.schema.properties.status.items.enum).toEqual(['new', 'done']);
  });

  it('can disallow additional object properties', () => {
    const result = generateJsonSchema('{"id":1}', { additionalProperties: false });
    expect(result.schema.additionalProperties).toBe(false);
  });

  it('preserves dangerous-looking JSON property names without prototype mutation', () => {
    const result = generateJsonSchema('{\"__proto__\":{\"polluted\":true},\"constructor\":\"safe\"}');
    expect(Object.prototype.hasOwnProperty.call(result.schema.properties, '__proto__')).toBe(true);
    expect(result.schema.properties?.['__proto__']?.properties?.polluted?.type).toBe('boolean');
    expect(({} as Record<string, unknown>).polluted).toBeUndefined();
  });

  it('rejects invalid JSON and oversized input with safe errors', () => {
    expect(() => generateJsonSchema('{bad')).toThrow('Invalid JSON');
    expect(() => generateJsonSchema(' '.repeat(1_048_577))).toThrow('Input exceeds');
    expect(() => generateJsonSchema(JSON.stringify(Array(100_001).fill(0)))).toThrow('processing limit');
  });

  it('rejects excessive nesting and returns valid JSON output', () => {
    let value: unknown = 'leaf';
    for (let i = 0; i < 70; i++) value = { child: value };
    expect(() => generateJsonSchema(JSON.stringify(value))).toThrow('nesting limit');
    const result = generateJsonSchema('{"ok":true}');
    expect(() => JSON.parse(result.json)).not.toThrow();
  });
});
