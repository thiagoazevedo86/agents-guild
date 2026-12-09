import { isUtf8 } from 'node:buffer';
import { createHash, randomUUID } from 'node:crypto';
import { lstat, mkdir, readFile, readdir, realpath, rename, unlink, writeFile } from 'node:fs/promises';
import { homedir } from 'node:os';
import { dirname, resolve, join } from 'node:path';
import { createInterface } from 'node:readline/promises';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { inspectProject, isProjectDirectory, showProject } from './doctor.mjs';

import { createExport } from './platform-export.mjs';
import { kitVersion, readNoticePreference, setNoticePreference } from './update-notices.mjs';

const source = (file) => new URL(file, import.meta.url);
const catalog = JSON.parse(await readFile(source('./catalog.json'), 'utf8'));
const legacyFiles = JSON.parse(await readFile(source('./legacy-skill-hashes.json'), 'utf8'));
legacyFiles['.opencode/agents/team-prospector.md'] = [
  '8a3477491d7a6cceddd319a28b47afde6fa4e0cf963636c8c32b102aafb1c3a8',
  '7561670d6b9735f902568ee6c66cd1825af4b6c3c48504865aa66334a4b4cce0',
];
const options = catalog.roles.filter((role) => !role.required);
const required = catalog.roles.filter((role) => role.required);
const profiles = [
  { id: 'portable', label: 'Portátil (.agents/skills)' },
  { id: 'opencode', label: 'OpenCode 1.x' },
  { id: 'opencode-v2', label: 'OpenCode V2' },
  { id: 'agentes-chat', label: 'Agentes.chat (exportar JSON)' },
  { id: 'grok-bot', label: 'Grok Bot (preparar pacote)' },
];

function selectedRoles(selection) {
  if (selection === undefined || selection === 'none') return [];
  return selection.split(',').map((role) => {
    const id = role.trim();
    return id === 'dr-egg' ? 'agent-architect' : id;
  });
}

function showRole(role, label) {
  console.log(`${label} — ${role.description}`);
  console.log(`   ${role.benefit}`);
  if (role.models) console.log(`   Sugestão de modelo — ${role.models}`);
}

function agentPermissions(id, roles) {
  const rule = (action, effect, resource = '*') => ({ action, resource, effect });
  switch (id) {
    case 'manager':
      return [
        rule('subagent', 'deny'),
        ...roles.filter((role) => role.id !== id).map((role) => rule('subagent', 'allow', 'team-' + role.id)),
      ];
    case 'qa':
    case 'security':
    case 'publisher':
      return [
        rule('*', 'deny'),
        ...['read', 'glob', 'grep', 'skill'].map((action) => rule(action, 'allow')),
        rule('read', 'deny', '*.env'),
        rule('read', 'deny', '*.env.*'),
        rule('read', 'allow', '*.env.example'),
        rule('edit', 'deny'),
        rule('external_directory', 'ask'),
        rule('shell', 'ask'),
      ];
    case 'prospector':
      return [
        rule('*', 'deny'),
        ...['skill', 'websearch', 'webfetch'].map((action) => rule(action, 'allow')),
        rule('read', 'allow', '.agents/skills/team-prospector/references/*'),
        rule('read', 'allow', '**/.agents/skills/team-prospector/references/*'),
      ];
    default:
      return [];
  }
}

function formatPermissions(rules, runtime) {
  if (!rules.length) return '';
  if (runtime === 'opencode-v2') return '\npermissions: ' + JSON.stringify(rules);
  const aliases = { subagent: 'task', shell: 'bash' };
  const permissions = {};
  for (const { action, resource, effect } of rules) {
    const tool = aliases[action] ?? action;
    if (tool === 'websearch' || tool === 'webfetch') {
      permissions[tool] = effect;
      continue;
    }
    permissions[tool] ??= {};
    permissions[tool][resource] = effect;
  }
  return '\npermission: ' + JSON.stringify(permissions);
}

async function resolveTarget(dir) {
  if (dir !== undefined) return resolve(dir);

  const workspace = await realpath(process.cwd());
  const kit = await realpath(fileURLToPath(new URL('.', import.meta.url)));
  if (workspace === kit) return join(homedir(), 'Agent Team Projects', 'agent-team-project');
  if (await isProjectDirectory(workspace)) return workspace;
  return join(workspace, 'agent-team-project');
}

