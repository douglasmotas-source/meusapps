# Meus apps

Apps web (PWA) de uso pessoal, em português, publicados no GitHub Pages em
`https://douglasmotas-source.github.io/meusapps/`. Cada app fica na sua pasta e é instalado à parte
(no iPhone: abrir no Safari › Compartilhar › Adicionar à Tela de Início).

| App | Pasta | O que faz | Dados |
| --- | --- | --- | --- |
| Meu peso | `peso/` | Peso do dia comparado com o mesmo dia em semanas anteriores, épocas do mês e do ano | No aparelho, com sincronização opcional no repo privado `meu-peso-dados` |
| LevelUp | `levelup/` | Progressão de carga na academia | No aparelho; cópia em .json |
| Cofrinho | `cofrinho/` | Mesada das crianças: Guardei/Gastei, metas e histórico | No aparelho e no Firebase `cofrinho-c4660` (por código) |
| Finanças | `financas/` | Finanças do casal: quanto ainda dá para gastar hoje | Firebase `financas-casal-cb086`, login com e-mail e senha |

A cada mudança num app, suba a versão dele e o nome do cache no `sw.js` da pasta.

Até 15/12/2026 o repositório se chamava `meu-peso`. O repositório `meu-peso` atual só serve a página
que avisa da mudança e ajuda a levar os dados dos apps instalados no endereço antigo.
