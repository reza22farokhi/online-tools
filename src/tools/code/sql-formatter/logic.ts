const MAX_SQL_LENGTH = 100_000;
const KEYWORDS = new Set((
  'select from where group by order by having limit offset fetch first distinct all as ' +
  'insert into values update set delete returning join inner left right full outer cross ' +
  'natural on using union intersect except case when then else end and or not null is ' +
  'like ilike in between exists any some true false create alter drop table view index ' +
  'primary key foreign references constraint unique check default nulls asc desc ' +
  'with recursive begin commit rollback explain analyze over partition rows range ' +
  'current row preceding following unbounded cast coalesce count sum avg min max'
).split(/\s+/).map(keyword => keyword.toUpperCase()));
const MAJOR = new Set(['SELECT','FROM','WHERE','GROUP BY','ORDER BY','HAVING','LIMIT','OFFSET','FETCH','INSERT INTO','VALUES','UPDATE','SET','DELETE FROM','RETURNING','UNION','INTERSECT','EXCEPT','WITH','CREATE','ON','ALTER','DROP']);
const JOIN_WORDS = new Set(['JOIN','INNER JOIN','LEFT JOIN','RIGHT JOIN','FULL JOIN','CROSS JOIN','LEFT OUTER JOIN','RIGHT OUTER JOIN','FULL OUTER JOIN']);

type Token = { value: string; kind: 'word'|'quoted'|'string'|'comment'|'symbol'|'number' };
function tokenize(sql: string): Token[] {
  const tokens: Token[] = [];
  let i = 0;
  while (i < sql.length) {
    const ch = sql[i];
    if (/\s/.test(ch)) { i++; continue; }
    if (ch === '-' && sql[i + 1] === '-') {
      const start = i; i += 2;
      while (i < sql.length && sql[i] !== '\n' && sql[i] !== '\r') i++;
      tokens.push({ value: sql.slice(start, i), kind: 'comment' }); continue;
    }
    if (ch === '/' && sql[i + 1] === '*') {
      const start = i; i += 2;
      while (i < sql.length && !(sql[i] === '*' && sql[i + 1] === '/')) i++;
      if (i < sql.length) i += 2;
      tokens.push({ value: sql.slice(start, i), kind: 'comment' }); continue;
    }
    if (ch === '#' ) {
      const start = i++;
      while (i < sql.length && sql[i] !== '\n' && sql[i] !== '\r') i++;
      tokens.push({ value: sql.slice(start, i), kind: 'comment' }); continue;
    }
    if (ch === "'" || ch === '"' || ch === '`') {
      const quote = ch, start = i++;
      while (i < sql.length) {
        if (sql[i] === quote) {
          if (sql[i + 1] === quote) { i += 2; continue; }
          i++; break;
        }
        if (sql[i] === '\\' && i + 1 < sql.length) { i += 2; continue; }
        i++;
      }
      tokens.push({ value: sql.slice(start, i), kind: quote === "'" ? 'string' : 'quoted' }); continue;
    }
    if (/[A-Za-z_]/.test(ch)) {
      const start = i++;
      while (i < sql.length && /[A-Za-z0-9_$]/.test(sql[i])) i++;
      tokens.push({ value: sql.slice(start, i), kind: 'word' }); continue;
    }
    if (/\d/.test(ch)) {
      const start = i++;
      while (i < sql.length && /[\d.eE+-]/.test(sql[i])) {
        if ((sql[i] === '+' || sql[i] === '-') && !/[eE]/.test(sql[i - 1])) break;
        i++;
      }
      tokens.push({ value: sql.slice(start, i), kind: 'number' }); continue;
    }
    const two = sql.slice(i, i + 2);
    if (['<=','>=','<>','!=','||','::','->','=>',':='].includes(two)) {
      tokens.push({ value: two, kind: 'symbol' }); i += 2; continue;
    }
    tokens.push({ value: ch, kind: 'symbol' }); i++;
  }
  return tokens;
}

