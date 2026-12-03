import { readdir, stat, readFile } from 'node:fs/promises';
import { dirname, join, relative, resolve, sep } from 'node:path';

const distRoot = resolve('dist');
const assetRoot = resolve('dist/_astro');
const budgets = {
  maxPageJavaScript: 96 * 1024,
  maxPageCss: 176 * 1024,
  largestJavaScript: 64 * 1024
};

async function collectFiles(directory) {
  const entries = await readdir(directory, { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) files.push(...await collectFiles(path));
    else if (entry.isFile()) files.push({ path, size: (await stat(path)).size });
  }
  return files;
}

const [allFiles, assetFiles] = await Promise.all([
  collectFiles(distRoot),
  collectFiles(assetRoot)
]);
const htmlPages = allFiles.filter(file => file.path.endsWith('.html'));
const javascript = assetFiles.filter(file => file.path.endsWith('.js'));
const stylesheets = allFiles.filter(file => file.path.endsWith('.css'));

if (htmlPages.length === 0 || javascript.length === 0 || stylesheets.length === 0) {
  console.error('Performance budget check failed: expected HTML pages, JavaScript, and CSS assets in dist.');
  process.exit(1);
}

const assetBase = 'https://build.invalid';
function resolveLocalAsset(ownerFile, specifier) {
  if (!specifier || /^(?:data:|blob:|javascript:|https?:|\/\/)/i.test(specifier)) return null;
  try {
    const ownerRelative = relative(distRoot, ownerFile).split(sep).join('/');
    const ownerUrl = new URL('/' + ownerRelative, assetBase);
    const resolvedUrl = new URL(specifier, ownerUrl);
    if (resolvedUrl.origin !== assetBase) return null;
    const pathname = decodeURIComponent(resolvedUrl.pathname);
    const target = resolve(distRoot, '.' + pathname);
    if (target !== distRoot && !target.startsWith(distRoot + sep)) return null;
    return target;
  } catch {
    return null;
  }
}

async function assetGraphSize(entries, extension) {
  const seen = new Set();
  const pending = [...entries];
  let total = 0;

  while (pending.length) {
    const path = pending.pop();
    if (!path || seen.has(path) || !path.endsWith(extension)) continue;
    seen.add(path);

    let source;
    let size;
    try {
      [source, size] = await Promise.all([readFile(path, 'utf8'), stat(path)]);
    } catch {
      continue;
    }
    total += size.size;

    if (extension === '.js') {
      const imports = /(?:\bfrom\s*|\bimport\s*(?:\(\s*)?)["']([^"']+\.js(?:\?[^"']*)?)["']/g;
      for (const match of source.matchAll(imports)) {
        const dependency = resolveLocalAsset(path, match[1]);
        if (dependency) pending.push(dependency);
      }
    } else {
      const imports = /@import\s+(?:url\()?["']?([^)"'\s;]+\.css(?:\?[^)"'\s;]*)?)/g;
      for (const match of source.matchAll(imports)) {
        const dependency = resolveLocalAsset(path, match[1]);
        if (dependency) pending.push(dependency);
      }
    }
  }

  return total;
}

function assetReferences(html, pagePath) {
  const scripts = [];
  const css = [];

  for (const match of html.matchAll(/<script\b[^>]*\bsrc\s*=\s*["']([^"']+)["'][^>]*>/gi)) {
    const path = resolveLocalAsset(pagePath, match[1]);
    if (path) scripts.push(path);
  }

  for (const match of html.matchAll(/<link\b[^>]*>/gi)) {
    const tag = match[0];
    const rel = tag.match(/\brel\s*=\s*["']([^"']+)["']/i)?.[1]?.toLowerCase() || '';
    const as = tag.match(/\bas\s*=\s*["']([^"']+)["']/i)?.[1]?.toLowerCase() || '';
    const href = tag.match(/\bhref\s*=\s*["']([^"']+)["']/i)?.[1];
    if (!href) continue;
    const path = resolveLocalAsset(pagePath, href);
    if (!path) continue;
    if (rel.split(/\s+/).includes('stylesheet') || (rel.split(/\s+/).includes('preload') && as === 'style')) {
      css.push(path);
    }
    if (rel.split(/\s+/).includes('modulepreload') || (rel.split(/\s+/).includes('preload') && as === 'script')) {
      scripts.push(path);
    }
  }

  return { scripts: [...new Set(scripts)], css: [...new Set(css)] };
}

const pageMetrics = [];
for (const page of htmlPages) {
  const html = await readFile(page.path, 'utf8');
  const references = assetReferences(html, page.path);
  const [pageJavaScript, pageCss] = await Promise.all([
    assetGraphSize(references.scripts, '.js'),
    assetGraphSize(references.css, '.css')
  ]);
  pageMetrics.push({
    path: '/' + relative(distRoot, page.path).split(sep).join('/'),
    javaScript: pageJavaScript,
    css: pageCss
  });
}

const total = files => files.reduce((sum, file) => sum + file.size, 0);
const largest = files => files.reduce((max, file) => Math.max(max, file.size), 0);
const maxPageJavaScript = Math.max(...pageMetrics.map(page => page.javaScript));
const maxPageCss = Math.max(...pageMetrics.map(page => page.css));
const largestJavaScript = largest(javascript);
const totalJavaScript = total(javascript);
const totalCss = total(stylesheets);

console.log('Largest JavaScript assets in the build:');
for (const file of [...javascript].sort((a, b) => b.size - a.size).slice(0, 10)) {
  console.log('- ' + relative(assetRoot, file.path) + ': ' + file.size.toLocaleString() + ' bytes');
}

console.log('Largest rendered page payloads (raw local asset bytes):');
for (const page of [...pageMetrics].sort((a, b) => (b.javaScript + b.css) - (a.javaScript + a.css)).slice(0, 8)) {
  console.log('- ' + page.path + ': JS ' + page.javaScript.toLocaleString() + ' bytes; CSS ' + page.css.toLocaleString() + ' bytes');
}

console.log('Full-build asset inventory (informational; route-specific chunks are not all downloaded together):');
console.log('- JavaScript: ' + totalJavaScript.toLocaleString() + ' bytes across ' + javascript.length + ' files');
console.log('- CSS: ' + totalCss.toLocaleString() + ' bytes across ' + stylesheets.length + ' files');

const metrics = { maxPageJavaScript, maxPageCss, largestJavaScript };
console.log('Per-page performance budgets:');
for (const [key, value] of Object.entries(metrics)) {
  console.log('- ' + key + ': ' + value.toLocaleString() + ' / ' + budgets[key].toLocaleString());
}

const failures = Object.entries(budgets)
  .filter(([key, limit]) => metrics[key] > limit)
  .map(([key, limit]) => key + ' exceeded: ' + metrics[key] + ' > ' + limit);

if (failures.length > 0) {
  console.error('Performance budget exceeded:\n' + failures.join('\n'));
  process.exit(1);
}
console.log('Per-page performance budgets passed.');
