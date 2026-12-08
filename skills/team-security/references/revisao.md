# Revisão defensiva de alterações

- **Acesso:** identifique a operação e o recurso. Confira se o servidor aplica o controle ao usuário e ao recurso corretos. Verifique o comportamento permitido e o negado em teste local, quando houver uma fixture aplicável.
- **Dados:** compare com o fluxo autorizado. Revise retorno de API, logs, telemetria e armazenamento em busca de valores sensíveis indevidos. Registre caminhos e tipos, sem copiar valores.
- **Dependências:** compare mudanças no manifesto e no lockfile. Use o relatório de Dependency Review quando o projeto o tiver e confirme pacote e versão afetados antes de recomendar atualização.
- **Web:** selecione apenas os requisitos do OWASP ASVS relacionados à mudança e registre os IDs utilizados. Separe achado confirmado de verificação pendente e encaminhe as correções ao responsável pelo Gerente.

Referências — [security-review](https://github.com/github/awesome-copilot/blob/main/skills/security-review/SKILL.md), [OWASP ASVS](https://asvs.owasp.org/) e [GitHub Dependency Review](https://docs.github.com/en/code-security/concepts/supply-chain-security/dependency-review).
