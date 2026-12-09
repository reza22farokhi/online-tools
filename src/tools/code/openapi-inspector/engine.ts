
export type OpenApiIssue = { code: string; severity: 'error' | 'warning'; message: string; location?: string };
export type OpenApiOperation = { method: string; path: string; summary: string; operationId: string; tags: string[]; parameters: number; responses: string[] };
export type OpenApiInspection = { valid: boolean; version: string; title: string; apiVersion: string; serverCount: number; operations: OpenApiOperation[]; issues: OpenApiIssue[] };

const MAX_INPUT_BYTES = 1_048_576;
const METHODS = new Set(['get', 'put', 'post', 'delete', 'options', 'head', 'patch', 'trace']);
const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null && !Array.isArray(value);

export function inspectOpenApi(source: string): OpenApiInspection {
  const issues: OpenApiIssue[] = [];
  const empty = (code: string, message: string): OpenApiInspection => ({ valid: false, version: '', title: '', apiVersion: '', serverCount: 0, operations: [], issues: [{ code, severity: 'error', message }] });
  if (new TextEncoder().encode(source).byteLength > MAX_INPUT_BYTES) return empty('input-too-large', 'Input exceeds the 1 MB safety limit.');
  let document: unknown;
  try {
    const trimmed = source.trim();
    if (!trimmed) return empty('parse-error', 'The document is empty.');
    if (!trimmed.startsWith('{')) return empty('unsupported-format', 'Paste an OpenAPI JSON document. Convert YAML to JSON with the YAML to JSON tool first.');
    document = JSON.parse(trimmed);
  } catch (error) {
    return empty('parse-error', error instanceof Error ? error.message.slice(0, 240) : 'Unable to parse JSON.');
  }
  if (!isRecord(document)) return empty('invalid-document', 'The OpenAPI document must be an object.');

  const version = typeof document.openapi === 'string' ? document.openapi : '';
  if (!/^3\.(0|1)\.\d+(?:[-+].*)?$/.test(version)) issues.push({ code: 'unsupported-version', severity: 'error', message: 'Only OpenAPI 3.0 and 3.1 documents are supported.' });
  const info = isRecord(document.info) ? document.info : null;
  if (!info) issues.push({ code: 'missing-info', severity: 'error', message: 'The required info object is missing.' });
  if (!info || typeof info.title !== 'string' || !info.title.trim()) issues.push({ code: 'missing-title', severity: 'error', message: 'The API title is required.' });
  if (!info || typeof info.version !== 'string' || !info.version.trim()) issues.push({ code: 'missing-api-version', severity: 'error', message: 'The API version in info.version is required.' });
  const paths = isRecord(document.paths) ? document.paths : null;
  if (!paths) issues.push({ code: 'missing-paths', severity: 'error', message: 'The required paths object is missing.' });
  const operations: OpenApiOperation[] = [];
  if (paths) {
    for (const [path, pathItemValue] of Object.entries(paths)) {
      if (!path.startsWith('/')) issues.push({ code: 'invalid-path', severity: 'error', message: 'Path keys must start with /. ', location: `paths.${path}` });
      if (!isRecord(pathItemValue)) { issues.push({ code: 'invalid-path-item', severity: 'error', message: 'Path item must be an object.', location: `paths.${path}` }); continue; }
      const pathParameters = Array.isArray(pathItemValue.parameters) ? pathItemValue.parameters : [];
      for (const [method, operationValue] of Object.entries(pathItemValue)) {
        if (!METHODS.has(method)) continue;
        if (!isRecord(operationValue)) { issues.push({ code: 'invalid-operation', severity: 'error', message: 'Operation must be an object.', location: `paths.${path}.${method}` }); continue; }
        const parameters = [...pathParameters, ...(Array.isArray(operationValue.parameters) ? operationValue.parameters : [])];
        const declared = new Set(parameters.filter(isRecord).filter(parameter => parameter.in === 'path' && typeof parameter.name === 'string').map(parameter => parameter.name as string));
        for (const match of path.matchAll(/\{([^{}]+)\}/g)) if (!declared.has(match[1])) issues.push({ code: 'missing-path-parameter', severity: 'error', message: `Path parameter "${match[1]}" is not declared.`, location: `paths.${path}.${method}` });
        const responses = isRecord(operationValue.responses) ? Object.keys(operationValue.responses) : [];
        if (!responses.length) issues.push({ code: 'missing-responses', severity: 'warning', message: 'Operation has no response definitions.', location: `paths.${path}.${method}` });
        operations.push({ method: method.toUpperCase(), path, summary: typeof operationValue.summary === 'string' ? operationValue.summary : '', operationId: typeof operationValue.operationId === 'string' ? operationValue.operationId : '', tags: Array.isArray(operationValue.tags) ? operationValue.tags.filter((tag): tag is string => typeof tag === 'string') : [], parameters: parameters.length, responses });
      }
    }
  }
  if (!operations.length) issues.push({ code: 'no-operations', severity: 'warning', message: 'No HTTP operations were found in paths.' });
  const servers = Array.isArray(document.servers) ? document.servers : [];
  return { valid: !issues.some(issue => issue.severity === 'error'), version, title: info && typeof info.title === 'string' ? info.title : '', apiVersion: info && typeof info.version === 'string' ? info.version : '', serverCount: servers.length, operations, issues };
}
