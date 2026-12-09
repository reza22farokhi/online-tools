import { describe, expect, it } from 'vitest';
import { inspectOpenApi } from '../../src/tools/code/openapi-inspector/engine';

describe('OpenAPI Inspector', () => {
  it('summarizes OpenAPI 3 operations and methods', () => {
    const result = inspectOpenApi(JSON.stringify({
      openapi: '3.1.0', info: { title: 'Pet API', version: '1.0.0' },
      paths: { '/pets': { get: { summary: 'List pets', responses: { '200': { description: 'OK' } } }, post: { responses: { '201': { description: 'Created' } } } } }
    }));
    expect(result.valid).toBe(true);
    expect(result.version).toBe('3.1.0');
    expect(result.operations).toHaveLength(2);
    expect(result.operations.map(operation => operation.method)).toEqual(['GET', 'POST']);
  });

  it('directs YAML input to the local YAML-to-JSON converter', () => {
    const result = inspectOpenApi('openapi: 3.0.3\ninfo:\n  title: Demo\n');
    expect(result.valid).toBe(false);
    expect(result.issues[0].code).toBe('unsupported-format');
  });

  it('reports missing required OpenAPI fields', () => {
    const result = inspectOpenApi('{"openapi":"3.0.0","paths":{}}');
    expect(result.valid).toBe(false);
    expect(result.issues.map(issue => issue.code)).toContain('missing-info');
  });

  it('rejects unsupported specification versions', () => {
    const result = inspectOpenApi('{"swagger":"2.0","info":{"title":"Old","version":"1"},"paths":{}}');
    expect(result.valid).toBe(false);
    expect(result.issues.map(issue => issue.code)).toContain('unsupported-version');
  });

  it('detects path parameters that are not declared', () => {
    const result = inspectOpenApi(JSON.stringify({
      openapi: '3.0.0', info: { title: 'Demo', version: '1' },
      paths: { '/users/{userId}': { get: { responses: { '200': { description: 'OK' } } } } }
    }));
    expect(result.issues.map(issue => issue.code)).toContain('missing-path-parameter');
  });

  it('rejects malformed or oversized input safely', () => {
    expect(inspectOpenApi('{bad').issues[0].code).toBe('parse-error');
    expect(inspectOpenApi('x'.repeat(1_048_577)).issues[0].code).toBe('input-too-large');
  });
});
