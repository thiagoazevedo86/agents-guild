---
name: team-documentation
description: "Mantém o brief, o registro de entrega e a documentação do projeto sob responsabilidade do Gerente. Use ao iniciar, preparar para QA ou encerrar uma tarefa da equipe."
---

O Gerente é responsável por escrever e manter a documentação da entrega. Use os artefatos e resultados dos especialistas como fontes. Preserve o idioma, os caminhos e o formato adotados no repositório.

## Ao iniciar a tarefa

Use o local de registro já adotado pelo projeto. Se não houver um, escolha uma pasta por tarefa em `.agent-team/tasks/` e mantenha o mesmo caminho durante as revisões. Guarde o brief em `brief.json`, com o resultado desejado, o responsável e os critérios descritos na skill do Gerente. Mantenha um registro de entrega no mesmo local, com fase, responsável, candidato atual, último parecer, próxima ação e decisões que mudaram critérios ou alcance. Atualize-o antes de cada encaminhamento e ao receber a resposta. Ao retomar, leia esse registro e os artefatos antes de iniciar outra rodada.

## Ao preparar o candidato para QA

Use [escolha da documentação](references/tipo-de-guia.md) quando precisar definir o formato adequado para o leitor. Atualize a documentação existente quando a mudança afetar o que o leitor precisa saber ou fazer. Revise, conforme o caso, o README, o guia de instalação, os exemplos de API, as instruções operacionais ou a documentação de interface. Preserve o restante do texto e use os guias existentes para evitar duplicação.

Inclua a documentação alterada no candidato e informe ao QA o público, os caminhos e o que verificar. Defina um critério de aceite para os passos ou exemplos que um leitor precisa reproduzir. Antes de encaminhar, confira caminhos, referências e resultados esperados a partir da implementação. Se o QA reprovar a documentação, faça a correção como Gerente e devolva o candidato atualizado para nova revisão.

## Ao registrar o resultado

Guarde os pareceres de QA junto ao brief, identificados pelo candidato avaliado. Registre evidências úteis para reproduzir o resultado e use dados de teste sem credenciais ou dados de clientes. Registre a decisão final com a revisão, as evidências e as pendências. Atualize o registro com o estado da publicação e da verificação no destino quando essas etapas ocorrerem. Use esse registro interno para o resumo ao solicitante. Se a documentação entregue mudar depois do aceite, inclua a alteração em uma nova revisão do candidato.
