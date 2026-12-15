import { test } from "node:test";
import assert from "node:assert/strict";
import {
  analisar, contarLinhas, detectarEntrypoints, extensao,
  formatarMapa, formatarRoteiro, lerPasta,
} from "../src/mapa.ts";
import { executarDemo, pastaExemplo } from "../src/demo.ts";

test("contarLinhas e extensao", () => {
  assert.equal(contarLinhas(""), 0);
  assert.equal(contarLinhas("a\nb\n"), 2);
  assert.equal(contarLinhas("a\nb"), 2);
  assert.equal(extensao("src/Main.TS"), ".ts");
  assert.equal(extensao("Makefile"), "");
});

test("demo: valores-chave do repo-mini", () => {
  const mapa = executarDemo();
  assert.equal(mapa.tituloReadme, "Loja da Esquina");
  assert.equal(mapa.totalArquivos, 9);
  assert.equal(mapa.totalLinhas, 124);
  assert.equal(mapa.linguagens[0].nome, "TypeScript");
  assert.equal(mapa.linguagens[0].linhas, 86);
  assert.equal(mapa.linguagens[0].percentual, 69.4);
  assert.deepEqual(mapa.entrypoints, ["src/main.ts"]);
  assert.equal(mapa.minutosEstimados, 16);
  assert.equal(mapa.roteiro.length, 8);
  assert.equal(mapa.roteiro[0].caminho, "README.md");
  assert.equal(mapa.alertas.length, 0);
});

test("demo é determinística", () => {
  assert.deepEqual(executarDemo(), executarDemo());
});

test("manifestos e comandos da demo", () => {
  const mapa = executarDemo();
  const pkg = mapa.manifestos.find((m) => m.caminho === "package.json");
  assert.equal(pkg?.nome, "loja-da-esquina");
  assert.equal(pkg?.versao, "0.3.0");
  assert.ok(mapa.comandos.includes("npm run test"));
  assert.ok(mapa.comandos.includes("make run"));
});

test("pastas-chave com glossário", () => {
  const mapa = executarDemo();
  const src = mapa.pastasChave.find((p) => p.pasta === "src");
  assert.equal(src?.significado, "código-fonte principal");
  assert.equal(src?.arquivos, 3);
  assert.equal(mapa.pastasChave[0].pasta, "src");
});

test("roteiro ordenado: README, manifesto, entrypoint, núcleo, teste, doc", () => {
  const mapa = executarDemo();
  const caminhos = mapa.roteiro.map((p) => p.caminho);
  assert.deepEqual(caminhos, [
    "README.md", "Makefile", "package.json", "src/main.ts",
    "src/loja.ts", "src/util.ts", "tests/loja.test.ts", "docs/guia.md",
  ]);
  assert.deepEqual(mapa.roteiro.map((p) => p.ordem), [1, 2, 3, 4, 5, 6, 7, 8]);
  assert.equal(mapa.roteiro.reduce((s, p) => s + p.minutos, 0), mapa.minutosEstimados);
});

test("analisar repo Rust/Go/Python pelos manifestos", () => {
  const mapa = analisar([
    { caminho: "Cargo.toml", conteudo: '[package]\nname = "motor"\nversion = "2.1.0"\n' },
    { caminho: "src/main.rs", conteudo: "fn main() {}\n" },
    { caminho: "go.mod", conteudo: "module exemplo/motor\n\ngo 1.22\n" },
    { caminho: "pyproject.toml", conteudo: '[project]\nname = "ajuda"\nversion = "0.1.0"\n' },
  ], "multi");
  assert.equal(mapa.manifestos.length, 3);
  assert.ok(mapa.comandos.includes("cargo test"));
  assert.ok(mapa.comandos.includes("go test ./..."));
  assert.deepEqual(mapa.entrypoints, ["src/main.rs"]);
  assert.ok(mapa.alertas.some((a) => a.includes("sem README")));
  assert.ok(mapa.alertas.some((a) => a.includes("testes")));
});

test("alertas: sem manifesto, sem entrypoint, arquivo gigante", () => {
  const mapa = analisar([
    { caminho: "solto.txt", conteudo: "oi\n" },
    { caminho: "enorme.js", conteudo: "x\n".repeat(1500) },
  ]);
  assert.ok(mapa.alertas.some((a) => a.includes("manifesto")));
  assert.ok(mapa.alertas.some((a) => a.includes("entrypoint")));
  assert.ok(mapa.alertas.some((a) => a.includes("gigante")));
});

test("package.json inválido não quebra a análise", () => {
  const mapa = analisar([{ caminho: "package.json", conteudo: "{quebrado" }]);
  assert.equal(mapa.manifestos[0].detalhe, "JSON inválido");
});

test("detectarEntrypoints lê main/bin do package.json", () => {
  const eps = detectarEntrypoints([
    { caminho: "package.json", conteudo: JSON.stringify({ main: "lib/entrada.js", bin: { ferramenta: "bin/ferramenta" } }) },
    { caminho: "lib/entrada.js", conteudo: "" },
  ]);
  assert.deepEqual(eps, ["bin/ferramenta", "lib/entrada.js"]);
});

test("lerPasta lê o exemplo e ignora binários", () => {
  const arquivos = lerPasta(pastaExemplo());
  assert.equal(arquivos.length, 9);
  assert.ok(arquivos.every((a) => !a.caminho.includes("\\")));
});

test("formatarMapa e formatarRoteiro trazem os números", () => {
  const mapa = executarDemo();
  const texto = formatarMapa(mapa);
  assert.ok(texto.includes("9 arquivos · 124 linhas"));
  assert.ok(texto.includes("TypeScript"));
  assert.ok(formatarRoteiro(mapa).includes("~16 min"));
});
