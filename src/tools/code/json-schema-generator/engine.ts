export interface JsonSchema {
  $schema?: string;
  type?: string;
  properties?: Record<string, JsonSchema>;
  required?: string[];
  items?: JsonSchema;
  anyOf?: JsonSchema[];
  enum?: Array<string | number | boolean | null>;
  additionalProperties?: boolean;
  [key: string]: unknown;
}

export interface JsonSchemaOptions {
  inferEnums?: boolean;
  additionalProperties?: boolean;
}

export interface JsonSchemaResult {
  schema: JsonSchema;
  json: string;
}

const MAX_INPUT_LENGTH = 1_048_576;
const MAX_DEPTH = 64;
const MAX_NODES = 100_000;
const MAX_ENUM_VALUES = 30;

function stable(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(stable).join(',')}]`;
  if (value && typeof value === 'object') {
    return `{${Object.keys(value as Record<string, unknown>).sort().map(key => `${JSON.stringify(key)}:${stable((value as Record<string, unknown>)[key])}`).join(',')}}`;
  }
  return JSON.stringify(value) ?? 'null';
}

function valueType(value: unknown): string {
  if (value === null) return 'null';
  if (Array.isArray(value)) return 'array';
  if (typeof value === 'number') return Number.isInteger(value) ? 'integer' : 'number';
  if (typeof value === 'object') return 'object';
  return typeof value;
}

function infer(values: unknown[], options: JsonSchemaOptions, depth: number, allowEnum = false, state = { nodes: 0 }): JsonSchema {
  state.nodes += Math.max(1, values.length);
  if (state.nodes > MAX_NODES) throw new Error('Document exceeds the processing limit.');
  if (depth > MAX_DEPTH) throw new Error('Document exceeds the maximum nesting limit.');
  if (!values.length) return {};

  const nonNull = values.filter(value => value !== null);
  if (nonNull.length && nonNull.every(value => typeof value === 'object' && !Array.isArray(value))) {
    const objects = nonNull as Array<Record<string, unknown>>;
    const keys = [...new Set(objects.flatMap(object => Object.keys(object)))];
    const properties: Record<string, JsonSchema> = Object.create(null) as Record<string, JsonSchema>;
    for (const key of keys) {
      const present = objects.filter(object => Object.prototype.hasOwnProperty.call(object, key));
      properties[key] = infer(present.map(object => object[key]), options, depth + 1, false, state);
    }
    const schema: JsonSchema = { type: 'object', properties };
    const required = keys.filter(key => objects.every(object => Object.prototype.hasOwnProperty.call(object, key)));
    if (required.length) schema.required = required;
    if (options.additionalProperties === false) schema.additionalProperties = false;
    if (nonNull.length !== values.length) return { anyOf: [schema, { type: 'null' }] };
    return schema;
  }

  if (nonNull.length && nonNull.every(Array.isArray)) {
    const items = nonNull.flatMap(value => value as unknown[]);
    const schema: JsonSchema = { type: 'array', items: items.length ? infer(items, options, depth + 1, true, state) : {} };
    if (nonNull.length !== values.length) return { anyOf: [schema, { type: 'null' }] };
    return schema;
  }

  const variants = new Map<string, JsonSchema>();
  for (const value of values) {
    const type = valueType(value);
    let schema: JsonSchema;
    if (type === 'object') {
      schema = { type: 'object', properties: {} };
      if (options.additionalProperties === false) schema.additionalProperties = false;
    } else if (type === 'array') {
      schema = { type: 'array', items: {} };
    } else {
      schema = { type };
    }
    variants.set(stable(schema), schema);
  }
  const uniqueValues = [...new Map(values.map(value => [stable(value), value])).values()];
  if (allowEnum && options.inferEnums && uniqueValues.length > 1 && uniqueValues.length <= MAX_ENUM_VALUES && uniqueValues.every(value => value === null || ['string', 'number', 'boolean'].includes(typeof value))) {
    return { enum: uniqueValues as Array<string | number | boolean | null> };
  }
  const schemas = [...variants.values()];
  if (schemas.some(schema => schema.type === 'number') && schemas.some(schema => schema.type === 'integer')) {
    const normalized = schemas.filter(schema => schema.type !== 'integer');
    if (normalized.length === 1) return normalized[0];
    return { anyOf: normalized };
  }
  if (schemas.length === 1) return schemas[0];
  return { anyOf: schemas };
}

export function generateJsonSchema(source: string, options: JsonSchemaOptions = {}): JsonSchemaResult {
  if (new TextEncoder().encode(source).byteLength > MAX_INPUT_LENGTH) throw new Error('Input exceeds the 1 MB limit.');
  let value: unknown;
  try {
    value = JSON.parse(source);
  } catch {
    throw new Error('Invalid JSON. Check the input syntax.');
  }
  const inferred = infer([value], options, 0);
  const schema: JsonSchema = {
    $schema: 'https://json-schema.org/draft/2020-12/schema',
    ...inferred
  };
  const json = JSON.stringify(schema, null, 2);
  return { schema, json };
}
