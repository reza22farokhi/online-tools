export interface ValidationIssue { path: string; message: string; }
export interface ValidationResult { valid: boolean; issues: ValidationIssue[]; checked: number; }
const MAX_INPUT = 100_000;
const MAX_DEPTH = 30;
const MAX_ISSUES = 100;
const MAX_VALIDATION_WORK = 5_000;
const EN_MESSAGES: Record<string, string> = {
  'ساختار JSON بیش از ۲۰٬۰۰۰ گره دارد.': 'JSON structure exceeds the 20,000-node limit.',
  'عمق ساختار JSON بیش از ۱۰۰ سطح است.': 'JSON structure exceeds the 100-level depth limit.',
  'هر ورودی باید حداکثر ۱۰۰٬۰۰۰ کاراکتر باشد.': 'Each input must be 100,000 characters or fewer.',
  'JSON ورودی معتبر نیست.': 'Input JSON is invalid.',
  'JSON Schema معتبر نیست.': 'JSON Schema is invalid.',
  'ریشه Schema باید یک شیء یا مقدار بولی باشد.': 'The schema root must be an object or boolean.',
  'تعداد عملیات اعتبارسنجی از سقف ۵٬۰۰۰ عبور کرد.': 'Validation exceeded the 5,000-operation limit.',
  'حداکثر عمق بررسی مجاز رد شد.': 'Maximum validation depth exceeded.',
  'این مقدار با schema ممنوع شده است.': 'This value is prohibited by the schema.',
  'تعریف schema نامعتبر است.': 'Invalid schema definition.',
  'نوع داده با type تعریف‌شده مطابقت ندارد.': 'The value type does not match the schema type.',
  'مقدار باید یکی از گزینه‌های enum باشد.': 'The value must match one of the enum options.',
  'مقدار با const تعریف‌شده برابر نیست.': 'The value does not match the schema const.',
  'طول متن کمتر از minLength است.': 'The string is shorter than minLength.',
  'طول متن بیشتر از maxLength است.': 'The string is longer than maxLength.',
  'متن با الگوی pattern مطابقت ندارد.': 'The string does not match the pattern.',
  'عبارت منظم pattern نامعتبر است.': 'The pattern regular expression is invalid.',
  'مقدار کمتر از minimum است.': 'The value is below minimum.',
  'مقدار بیشتر از maximum است.': 'The value exceeds maximum.',
  'تعریف multipleOf باید عددی بزرگ‌تر از صفر باشد.': 'multipleOf must be greater than zero.',
  'مقدار باید مضرب multipleOf باشد.': 'The value must be a multiple of multipleOf.',
  'مقدار باید بزرگ‌تر از exclusiveMinimum باشد.': 'The value must be greater than exclusiveMinimum.',
  'مقدار باید کوچک‌تر از exclusiveMaximum باشد.': 'The value must be less than exclusiveMaximum.',
  'تعداد آیتم‌ها کمتر از minItems است.': 'The array has fewer items than minItems.',
  'تعداد آیتم‌ها بیشتر از maxItems است.': 'The array has more items than maxItems.',
  'آرایه باید آیتم‌های یکتا داشته باشد.': 'Array items must be unique.',
  'تعداد ویژگی‌ها کمتر از minProperties است.': 'The object has fewer properties than minProperties.',
  'تعداد ویژگی‌ها بیشتر از maxProperties است.': 'The object has more properties than maxProperties.',
  'ویژگی الزامی وجود ندارد.': 'A required property is missing.',
  'عبارت منظم patternProperties نامعتبر است.': 'A patternProperties regular expression is invalid.',
  'ویژگی اضافی مجاز نیست.': 'An additional property is not allowed.',
  'مقدار با هیچ‌یک از گزینه‌های anyOf مطابقت ندارد.': 'The value does not match any anyOf option.',
  'مقدار باید دقیقاً با یک گزینه oneOf مطابقت داشته باشد.': 'The value must match exactly one oneOf option.'
};

