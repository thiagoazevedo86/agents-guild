import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';

function reportFromTask(event) {
  const output = event.part.state.output ?? '';
  const body = output.match(/<task_result>([\s\S]*?)<\/task_result>/)?.[1] ?? output;
  const block = body.match(/\x60{3}(?:json)?\s*(\{[\s\S]*?\})\s*\x60{3}/i);
  return JSON.parse((block?.[1] ?? body).trim());
}

try {
  const [mode, projectPath, logPath, ...extra] = process.argv.slice(2);
  if (!['isolated', 'full'].includes(mode) || !projectPath || !logPath || extra.length) {
    throw new Error('Uso: node verify-demo.mjs <isolated|full> <projeto> <eventos.jsonl>');
  }

  const project = resolve(projectPath);
  const log = await readFile(logPath, 'utf8');
  const events = log.split(/\r?\n/).filter((line) => line.trim()).map((line) => JSON.parse(line));
  const calls = events.filter((event) => event.type === 'tool_use' && event.part?.tool === 'task');
  const roles = mode === 'full' ? ['team-qa', 'team-developer', 'team-qa'] : ['team-qa'];
  assert.deepEqual(calls.map((event) => event.part.state.input.subagent_type), roles,
    'A sessão precisa demonstrar a ordem esperada de delegações.');
  assert(calls.every((event) => event.part.state.status === 'completed'),
    'Cada delegação precisa ter sido concluída.');

  const finalTask = calls.at(-1);
  const approved = reportFromTask(finalTask);
  assert.equal(approved.verdict, 'pass', 'O parecer do último QA precisa estar aprovado.');
  if (mode === 'full') {
    const baseline = reportFromTask(calls[0]);
    assert.equal(baseline.verdict, 'fail', 'O primeiro QA precisa registrar a regressão.');
    assert.equal(baseline.briefSha256, approved.briefSha256, 'A tarefa precisa conservar o mesmo brief.');
    assert.notEqual(baseline.candidateSha256, approved.candidateSha256, 'O candidato precisa mudar entre os pareceres.');
  }

  const recorded = JSON.parse(await readFile(join(project, 'qa.json'), 'utf8'));
  assert.deepEqual(recorded, approved, 'qa.json precisa preservar o parecer devolvido pelo QA.');
  const following = events.slice(events.indexOf(finalTask) + 1);
  assert(following.some((event) => {
    const { tool, state } = event.part ?? {};
    return event.type === 'tool_use' && event.sessionID === finalTask.sessionID &&
      tool === 'bash' && state?.status === 'completed' &&
      /^node\s+[./\\\w-]*check-qa\.mjs\s+check\s/.test(state.input?.command ?? '') &&
      state.output?.includes('Parecer completo para o brief e o candidato atuais.');
  }), 'O Gerente precisa rodar e obter sucesso no check depois de receber o segundo parecer.');

  const verified = spawnSync(process.execPath,
    ['.agent-team/check-qa.mjs', 'check', 'brief.json', 'candidate.json', 'qa.json'],
    { cwd: project, encoding: 'utf8' });
  if (verified.error) throw verified.error;
  assert.equal(verified.status, 0, verified.stderr || verified.stdout);
  console.log('Delegação, parecer devolvido pelo QA e aceite do candidato verificados.');
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
