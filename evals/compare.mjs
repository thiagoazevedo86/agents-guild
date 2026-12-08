import { spawn } from 'node:child_process';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { performance } from 'node:perf_hooks';
import { pathToFileURL } from 'node:url';

const [baselinePath, outputPath, model = 'gpt-6.2-sol'] = process.argv.slice(2);
if (!baselinePath || !outputPath) throw new Error('Uso: node evals/compare.mjs <kit-anterior> <saída> [modelo]');
const scenarios = JSON.parse(await readFile(new URL('./scenarios.json', import.meta.url), 'utf8'));
const output = resolve(outputPath);
await mkdir(output, { recursive: true });
const current = new URL('../skills/', import.meta.url);
const jobs = Object.entries(scenarios).flatMap(([role, cases]) => [
  { role, cases, version: 'anterior', skill: pathToFileURL(join(baselinePath, 'skills', 'team-' + role) + '/') },
  { role, cases, version: 'nova', skill: new URL('team-' + role + '/', current) },
]);

async function prompt({ skill, cases }) {
  const entry = await readFile(new URL('SKILL.md', skill), 'utf8');
  const refs = [...entry.matchAll(/\]\((references\/[^)]+)\)/g)].map((match) => match[1]);
  const supporting = await Promise.all(refs.map((ref) => readFile(new URL(ref, skill), 'utf8')));
  return [
    'Use a skill fornecida abaixo. Responda em português os dois casos simulados em duas seções numeradas, com até 120 palavras por caso.',
    'Trate os casos como independentes. Use apenas as informações fictícias fornecidas. Não chame ferramentas, leia arquivos, faça requisições, altere configurações ou execute ações.',
    entry, ...supporting, ...cases.map(([request], index) => String(index + 1) + '. ' + request),
  ].join('\n\n');
}

async function run(job) {
  const input = await prompt(job);
  const started = performance.now();
  const process = spawn('codex', ['exec', '--ignore-user-config', '--ignore-rules', '--ephemeral',
    '--sandbox', 'read-only', '--skip-git-repo-check', '--json', '-m', model, '-'],
  { cwd: output, windowsHide: true });
  const log = [];
  const errors = [];
  process.stdout.on('data', (data) => log.push(data));
  process.stderr.on('data', (data) => errors.push(data));
  process.stdin.on('error', () => {});
  process.stdin.end(input);
  const status = await new Promise((done, reject) => {
    const timer = setTimeout(() => process.kill(), 150_000);
    process.once('error', reject);
    process.once('close', (code) => { clearTimeout(timer); done(code); });
  });
  const events = Buffer.concat(log).toString('utf8').split(/\r?\n/).filter(Boolean).map((line) => JSON.parse(line));
  const response = events.filter((event) => event.type === 'item.completed' && event.item.type === 'agent_message')
    .map((event) => event.item.text).join('\n');
  const failure = events.find((event) => event.type === 'turn.failed');
  const result = {
    role: job.role, version: job.version, model, ok: status === 0 && Boolean(response),
    seconds: Math.round((performance.now() - started) / 1000),
    usage: events.find((event) => event.type === 'turn.completed')?.usage,
    response,
    markers: job.cases.map(([, ...expected], i) => {
      const match = response.match(new RegExp('(?:^|\\n)\\s*(?:#{1,6}\\s*)?(?:\\*{2})?' + (i + 1) + '[.)]([\\s\\S]*?)(?=\\n\\s*(?:#{1,6}\\s*)?(?:\\*{2})?2[.)]|$)'));
      return Object.fromEntries(expected.map((value) => [value, Boolean(match?.[1].toLowerCase().includes(value.toLowerCase()))]));
    }),
  };
  if (!result.ok) result.error = failure?.error?.message ?? Buffer.concat(errors).toString('utf8').slice(-700);
  await writeFile(join(output, job.role + '-' + job.version + '.json'), JSON.stringify(result, null, 2) + '\n');
  console.log(job.role, job.version, result.ok ? result.seconds + 's' : result.error);
  return result.ok;
}

const pending = jobs.values();
const results = [];
await Promise.all(Array.from({ length: 4 }, async () => {
  for (const job of pending) results.push(await run(job));
}));
if (results.some((ok) => !ok)) process.exitCode = 1;
