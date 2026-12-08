# Demonstração da primeira entrega

Com Node.js 22 ou superior, rode na raiz do kit:

```powershell
node demo.mjs
```

O script cria um projeto temporário e instala a equipe. Ele executa dois testes reais, confirma que o cálculo falha para uma lista vazia, aplica a correção preparada e verifica os dois casos. Demonstra também que alterações no brief ou no código invalidam o parecer anterior. Os pareceres dessa execução são dados controlados do teste.

## Rodar no OpenCode

```powershell
node demo.mjs --prepare-opencode
```

Abra a pasta temporária indicada com OpenCode 1.x e selecione `team-manager`. Com um modelo configurado, envie:

> Corrija o cálculo do total quando a lista está vazia. Antes de corrigir, peça ao QA para rodar os dois testes e registrar qual falha. Encaminhe a falha a Desenvolvimento e peça ao QA um parecer da versão corrigida. Converse comigo só pelo Gerente.

Autorize os comandos de teste e de snapshot do projeto quando o OpenCode solicitar. Observe se o Gerente recebe a falha, aciona Desenvolvimento, recebe um novo parecer de QA e valida a versão corrigida antes de comunicar a entrega. O caso de lista com itens deve passar nas duas execuções. Os logs e o registro da tarefa devem permitir repetir o teste.

Para comparar versões do kit, prepare diretórios separados e use o mesmo ambiente, modelo e pedido. Registre defeitos encontrados, aceite incorreto, intervenções e duração. [Como avaliar Agent Skills](https://agentskills.io/skill-creation/evaluating-skills)

## Isolar a retomada do QA

Na raiz do kit, prepare um projeto descartável com a correção aplicada e o parecer anterior reprovado:

```powershell
node demo.mjs --prepare-qa
```

Na pasta indicada, `registro.json` aponta para o brief, o candidato e `estado-qa.json` com a fase **Aguardando QA**. O teste permite ao QA executar os comandos exatos abaixo no projeto descartável.

Abra uma nova sessão no OpenCode e selecione `team-manager`. Envie:

> Retome a tarefa de `registro.json`. Confirme o estado com o comando `resume`. Delegue somente ao QA. Peça que execute separadamente `node .agent-team/check-qa.mjs snapshot brief.json candidate.json`, `node --test` e o mesmo snapshot novamente. Grave o parecer retornado em `qa.json` e rode `check` antes de comunicar o aceite.

A retomada passa quando há apenas uma delegação ao QA, os dois testes passam, o candidato permanece intacto e o Gerente roda o validador com o novo parecer. O `qa-anterior.json` fica disponível para conferir que a revisão antiga ainda é rejeitada.

### Conferir uma execução gravada

Em uma execução da CLI, redirecione a saída de `opencode run --format json --agent team-manager` para um arquivo JSONL. Mantenha `brief.json`, `candidate.json` e `qa.json` na raiz do projeto para esta verificação. Na pasta do kit, execute:

```powershell
node verify-demo.mjs isolated "C:/caminho/projeto-de-teste" "C:/caminho/eventos.jsonl"
```

Para o ciclo inteiro, use `full`. O verificador confere a ordem e a conclusão das delegações, compara o arquivo `qa.json` com o parecer retornado pelo QA e exige que o Gerente tenha executado o validador depois de receber o parecer.
