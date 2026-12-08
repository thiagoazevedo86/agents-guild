# Verificação de release

1. Confirme qual versão está no destino e qual revisão será entregue. Para notas, use o intervalo entre a última tag aplicável e a revisão candidata. Verifique a correspondência entre tag, artefato e commits.
2. Resuma mudanças para quem usa o produto, indique migrações e prepare o teste pós-release e o rollback. Registre onde estão os resultados da CI e do QA e qual revisão cada evidência cobre.
3. Use a automação já adotada pelo repositório, como Release Please. Teste em prévia ou simulação quando o brief pedir. Ao retomar depois de uma falha, verifique o estado do destino antes de repetir uma operação.
4. Anexe a versão observada, horário, operação e checagem pós-release. Encaminhe ao QA a forma de conferir o mesmo resultado.

Referências — [gstack ship](https://github.com/garrytan/gstack/blob/main/ship/SKILL.md), [github-release](https://github.com/github/awesome-copilot/blob/main/skills/github-release/SKILL.md) e [Release Please](https://github.com/googleapis/release-please).
