import { randomUUID } from 'node:crypto';
import { lstat, open, readFile, rename, unlink, writeFile } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { setTimeout as wait } from 'node:timers/promises';

export const kitVersion = '0.1.2';
const repo = 'thiagoazevedo86/agents-guild';
const latestRelease = `https://api.github.com/repos/${repo}/releases/latest`;
const week = 7 * 24 * 60 * 60 * 1000;
const stateFile = 'update-notices.json';
const versionPattern = /^v?(\d+)\.(\d+)\.(\d+)$/;

export async function readNoticePreference(directory) {
  const path = join(directory, stateFile);
  try {
    if (!(await lstat(path)).isFile()) throw new Error('Preferências de atualização não são um arquivo regular.');
    const state = JSON.parse(await readFile(path, 'utf8'));
    if (typeof state?.enabled !== 'boolean') throw new Error('Preferências de atualização inválidas.');
    return state;
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
    return {};
  }
}

async function save(directory, state) {
  const temporary = join(directory, stateFile + '.' + randomUUID() + '.tmp');
  await writeFile(temporary, JSON.stringify(state, null, 2) + '\n', { flag: 'wx' });
  try {
    await rename(temporary, join(directory, stateFile));
  } finally {
    await unlink(temporary).catch(error => { if (error.code !== 'ENOENT') throw error; });
  }
}

async function withLock(directory, operation, attempts = 1) {
  const path = join(directory, stateFile + '.lock');
  for (let attempt = 0; attempt < attempts; attempt++) {
    let lock;
    try {
      lock = await open(path, 'wx');
    } catch (error) {
      if (error.code !== 'EEXIST') throw error;
      const age = await lstat(path).catch(error => { if (error.code !== 'ENOENT') throw error; });
      if (age?.isFile() && Date.now() - age.mtimeMs > 60_000) {
        await unlink(path).catch(error => { if (error.code !== 'ENOENT') throw error; });
      }
      if (attempt + 1 < attempts) await wait(150);
      continue;
    }
    try {
      return await operation();
    } finally {
      await lock.close();
      await unlink(path);
    }
  }
}

export async function setNoticePreference(directory, enabled) {
  const saved = await withLock(directory, async () => {
    const state = await readNoticePreference(directory);
    if (state.enabled !== enabled) await save(directory, { ...state, enabled });
    return true;
  }, 45);
  if (!saved) throw new Error('Uma verificação de atualização está em curso. Tente novamente.');
}

function isNewer(candidate, current) {
  const next = versionPattern.exec(candidate)?.slice(1).map(Number);
  const installed = versionPattern.exec(current)?.slice(1).map(Number);
  if (!next || !installed) return false;
  const firstChange = next.findIndex((part, index) => part !== installed[index]);
  return firstChange !== -1 && next[firstChange] > installed[firstChange];
}

async function getLatestRelease() {
  const response = await fetch(latestRelease, {
    headers: { Accept: 'application/vnd.github+json' },
    signal: AbortSignal.timeout(5000),
  });
  if (response.ok) return response.json();
}

export async function checkUpdateNotice(directory, { now = Date.now(), getRelease = getLatestRelease } = {}) {
  try {
    if (!(await readNoticePreference(directory)).enabled) return;
    return await withLock(directory, async () => {
      const state = await readNoticePreference(directory);
      if (!state.enabled || now - (state.lastCheckedAt ?? -Infinity) < week) return;
      state.lastCheckedAt = now;
      await save(directory, state);

      const release = await getRelease();
      const tag = release?.tag_name;
      if (typeof tag !== 'string' || release.draft || release.prerelease || !isNewer(tag, kitVersion)) return;
      if (state.lastNotified && !isNewer(tag, state.lastNotified)) return;
      await save(directory, { ...state, lastNotified: tag });
      return { installed: kitVersion, available: tag, url: `https://github.com/${repo}/releases/tag/${tag}` };
    });
  } catch {
    // Scheduled checks stay silent when storage or the release service is unavailable.
  }
}

const path = fileURLToPath(import.meta.url);
if (process.argv[1] && resolve(process.argv[1]) === path) {
  const directory = dirname(path);
  try {
    const [command = 'check'] = process.argv.slice(2);
    if (command === 'check') {
      const notice = await checkUpdateNotice(directory);
      if (notice) console.log(JSON.stringify(notice));
    } else if (command === 'enable' || command === 'disable') {
      await setNoticePreference(directory, command === 'enable');
      console.log(command === 'enable' ? 'Avisos de atualização ativados.' : 'Avisos de atualização desativados.');
    } else {
      throw new Error('Use check, enable ou disable.');
    }
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
