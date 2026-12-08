import { createHash } from 'node:crypto';
import { createReadStream } from 'node:fs';
import { lstat, readFile, realpath, stat, writeFile } from 'node:fs/promises';
import { isAbsolute, relative, resolve, sep } from 'node:path';

const nonEmpty = (value) => typeof value === 'string' && value.trim().length > 0;
const hash = (data) => createHash('sha256').update(data).digest('hex');

function projectFile(root, name) {
  if (!nonEmpty(name) || name.includes('\\') || name.includes(':') ||
      name.split('/').some((part) => !part || part === '.' || part === '..')) {
    throw new Error('Use caminhos relativos à raiz, com /, na lista do candidato.');
  }
  return resolve(root, name);
}

async function fingerprint(root, name) {
  const absolute = await realpath(projectFile(root, name));
  const fromRoot = relative(root, absolute);
  if (fromRoot === '..' || fromRoot.startsWith('..' + sep) || isAbsolute(fromRoot) ||
      !(await stat(absolute)).isFile()) {
    throw new Error('O candidato deve apontar apenas para arquivos do projeto.');
  }
  const digest = createHash('sha256');
  for await (const chunk of createReadStream(absolute)) digest.update(chunk);
  return digest.digest('hex');
}

async function snapshot(briefBytes, candidate) {
  const root = await realpath(process.cwd());
  const { files, deleted = [] } = candidate ?? {};
  if (!Array.isArray(files) || !Array.isArray(deleted) || files.length + deleted.length === 0) {
    throw new Error('O candidato precisa listar os arquivos revisados em files e, se houver, deleted.');
  }
  const paths = [...files, ...deleted];
  for (const name of paths) projectFile(root, name);
  const keys = process.platform === 'win32' ? paths.map((name) => name.toLowerCase()) : paths;
  if (new Set(keys).size !== paths.length) throw new Error('O candidato contém caminhos repetidos.');
  const records = [];
  for (const file of [...files].sort()) records.push([file, await fingerprint(root, file)]);
  for (const file of [...deleted].sort()) {
    try {
      await lstat(projectFile(root, file));
      throw new Error('Um arquivo declarado como removido ainda existe: ' + file);
    } catch (error) {
      if (error.code !== 'ENOENT') throw error;
    }
    records.push([file, null]);
  }
  return { briefSha256: hash(briefBytes), candidateSha256: hash(JSON.stringify(records)) };
}

function matchesSnapshot(record, current) {
  return record?.briefSha256 === current.briefSha256 &&
    record?.candidateSha256 === current.candidateSha256;
}

function validate(brief, report, current) {
  if (!matchesSnapshot(report, current)) {
    throw new Error('O parecer não corresponde ao brief e ao candidato atuais. Solicite novo QA.');
  }
  if (report.verdict !== 'pass' || !Array.isArray(report.blockers) || report.blockers.length !== 0) {
    throw new Error('O parecer precisa estar aprovado e sem bloqueios.');
  }
  if (!Array.isArray(brief?.criteria) || !brief.criteria.length || !Array.isArray(report.checks)) {
    throw new Error('O brief precisa de critérios e o parecer precisa de verificações.');
  }
  const expected = new Set();
  for (const criterion of brief.criteria) {
    if (!nonEmpty(criterion?.id) || !nonEmpty(criterion.requirement) ||
        !nonEmpty(criterion.expectedEvidence) || expected.has(criterion.id)) {
      throw new Error('Cada critério precisa de ID único, requirement e expectedEvidence.');
    }
    expected.add(criterion.id);
  }
  const checked = new Set();
  for (const check of report.checks) {
    if (!expected.has(check?.id) || checked.has(check.id) ||
        check.status !== 'pass' || !nonEmpty(check.evidence)) {
      throw new Error('Cada critério precisa de uma única aprovação com evidência.');
    }
    checked.add(check.id);
  }
  if (checked.size !== expected.size) throw new Error('O parecer não cobre todos os critérios.');
}

try {
  const [mode, briefPath, candidatePath, recordPath, ...extra] = process.argv.slice(2);
  if (!['snapshot', 'check', 'pending', 'resume'].includes(mode) ||
      !briefPath || !candidatePath || extra.length || (mode !== 'snapshot') !== Boolean(recordPath)) {
    throw new Error('Uso: check-qa.mjs snapshot <brief.json> <candidate.json> | check <brief.json> <candidate.json> <qa.json> | pending/resume <brief.json> <candidate.json> <estado.json>');
  }
  const briefBytes = await readFile(briefPath);
  const brief = JSON.parse(briefBytes);
  const candidate = JSON.parse(await readFile(candidatePath, 'utf8'));
  const current = await snapshot(briefBytes, candidate);
  if (mode === 'snapshot') {
    console.log(JSON.stringify(current, null, 2));
  } else if (mode === 'pending') {
    const pending = { status: 'awaiting-qa', ...current };
    await writeFile(recordPath, JSON.stringify(pending, null, 2) + '\n', { flag: 'wx' });
    console.log('Aguardando QA.');
  } else if (mode === 'resume') {
    const pending = JSON.parse(await readFile(recordPath, 'utf8'));
    if (pending?.status !== 'awaiting-qa' || !matchesSnapshot(pending, current)) {
      throw new Error('A espera registrada não corresponde ao candidato atual. Registre uma nova rodada de QA.');
    }
    console.log('Aguardando QA para o mesmo candidato.');
  } else {
    const report = JSON.parse(await readFile(recordPath, 'utf8'));
    validate(brief, report, current);
    console.log('Parecer completo para o brief e o candidato atuais.');
  }
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
