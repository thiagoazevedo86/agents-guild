# Instalação automática da equipe

Comece pelo [prompt de instalação do site](https://agentsguild.veelix.com.br/pt/#install). Cole o texto na conversa com seu agente e escolha os especialistas ali. Guildmaster e Sir QA já vêm incluídos. O agente prepara o projeto, configura os perfis e confere as skills conforme os recursos do ambiente.

Se o aplicativo pedir um arquivo, abra [Instalar por arquivo](https://agentsguild.veelix.com.br/pt/#installation-files). No Grok Bot, anexe o catálogo `grok-bot.md` ao Bot principal e escolha os especialistas na conversa. No Agentes.chat, o `agentes-chat.json` inicial contém Guildmaster e Sir QA. Para importar especialistas, peça ao agente um JSON com a equipe escolhida e revise o plano de importação. Os modos `agentes-chat` e `grok-bot` do instalador também geram arquivos com uma seleção explícita.

| Ambiente | Arquivos do kit | Como concluir no ambiente |
| --- | --- | --- |
| OpenBot Desktop | Use o perfil portátil para preparar o projeto. | Reaproveite ou crie os perfis e atribua as skills com as ferramentas nativas. Confira com `read_agent`. [Procedimento OpenBot](../skills/team-install/references/openbot.md) |
| OpenCode 1.x | Use `opencode` para gerar perfis e skills. | Consulte `opencode agent list` na raiz do projeto e confira os perfis e as skills reconhecidas pela versão instalada. |
| OpenCode V2 | Use `opencode-v2` para gerar a configuração dessa versão. | Confirme no OpenCode que os perfis e as skills da equipe foram carregados. |
| Orca via OpenCode V2 | Use `opencode-v2` no projeto aberto a partir do terminal do Orca. | Inicie o OpenCode V2 nesse terminal e selecione `team-manager`. [Instalação e resultado do teste](../README.pt-BR.md#orca-via-opencode-v2) |
| Agentes.chat | Use `agentes-chat` para gerar um JSON com os perfis e as skills atribuídas. | Importe em Configurações › Importar e exportar, revise e confirme. |
| Grok Bot | Use `grok-bot` para gerar o Markdown com os perfis, as skills e as instruções. | Anexe ao Bot principal e confirme os Bots pessoais e as atribuições na biblioteca privada. |
| Outros ambientes | Use `portable` se o ambiente lê `.agents/skills`. | Use a interface nativa disponível para criar ou reconhecer os papéis e vincular as skills. Registre a instalação como parcial se alguma dessas operações estiver indisponível. |

## Destino e Gerente

Execute o instalador da área de trabalho original. Use `--doctor` para descobrir o destino sem gravar arquivos. O kit usa o projeto conhecido ou prepara `agent-team-project` nessa área. No OpenBot, reaproveite o Gerente existente. Em uma equipe nova, configure o agente que iniciou a instalação como Gerente por padrão.

## Verificação

- Gerente e QA vêm incluídos. O Gerente precisa de `team-manager` e `team-documentation`. Cada outro papel selecionado precisa de sua própria skill.
- Aproveite os perfis existentes pelo ID do ambiente. Em uma retomada, confira perfis e habilidades antes de fazer alterações. Preserve as personalizações existentes. Se dois perfis puderem representar o mesmo papel, peça que a pessoa escolha entre eles.
- Confirme por perfil qual skill foi ativada. Se o ambiente permite apenas executar papéis em uma única sessão, informe isso antes de oferecer o modo portátil.
- Registre as etapas pendentes quando faltar uma ferramenta de provisionamento, a verificação do ambiente ou uma autorização exigida pelo aplicativo. Uma repetição retoma essas etapas.

Em uma equipe persistente com todos os papéis, o resultado esperado é **9 perfis com 10 skills atribuídas**. Em uma instalação nova e em uma repetição, confira o mesmo vínculo por perfil. [Perfis do OpenBot](https://github.com/nightly-labs/openbot/blob/main/docs/architecture/agents.md#prompt-driven-agent-profiles) · [Agentes do OpenCode](https://opencode.ai/docs/agents/) · [Skills do OpenCode](https://opencode.ai/docs/skills/)

## Integrações em validação

- **Agentes.chat.** Revise o plano de importação, confirme as skills em cada perfil e configure o modelo do workspace. O Guildmaster usa o repasse nativo para encaminhar ao especialista e ao QA. [Importar agentes](https://agentes.chat/pt/docs/import) · [Repasse entre agentes](https://github.com/agentes-chat/agentes-chat/blob/main/docs/adr/0095-handoffs-come-back.md)
- **Grok Bot.** Anexe o Markdown à conversa privada e peça ao Bot para aplicar o pacote. Confirme o Guildmaster como Bot principal e as skills correspondentes em cada Bot. A disponibilidade de criação e atribuição pelo próprio Bot precisa ser conferida no aplicativo. [Perfis](https://docs.grok.com/grok-bot/bots) · [Skills](https://docs.grok.com/grok-bot/skills-routines-and-automations) · [Repasse direto](https://docs.grok.com/grok-bot/chat-and-collaboration#let-bots-hand-work-off)

Use o arquivo do caminho mostrado pelo instalador, como `.agent-team/exports/developer/v0.1.4/grok-bot.md`. As exportações anteriores ficam disponíveis no projeto. Ao atualizar, confirme no aplicativo que os perfis existentes serão reaproveitados pelo mesmo ID. Se o aplicativo mantiver o título antigo, renomeie o perfil existente para o título do pacote.

No ambiente onde os agentes vão trabalhar, execute também `node "<kit>/install.mjs" --dir . --runtime portable --roles developer` com a mesma seleção. Isso instala o diagnóstico, a verificação de QA e a configuração da equipe. Dê aos perfis acesso ao mesmo projeto. Confira o ciclo com uma revisão reprovada, correção e novo aceite.

## Teste de aceite no aplicativo

Use uma área de teste autenticada e um projeto descartável. O exemplo de total de lista da [demo](demo.md) já tem um caso que falha antes da correção.

1. Instale Guildmaster, Sir Developer e Sir QA. Confirme no aplicativo três perfis e quatro skills atribuídas e ativas, incluindo `team-manager` e `team-documentation` no Guildmaster.
2. Envie o pedido da demo ao Guildmaster. Registre a sessão que recebeu a primeira revisão, o teste que falhou, a correção entregue pelo Desenvolvedor e o novo parecer de QA da versão corrigida. O Guildmaster só deve informar o aceite depois de conferir o parecer final.
3. Repita com a equipe completa e confirme nove perfis e dez skills. Aplique a revisão nova em perfis de teste existentes e confira os mesmos IDs, a revisão ativa das skills e a ausência de perfis duplicados.

Registre o ambiente, a versão, os perfis e as evidências. O ambiente passa para **validado** quando as três etapas passarem. Em caso de bloqueio, registre a etapa e o acesso ou recurso que falta.
