# Modelos sugeridos por papel

Referências conferidas em 7 de dezembro de 2026. Estas são sugestões iniciais para testar no projeto. O instalador mostra as opções e usa as configurações de modelo já disponíveis no ambiente do usuário.

| Papel | Primeira escolha | Alternativas e quando usar |
| --- | --- | --- |
| Gerente | GPT-6.2 Sol | Claude Opus 5.5 para planejamento com decisões difíceis. Gemini 4 Neon para coordenação em um ambiente Google. |
| Desenvolvimento | Claude Sonnet 5.5 | GPT-6.2 Sol para tarefas cotidianas. Claude Opus 5.5 para refatorações e bugs que atravessam vários componentes. |
| QA | GPT-6.2 Sol | Claude Sonnet 5.5 como alternativa. Use Claude Opus 5.5 para revisar critérios ambíguos ou regressões difíceis de diagnosticar. |
| UX/UI | Gemini 4 Neon com `gemini-frontend-design` | Claude Sonnet 5.5 para iterar e revisar telas. Use um ambiente com acesso às capturas ou ao preview. |
| Prospector | Grok 4.7 com busca habilitada | Gemini 4 Neon com busca no ambiente. Verifique se a pesquisa consegue abrir fontes e registrar datas antes de começar. |
| Segurança | Claude Opus 5.5 | Use em revisões defensivas de mudanças complexas, com acesso ao diff e aos sinais de teste ou análise do projeto. |
| Publicador | Claude Haiku 5.5 para rotinas de release | GPT-6.2 Sol quando houver falha de publicação, mudança de destino ou decisão de rollback. O fluxo utiliza as ferramentas e autorizações já configuradas. |
| Vídeo | Gemini 4 Neon para roteiro e direção | Claude Sonnet 5.5 para roteiro. Para gerar clipes, conecte um serviço de vídeo, como Grok Imagine Video 1.5 ou Gemini Omni Flash. A produção final pode exigir edição e revisão do arquivo. |
| Arquiteto de Agentes | Claude Opus 5.5 | GPT-6.2 Sol para configurar papéis bem definidos ou revisar uma skill curta. |

Para começar com uma conta de provedor só, use o modelo disponível que atende às ferramentas de cada tarefa. Priorize uma sessão de QA separada quando houver delegação, inclusive se o QA usar o mesmo modelo que o Desenvolvedor. Compare o perfil sugerido com o modelo atual usando o mesmo brief, os mesmos critérios, as mesmas ferramentas e um defeito conhecido. Registre falhas detectadas, aprovações incorretas, tempo e custo.

## Referências

- [GPT-6.2 Sol](https://openai.com/index/introducing-gpt-6-2-astra-sol/)
- [Claude Opus 5.5](https://www.anthropic.com/claude-opus-5-5) · [Claude Sonnet 5.5](https://www.anthropic.com/claude-sonnet-5-5) · [Claude Haiku 5.5](https://www.anthropic.com/claude-haiku-5-5)
- [Gemini 4 Neon](https://blog.google/innovation-and-ai/models-and-research/gemini-models/introducing-gemini-4-neon/) · [Skill de frontend do Google](https://github.com/google-gemini/demolab/blob/main/skills/gemini-frontend-design/SKILL.md) · [Gemini Omni Flash](https://ai.google.dev/gemini-api/docs/pricing)
- [Grok 4.7 com busca](https://docs.grok.com/developers/tools/web-search) · [Modelos de vídeo do Grok](https://docs.grok.com/developers/models)
