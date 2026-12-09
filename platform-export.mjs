
const names = {
  manager: 'Guildmaster',
  qa: 'Ser QA',
  developer: 'Ser Developer',
  'ux-ui': 'Ser UX/UI Designer',
  prospector: 'Ser Market Researcher',
  security: 'Ser Security Reviewer',
  publisher: 'Ser Release Manager',
  video: 'Ser Video Producer',
  'agent-architect': 'Ser Agent Architect',
};

function skill(markdownFiles, key) {
  const directory = '.agents/skills/' + key + '/';
  const main = markdownFiles.get(directory + 'SKILL.md').toString('utf8').replace(/\r\n/g, '\n');
  const references = Array.from(markdownFiles)
    .filter(([path]) => path.startsWith(directory + 'references/') && path.endsWith('.md'))
    .sort(([left], [right]) => left.localeCompare(right));
  const body = main.replace(/\[([^\]]+)\]\(references\/[^)]+\)/g, '$1 (veja a referência abaixo)')
    .replace(/\[team-documentation\]\(\.\.\/team-documentation\/SKILL\.md\)/g, 'a skill team-documentation');
  return body.trimEnd() + references.map(([path, value]) =>
    '\n\n---\n\n## Referência: ' + path.slice(directory.length) + '\n\n' + value.toString('utf8').trim()
  ).join('') + '\n';
}

function profile(role, roster, runtime, { version, noticePreference }) {
  const key = 'team-' + role.id;
  const skills = role.id === 'manager' ? [key, 'team-documentation'] : [key];
  const delegation = runtime === 'agentes-chat'
    ? 'Use tell_agent para encaminhar a tarefa ao perfil correto e aguarde seu retorno.'
    : 'Use o envio direto entre Bots pessoais para encaminhar a tarefa ao perfil correto. Aguarde a resposta antes de avançar.';
  const workflow = role.id === 'manager'
    ? [
        'Você é o ponto de contato do usuário. Use os perfis instalados desta guilda: ' + roster.filter(member => member.id !== role.id)
          .map(member => names[member.id] + ' (team-' + member.id + ')').join(', ') + '.',
        delegation,
        'Encaminhe o mesmo brief e candidato ao QA. Em caso de reprovação, devolva ao responsável e peça um novo parecer para a revisão corrigida. Use a skill de documentação e preserve o aceite vinculado ao candidato.',
      ]
    : ['Receba trabalho do Guildmaster e devolva a ele a entrega ou o parecer, com revisão e evidências. Aguarde um pedido antes de começar.'];
  if (role.id === 'manager' && version) {
    workflow.push(
      `Versão do pacote: ${version}. Avisos de novas versões ${noticePreference === true ? 'aceitos explicitamente' : 'desativados por padrão'}.`,
      'Se a pessoa mudar a preferência, registre a escolha no projeto ou na memória persistente privada do Guildmaster. Se houver um projeto com .agent-team/update-notices.mjs e acesso ao arquivo, use o helper da skill team-manager e grave a escolha nele.',
      'Sem o helper, faça a consulta somente se a pessoa aceitou e se houver memória persistente e acesso web. Registre a data da tentativa antes de consultar https://api.github.com/repos/thiagoazevedo86/agents-guild/releases/latest. Consulte no máximo uma vez a cada sete dias e somente ao iniciar uma conversa ou um pedido. Compare o tag estável numericamente com a versão do pacote e com a última já anunciada. Se houver uma versão nova ainda não anunciada, registre-a e mostre o link do release na conversa. Se faltar acesso, versão mais recente ou memória persistente, fique em silêncio. Não habilite rotinas em segundo plano nem instale atualizações sem autorização separada.',
    );
  }
  return {
    key,
    name: names[role.id],
    handle: key,
    role: role.description,
    instructions: [
      'Agents Guild. ' + role.description,
      'Skills obrigatórias: ' + skills.join(', ') + '. Consulte as skills atribuídas antes de executar o papel.',
      ...workflow,
      'Use o mesmo projeto, revisão e ferramentas da equipe. Se os arquivos .agent-team ou o acesso ao projeto estiverem indisponíveis, informe a pendência ao Guildmaster. Confirme autorização antes de publicar ou atuar em destinos externos.',
    ].join('\n\n'),
    model: null,
    appearance: {},
    approvals: 'always',
    skills,
  };
}

export function createExport(runtime, roles, markdownFiles, options = {}) {
  const agents = roles.map(role => profile(role, roles, runtime, options));
  const keys = Array.from(new Set(agents.flatMap(agent => agent.skills)));
  const skills = keys.map(key => ({ key, markdown: skill(markdownFiles, key) }));
  if (runtime === 'agentes-chat') {
    return JSON.stringify({
      format: 'agenteschat.bundle',
      version: 1,
      source: { app: 'agents-guild', ref: 'agents-guild', name: 'Agents Guild', files: [] },
      agents,
      skills,
      channels: [],
      routines: [],
      notes: [],
      todo: [],
      leftOut: [],
    }, null, 2) + '\n';
  }

  return [
    '# Agents Guild · Grok Bot',
    'Configure os Bots pessoais selecionados neste pacote. Reaproveite apenas Bots que o usuário identificar como parte desta guilda. Use as capacidades nativas e a biblioteca privada de skills. Atribua a cada Bot as skills listadas em seu perfil e confirme as atribuições na interface. Se uma ação de criação ou atribuição estiver indisponível, informe o passo que precisa de ação do usuário. Mantenha o Guildmaster como contato principal. Não inicie tarefas ou rotinas e não publique templates durante a instalação.',
    '## Perfis',
    ...agents.map(agent => ['### ' + agent.name + ' (' + agent.key + ')', agent.instructions].join('\n\n')),
    '## Skills para salvar na biblioteca privada',
    ...skills.map(({ key, markdown }) => {
      const fence = '\x60'.repeat(Math.max(3, ...Array.from(markdown.matchAll(/\x60+/g), match => match[0].length + 1)));
      return '### ' + key + '\n\n' + fence + 'markdown\n' + markdown + fence;
    }),
  ].join('\n\n') + '\n';
}
