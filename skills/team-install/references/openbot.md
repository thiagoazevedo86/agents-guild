# Concluir a instalação no OpenBot Desktop

Use este fluxo quando o usuário quiser agentes permanentes na barra lateral do OpenBot. O kit usa `--runtime portable` para os arquivos do projeto. Execute `--doctor` na área de trabalho original do agente para descobrir o destino. Sem projeto aberto, o instalador prepara a subpasta `agent-team-project` ao confirmar a instalação. O vínculo com os perfis é feito com as ferramentas do próprio OpenBot.

## Uma equipe já existe

1. Use `list_agents` e depois `read_agent` para identificar com segurança o Gerente e os especialistas selecionados. Reaproveite os agentes existentes por ID. Se houver dois candidatos para o mesmo papel, mostre uma escolha visual antes de alterar um perfil.
2. Use `list_local_skills` e `read_local_skill` para localizar o pacote correspondente e sua revisão. Compare o pacote completo, incluindo `references/`, com a cópia atual do kit. Quando precisar publicar uma skill, disponibilize a pasta inteira na área de trabalho do agente instalador, preservando o nome e os caminhos relativos. Use `create_skill` para uma skill nova. Para atualizar uma revisão conhecida do kit, use `revise_skill` com a revisão corrente lida na biblioteca. Os hashes aceitos para o `SKILL.md` anterior ficam em `legacy-skill-hashes.json` na raiz do kit. Confira também as referências e arquivos adicionais contra a versão de origem. Preserve conflitos e casos em que a origem do pacote completo não puder ser confirmada.
3. A biblioteca e cada perfil têm revisões próprias. Use `install_local_skill` com o ID da skill local, a revisão exata e o `agentId` do perfil, inclusive em atualizações. Se o perfil já tiver a revisão correta desativada, use `set_skill_enabled`. Preserve arquivos modificados se o OpenBot recusar a atualização. Use `read_agent` para confirmar revisão e ativação. Se faltar uma ferramenta ou a atribuição falhar, diga qual perfil e habilidade ficaram pendentes.
4. Se o OpenBot ativar no chamador uma skill de outro papel ao criá-la, instale e verifique primeiro no perfil de destino. Depois desligue no chamador apenas a cópia ativada por esta instalação. Preserve as atribuições que já existiam.
5. Se o nome ou título de um perfil confirmado ainda usa o prefixo anterior `Ser` para o mesmo papel, use `update_profile` no mesmo ID para trocar apenas esse prefixo por `Sir`. Preserve nomes personalizados e confira o resultado com `read_agent`.

| Perfil | Skills do kit |
| --- | --- |
| Guildmaster | `team-manager`, `team-documentation` |
| Sir QA | `team-qa` |
| Sir Developer | `team-developer` |
| Sir UX/UI Designer | `team-ux-ui` |
| Sir Market Researcher | `team-prospector` |
| Sir Security Reviewer | `team-security` |
| Sir Release Manager | `team-publisher` |
| Sir Video Producer | `team-video` |
| Sir Agent Architect | `team-agent-architect` |

## Montar uma equipe nova

Use o mesmo mapeamento após localizar ou criar os perfis selecionados. Use os nomes da tabela em `create_agent` para os perfis novos que o usuário autorizou e reaproveite o Guildmaster existente. Em uma equipe nova, configure o agente atual como Guildmaster por padrão. Use outro perfil se o usuário já tiver indicado qual. Se a ferramenta exigir uma tarefa inicial, limite-a à configuração do papel e peça que aguarde o primeiro brief. Evite enviar mensagens de teste a todos durante a instalação.

Os especialistas recebem tarefas do Gerente quando houver um brief e devolvem o resultado a ele. Se o usuário pedir modelos diferentes, consulte `list_models` antes de configurar.

Informe ao final quais agentes foram reaproveitados ou criados e quais habilidades foram confirmadas em cada perfil. O diretório `.agents/skills` comprova a instalação de arquivos no projeto. A lista retornada por `read_agent` comprova a atribuição gerenciada no OpenBot.

[Perfis e ferramentas do OpenBot](https://github.com/nightly-labs/openbot/blob/main/docs/architecture/agents.md#prompt-driven-agent-profiles) · [Biblioteca local de skills](https://github.com/nightly-labs/openbot/blob/main/docs/architecture/skills-and-plugins.md#local-skill-library)
