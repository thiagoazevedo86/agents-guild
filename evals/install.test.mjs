import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdir, mkdtemp, readFile, readdir, stat, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { kitVersion } from '../update-notices.mjs';

const kit = fileURLToPath(new URL('../', import.meta.url));
const { roles } = JSON.parse(await readFile(join(kit, 'catalog.json'), 'utf8'));
const selection = roles.filter(({ required }) => !required).map(({ id }) => id).join(',');
const ids = [...roles.map(({ id }) => 'team-' + id), 'team-documentation'].sort();
const baseline = process.env.AGENT_TEAM_BASELINE;
const version = 'v' + kitVersion;

function install(source, dir, runtime, expected = 0, chosen = selection) {
  const result = spawnSync(process.execPath, [join(source, 'install.mjs'), '--dir', dir, '--runtime', runtime, '--roles', chosen],
    { encoding: 'utf8' });
  if (result.error) throw result.error;
  assert.equal(result.status, expected, result.stdout + result.stderr);
  return result;
}

async function expectSkills(dir, names) {
  const skills = join(dir, '.agents', 'skills');
  assert.deepEqual((await readdir(skills)).sort(), names);
  for (const id of names) {
    const source = join(kit, 'skills', id);
    const installed = join(skills, id);
    const paths = (await readdir(source, { recursive: true, withFileTypes: true })).filter((entry) => entry.isFile());
    assert(paths.some(({ name }) => name === 'SKILL.md'));
    assert(paths.some(({ parentPath }) => parentPath === join(source, 'references')));
    for (const { parentPath, name } of paths) {
      const relative = join(parentPath.slice(source.length), name);
      const content = await readFile(join(source, relative));
      assert.deepEqual(await readFile(join(installed, relative)), content);
    }
  }
}

test('Agentes.chat exports profile assignments and complete skill text', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'guild-import-'));
  install(kit, dir, 'agentes-chat', 0, 'developer');
  const path = join(dir, '.agent-team', 'exports', 'developer', version, 'agentes-chat.json');
  const bundle = JSON.parse(await readFile(path, 'utf8'));
  assert.equal(bundle.format, 'agenteschat.bundle');
  assert.equal(bundle.version, 1);
  assert.deepEqual(bundle.agents.map(({ key, skills }) => [key, skills]), [
    ['team-manager', ['team-manager', 'team-documentation']],
    ['team-qa', ['team-qa']],
    ['team-developer', ['team-developer']],
  ]);
  assert.deepEqual(bundle.agents.map(({ handle, name }) => [handle, name]), [
    ['team-manager', 'Guildmaster'], ['team-qa', 'Sir QA'], ['team-developer', 'Sir Developer'],
  ]);
  assert.match(bundle.agents[0].instructions, /tell_agent/);
  assert(bundle.agents.every(agent => agent.model === null && agent.approvals === 'always'));
  assert.deepEqual(bundle.routines, []);
  for (const { key, markdown } of bundle.skills) {
    assert(markdown.startsWith('---\nname: ' + key + '\n'));
    assert.match(markdown, /## Referência:/);
  }
  const before = (await stat(path)).mtimeMs;
  install(kit, dir, 'agentes-chat', 0, 'developer');
  assert.equal((await stat(path)).mtimeMs, before);
  await writeFile(path, 'alterado pelo usuário');
  install(kit, dir, 'agentes-chat', 1, 'developer');
  assert.equal(await readFile(path, 'utf8'), 'alterado pelo usuário');
});

