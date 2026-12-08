import { spawnSync } from 'node:child_process';
import { mkdtemp, readFile, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';

const args = process.argv.slice(2);
if (args.length > 1 || (args.length && !['--prepare-opencode', '--prepare-qa'].includes(args[0]))) {
  throw new Error('Uso: node demo.mjs [--prepare-opencode | --prepare-qa]');
}
const project = await mkdtemp(join(tmpdir(), 'agent-team-demo-'));
const installer = fileURLToPath(new URL('./install.mjs', import.meta.url));
const put = (name, content) => writeFile(join(project, name), content, 'utf8');
const putJson = (name, data) => put(name, JSON.stringify(data, null, 2) + '\n');
function run(expected, ...nodeArgs) {
  const result = spawnSync(process.execPath, nodeArgs, { cwd: project, encoding: 'utf8' });
  if (result.error) throw result.error;
  assert.equal(result.status, expected, result.stdout + result.stderr);
  return result;
}

const broken = 'export const total = (values) => values.reduce((sum, value) => sum + value);\n';
const repaired = 'export const total = (values) => values.reduce((sum, value) => sum + value, 0);\n';
await put('total.mjs', broken);
await put('total.test.mjs', `import { test } from 'node:test';
import assert from 'node:assert/strict';
import { total } from './total.mjs';
test('lista vazia retorna zero', () => assert.equal(total([]), 0));
test('soma os itens', () => assert.equal(total([2, 3]), 5));
`);
await put('AGENTS.md', '# Projeto de demonstração\n\nExecute os testes com node --test.\n');
await putJson('package.json', { private: true, packageManager: 'npm', scripts: { test: 'node --test' } });
const setup = run(0, installer, '--dir', project, '--runtime', 'opencode', '--roles', 'developer');
assert.match(setup.stdout, /npm run test/);
assert.match(setup.stdout, /AGENTS\.md/);
assert.match(await readFile(join(project, '.agents/skills/team-documentation/SKILL.md'), 'utf8'),
  /name: team-documentation/);
const qaProfile = await readFile(join(project, '.opencode/agents/team-qa.md'), 'utf8');
assert.match(qaProfile, /"edit":\{"\*":"deny"\}/);

console.log('Projeto de demonstração — ' + project);
if (args[0] === '--prepare-opencode') {
  console.log('Abra a pasta no OpenCode, selecione team-manager e siga docs/demo.md.');
} else {
  const brief = { criteria: [
    { id: 'vazio', requirement: 'Lista vazia retorna zero.', expectedEvidence: 'Teste de lista vazia.' },
    { id: 'itens', requirement: 'Lista [2, 3] retorna 5.', expectedEvidence: 'Teste da soma.' },
  ] };
  await putJson('brief.json', brief);
  await putJson('candidate.json', { files: ['total.mjs', 'total.test.mjs', 'package.json'] });
  const gate = '.agent-team/check-qa.mjs';
  const capture = () => JSON.parse(run(0, gate, 'snapshot', 'brief.json', 'candidate.json').stdout);
  const rejected = capture();
  const before = run(1, '--test', '--test-reporter=tap');
  assert.match(before.stdout, /not ok.*lista vazia/);
  assert.match(before.stdout, /^ok.*soma os itens/m);
  await put('qa-falha.log', before.stdout);
  const checks = [
    { id: 'vazio', status: 'fail', evidence: 'node --test — falhou em qa-falha.log' },
    { id: 'itens', status: 'pass', evidence: 'node --test — passou em qa-falha.log' },
  ];
  await putJson('qa-anterior.json', { ...rejected, verdict: 'fail', blockers: ['Lista vazia falhou.'], checks });
  run(1, gate, 'check', 'brief.json', 'candidate.json', 'qa-anterior.json');

  await put('total.mjs', repaired);
  const approved = capture();
  assert.match(run(1, gate, 'check', 'brief.json', 'candidate.json', 'qa-anterior.json').stderr, /não corresponde/);
  const state = ['brief.json', 'candidate.json', 'estado-qa.json'];
  run(0, gate, 'pending', ...state);
  assert.match(run(0, gate, 'resume', ...state).stdout, /Aguardando QA para o mesmo candidato/);
  if (args[0] === '--prepare-qa') {
    const profilePath = '.opencode/agents/team-qa.md';
    const qaCommands = {
      '*': 'ask',
      'node --test': 'allow',
      'node .agent-team/check-qa.mjs snapshot brief.json candidate.json': 'allow',
    };
    // Scope automatic shell permission to the two test commands in this fixture.
    const profile = qaProfile.replace('"bash":{"*":"ask"}', '"bash":' + JSON.stringify(qaCommands));
    assert.notEqual(profile, qaProfile);
    await put(profilePath, profile);
    await putJson('registro.json', {
      phase: 'awaiting-qa', brief: 'brief.json', candidate: 'candidate.json',
      state: 'estado-qa.json', lastReport: 'qa-anterior.json', next: 'Retomar o QA da correção.',
    });
    console.log('Correção pronta no ambiente de teste. Estado: Aguardando QA. Siga docs/demo.md.');
  } else {
    const after = run(0, '--test', '--test-reporter=tap');
    await put('qa-aceite.log', after.stdout);
    await putJson('qa.json', { ...approved, verdict: 'pass', blockers: [],
      checks: checks.map((check) => ({ ...check, status: 'pass', evidence: 'node --test — passou em qa-aceite.log' })),
    });
    run(0, gate, 'check', 'brief.json', 'candidate.json', 'qa.json');

    await putJson('brief.json', { criteria: [{ ...brief.criteria[0], requirement: 'Lista vazia retorna 1.' }, brief.criteria[1]] });
    assert.match(run(1, gate, 'check', 'brief.json', 'candidate.json', 'qa.json').stderr, /não corresponde/);
    await putJson('brief.json', brief);
    await put('total.mjs', broken);
    assert.match(run(1, gate, 'resume', ...state).stderr, /não corresponde/);
    assert.match(run(1, gate, 'check', 'brief.json', 'candidate.json', 'qa.json').stderr, /não corresponde/);
    await put('total.mjs', repaired);
    run(0, gate, 'check', 'brief.json', 'candidate.json', 'qa.json');
    console.log('Falha inicial, correção, aceite e recusa de parecer antigo verificados.');
  }
}
