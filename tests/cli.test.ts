import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { gerarGrafico } from "../src/grafico.ts";

const raiz = join(dirname(fileURLToPath(import.meta.url)), "..");
const bin = join(raiz, "bin", "ara724");

function rodar(...args: string[]): string {
  return execFileSync(bin, args, { encoding: "utf8", cwd: raiz });
}

test("--version e --help", () => {
  assert.equal(rodar("--version").trim(), "ara724 1.0.0");
  const ajuda = rodar("--help");
  assert.ok(ajuda.includes("mapa <pasta>"));
  assert.ok(ajuda.includes("127.0.0.1:7240"));
});

test("demo traz os valores-chave", () => {
  const saida = rodar("demo");
  assert.ok(saida.includes("Loja da Esquina"));
  assert.ok(saida.includes("9 arquivos · 124 linhas"));
  assert.ok(saida.includes("roteiro de ~16 min"));
});

test("demo --json é JSON válido com o mapa", () => {
  const mapa = JSON.parse(rodar("demo", "--json"));
  assert.equal(mapa.totalArquivos, 9);
  assert.equal(mapa.roteiro[0].caminho, "README.md");
});

test("mapa <pasta> escaneia o exemplo", () => {
  const saida = rodar("mapa", "exemplo/repo-demo");
  assert.ok(saida.includes("Mapa de repo-demo"));
  assert.ok(saida.includes("Entrypoints: src/main.ts"));
});

test("roteiro <pasta> lista as paradas em ordem", () => {
  const saida = rodar("roteiro", "exemplo/repo-demo");
  assert.ok(saida.includes("1. README.md"));
  assert.ok(saida.includes("8. docs/guia.md"));
});

test("mapa de pasta inexistente falha com código 1", () => {
  const resultado = spawnSync(bin, ["mapa", "nao-existe-724"], { encoding: "utf8", cwd: raiz });
  assert.equal(resultado.status, 1);
  assert.ok(resultado.stderr.includes("pasta não encontrada"));
});

test("comando desconhecido falha com código 2", () => {
  const resultado = spawnSync(bin, ["voar"], { encoding: "utf8", cwd: raiz });
  assert.equal(resultado.status, 2);
});

test("grafico é SVG determinístico com a rota", () => {
  const svg = rodar("grafico");
  assert.equal(svg, gerarGrafico());
  assert.ok(svg.startsWith("<svg"));
  assert.ok(svg.includes("Loja da Esquina"));
  assert.ok(svg.includes("stroke-dasharray"));
});
