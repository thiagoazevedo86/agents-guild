import { randomBytes } from 'node:crypto';
import { createServer } from 'node:http';
import { once } from 'node:events';
import { readFile } from 'node:fs/promises';

const escapeHtml = (value) => String(value).replace(/[&<>"']/g, (character) =>
  ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[character]);

function roleCard(role, selected) {
  const id = 'option-' + escapeHtml(role.id);
  return '<label class="role">' +
    '<input type="checkbox" name="role" value="' + escapeHtml(role.id) + '"' +
    ' aria-labelledby="' + id + '-name" aria-describedby="' + id + '-description ' + id + '-benefit"' +
    (role.required ? ' checked disabled' : selected.has(role.id) ? ' checked' : '') + '>' +
    '<span class="role-text"><strong id="' + id + '-name">' + escapeHtml(role.label) + '</strong>' +
    '<span id="' + id + '-description">' + escapeHtml(role.description) + '</span>' +
    '<span id="' + id + '-benefit">' + escapeHtml(role.benefit) + '</span>' +
    (role.models ? '<small>Modelos sugeridos · ' + escapeHtml(role.models) + '</small>' : '') +
    '</span></label>';
}

async function readForm(request) {
  const chunks = [];
  let length = 0;
  for await (const chunk of request.iterator({ destroyOnReturn: false })) {
    length += chunk.length;
    if (length > 4096) break;
    chunks.push(chunk);
  }
  if (length > 4096) return null;
  return new URLSearchParams(Buffer.concat(chunks).toString('utf8'));
}

export async function openSetup({ target, required, options, profiles, initialRuntime, initialRoles, initialNotices, install }) {
  const template = await readFile(new URL('./setup-ui.html', import.meta.url), 'utf8');
  const route = '/setup/' + randomBytes(24).toString('hex');
  const knownRoles = new Set(options.map((role) => role.id));
  let installing = false;
  let completed = false;
  function page(title, content) {
    return template.replaceAll(/\{\{(title|project|content)\}\}/g, (_, key) => ({
      title: escapeHtml(title), project: escapeHtml(target), content,
    })[key]);
  }
  function form(runtime, selection, notices, error = '') {
    const selected = new Set(selection);
    const profileOptions = profiles.map(({ id, label }) =>
      '<option value="' + escapeHtml(id) + '"' + (id === runtime ? ' selected' : '') + '>' +
      escapeHtml(label) + '</option>').join('');
    return page('Escolha sua equipe', '<form method="post" action="' + route + '">' +
      (error ? '<p class="error" role="alert">' + escapeHtml(error) + '</p>' : '') +
      '<div class="runtime"><label for="runtime">Ambiente</label>' +
      '<select id="runtime" name="runtime">' + profileOptions + '</select></div>' +
      '<fieldset><legend>Incluídos na instalação</legend><div class="grid">' +
      required.map((role) => roleCard(role, selected)).join('') + '</div></fieldset>' +
      '<fieldset><legend>Especialistas opcionais</legend><div class="grid">' +
      options.map((role) => roleCard(role, selected)).join('') + '</div></fieldset>' +
      '<fieldset><legend>Avisos de atualização</legend><label class="role">' +
      '<input type="checkbox" name="update-notices" value="enable"' + (notices ? ' checked' : '') + '>' +
      '<span class="role-text"><strong>Quero receber avisos de novas versões</strong>' +
      '<span>O Guildmaster verifica no máximo uma vez por semana e só avisa quando houver uma versão mais recente.</span></span>' +
      '</label></fieldset>' +
      '<div class="actions"><span>Para instalar só Gerente e QA, deixe as opções desmarcadas.</span>' +
      '<button type="submit">Preparar equipe</button></div></form>');
  }
  function result({ roles, runtime, artifact }, notices) {
    const noticeStatus = 'Avisos de novas versões ' + (notices ? 'ativados' : 'desativados');
    if (artifact) {
      const next = runtime === 'agentes-chat' ? 'Importe o JSON em Configurações › Importar e exportar no Agentes.chat.' :
        'Anexe o Markdown ao Bot principal do Grok Bot e peça para aplicar o pacote.';
      return page('Pacote preparado', '<p><code>' + escapeHtml(artifact) + '</code></p>' +
        '<p>' + noticeStatus + ' nas instruções do pacote.</p><p>' + next + '</p>');
    }
    const portable = runtime === 'portable';
    const heading = portable ? 'Skills do projeto instaladas' : 'Perfis e skills gravados';
    const next = portable ? 'Confirme a descoberta das skills e a atribuição aos perfis no seu aplicativo.' :
      'Abra o projeto no OpenCode, confira os perfis e selecione <code>team-manager</code>.';
    return page(heading, '<p>' + roles.map((role) => escapeHtml(role.label)).join(', ') + '.</p>' +
      '<p>' + noticeStatus + '.</p>' +
      '<p>' + next + '</p>' +
      '<p>Você pode fechar esta aba.</p>');
  }
  function respond(response, status, html) {
    response.writeHead(status, {
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': 'no-store',
      'Referrer-Policy': 'same-origin',
      'X-Content-Type-Options': 'nosniff',
      'Content-Security-Policy': "default-src 'none'; style-src 'unsafe-inline'; form-action 'self'; base-uri 'none'; frame-ancestors 'none'",
    }).end(html);
  }

  const server = createServer(async (request, response) => {
    const host = '127.0.0.1:' + server.address().port;
    if (request.headers.host !== host || request.url !== route) {
      return respond(response, 404, '<h1>Página não encontrada</h1>');
    }
    if (request.method === 'GET' && !completed) {
      return respond(response, 200, form(initialRuntime, initialRoles, initialNotices));
    }
    if (request.method !== 'POST' || request.headers.origin !== 'http://' + host ||
        request.headers['content-type']?.split(';')[0] !== 'application/x-www-form-urlencoded') {
      return respond(response, 403, '<h1>Solicitação inválida</h1>');
    }
    if (installing || completed) return respond(response, 409, '<h1>Instalação já enviada</h1>');
    installing = true;
    try {
      const fields = await readForm(request);
      const runtime = fields?.get('runtime');
      const selection = fields?.getAll('role') ?? [];
      const notices = fields?.get('update-notices') === 'enable';
      if (!profiles.some(({ id }) => id === runtime) || selection.some((id) => !knownRoles.has(id))) {
        return respond(response, 400, form(initialRuntime, initialRoles, initialNotices, 'Selecione um ambiente e as opções disponíveis.'));
      }
      let installed;
      try {
        installed = await install(runtime, selection, notices);
      } catch (error) {
        return respond(response, 409, form(runtime, selection, notices, error.message));
      }
      completed = true;
      respond(response, 200, result(installed, notices));
      server.close();
    } catch {
      if (!response.headersSent) respond(response, 400, '<h1>Não foi possível ler a seleção</h1>');
    } finally {
      installing = false;
    }
  });
  server.requestTimeout = 15000;
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  console.log('Abra a tela de instalação no navegador: http://127.0.0.1:' + server.address().port + route);
  console.log('A tela fica disponível por até 15 minutos. Ctrl+C encerra o instalador.');
  const timeout = setTimeout(() => server.close(), 15 * 60 * 1000);
  try {
    await once(server, 'close');
  } finally {
    clearTimeout(timeout);
  }
}