async function install() {
  const { values } = parseArgs({ options: {
    dir: { type: 'string' },
    runtime: { type: 'string' },
    roles: { type: 'string' },
    list: { type: 'boolean' },
    doctor: { type: 'boolean' },
    ui: { type: 'boolean' },
    version: { type: 'boolean' },
    'update-notices': { type: 'string' },
  } });
  if (values.version) {
    console.log(kitVersion);
    return;
  }
  if (values.list) {
    for (const role of catalog.roles) {
      showRole(role, `${role.id} | ${role.label}${role.required ? ' (incluído sempre)' : ''}`);
    }
    return;
  }

  const target = await resolveTarget(values.dir);
  console.log(`Projeto de destino — ${target}`);
  const diagnosis = await inspectProject(target);
  showProject(diagnosis);
  if (values.doctor) return;
  const noticeOption = values['update-notices'];
  if (noticeOption !== undefined && !['enable', 'disable'].includes(noticeOption)) {
    throw new Error('Use --update-notices enable ou --update-notices disable.');
  }
  let noticePreference = noticeOption === undefined ? undefined : noticeOption === 'enable';
  const existingNotices = values.ui || process.stdin.isTTY || noticeOption !== undefined
    ? (await readNoticePreference(join(target, '.agent-team'))).enabled
    : undefined;
  if (values.ui) {
    const { openSetup } = await import('./setup-ui.mjs');
    return openSetup({
      target, required, options, profiles,
      initialRuntime: values.runtime ?? 'portable',
      initialRoles: selectedRoles(values.roles),
      initialNotices: noticePreference ?? existingNotices ?? false,
      install: (runtime, selection, notices) => installTeam(target, runtime, selection, notices),
    });
  }
  let runtime = values.runtime;
  let selection = values.roles;
  const askNotices = process.stdin.isTTY && noticePreference === undefined && existingNotices === undefined;
  if (runtime === undefined || selection === undefined || askNotices) {
    if (!process.stdin.isTTY) throw new Error('Em automação, informe --runtime e --roles.');
    const prompt = createInterface({ input: process.stdin, output: process.stdout });
    try {
      runtime ??= (await prompt.question(`Ambiente [${profiles.map(({ id }) => id).join('/')}] (portable): `)).trim() || 'portable';
      if (selection === undefined) {
        console.log('Toda instalação inclui:');
        for (const role of required) showRole(role, role.label);
        console.log('\nEscolha os especialistas que fazem sentido para seu projeto:');
        for (const [index, role] of options.entries()) {
          showRole(role, `${index + 1}. ${role.label}`);
        }
        const chosen = (await prompt.question('Digite os números separados por vírgula ou nenhum: ')).trim();
        selection = chosen === 'nenhum' ? 'none' : chosen.split(',').map((number) => {
          const index = Number(number.trim()) - 1;
          if (!Number.isInteger(index) || !options[index]) throw new Error(`Opção inválida: ${number}`);
          return options[index].id;
        }).join(',');
      }
      if (askNotices) {
        const choice = (await prompt.question('Quer receber avisos semanais quando houver uma nova versão? [s/N]: ')).trim().toLowerCase();
        noticePreference = choice === 's' || choice === 'sim';
      }
    } finally {
      prompt.close();
    }
  }

  await installTeam(target, runtime, selectedRoles(selection), noticePreference);
}

async function collectSkill(files, directory) {
  for (const entry of await readdir(source('./' + directory), { withFileTypes: true })) {
    const path = directory + '/' + entry.name;
    if (entry.isDirectory()) await collectSkill(files, path);
    else if (entry.isFile()) files.set('.agents/' + path, await readFile(source('./' + path)));
    else throw new Error(`Entrada inválida no pacote da skill: ${path}.`);
  }
}

async function installedFile(target, path) {
  // Reject links below the project root before inspecting or replacing a managed file.
  let current = target;
  try {
    for (const part of path.split('/')) {
      current = join(current, part);
      if ((await lstat(current)).isSymbolicLink()) {
        throw new Error(`Vínculo encontrado no destino. Arquivo preservado: ${current}.`);
      }
    }
    return await readFile(current);
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
    return null;
  }
}

