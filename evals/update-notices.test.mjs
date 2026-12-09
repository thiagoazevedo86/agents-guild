import assert from 'node:assert/strict';
import { execFileSync, spawn } from 'node:child_process';
import { mkdtemp, readFile, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { checkUpdateNotice, kitVersion, readNoticePreference, setNoticePreference } from '../update-notices.mjs';

const week = 7 * 24 * 60 * 60 * 1000;
const installer = fileURLToPath(new URL('../install.mjs', import.meta.url));

test('checks only with consent, at most weekly, and reports each new version once', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'guild-notices-'));
  const now = Date.UTC(2026, 11, 8);
  let calls = 0;
  let tag = 'v' + kitVersion;
  let offline = false;
  const check = date => checkUpdateNotice(dir, {
    now: date,
    getRelease: async () => {
      calls++;
      if (offline) throw new Error('offline');
      return { tag_name: tag, html_url: 'https://example.com/untrusted' };
    },
  });
  assert.equal(await check(now), undefined);
  assert.equal(calls, 0);

  await setNoticePreference(dir, true);
  assert.equal(await check(now), undefined);
  assert.equal(await check(now + week - 1), undefined);
  assert.equal(calls, 1);

  const [major, minor, patch] = kitVersion.split('.').map(Number);
  tag = `v${major}.${minor}.${patch + 1}`;
  const notices = await Promise.all([check(now + week), check(now + week)]);
  assert.deepEqual(notices.filter(Boolean), [{
    installed: kitVersion,
    available: tag,
    url: `https://github.com/thiagoazevedo86/agents-guild/releases/tag/${tag}`,
  }]);
  assert.equal(calls, 2);

  assert.equal(await check(now + 2 * week), undefined);
  assert.equal(calls, 3);
  offline = true;
  assert.equal(await check(now + 3 * week), undefined);
  assert.equal(await check(now + 3 * week + 1), undefined);
  assert.equal(calls, 4);

  await setNoticePreference(dir, false);
  assert.equal(await check(now + 4 * week), undefined);
  assert.equal(calls, 4);
});

test('install preserves update preferences and the installed checker can opt out', async () => {
  const target = await mkdtemp(join(tmpdir(), 'guild-notice-install-'));
  const directory = join(target, '.agent-team');
  const install = (...args) => execFileSync(process.execPath, [installer, '--dir', target, '--runtime', 'portable', '--roles', 'none', ...args], { encoding: 'utf8' });

  install();
  assert.deepEqual(await readNoticePreference(directory), {});
  const reference = join(target, '.agents', 'skills', 'team-manager', 'references', 'brief-e-retomada.md');
  const original = await readFile(reference, 'utf8');
  const newlines = original.includes('\r\n') ? original.replaceAll('\r\n', '\n') : original.replaceAll('\n', '\r\n');
  await writeFile(reference, newlines);
  install('--update-notices', 'enable');
  assert.equal((await readNoticePreference(directory)).enabled, true);
  assert.equal(await readFile(reference, 'utf8'), newlines);
  install();
  assert.equal((await readNoticePreference(directory)).enabled, true);

  const checker = join(directory, 'update-notices.mjs');
  execFileSync(process.execPath, [checker, 'disable']);
  assert.equal((await readNoticePreference(directory)).enabled, false);
  assert.equal(execFileSync(process.execPath, [checker, 'check'], { encoding: 'utf8' }), '');
});

for (const enabled of [true, false]) test(`local setup confirms that notices are ${enabled ? 'enabled' : 'disabled'}`, async () => {
  const target = await mkdtemp(join(tmpdir(), 'guild-notice-ui-'));
  const child = spawn(process.execPath, [installer, '--dir', target, '--ui'], { stdio: ['ignore', 'pipe', 'ignore'] });
  try {
    let output = '';
    let url;
    for await (const chunk of child.stdout.iterator({ destroyOnReturn: false })) {
      output += chunk;
      url = output.match(/http:\/\/127\.0\.0\.1:\d+\/setup\/[a-f\d]+/)?.[0];
      if (url) break;
    }
    assert.ok(url);
    const form = await (await fetch(url)).text();
    assert.match(form, /name="update-notices" value="enable">/);
    const fields = new URLSearchParams({ runtime: 'portable' });
    if (enabled) fields.set('update-notices', 'enable');
    const result = await fetch(url, {
      method: 'POST',
      headers: { Origin: new URL(url).origin },
      body: fields,
    });
    assert.equal(result.status, 200);
    const status = enabled ? 'ativados' : 'desativados';
    assert.ok((await result.text()).includes(`Avisos de novas versões ${status}.`));
    assert.equal((await readNoticePreference(join(target, '.agent-team'))).enabled, enabled);
  } finally {
    child.kill();
  }
});

test('Grok Bot and Agentes.chat exports carry the choice to the Guildmaster', async () => {
  for (const [runtime, filename] of [['grok-bot', 'grok-bot.md'], ['agentes-chat', 'agentes-chat.json']]) {
    const target = await mkdtemp(join(tmpdir(), 'guild-notice-export-'));
    for (const [choice, roles, selection, expected] of [
      ['enable', 'none', 'essentials', 'aceitos explicitamente'],
      ['disable', 'developer', 'developer', 'desativados por padrão'],
    ]) {
      execFileSync(process.execPath, [installer, '--dir', target, '--runtime', runtime, '--roles', roles, '--update-notices', choice]);
      const exported = await readFile(join(target, '.agent-team', 'exports', selection, 'v' + kitVersion, filename), 'utf8');
      const profile = runtime === 'agentes-chat' ? JSON.parse(exported).agents[0].instructions : exported.split('\n### Ser QA')[0];
      assert.ok(profile.includes(`Versão do pacote: ${kitVersion}. Avisos de novas versões ${expected}.`));
      assert.match(profile, /no máximo uma vez a cada sete dias/);
    }
  }
});
