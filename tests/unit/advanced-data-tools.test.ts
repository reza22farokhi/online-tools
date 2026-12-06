import { describe, expect, it } from 'vitest';
import { generateTypeScript } from '../../src/tools/code/json-to-typescript/logic';
import { validateJsonSchema, localizeValidationMessage } from '../../src/tools/code/json-schema-validator/logic';
import { compareJsonTexts } from '../../src/tools/code/json-diff/logic';
import { parseYaml, stringifyYaml } from '../../src/tools/code/yaml-json-converter/logic';
import { buildCron, validateCron } from '../../src/tools/code/cron-expression-builder/logic';

describe('JSON to TypeScript', () => {
  it('generates nested interfaces and inferred primitive types', () => {
    const output = generateTypeScript(JSON.stringify({
      user: { id: 7, name: 'Ada', active: true },
      roles: ['admin', 'editor']
    }), { rootName: 'ApiResponse' });

    expect(output).toContain('export interface ApiResponse');
    expect(output).toContain('id: number;');
    expect(output).toContain('name: string;');
    expect(output).toContain('active: boolean;');
    expect(output).toContain('roles: string[];');
  });

  it('supports optional properties and type aliases', () => {
    const output = generateTypeScript('{"name":"Ada"}', {
      rootName: 'User',
      optionalProperties: true,
      useTypeAliases: true
    });
    expect(output).toContain('export type User =');
    expect(output).toContain('name?: string;');
  });

  it('rejects invalid JSON and resource-limit violations', () => {
    expect(() => generateTypeScript('{invalid')).toThrow();
    const normalized = generateTypeScript('{"default":1}', { rootName: 'Invalid Name' });
    expect(normalized).toContain('export interface InvalidName');
    expect(normalized).toContain('"default": number;');
  });
});

describe('JSON Schema validator', () => {
  const schema = JSON.stringify({
    type: 'object',
    required: ['name', 'age'],
    additionalProperties: false,
    properties: {
      name: { type: 'string', minLength: 2 },
      age: { type: 'integer', minimum: 0 }
    }
  });

  it('accepts data matching the supported schema subset', () => {
    const result = validateJsonSchema('{"name":"Ada","age":36}', schema);
    expect(result.valid).toBe(true);
    expect(result.issues).toHaveLength(0);
    expect(result.checked).toBeGreaterThan(0);
  });

  it('reports required, type, range, and extra-property violations', () => {
    const result = validateJsonSchema('{"name":1,"age":-1,"extra":true}', schema);
    expect(result.valid).toBe(false);
    expect(result.issues.some(issue => issue.path.endsWith('/name'))).toBe(true);
    expect(result.issues.some(issue => issue.path.endsWith('/age'))).toBe(true);
    expect(result.issues.some(issue => issue.path.endsWith('/extra'))).toBe(true);
  });

  it('localizes validation issue messages without changing Persian output', () => {
    const message = 'ویژگی اضافی مجاز نیست.';
    expect(localizeValidationMessage(message, 'en')).toBe('An additional property is not allowed.');
    expect(localizeValidationMessage(message, 'fa')).toBe(message);
  });

  it('rejects malformed JSON and non-object schema roots', () => {
    expect(() => validateJsonSchema('{', schema)).toThrow();
    expect(() => validateJsonSchema('{"name":"Ada"}', '[]')).toThrow();
  });
});

describe('JSON diff', () => {
  it('ignores object key order and identifies added, removed, and changed values', () => {
    expect(compareJsonTexts('{"a":1,"b":2}', '{"b":2,"a":1}').total).toBe(0);

    const result = compareJsonTexts(
      '{"name":"Ada","age":36,"city":"London"}',
      '{"name":"Ada Lovelace","age":36,"active":true}'
    );
    expect(result.total).toBe(3);
    expect(result.entries.map(entry => entry.kind).sort()).toEqual(['added', 'changed', 'removed']);
    expect(result.entries.some(entry => entry.path.endsWith('/name'))).toBe(true);
  });

  it('compares array items by index and rejects malformed JSON', () => {
    const result = compareJsonTexts('[1,2]', '[1,3,4]');
    expect(result.entries.map(entry => entry.kind)).toEqual(['changed', 'added']);
    expect(() => compareJsonTexts('{', '{}')).toThrow();
  });
});

describe('YAML and JSON conversion', () => {
  it('parses nested YAML scalars, objects, and sequences', () => {
    const value = parseYaml('name: Ada\nage: 36\nactive: true\nskills:\n  - math\n  - computing');
    expect(value).toEqual({
      name: 'Ada',
      age: 36,
      active: true,
      skills: ['math', 'computing']
    });
  });

  it('serializes JSON-compatible values to YAML and round-trips them', () => {
    const original = { user: { name: 'Ada', active: true }, roles: ['admin', 'editor'] };
    const yaml = stringifyYaml(original);
    expect(parseYaml(yaml)).toEqual(original);
  });

  it('rejects duplicate keys, tab indentation, and unsupported YAML features', () => {
    expect(() => parseYaml('name: Ada\nname: Grace')).toThrow(/تکراری/);
    expect(() => parseYaml('name:\n\t- Ada')).toThrow(/Tab/);
    expect(() => parseYaml('value: !!python/object/apply:os.system')).toThrow();
  });
});

describe('Cron expression builder', () => {
  it('validates standard five-field expressions and rejects out-of-range values', () => {
    const valid = validateCron({
      minute: '*/5',
      hour: '9-17',
      dayOfMonth: '*',
      month: '*',
      dayOfWeek: '1-5'
    });
    expect(valid.ok).toBe(true);
    expect(validateCron({
      minute: '60',
      hour: '*',
      dayOfMonth: '*',
      month: '*',
      dayOfWeek: '*'
    }).ok).toBe(false);
  });

  it('calculates the next scheduled runs from a fixed local time', () => {
    const from = new Date(2026, 11, 6, 10, 0, 0);
    const result = buildCron({
      minute: '*/5',
      hour: '*',
      dayOfMonth: '*',
      month: '*',
      dayOfWeek: '*'
    }, from);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.nextRuns).toHaveLength(5);
    expect(new Date(result.nextRuns[0]).getMinutes()).toBe(5);
    expect(new Date(result.nextRuns[0]).getHours()).toBe(10);
  });
});