export function formatSql(input: string, indentSize: 2 | 4 = 2): { ok: boolean; output: string; error?: string } {
  if (!input.trim()) return { ok: false, output: '', error: 'کوئری SQL خالی است.' };
  if (input.length > MAX_SQL_LENGTH) return { ok: false, output: '', error: 'حداکثر طول ورودی ۱۰۰٬۰۰۰ نویسه است.' };
  try {
    const tokens = tokenize(input);
    const lines: string[] = [];
    let line = '', depth = 0, previous = '';
    const pad = () => ' '.repeat(Math.max(0, depth) * indentSize);
    const flush = () => { const clean = line.trim(); if (clean) lines.push(pad() + clean); line = ''; };
    const append = (value: string, space = true) => {
      if (!line) line = value;
      else line += (space && !/[.(]$/.test(line) && !/^[,.)]/.test(value) ? ' ' : '') + value;
    };
    const newline = () => flush();
    const isWord = (t: Token) => t.kind === 'word' || t.kind === 'number' || t.kind === 'quoted' || t.kind === 'string';
    for (let i = 0; i < tokens.length; i++) {
      const token = tokens[i];
      let value = token.value;
      const upper = token.kind === 'word' ? value.toUpperCase() : value;
      const next = tokens[i + 1];
      const nextUpper = next?.kind === 'word' ? next.value.toUpperCase() : '';
      const twoWord = upper + (nextUpper ? ' ' + nextUpper : '');
      const threeWord = twoWord + (tokens[i + 2]?.kind === 'word' ? ' ' + tokens[i + 2].value.toUpperCase() : '');
      if (token.kind === 'word' && (['GROUP BY','ORDER BY','PARTITION BY'].includes(twoWord) || ['INSERT INTO','DELETE FROM','LEFT JOIN','RIGHT JOIN','FULL JOIN','INNER JOIN','CROSS JOIN','LEFT OUTER JOIN','RIGHT OUTER JOIN','FULL OUTER JOIN'].includes(twoWord))) {
        value = twoWord; i++;
        if (twoWord.endsWith('OUTER JOIN') && tokens[i + 1]?.kind === 'word' && tokens[i + 1].value.toUpperCase() === 'JOIN') { value += ' JOIN'; i++; }
      } else if (token.kind === 'word' && upper === 'LEFT' && nextUpper === 'OUTER' && tokens[i + 2]?.value.toUpperCase() === 'JOIN') {
        value = 'LEFT OUTER JOIN'; i += 2;
      } else if (token.kind === 'word' && upper === 'RIGHT' && nextUpper === 'OUTER' && tokens[i + 2]?.value.toUpperCase() === 'JOIN') {
        value = 'RIGHT OUTER JOIN'; i += 2;
      } else if (token.kind === 'word' && upper === 'FULL' && nextUpper === 'OUTER' && tokens[i + 2]?.value.toUpperCase() === 'JOIN') {
        value = 'FULL OUTER JOIN'; i += 2;
      } else if (token.kind === 'word' && KEYWORDS.has(upper)) value = upper;

      const normalized = value.toUpperCase();
      if (token.kind === 'comment') {
        if (line) flush();
        append(value, false); flush(); previous = 'comment'; continue;
      }
      if (normalized === 'AND' || normalized === 'OR') {
        flush(); append(normalized, false); previous = normalized; continue;
      }
      if (MAJOR.has(normalized) || JOIN_WORDS.has(normalized)) {
        flush(); append(normalized, false); previous = normalized; continue;
      }
      if (value === ',') {
        line = line.replace(/\s+$/, '') + ',';
        if (depth === 0) flush(); else append('', false);
        previous = ','; continue;
      }
      if (value === ';') { line = line.replace(/\s+$/, '') + ';'; flush(); previous = ';'; continue; }
      if (value === '(') {
        append('(', ['IN','VALUES','EXISTS','FROM'].includes(previous.toUpperCase())); depth++; previous = '('; continue;
      }
      if (value === ')') {
        depth = Math.max(0, depth - 1);
        append(')', false); previous = ')'; continue;
      }
      if (value === '.') { append('.', false); previous = '.'; continue; }
      if (['=','<','>','<=','>=','<>','!=','+','-','*','/','||','::','->','=>'].includes(value)) {
        append(value, true); previous = value; continue;
      }
      const needsSpace = previous !== '(' && previous !== '.' && previous !== '::';
      append(value, needsSpace && (isWord(token) || previous === ')' || previous === ','));
      previous = value;
    }
    flush();
    return { ok: true, output: lines.join('\n') };
  } catch (error) {
    return { ok: false, output: '', error: error instanceof Error ? error.message : 'فرمت SQL ناموفق بود.' };
  }
}
