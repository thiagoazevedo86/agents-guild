# Direção e revisão de interface

- Escolha a composição inicial a partir da tarefa mais importante e do conteúdo real. Defina a hierarquia antes do acabamento. Use tipografia, espaçamento, cor e imagens com função clara na marca e no fluxo.
- Quando disponível, use [gemini-frontend-design](https://github.com/google-gemini/demolab#performance) com Gemini 4 para direção visual. Em um ambiente Claude, consulte [frontend-design](https://www.skills.sh/anthropics/skills/frontend-design). O fluxo e a documentação local funcionam com qualquer modelo compatível.
- Para revisão, use as [Web Interface Guidelines](https://github.com/vercel-labs/web-interface-guidelines) como referência para semântica, navegação e estados. Para teclado, registre o caminho até a ação principal e até a ação de recuperação. Em viewport estreita, verifique recorte, rolagem horizontal e controles encobertos.
- Para cada evidência, indique tela, estado, dimensões e o que foi verificado. Identifique como previsto todo comportamento que ainda existe apenas no mock.
