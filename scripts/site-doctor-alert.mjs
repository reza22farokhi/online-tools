import { appendFile, readFile } from 'node:fs/promises';

const report = JSON.parse(await readFile('site-doctor-report.json', 'utf8'));
const summary = [
  '## Site Doctor — Daily Health Report', '',
  `- Time: ${report.generatedAt}`,
  `- Total: ${report.total} | Passed: ${report.passed} | Failed: ${report.failed} | Skipped: ${report.skipped}`,
  `- Interrupted: ${report.interrupted ?? 0}`,
  `- Result: ${report.failed || report.interrupted ? 'UNHEALTHY' : 'HEALTHY'}`, ''
].join('\n');
if (process.env.GITHUB_STEP_SUMMARY) await appendFile(process.env.GITHUB_STEP_SUMMARY, summary);
if (!report.failed && !(report.interrupted ?? 0)) {
  console.log('Site Doctor: all checks passed.'); process.exit(0);
}
const token = process.env.GITHUB_TOKEN, repository = process.env.GITHUB_REPOSITORY;
if (!token || !repository) throw new Error('GitHub token and repository context are required.');
const headers = {
  Accept: 'application/vnd.github+json', Authorization: `Bearer ${token}`,
  'X-GitHub-Api-Version': '2022-11-28', 'Content-Type': 'application/json'
};
const runUrl = process.env.GITHUB_SERVER_URL && process.env.GITHUB_RUN_ID
  ? `${process.env.GITHUB_SERVER_URL}/${repository}/actions/runs/${process.env.GITHUB_RUN_ID}` : 'Unavailable';
const grouped = new Map();
for (const failure of report.failures) {
  const key = failure.tool || 'site';
  if (!grouped.has(key)) grouped.set(key, []);
  grouped.get(key).push(failure);
}
for (const [tool, failures] of grouped) {
  const title = `Site Doctor failure: ${tool}`;
  const details = failures.map((failure, i) => [
    `### Failure ${i + 1}: ${failure.title}`,
    `- File: ${failure.file || 'unknown'}`,
    `- Line: ${failure.line ?? 'unknown'}`, '',
    '```text', failure.error || 'No error captured.', '```'
  ].join('\n')).join('\n\n');
  const body = [
    '## Autonomous Site Doctor Alert', '',
    `**Scope:** ${tool}`, `**Detected:** ${report.generatedAt}`,
    `**Failures:** ${failures.length}`, `**Workflow:** ${runUrl}`, '', details, '',
    'Automatically generated. Verify the fix and rerun Site Doctor; this issue is not auto-closed.'
  ].join('\n');
  const query = new URLSearchParams({ q: `repo:${repository} is:issue is:open in:title "${title}"` });
  const search = await fetch(`https://api.github.com/search/issues?${query}`, { headers });
  if (!search.ok) throw new Error(`Issue search failed: ${search.status}`);
  const existing = (await search.json()).items?.[0];
  const endpoint = existing
    ? `https://api.github.com/repos/${repository}/issues/${existing.number}/comments`
    : `https://api.github.com/repos/${repository}/issues`;
  const response = await fetch(endpoint, {
    method: 'POST', headers,
    body: JSON.stringify(existing ? { body: `### Repeat detection — ${report.generatedAt}\n\n${body}` } : { title, body })
  });
  if (!response.ok) throw new Error(`Issue alert failed: ${response.status} ${await response.text()}`);
  console.log(existing ? `Commented on issue #${existing.number}` : `Created issue for ${tool}`);
}
