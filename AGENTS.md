# AGENTS.md

## Objetivo do projeto

**Este repositório é um clone do [TabNews](https://www.tabnews.com.br).** Todo o trabalho deve seguir nessa direção.

O TabNews é uma comunidade de conteúdo sobre programação e tecnologia. Ele tem publicações, comentários em árvore, votos (TabCoins) e perfis de usuário.

O código do TabNews oficial é aberto e serve de referência para comportamento e regras de negócio: <https://github.com/filipedeschamps/tabnews.com.br>.

## Convenções

- Idioma do produto, da interface e das mensagens de commit: português do Brasil.
- A stack base é Next.js, com o App Router (rotas e layouts em `app/`, arquivos estáticos em `public/`).
- O gerenciador de pacotes é o npm. Mantenha o `package-lock.json` versionado e não misture com outros gerenciadores.
- Mensagens de commit começam com um verbo no presente, na terceira pessoa (ex.: "Adiciona", "Corrige", "Migra").
- Um hook de pre-commit (Husky + lint-staged, configurado em `.lintstagedrc.json`) roda `eslint --fix` e `prettier --write` nos arquivos em stage. Não pule o hook com `--no-verify`; corrija os erros apontados.
- `CLAUDE.md` apenas importa este arquivo. Instruções para agentes devem ser escritas aqui no `AGENTS.md`.

## Comandos

- `npm install`: instala as dependências.
- `npm run dev`: inicia o servidor de desenvolvimento (Next.js).
- `npm run build`: gera o build de produção.
- `npm run start`: serve o build de produção.
- `npm run lint`: verifica o código com o ESLint (`eslint-config-next` com Core Web Vitals).
- `npm run format`: formata os arquivos com o Prettier.
- `npm run format:check`: verifica a formatação sem alterar arquivos.