async function applyInstallation(target, files) {
  const changes = [];
  const conflicts = [];
  for (const [path, value] of files) {
    const content = Buffer.from(value);
    const existing = await installedFile(target, path);
    if (existing?.equals(content)) continue;
    if (existing && /\.(md|mjs|json)$/.test(path) && isUtf8(existing) && isUtf8(content) &&
        existing.toString().replaceAll('\r\n', '\n') === content.toString().replaceAll('\r\n', '\n')) continue;
    const checksum = existing && createHash('sha256').update(existing).digest('hex');
    if (existing && !legacyFiles[path]?.includes(checksum)) {
      conflicts.push(join(target, path));
      continue;
    }
    changes.push({ path, content, existing });
  }
  if (conflicts.length) {
    throw new Error(`Instalação interrompida para preservar arquivos personalizados ou de outra configuração:\n${conflicts.join('\n')}`);
  }

  for (const { path, content, existing } of changes) {
    const destination = join(target, path);
    await mkdir(dirname(destination), { recursive: true });
    if (!existing) {
      try {
        await writeFile(destination, content, { flag: 'wx' });
      } catch (error) {
        if (error.code !== 'EEXIST' || !(await installedFile(target, path))?.equals(content)) throw error;
      }
      continue;
    }
    const temporary = destination + '.' + randomUUID() + '.tmp';
    await writeFile(temporary, content, { flag: 'wx' });
    try {
      const latest = await installedFile(target, path);
      if (latest?.equals(content)) continue;
      if (!latest?.equals(existing)) throw new Error(`Arquivo alterado durante a instalação: ${destination}.`);
      await rename(temporary, destination);
    } finally {
      await unlink(temporary).catch((error) => {
        if (error.code !== 'ENOENT') throw error;
      });
    }
  }
  return changes.filter(({ existing }) => existing).length;
}

async function installTeam(target, runtime, selection, noticePreference) {
  if (!profiles.some(({ id }) => id === runtime)) {
    throw new Error('Ambiente inválido. Use: ' + profiles.map(({ id }) => id).join(', ') + '.');
  }
  const selected = new Set(selection);
  for (const id of selected) {
    if (!options.some((role) => role.id === id)) throw new Error(`Especialista inválido: ${id}`);
  }

  const roles = required.concat(catalog.roles.filter((role) => selected.has(role.id)));
  const files = new Map([
    ['.agent-team/config.json', JSON.stringify({
      runtime,
      roles: roles.map((role) => role.id),
      external: [],
    }, null, 2) + '\n'],
    ['.agent-team/check-qa.mjs', await readFile(source('./check-qa.mjs'), 'utf8')],
    ['.agent-team/doctor.mjs', await readFile(source('./doctor.mjs'), 'utf8')],
    ['.agent-team/update-notices.mjs', await readFile(source('./update-notices.mjs'), 'utf8')],
  ]);
  await collectSkill(files, 'skills/team-documentation');

  for (const role of roles) {
    const id = `team-${role.id}`;
    await collectSkill(files, `skills/${id}`);
    if (runtime === 'opencode' || runtime === 'opencode-v2') {
      const instructions = role.id === 'manager'
        ? 'Acione apenas os especialistas instalados, conforme o fluxo da skill. Use o ID team-<papel> ao delegar.'
        : 'Receba tarefas do Gerente e devolva a ele seu resultado. Consulte a skill para o procedimento do seu papel.';
      const rules = agentPermissions(role.id, roles);
      // JSON flow syntax is also valid YAML frontmatter.
      const permissions = formatPermissions(rules, runtime);
      files.set(`.opencode/agents/${id}.md`, `---
description: ${JSON.stringify(role.description)}
mode: ${role.id === 'manager' ? 'primary' : 'subagent'}${permissions}
---
Carregue a skill ${id} no início do trabalho. ${instructions}
`);
    }
  }

  if (runtime === 'agentes-chat' || runtime === 'grok-bot') {
    const selectionName = roles.filter(role => !role.required).map(role => role.id).join('-') || 'essentials';
    const filename = runtime === 'agentes-chat' ? 'agentes-chat.json' : 'grok-bot.md';
    const path = `.agent-team/exports/${selectionName}/v${kitVersion}/${filename}`;
    await applyInstallation(target, new Map([[path, createExport(runtime, roles, files, { version: kitVersion, noticePreference })]]));
    console.log('Arquivo gerado — ' + join(target, path));
    console.log(runtime === 'agentes-chat'
      ? 'No Agentes.chat, importe o JSON em Configurações › Importar e exportar e confirme os perfis e skills.'
      : 'Anexe o arquivo ao seu Bot principal e confira os perfis e as skills na biblioteca privada.');
    return { runtime, roles, artifact: join(target, path) };
  }

  const updated = await applyInstallation(target, files);
  if (noticePreference !== undefined) await setNoticePreference(join(target, '.agent-team'), noticePreference);
  const installed = runtime === 'portable' ? 'Skills do projeto instaladas' : 'Perfis e skills gravados';
  console.log(`${installed} em ${target}: ${roles.map((role) => role.label).join(', ')}.`);
  if (updated) console.log(`Arquivos de versões anteriores atualizados: ${updated}.`);
  console.log(runtime === 'portable'
    ? 'Confirme a descoberta das skills e a atribuição aos perfis no seu aplicativo.'
    : 'Abra o projeto no OpenCode, confira os perfis e selecione team-manager.');
  return { runtime, roles };
}

try {
  await install();
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
