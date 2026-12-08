import { readFile, readdir } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const lockfiles = {
  'npm-shrinkwrap.json': 'npm',
  'package-lock.json': 'npm',
  'pnpm-lock.yaml': 'pnpm',
  'yarn.lock': 'yarn',
  'bun.lock': 'bun',
  'bun.lockb': 'bun',
};
const knownManagers = new Set(Object.values(lockfiles));
const configFiles = [
  'AGENTS.md', 'README.md', 'Makefile', 'Taskfile.yml', 'Taskfile.yaml',
  'pyproject.toml', 'go.mod', 'Cargo.toml', 'pom.xml', '.gitlab-ci.yml', '.devcontainer.json',
];

async function list(path) {
  try {
    return await readdir(path);
  } catch (error) {
    if (!['ENOENT', 'ENOTDIR'].includes(error.code)) throw error;
    return [];
  }
}

export async function isProjectDirectory(root) {
  const files = await list(root);
  const markers = [
    '.git', 'package.json', 'pyproject.toml', 'go.mod', 'Cargo.toml', 'pom.xml',
    'Makefile', 'Taskfile.yml', 'Taskfile.yaml', 'composer.json', 'Gemfile',
  ];
  if (markers.some((marker) => files.includes(marker))) return true;
  return (await list(join(root, '.agent-team'))).includes('config.json');
}

export async function inspectProject(root) {
  const files = await list(root);
  const references = configFiles.filter((file) => files.includes(file));
  if ((await list(join(root, '.devcontainer'))).includes('devcontainer.json')) {
    references.push('.devcontainer/devcontainer.json');
  }
  const workflows = (await list(join(root, '.github', 'workflows')))
    .filter((file) => /\.(yaml|yml)$/.test(file))
    .map((file) => '.github/workflows/' + file);
  references.push(...workflows);
  const detectedLocks = Object.entries(lockfiles).filter(([file]) => files.includes(file));
  const lockManagers = new Set(detectedLocks.map(([, manager]) => manager));
  const diagnostics = [];
  let manifest = {};
  if (files.includes('package.json')) {
    references.push('package.json');
    try {
      manifest = JSON.parse(await readFile(join(root, 'package.json'), 'utf8')) ?? {};
    } catch (error) {
      if (!(error instanceof SyntaxError)) throw error;
      diagnostics.push('package.json inválido. Confira os comandos no projeto.');
    }
  }
  const declared = typeof manifest.packageManager === 'string'
    ? manifest.packageManager.split('@')[0]
    : null;
  let packageManager = null;
  if (lockManagers.size > 1 || (declared && detectedLocks.some(([, manager]) => manager !== declared))) {
    diagnostics.push('Gerenciadores conflitantes. Confirme qual o projeto usa.');
  } else if (knownManagers.has(declared)) {
    packageManager = declared;
  } else if (!declared && lockManagers.size === 1) {
    [packageManager] = lockManagers;
  } else if (files.includes('package.json')) {
    diagnostics.push('Gerenciador de pacotes não identificado. Consulte as referências do projeto.');
  }
  const commands = {};
  for (const script of ['dev', 'start', 'test', 'lint', 'typecheck', 'build']) {
    if (packageManager && typeof manifest.scripts?.[script] === 'string' && manifest.scripts[script].trim()) {
      commands[script] = packageManager + ' run ' + script;
    }
  }
  return { project: root, packageManager, commands, references, diagnostics };
}

export function showProject(profile) {
  console.log('Diagnóstico do projeto');
  for (const [task, command] of Object.entries(profile.commands)) console.log('  ' + task + ' — ' + command);
  if (profile.references.length) console.log('  Referências — ' + profile.references.join(', '));
  if (!Object.keys(profile.commands).length) console.log('  Consulte a CI e as instruções do projeto para confirmar os comandos.');
  for (const item of profile.diagnostics) console.log('  ' + item);
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  try {
    const profile = await inspectProject(process.cwd());
    if (process.argv.includes('--json')) console.log(JSON.stringify(profile, null, 2));
    else showProject(profile);
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