export function localizeValidationMessage(message: string, language: 'fa' | 'en'): string {
  return language === 'en' ? (EN_MESSAGES[message] ?? 'Validation failed. Check the JSON data and schema.') : message;
}
export const MAX_JSON_NODES = 20_000;
export const MAX_JSON_TREE_DEPTH = 100;
type Json = null | boolean | number | string | Json[] | { [key: string]: Json };
function assertJsonTreeLimits(root: Json): void {
  const stack: Array<{ value: Json; depth: number }> = [{ value: root, depth: 0 }];
  let nodes = 0;
  while (stack.length > 0) {
    const current = stack.pop()!;
    nodes++;
    if (nodes > MAX_JSON_NODES) throw new Error('ساختار JSON بیش از ۲۰٬۰۰۰ گره دارد.');
    if (current.depth > MAX_JSON_TREE_DEPTH) throw new Error('عمق ساختار JSON بیش از ۱۰۰ سطح است.');
    if (Array.isArray(current.value)) {
      for (const child of current.value) stack.push({ value: child, depth: current.depth + 1 });
    } else if (current.value !== null && typeof current.value === 'object') {
      for (const child of Object.values(current.value)) stack.push({ value: child, depth: current.depth + 1 });
    }
  }
}
function typeMatches(value: Json, type: string): boolean {
  switch (type) {
    case 'null': return value === null;
    case 'object': return value !== null && typeof value === 'object' && !Array.isArray(value);
    case 'array': return Array.isArray(value);
    case 'string': return typeof value === 'string';
    case 'number': return typeof value === 'number' && Number.isFinite(value);
    case 'integer': return typeof value === 'number' && Number.isInteger(value);
    case 'boolean': return typeof value === 'boolean';
    default: return true;
  }
}
function escapePointerSegment(value: string): string { return value.replace(/~/g, '~0').replace(/\//g, '~1'); }
function stable(value: Json): string {
  if (Array.isArray(value)) return '[' + value.map(stable).join(',') + ']';
  if (value !== null && typeof value === 'object') return '{' + Object.keys(value).sort().map(k => JSON.stringify(k) + ':' + stable(value[k])).join(',') + '}';
  return JSON.stringify(value) ?? 'undefined';
}
export function validateJsonSchema(dataText: string, schemaText: string): ValidationResult {
  if (dataText.length > MAX_INPUT || schemaText.length > MAX_INPUT) throw new Error('هر ورودی باید حداکثر ۱۰۰٬۰۰۰ کاراکتر باشد.');
  let data: Json; let schema: Json;
  try { data = JSON.parse(dataText) as Json; } catch { throw new Error('JSON ورودی معتبر نیست.'); }
  try { schema = JSON.parse(schemaText) as Json; } catch { throw new Error('JSON Schema معتبر نیست.'); }
  assertJsonTreeLimits(data);
  assertJsonTreeLimits(schema);
  if (schema === null || Array.isArray(schema)) throw new Error('ریشه Schema باید یک شیء یا مقدار بولی باشد.');
  const issues: ValidationIssue[] = [];
  let checked = 0;
  let validationWork = 0;
  const add = (path: string, message: string) => { if (issues.length < MAX_ISSUES) issues.push({ path, message }); };
  const visit = (value: Json, rule: Json, path: string, depth: number): void => {
    validationWork++;
    if (validationWork > MAX_VALIDATION_WORK) throw new Error('تعداد عملیات اعتبارسنجی از سقف ۵٬۰۰۰ عبور کرد.');
    checked++;
    if (depth > MAX_DEPTH) { add(path, 'حداکثر عمق بررسی مجاز رد شد.'); return; }
    if (rule === true || rule === null) return;
    if (rule === false) { add(path, 'این مقدار با schema ممنوع شده است.'); return; }
    if (typeof rule !== 'object' || Array.isArray(rule)) { add(path, 'تعریف schema نامعتبر است.'); return; }
    const s = rule as Record<string, Json>;
    const types = Array.isArray(s.type) ? s.type : (typeof s.type === 'string' ? [s.type] : []);
    if (types.length && !types.some(t => typeof t === 'string' && typeMatches(value, t))) {
      add(path, 'نوع داده با type تعریف‌شده مطابقت ندارد.'); return;
    }
    if (Array.isArray(s.enum) && !s.enum.some(x => stable(x) === stable(value))) add(path, 'مقدار باید یکی از گزینه‌های enum باشد.');
    if ('const' in s && stable(s.const) !== stable(value)) add(path, 'مقدار با const تعریف‌شده برابر نیست.');
    if (typeof value === 'string') {
      if (typeof s.minLength === 'number' && [...value].length < s.minLength) add(path, 'طول متن کمتر از minLength است.');
      if (typeof s.maxLength === 'number' && [...value].length > s.maxLength) add(path, 'طول متن بیشتر از maxLength است.');
      if (typeof s.pattern === 'string') {
        try { if (!new RegExp(s.pattern, 'u').test(value)) add(path, 'متن با الگوی pattern مطابقت ندارد.'); }
        catch { add(path, 'عبارت منظم pattern نامعتبر است.'); }
      }
    }
    if (typeof value === 'number') {
      if (typeof s.minimum === 'number' && value < s.minimum) add(path, 'مقدار کمتر از minimum است.');
      if (typeof s.maximum === 'number' && value > s.maximum) add(path, 'مقدار بیشتر از maximum است.');
      if (typeof s.multipleOf === 'number') {
        if (s.multipleOf <= 0) add(path, 'تعریف multipleOf باید عددی بزرگ‌تر از صفر باشد.');
        else { const quotient = value / s.multipleOf; if (Math.abs(quotient - Math.round(quotient)) > 1e-10 * Math.max(1, Math.abs(quotient))) add(path, 'مقدار باید مضرب multipleOf باشد.'); }
      }
      if (typeof s.exclusiveMinimum === 'number' && value <= s.exclusiveMinimum) add(path, 'مقدار باید بزرگ‌تر از exclusiveMinimum باشد.');
      if (typeof s.exclusiveMaximum === 'number' && value >= s.exclusiveMaximum) add(path, 'مقدار باید کوچک‌تر از exclusiveMaximum باشد.');
    }
    if (Array.isArray(value)) {
      if (typeof s.minItems === 'number' && value.length < s.minItems) add(path, 'تعداد آیتم‌ها کمتر از minItems است.');
      if (typeof s.maxItems === 'number' && value.length > s.maxItems) add(path, 'تعداد آیتم‌ها بیشتر از maxItems است.');
      if (s.uniqueItems === true && new Set(value.map(stable)).size !== value.length) add(path, 'آرایه باید آیتم‌های یکتا داشته باشد.');
      if (s.items !== undefined) value.forEach((item, i) => visit(item, s.items!, path + '/' + i, depth + 1));
    }
    if (value !== null && typeof value === 'object' && !Array.isArray(value)) {
      const obj = value as Record<string, Json>;
      const keys = Object.keys(obj);
      if (typeof s.minProperties === 'number' && keys.length < s.minProperties) add(path, 'تعداد ویژگی‌ها کمتر از minProperties است.');
      if (typeof s.maxProperties === 'number' && keys.length > s.maxProperties) add(path, 'تعداد ویژگی‌ها بیشتر از maxProperties است.');
      if (Array.isArray(s.required)) for (const key of s.required) if (typeof key === 'string' && !Object.hasOwn(obj, key)) add(path + '/' + escapePointerSegment(key), 'ویژگی الزامی وجود ندارد.');
      const props = s.properties && typeof s.properties === 'object' && !Array.isArray(s.properties) ? s.properties as Record<string, Json> : {};
      const patternProps = s.patternProperties && typeof s.patternProperties === 'object' && !Array.isArray(s.patternProperties) ? s.patternProperties as Record<string, Json> : {};
      for (const [key, child] of Object.entries(obj)) {
        const childPath = path + '/' + escapePointerSegment(key);
        let matched = false;
        if (Object.hasOwn(props, key)) { matched = true; visit(child, props[key], childPath, depth + 1); }
        for (const [pattern, patternRule] of Object.entries(patternProps)) {
          try { if (new RegExp(pattern, 'u').test(key)) { matched = true; visit(child, patternRule, childPath, depth + 1); } }
          catch { add(path, 'عبارت منظم patternProperties نامعتبر است.'); }
        }
        if (!matched && s.additionalProperties === false) add(childPath, 'ویژگی اضافی مجاز نیست.');
        else if (!matched && s.additionalProperties && typeof s.additionalProperties === 'object') visit(child, s.additionalProperties, childPath, depth + 1);
      }
    }
    if (Array.isArray(s.allOf)) for (const child of s.allOf) visit(value, child, path, depth + 1);
    if (Array.isArray(s.anyOf)) {
      const matched = s.anyOf.some(child => validateSub(value, child, depth + 1));
      if (!matched) add(path, 'مقدار با هیچ‌یک از گزینه‌های anyOf مطابقت ندارد.');
    }
    if (Array.isArray(s.oneOf)) {
      const count = s.oneOf.filter(child => validateSub(value, child, depth + 1)).length;
      if (count !== 1) add(path, 'مقدار باید دقیقاً با یک گزینه oneOf مطابقت داشته باشد.');
    }
  };
  const validateSub = (value: Json, rule: Json, depth: number): boolean => {
    const before = issues.length;
    visit(value, rule, '', depth);
    const ok = issues.length === before;
    issues.splice(before);
    return ok;
  };
  visit(data, schema, '$', 0);
  return { valid: issues.length === 0, issues, checked };
}
