# ARA 724 · Onboarding de Repo

![Demonstração do ARA 724](assets/demo.gif)

<img src="assets/logo.svg" width="96" alt="Logo do ARA 724: mapa dobrável com rota tracejada e pinos numerados">

**Repo explicado em minutos.**

Você clonou um repositório desconhecido e não sabe por onde começar?
O ARA 724 escaneia a pasta local e desenha o **mapa turístico do
código**: árvore de arquivos, linguagens por linhas, manifestos,
entrypoints, comandos do projeto, glossário das pastas e — o principal
— um **roteiro de leitura ordenado**, parada a parada, com estimativa
de minutos para cada uma. Tudo local e privado: nada sai da sua
máquina, sem nuvem, sem IA, sem dependências (TypeScript no Node 22+,
só stdlib).

## O que ele encontra

- **Árvore completa** com linhas por arquivo (ignora `.git`,
  `node_modules`, `dist`, `target`, binários e arquivos gigantes).
- **Linguagens por extensão**, com arquivos, linhas e percentual.
- **Manifestos de verdade**: `package.json` (nome, versão, scripts,
  dependências, `main`/`bin`), `Cargo.toml`, `go.mod`,
  `pyproject.toml`, `requirements.txt` e alvos do `Makefile`.
- **README**: título e primeira descrição viram a cartela do mapa.
- **Entrypoints**: `main.*`, `index.*`, `app.*`, `server.*`, `bin/*` e
  o que o `package.json` declarar.
- **Comandos do lugar**: `npm run …`, `make …`, `cargo test`,
  `go test ./...` — derivados dos manifestos, não chutados.
- **Pastas-chave com glossário**: `src/` é o código-fonte, `tests/` são
  os testes, `docs/` a documentação… com contagem de arquivos/linhas.
- **Roteiro de leitura**: README → manifestos → entrypoint → maiores
  arquivos do núcleo → um teste → documentação → CI, cada parada com
  motivo e minutos estimados (linhas ÷ 90, com piso por tipo).
- **Avisos do guia**: sem README, sem manifesto, sem entrypoint, sem
  testes visíveis ou arquivo gigante (>1000 linhas).

## Demonstração

A demo escaneia o repo-mini real em [`exemplo/repo-demo`](exemplo/repo-demo)
(a "Loja da Esquina": catálogo e carrinho em TypeScript) —
determinística e offline, mesmos números em qualquer clone:

```console
$ ./bin/ara724 demo
ARA 724 · Onboarding de Repo — demonstração
Repo explicado em minutos: o mapa turístico do código.

🗺  Mapa de exemplo/repo-demo — Loja da Esquina
   Pequena loja de bairro em TypeScript: catálogo, carrinho e fechamento
   9 arquivos · 124 linhas · 3891 bytes · roteiro de ~16 min

Linguagens (por linhas):
  TypeScript    69.4%  4 arq · 86 linhas
  Markdown      16.9%  2 arq · 21 linhas
  JSON           8.9%  1 arq · 11 linhas
  Make             4%  1 arq · 5 linhas
  SVG            0.8%  1 arq · 1 linhas
...
Entrypoints: src/main.ts
Comandos: make run · make test · npm run start · npm run test

Roteiro de leitura (~16 min no total):
  1. README.md (~2 min) — o cartão de visitas: o que o projeto promete
  2. Makefile (~1 min) — manifesto Make (Makefile): nome, versão e comandos
  3. package.json (~1 min) — manifesto Node (package.json): nome, versão e comandos
  4. src/main.ts (~2 min) — porta de entrada: onde a execução começa
  5. src/loja.ts (~3 min) — coração do projeto (arquivo de código dos maiores)
  6. src/util.ts (~3 min) — coração do projeto (arquivo de código dos maiores)
  7. tests/loja.test.ts (~2 min) — como o projeto prova que funciona
  8. docs/guia.md (~2 min) — documentação guiada, depois de ver o código
```

## Interface web — o mapa dobrável

```console
$ ./bin/ara724 serve
ARA 724 · Onboarding de Repo em http://127.0.0.1:7240/ (Ctrl+C para parar)
```

![Print do mapa dobrável](assets/print.png)

