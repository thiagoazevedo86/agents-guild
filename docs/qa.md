# Aceite do candidato

Execute os comandos na raiz do candidato. Use o mesmo brief, a mesma lista de arquivos e os mesmos comandos para Desenvolvimento e QA.

## Brief e arquivos da entrega

`brief.json` registra critérios com ID único, requisito e evidência esperada:

```json
{
  "criteria": [
    {
      "id": "total-vazio",
      "requirement": "Uma lista vazia retorna zero.",
      "expectedEvidence": "O teste de lista vazia passa."
    }
  ]
}
```

`candidate.json` lista caminhos relativos ao projeto, com barras `/`. Inclua os arquivos que influenciam os resultados do teste, como código, documentação alterada, testes, configuração e manifestos. Quando houver remoções relevantes, use `deleted`.

```json
{ "files": ["total.mjs", "total.test.mjs", "package.json"], "deleted": [] }
```

## Parecer

O QA captura as duas impressões digitais antes de testar e verifica que elas continuam iguais ao final:

```powershell
node .agent-team/check-qa.mjs snapshot brief.json candidate.json
```

Grave `briefSha256` e `candidateSha256` no parecer `qa.json`. Inclua `verdict` com `pass`, `fail` ou `blocked`, `blockers` como lista de textos e `checks` com um item por critério. Cada item tem `id`, `status` e `evidence`. A evidência descreve o procedimento, resultado e referência ao log, trace ou arquivo, quando disponível. Use caminho e timecode para um defeito no vídeo. O Gerente salva o parecer devolvido pelo QA e roda:

```powershell
node .agent-team/check-qa.mjs check brief.json candidate.json qa.json
```

O script recalcula o hash do brief e do conteúdo dos arquivos declarados. Se um deles mudar, o parecer anterior é rejeitado. O script verifica cobertura e presença de evidências. A seleção completa dos arquivos, a execução dos testes e a qualidade das evidências cabem ao fluxo de revisão. Em modo delegado, o Gerente precisa receber o parecer do subagente QA e registrar a referência da sessão quando disponível. O script local recebe arquivos e compara seu conteúdo. Pareceres do formato anterior precisam de uma nova revisão do QA.

## Integração opcional com CI

Em um projeto que guardar os três arquivos no PR, configure a CI para executar o comando `check` na revisão do PR. Rode também os testes e as verificações existentes com os comandos confirmados pelo projeto. No GitHub, a equipe pode tornar esse resultado obrigatório nas regras da branch. [Verificações obrigatórias do GitHub](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-protected-branches/about-protected-branches#require-status-checks-before-merging)

Use o [projeto de demonstração](demo.md) para reproduzir a falha inicial, a correção e a invalidação de um parecer antigo.

## Retomar após uma interrupção

O Gerente grava um arquivo de estado novo antes de iniciar cada rodada de QA. Use um caminho distinto por rodada para preservar o registro anterior.

```powershell
node .agent-team/check-qa.mjs pending brief.json candidate.json estado-qa.json
node .agent-team/check-qa.mjs resume brief.json candidate.json estado-qa.json
```

O resultado **Aguardando QA para o mesmo candidato** confirma que os arquivos continuam aptos para retomar a revisão. Se o parecer desta rodada já estiver salvo, o Gerente roda `check` para retomá-lo. Caso contrário, recupera o parecer da sessão existente ou reenvia apenas a revisão ao QA. Se o brief ou o candidato mudou, `resume` falha e o Gerente registra outra rodada. A entrega recebe aceite quando `check` passa com o novo parecer.