test('Grok Bot exports a private setup package for all selected agents', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'guild-grok-'));
  install(kit, dir, 'grok-bot');
  const path = join(dir, '.agent-team', 'exports', selection.replaceAll(',', '-'), version, 'grok-bot.md');
  const guide = await readFile(path, 'utf8');
  const profiles = guide.split('## Perfis')[1].split('## Skills')[0];
  assert.deepEqual(profiles.match(/^### .+$/gm), roles.map(({ id, label }) => `### ${label} (team-${id})`));
  assert.equal(profiles.match(/^### Sir /gm).length, 8);
  assert.equal(guide.split('## Skills')[1].match(/^### team-/gm).length, 10);
  assert.match(guide, /envio direto entre Bots pessoais/);
  assert.match(guide, /biblioteca privada de skills/);
  await assert.rejects(stat(join(dir, '.opencode')), { code: 'ENOENT' });
});

test('new cloud exports keep unversioned and older versioned packages', async () => {
  for (const [runtime, filename] of [['grok-bot', 'grok-bot.md'], ['agentes-chat', 'agentes-chat.json']]) {
    const dir = await mkdtemp(join(tmpdir(), 'guild-export-versions-'));
    const folder = join(dir, '.agent-team', 'exports', 'developer');
    const previous = join(folder, 'v0.1.2');
    await mkdir(previous, { recursive: true });
    const oldUnversioned = join(folder, filename);
    const oldVersioned = join(previous, filename);
    await writeFile(oldUnversioned, 'exportação anterior');
    await writeFile(oldVersioned, 'exportação anterior com versão');

    const output = join(folder, version, filename);
    assert.ok(install(kit, dir, runtime, 0, 'developer').stdout.includes(output));
    const before = await stat(output);
    install(kit, dir, runtime, 0, 'developer');
    assert.equal((await stat(output)).mtimeMs, before.mtimeMs);
    assert.equal(await readFile(oldUnversioned, 'utf8'), 'exportação anterior');
    assert.equal(await readFile(oldVersioned, 'utf8'), 'exportação anterior com versão');
  }
});

for (const runtime of ['portable', 'opencode', 'opencode-v2']) {
  test(runtime + ' instala e repete a equipe completa', async () => {
    const dir = await mkdtemp(join(tmpdir(), 'agent-team-install-'));
    install(kit, dir, runtime);
    await expectSkills(dir, ids);
    const profilePath = join(dir, '.opencode', 'agents');
    if (runtime === 'portable') await assert.rejects(stat(profilePath), { code: 'ENOENT' });
    else assert.equal((await readdir(profilePath)).length, 9);
    const skill = join(dir, '.agents', 'skills', 'team-manager', 'SKILL.md');
    const before = (await stat(skill)).mtimeMs;
    install(kit, dir, runtime);
    assert.equal((await stat(skill)).mtimeMs, before);
  });

  test(runtime + ' atualiza uma instalação conhecida', { skip: !baseline }, async () => {
    const dir = await mkdtemp(join(tmpdir(), 'agent-team-upgrade-'));
    install(baseline, dir, runtime);
    const expectedUpdates = runtime === 'portable' ? 10 : 11;
    assert(install(kit, dir, runtime).stdout.includes('Arquivos de versões anteriores atualizados: ' + expectedUpdates + '.'));
    await expectSkills(dir, ids);
    assert.doesNotMatch(install(kit, dir, runtime).stdout, /Arquivos de versões anteriores atualizados/);
  });
}

test('seleção mínima instala as duas skills do Gerente e a do QA', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'agent-team-minimal-'));
  install(kit, dir, 'portable', 0, 'none');
  await expectSkills(dir, ['team-documentation', 'team-manager', 'team-qa']);
});

test('conflito interrompe a atualização antes de gravar outras skills', { skip: !baseline }, async () => {
  const dir = await mkdtemp(join(tmpdir(), 'agent-team-conflict-'));
  install(baseline, dir, 'portable');
  const skill = join(dir, '.agents', 'skills', 'team-qa', 'SKILL.md');
  await writeFile(skill, 'Personalização local\n');
  assert.match(install(kit, dir, 'portable', 1).stderr, /team-qa/);
  assert.equal(await readFile(skill, 'utf8'), 'Personalização local\n');
  await assert.rejects(stat(join(dir, '.agents', 'skills', 'team-manager', 'references')), { code: 'ENOENT' });
});