A interface é um **mapa turístico dobrável**: papel creme com vincos
de dobra, cartela de título com moldura dupla, rosa dos ventos, rota
tracejada ligando pinos numerados clicáveis (cada um conta por que
aquela parada importa), legenda em caixa com o glossário das pastas e
escala em minutos de leitura. O botão **Dobrar o mapa** dobra a folha
de verdade. Dá para colar o JSON de outro repo e desenhar o mapa dele
na hora, sem enviar nada para fora.

![Gráfico do roteiro gerado pelo próprio ARA 724](assets/grafico.svg)

O `assets/grafico.svg` acima é gerado pelo próprio agente
(`./bin/ara724 grafico`), byte a byte determinístico.

## Como rodar (CLI)

Requer Node 22+ (type stripping nativo; zero dependências, sem build).

```console
./bin/ara724 demo                    # mapa do repo-mini de exemplo
./bin/ara724 demo --json             # a mesma demo em JSON
./bin/ara724 mapa ~/projetos/meu-repo          # escaneia um repo local
./bin/ara724 mapa ~/projetos/meu-repo --json   # o mapa em JSON
./bin/ara724 roteiro ~/projetos/meu-repo       # só o roteiro de leitura
./bin/ara724 grafico                 # imprime o SVG do roteiro da demo
./bin/ara724 grafico mapa.svg        # grava o SVG em mapa.svg
./bin/ara724 serve                   # mapa web em http://127.0.0.1:7240/
./bin/ara724 serve --porta 7240      # idem, noutra porta local
./bin/ara724 --version               # ara724 1.0.0
./bin/ara724 --help                  # ajuda completa
```

Ou via `make`: `make test`, `make demo`, `make grafico`, `make serve`,
`make assets`, `make check`.

## API JSON

Servidor só em `127.0.0.1:7240` (localhost, nunca exposto à rede):

| Rota | Descrição |
| --- | --- |
| `GET /` | o mapa dobrável (HTML/CSS/JS inline, sem CDN) |
| `GET /api/health` | `{"ok":true,"servico":"ara724","versao":"1.0.0"}` |
| `GET /api/demo` | mapa completo do repo-mini de exemplo |
| `POST /api/mapa` | analisa arquivos enviados e devolve o mapa |

```console
$ curl -s -X POST http://127.0.0.1:7240/api/mapa \
    -H 'content-type: application/json' \
    -d '{"nome":"mini","arquivos":[
          {"caminho":"README.md","conteudo":"# Mini\n\nUm repo pequeno.\n"},
          {"caminho":"src/main.py","conteudo":"print(1)\n"}]}'
```

Erros de validação devolvem `400` com `{"erro": "…"}`; rota
desconhecida `404`; método errado `405`.

## Testes

```console
$ node --test tests/*.test.ts
ℹ tests 28
ℹ pass 28
```

Cobrem o núcleo (linguagens, manifestos Node/Rust/Go/Python,
entrypoints, glossário, roteiro, alertas, determinismo da demo), a
CLI (`demo`, `mapa`, `roteiro`, `grafico`, códigos de saída) e o
servidor (health, demo, `POST /api/mapa`, 400/404/405).

## Privacidade

Local e privado por desenho: o scanner lê só a pasta que você apontar,
o servidor escuta só em `127.0.0.1`, não há rede externa, telemetria
nem dependências. O mapa do seu repo nunca sai da sua máquina.

## Estrutura

```
src/mapa.ts      scanner + análise + roteiro (núcleo)
src/demo.ts      demo determinística sobre exemplo/repo-demo
src/grafico.ts   assets/grafico.svg gerado pelo próprio código
src/pagina.ts    UI-objeto: mapa turístico dobrável
src/servidor.ts  HTTP local 127.0.0.1:7240 + API JSON
src/main.ts      CLI (demo/mapa/roteiro/grafico/serve)
exemplo/repo-demo/  repo-mini real escaneado pela demo
tools/make_assets.py  print.png + demo.gif (PIL)
tests/           node --test (núcleo, CLI, servidor)
```

## Licença

MIT © 2026 allyxzs — veja [LICENSE](LICENSE).
