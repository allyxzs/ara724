// main.ts — CLI do ARA 724 Onboarding de Repo.
//
//   bin/ara724 demo [--json]        mapa do repo-mini de exemplo
//   bin/ara724 mapa <pasta> [--json]   escaneia um repo local
//   bin/ara724 roteiro <pasta>      só o roteiro de leitura
//   bin/ara724 grafico [arquivo]    SVG determinístico
//   bin/ara724 serve [--porta 7240] mapa web em 127.0.0.1
//   bin/ara724 --version | --help

import { existsSync, statSync, writeFileSync } from "node:fs";
import { basename, resolve } from "node:path";
import { analisar, formatarMapa, formatarRoteiro, lerPasta } from "./mapa.ts";
import { executarDemo, relatorioDemo } from "./demo.ts";
import { gerarGrafico } from "./grafico.ts";
import { servir, PORTA_PADRAO } from "./servidor.ts";

export const VERSAO = "1.0.0";

const AJUDA = `ARA 724 · Onboarding de Repo ${VERSAO}
Repo explicado em minutos.

Scanner local de repositórios (TypeScript no Node 22+, zero
dependências): árvore, linguagens, manifestos, entrypoints, comandos,
glossário de pastas e um roteiro de leitura com estimativa em minutos.
Nada sai da sua máquina — sem rede, sem nuvem.

Uso:
  ./bin/ara724 demo                 mapa do repo-mini de exemplo
  ./bin/ara724 demo --json          a mesma demo em JSON
  ./bin/ara724 mapa <pasta>         escaneia um repositório local
  ./bin/ara724 mapa <pasta> --json  o mapa em JSON
  ./bin/ara724 roteiro <pasta>      só o roteiro de leitura ordenado
  ./bin/ara724 grafico              imprime assets/grafico.svg
  ./bin/ara724 grafico arq.svg      grava o gráfico em arq.svg
  ./bin/ara724 serve                mapa web em http://127.0.0.1:${PORTA_PADRAO}/
  ./bin/ara724 serve --porta 7240   idem, noutra porta local
  ./bin/ara724 --version            versão
  ./bin/ara724 --help               esta ajuda
`;

function mapaDaPasta(pasta: string) {
  const caminho = resolve(pasta);
  if (!existsSync(caminho) || !statSync(caminho).isDirectory()) {
    console.error(`erro: pasta não encontrada: ${pasta}`);
    process.exit(1);
  }
  const arquivos = lerPasta(caminho);
  if (arquivos.length === 0) {
    console.error(`erro: nenhum arquivo de texto legível em ${pasta}`);
    process.exit(1);
  }
  return analisar(arquivos, basename(caminho));
}

export function main(args: string[]): void {
  const [comando, ...resto] = args;
  const json = resto.includes("--json");
  const posicionais = resto.filter((a) => !a.startsWith("--"));

  switch (comando) {
    case undefined:
    case "help":
    case "--help":
    case "-h":
      console.log(AJUDA);
      return;
    case "--version":
    case "-v":
    case "version":
      console.log(`ara724 ${VERSAO}`);
      return;
    case "demo": {
      const mapa = executarDemo();
      console.log(json ? JSON.stringify(mapa, null, 2) : relatorioDemo(mapa).trimEnd());
      return;
    }
    case "mapa": {
      if (!posicionais[0]) {
        console.error("uso: ./bin/ara724 mapa <pasta> [--json]");
        process.exit(2);
      }
      const mapa = mapaDaPasta(posicionais[0]);
      console.log(json ? JSON.stringify(mapa, null, 2) : formatarMapa(mapa).trimEnd());
      return;
    }
    case "roteiro": {
      if (!posicionais[0]) {
        console.error("uso: ./bin/ara724 roteiro <pasta>");
        process.exit(2);
      }
      console.log(formatarRoteiro(mapaDaPasta(posicionais[0])));
      return;
    }
    case "grafico": {
      const svg = gerarGrafico();
      if (posicionais[0]) writeFileSync(posicionais[0], svg);
      else process.stdout.write(svg);
      return;
    }
    case "serve": {
      let porta = PORTA_PADRAO;
      const i = resto.indexOf("--porta");
      if (i >= 0) {
        porta = Number(resto[i + 1]);
        if (!Number.isInteger(porta) || porta < 1 || porta > 65535) {
          console.error("erro: --porta deve ser um número entre 1 e 65535");
          process.exit(2);
        }
      }
      servir(porta);
      return;
    }
    default:
      console.error(`comando desconhecido: ${comando}\n`);
      console.error(AJUDA);
      process.exit(2);
  }
}

const executadoDireto = process.argv[1]?.endsWith("main.ts");
if (executadoDireto) main(process.argv.slice(2));
