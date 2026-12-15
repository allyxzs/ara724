# Changelog

## 1.0.0 — 2026-12-15

- Lançamento do ARA 724 Onboarding de Repo: repositório explicado em
  minutos, em TypeScript (Node 22+, só stdlib, zero dependências).
- Scanner local determinístico: árvore, linguagens por extensão com
  linhas e percentual, manifestos (package.json, Cargo.toml, go.mod,
  pyproject.toml, Makefile, requirements.txt), título/descrição do
  README, entrypoints, comandos, pastas-chave com glossário, alertas
  (sem README/testes/manifesto, arquivo gigante) e roteiro de leitura
  ordenado com estimativa em minutos.
- Interface-objeto: mapa turístico dobrável — papel creme com vincos de
  dobra, cartela de título, rosa dos ventos, rota tracejada com pinos
  numerados clicáveis, legenda em caixa e escala em minutos de leitura;
  botão dobra/desdobra a folha. Servidor só em `127.0.0.1:7240`.
- CLI com `demo` determinística sobre o repo-mini real em
  `exemplo/repo-demo`, `mapa <pasta>`, `roteiro <pasta>`, `grafico`,
  `serve`, `--version` e `--help`.
- API JSON: `GET /`, `GET /api/health`, `GET /api/demo` e
  `POST /api/mapa` com validação (400/404/405).
