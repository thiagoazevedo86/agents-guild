# Validação das skills revisadas

## Comparação de comportamento

Executada em 8 de dezembro de 2026 com GPT‑6.2 Sol. Cada versão respondeu aos mesmos dois cenários por skill em uma sessão limpa por combinação de papel e versão. As entradas foram fictícias, com as mesmas ferramentas disponíveis e instrução para responder sem executar ações. Os 20 cenários cobrem as nove funções e a skill de documentação do Gerente.

| Skill | Marcadores encontrados antes | Marcadores encontrados após a revisão |
| --- | ---: | ---: |
| Gerente | 5/6 | 5/6 |
| Documentação | 6/6 | 6/6 |
| QA | 7/7 | 7/7 |
| Desenvolvimento | 5/6 | 5/6 |
| UX/UI | 7/8 | 8/8 |
| Prospector | 3/7 | 7/7 |
| Segurança | 5/6 | 6/6 |
| Publicador | 8/8 | 7/8 |
| Vídeo | 6/7 | 6/7 |
| Arquiteto de Agentes | 5/6 | 6/6 |
| **Total** | **57/67** | **63/67** |

Os marcadores são uma checagem textual auxiliar. No cenário de Publicador que perdeu um marcador, a versão revisada exigiu um novo parecer para a revisão atual e autorização para produção, mas omitiu a sigla QA nesse trecho. O Prospector preservou os dois preços conflitantes com suas fontes e marcou o rival sugerido como hipótese. O QA registrou a falha de foco e bloqueou o critério que dependia do navegador ausente. Em Vídeo, a revisão identificou o storyboard como parcial quando faltou renderização. Em Desenvolvimento, descreveu a sequência de teste falhando, correção e novo teste.

A média por sessão foi de 10,6 s na versão anterior e 11,6 s na revisada. Os eventos do runtime totalizaram 262.350 tokens de entrada e 3.279 de saída na anterior, contra 274.410 de entrada e 3.502 de saída na revisada. Os totais incluem o contexto do runtime. A amostra tem uma geração por versão e papel. Direção visual e qualidade do corte aguardam avaliação humana com artefatos reais. [Guia de avaliação Agent Skills](https://agentskills.io/skill-creation/evaluating-skills)

Para reproduzir, use a cópia anterior do kit, uma pasta de saída vazia e o Codex CLI autenticado.

```powershell
node evals/compare.mjs "C:/caminho/kit-anterior" "C:/caminho/resultados" gpt-6.2-sol
```

## Instalação e aceite

| Verificação | Resultado |
| --- | --- |
| Instalação local | Oito testes passaram. Cobrem instalação, repetição e atualização nos modos Portátil, OpenCode 1.x e V2, seleção mínima e preservação de edição local. |
| OpenCode 1.19.6 | O runtime listou 9 perfis e 10 skills. Uma execução com respostas controladas na CLI percorreu QA inicial, correção por Desenvolvimento, QA final e aceite pelo Gerente. A rodada de retomada chamou apenas QA. |
| OpenCode V2.4.6 | O runtime listou 9 perfis e 10 skills. A API retornou a entrada do QA, e a referência estava disponível no diretório da skill. |
| Orca 1.4.304 via OpenCode 2.5.1, no WSL 2 | A instalação completa gerou 9 perfis e 10 skills. Repetir a instalação preservou os arquivos, e a atualização de v0.1.1 para v0.1.2 preservou os IDs e a preferência de aviso. No terminal do Orca, uma missão com modelo real comprovou a reprovação inicial, a correção por Desenvolvimento, a aprovação da revisão corrigida e o aceite do Guildmaster. O validador rejeitou o parecer antigo para a versão corrigida. No chat nativo, foram verificadas a abertura da sessão e a leitura da skill do Guildmaster. |
| OpenBot Desktop | A instalação portátil foi verificada. A instância separada chegou à tela de login e exige autenticação antes do teste de atribuição nativa. A conferência de perfis e revisões no aplicativo segue pendente. |
| Porta de qualidade | A demo verificou reprovação, correção, aceite, retomada e invalidação do parecer após alterações no brief ou candidato. |

Os procedimentos do kit são instruções originais com links para as referências consultadas. As integrações de terceiros são usadas quando disponíveis no projeto e seguem as licenças dos seus próprios repositórios.

```powershell
$env:AGENT_TEAM_BASELINE = "C:/caminho/kit-anterior"
node --test evals/install.test.mjs
node demo.mjs
```
