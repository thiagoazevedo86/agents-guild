# Revisão defensiva de alterações

- **Acesso:** identifique a operação e o recurso. Confira se o servidor aplica o controle ao usuário e ao recurso corretos. Verifique o comportamento permitido e o negado em teste local, quando houver uma fixture aplicável.
- **Dados:** compare com o fluxo autorizado. Revise retorno de API, logs, telemetria e armazenamento em busca de valores sensíveis indevidos. Registre caminhos e tipos, sem copiar valores.
- **Dependências:** compare mudanças no manifesto e no lockfile. Use o relatório de Dependency Review quando o projeto o tiver e confirme pacote e versão afetados antes de recomendar atualização.
- **Web:** selecione apenas os requisitos do OWASP ASVS relacionados à mudança e registre os IDs utilizados. Separe achado confirmado de verificação pendente e encaminhe as correções ao responsável pelo Gerente.

Referências — [security-review](https://github.com/github/awesome-copilot/blob/main/skills/security-review/SKILL.md), [OWASP ASVS](https://asvs.owasp.org/) e [GitHub Dependency Review](https://docs.github.com/en/code-security/concepts/supply-chain-security/dependency-review).

## Auditoria estática sob demanda

1. Registre a revisão do código, o escopo autorizado, os controles esperados e as exclusões. Divida a leitura por módulo ou fluxo funcional e anote os pontos em que os módulos compartilham controles de acesso ou dados.
2. Leia os arquivos de cada parte e confira os controles também nesses pontos de integração. Registre os arquivos revisados e as lacunas de cobertura. Para cada achado, indique o controle esperado, a evidência no código, o impacto e a correção sugerida. Oculte valores sensíveis.
3. Quando houver um revisor independente autorizado e disponível, peça que confira as evidências, as pré-condições e a severidade dos achados. Registre as divergências. Identifique quais achados tiveram essa segunda leitura e quais continuam sem ela.
4. Entregue ao Gerente o relatório com a revisão do código, o escopo coberto, os achados e as verificações pendentes. Use esse relatório como linha de base quando houver uma nova auditoria do mesmo escopo. Indique quais achados são novos, persistem ou tiveram a correção verificada.

A auditoria é feita por leitura do código e dos artefatos autorizados. Encaminhe ao QA uma verificação defensiva do controle corrigido quando o achado pedir confirmação.

Referência — [Cloudflare Security Audit](https://github.com/cloudflare/security-audit-skill), para a divisão da leitura por unidades, a verificação independente e a comparação com uma linha de base.
