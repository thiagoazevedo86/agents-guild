# Agents Guild

[Apoiar o Agents Guild no GitHub Sponsors](https://github.com/sponsors/thiagoazevedo86)

[English](README.md)

**Beta.** Consulte [o que foi verificado](#o-que-foi-verificado).

Instale uma equipe de agentes em um projeto, converse com o **Guildmaster** e acompanhe o aceite de cada entrega pelo **QA**.

Código disponível sob a [licença MIT](LICENSE). Site oficial em [agentsguild.veelix.com.br](https://agentsguild.veelix.com.br/pt/).

## Primeira instalação

1. Abra a [página de instalação](https://agentsguild.veelix.com.br/pt/#install), clique em **Copiar prompt de instalação** e cole o texto na conversa com o agente que você já usa no projeto.
2. Escolha os especialistas quando o agente perguntar. Guildmaster e Sir QA já vêm incluídos. Confira se os perfis e as skills instalados aparecem no aplicativo.
3. Ao concluir, use **Copiar primeira missão** no site e envie o pedido ao Guildmaster.

Se o aplicativo pedir um arquivo, abra [Instalar por arquivo](https://agentsguild.veelix.com.br/pt/#installation-files). Anexe `grok-bot.md` à conversa com o Bot principal do Grok Bot e escolha os especialistas ali. O JSON inicial `agentes-chat.json` importa Guildmaster e Sir QA. Para incluir especialistas no Agentes.chat, peça ao agente instalador que gere um JSON com a equipe escolhida e revise o arquivo em **Configurações › Importar e exportar**.

## Instalação local

Você precisa de Node.js 22 ou superior, acesso de escrita ao projeto de destino e Git para clonar o kit. Se já tiver uma cópia local, use o caminho dela. Abra o terminal na raiz **do projeto que receberá a equipe**.

```powershell
node --version
git clone https://github.com/thiagoazevedo86/agents-guild.git ../agent-guild
$kit = '../agent-guild'
node "$kit/install.mjs" --ui
```

Abra no navegador o endereço local que o comando imprimir. Na tela, escolha o ambiente, marque os especialistas que quiser e clique em **Preparar equipe**. Gerente e QA já aparecem incluídos. Use `opencode` para OpenCode 1.x, `opencode-v2` para OpenCode V2 ou `portable` para ambientes que descobrem skills em `.agents/skills`. O modo de terminal continua disponível ao executar o comando sem `--ui`.

Sem `--dir`, o kit usa o projeto reconhecido na área de trabalho ou a subpasta `agent-team-project`. Ao iniciar o instalador de dentro da pasta do próprio kit, ele usa `Agent Team Projects/agent-team-project` na sua pasta pessoal. Passe `--dir` para escolher outro destino.

Se o agente precisar usar uma cópia local do kit, indique o caminho da [skill team-install](skills/team-install/SKILL.md). A instalação também pode ser executada com opções explícitas.

```powershell
node "$kit/install.mjs" --list
node "$kit/install.mjs" --dir . --runtime opencode --roles developer,ux-ui,video
```

O comando instala Gerente, QA, Desenvolvimento, UX/UI e Vídeo. Os outros papéis opcionais aparecem em `--list`. Para uma instalação mínima via CLI, use `--roles none`. Para incluir o Arquiteto de Agentes, selecione-o na tela ou acrescente `agent-architect` à lista de papéis. Ele desenha novos perfis, escreve suas skills e prepara os casos de teste para o QA.

O instalador grava no projeto de destino as pastas completas das skills selecionadas. Para atualizar, repita a instalação com o mesmo ambiente e a mesma seleção. Arquivos idênticos são reutilizados e versões anteriores reconhecidas são atualizadas. Se houver personalizações em conflito, a instalação mostra os caminhos antes de gravar as atualizações.

A versão 0.1.4 adiciona auditorias estáticas sob demanda ao **Sir Security Reviewer**. Ao auditar um módulo ou repositório, ele registra a cobertura e pode usar um relatório anterior do mesmo escopo para acompanhar correções. Para atualizar um projeto existente, repita a instalação com o mesmo ambiente e a mesma seleção de papéis.

A instalação mostra os comandos detectados e as referências a consultar. Para repetir a leitura sem instalar, rode `node "$kit/install.mjs" --dir . --doctor`. No projeto instalado, `node .agent-team/doctor.mjs --json` lista os dados para o Gerente. O diagnóstico lê scripts Node e aponta configurações de outras stacks e da CI para revisão.

O catálogo também mostra [modelos sugeridos por papel](docs/models.md). A instalação mantém a seleção de modelos do seu ambiente.

## Avisos de atualização opcionais

Você pode aceitar na instalação ou pedir ao Guildmaster para ativar ou desativar depois. Quando você inicia uma conversa ou faz um novo pedido, ele consulta os releases públicos no GitHub no máximo uma vez a cada sete dias. Só avisa se encontrar uma versão mais recente que ainda não anunciou. A instalação da versão nova exige autorização separada.

Na instalação local, use `--update-notices enable` ou `--update-notices disable`. Depois, use `node .agent-team/update-notices.mjs enable` ou `disable`. Repetir a instalação sem essa opção preserva a preferência. Perfis importados sem acesso ao verificador local precisam de memória privada persistente e acesso web. [Versões e notas de lançamento](https://github.com/thiagoazevedo86/agents-guild/releases)

## Verificação no ambiente

A seleção é feita uma vez. A skill de instalação prepara o projeto e continua com a configuração e a conferência disponíveis no ambiente. Consulte a [verificação por ambiente](docs/install.md) ou o [guia para uma equipe existente no OpenBot](skills/team-install/references/openbot.md).

### Orca via OpenCode V2

1. Abra seu projeto no Orca e inicie o OpenCode V2 no terminal do Orca. Na [página de instalação](https://agentsguild.veelix.com.br/pt/#install), escolha **Orca via OpenCode V2** e cole o prompt de instalação no OpenCode. Para instalar pela linha de comando, use `--runtime opencode-v2` a partir da pasta do projeto.
2. Selecione `team-manager` no OpenCode V2 nesse terminal. Para experimentar o ciclo de revisão, inclua **Sir Developer** na instalação e envie a primeira tarefa ao Guildmaster.

O fluxo completo rodou com um modelo real no terminal do Orca 1.4.304, no WSL 2, com OpenCode 2.5.1. O QA reprovou a primeira entrega, Desenvolvimento corrigiu, o QA aprovou a nova revisão e o Guildmaster validou o parecer final. A instalação completa gerou nove perfis e dez skills. No chat nativo do Orca, foram verificadas a abertura da sessão e a leitura da skill do Guildmaster. [Orca com WSL](https://orca.dev/docs/wsl-hosts)

## Agentes.chat e Grok Bot

Gere um arquivo com a equipe escolhida usando `node "$kit/install.mjs" --dir . --runtime agentes-chat --roles developer` ou troque o ambiente por `grok-bot`. O instalador imprime o caminho exato em `.agent-team/exports/<equipe>/<versão>/`. Uma nova versão fica ao lado das anteriores. Repetir a mesma versão reaproveita o arquivo idêntico e aponta eventuais conflitos com edições feitas por você. Consulte o [procedimento por plataforma](docs/install.md#integrações-em-validação) e o [teste de aceite](docs/install.md#teste-de-aceite-no-aplicativo).

## Primeira tarefa

- **OpenCode.** Abra o projeto instalado e selecione `team-manager` como agente principal da sessão.
- **Portátil.** Abra o projeto num agente que carregue skills de `.agents/skills` e peça que use `team-manager`. A forma de invocar skills depende do ambiente.

Com Desenvolvimento instalado, envie ao Gerente uma tarefa que caiba em uma rodada curta:

> Corrija o cálculo do total quando a lista está vazia. Antes de implementar, registre um caso vazio e um caso com itens. Peça ao QA para executar os dois e me informe o resultado com as evidências.

O Gerente registra os critérios, encaminha a tarefa, recebe o candidato e atualiza a documentação afetada. A [skill de documentação](skills/team-documentation/SKILL.md) acompanha o Gerente em toda instalação. O QA verifica a revisão, incluindo a documentação alterada, e devolve seu parecer. Se encontrar falha, o Gerente a encaminha ao responsável e pede nova verificação da versão corrigida. Se faltar uma ferramenta, acesso ou especialista necessário, o Gerente informa a pendência. Você continua conversando com o Gerente durante todo o ciclo. O registro da entrega guarda a fase e a próxima ação para retomar o trabalho em outra sessão.

O mesmo fluxo atende UX/UI, Pesquisa, Segurança, Vídeo e Publicação. Para vídeo, combine o entregável no brief, como roteiro, storyboard ou corte final. Produzir e revisar um corte depende das ferramentas disponíveis no projeto.

## O que foi verificado

| Superfície | Resultado |
| --- | --- |
| Instalação interativa e por opções | Verificada localmente, incluindo a seleção e o tratamento de arquivos em conflito. |
| OpenCode | OpenCode 1.19.6 e V2.4.6 reconheceram 9 perfis e 10 skills. Em 1.19.6, uma execução com respostas controladas verificou a retomada e o ciclo de correção e aceite entre sessões distintas. |
| Orca via OpenCode V2 | Ciclo completo validado com um modelo real no terminal do Orca no WSL 2. [Como instalar](#orca-via-opencode-v2) |
| Portátil | Instalação das skills verificada. Descoberta e execução dependem do agente escolhido. |
| OpenBot Desktop | Os arquivos foram verificados no modo portátil. A atribuição nativa de todas as skills ainda precisa de teste em uma sessão autenticada. |
| Aceite | A demo local verificou a reprovação inicial, a correção, o aceite e a invalidação do parecer após mudanças no brief ou no candidato. |

Use a [demo reproduzível](docs/demo.md) para testar o fluxo, o [guia de aceite](docs/qa.md) para conhecer o formato do parecer e a [validação das skills](docs/validacao-skills.md) para ver a comparação com a versão anterior.

## Permissões no OpenCode

O Gerente delega aos agentes instalados. QA, Segurança e Publicador têm leitura local e solicitação de autorização de shell no runtime, com edição por ferramentas bloqueada. O Prospector tem busca e leitura web e acesso de leitura às referências do próprio papel. QA pode precisar de comandos aprovados pelo ambiente para rodar testes ou produzir logs. Shell autorizado executa com as permissões disponíveis ao processo, por isso a revisão do candidato usa também as impressões digitais. Use as credenciais restritas ao destino aprovado para publicar. No perfil portátil, o agente hospedeiro aplica as permissões. [Permissões do OpenCode V2](https://opencode.ai/docs/permissions/) · [Diferenças entre V1 e V2](https://opencode.ai/docs/migrate-v1/)
