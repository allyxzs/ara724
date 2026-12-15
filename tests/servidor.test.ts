import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import type { Server } from "node:http";
import type { AddressInfo } from "node:net";
import { criarServidor, validarArquivos, PORTA_PADRAO } from "../src/servidor.ts";

let servidor: Server;
let base: string;

before(async () => {
  servidor = criarServidor();
  await new Promise<void>((resolve) => servidor.listen(0, "127.0.0.1", resolve));
  base = `http://127.0.0.1:${(servidor.address() as AddressInfo).port}`;
});

after(async () => {
  await new Promise<void>((resolve) => servidor.close(() => resolve()));
});

test("porta padrão é 7240", () => {
  assert.equal(PORTA_PADRAO, 7240);
});

test("GET / serve o mapa dobrável", async () => {
  const resp = await fetch(`${base}/`);
  assert.equal(resp.status, 200);
  const html = await resp.text();
  assert.ok(html.includes("Onboarding de Repo"));
  assert.ok(html.includes("rosa dos ventos") || html.includes("Roteiro de pontos"));
  assert.ok(html.includes("/api/mapa"));
});

test("GET /api/health", async () => {
  const resp = await fetch(`${base}/api/health`);
  assert.equal(resp.status, 200);
  assert.deepEqual(await resp.json(), { ok: true, servico: "ara724", versao: "1.0.0" });
});

test("GET /api/demo devolve o mapa da Loja da Esquina", async () => {
  const resp = await fetch(`${base}/api/demo`);
  assert.equal(resp.status, 200);
  const mapa = await resp.json() as { totalArquivos: number; minutosEstimados: number };
  assert.equal(mapa.totalArquivos, 9);
  assert.equal(mapa.minutosEstimados, 16);
});

test("POST /api/mapa analisa arquivos enviados", async () => {
  const resp = await fetch(`${base}/api/mapa`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      nome: "mini",
      arquivos: [
        { caminho: "README.md", conteudo: "# Mini\n\nUm repo pequeno.\n" },
        { caminho: "src/main.py", conteudo: "print('oi')\n" },
        { caminho: "tests/test_main.py", conteudo: "def test_oi():\n    assert True\n" },
      ],
    }),
  });
  assert.equal(resp.status, 200);
  const mapa = await resp.json() as { nome: string; tituloReadme: string; entrypoints: string[] };
  assert.equal(mapa.nome, "mini");
  assert.equal(mapa.tituloReadme, "Mini");
  assert.deepEqual(mapa.entrypoints, ["src/main.py"]);
});

test("POST /api/mapa inválido devolve 400", async () => {
  for (const corpo of ["{quebrado", JSON.stringify({ arquivos: [] }),
                       JSON.stringify({ arquivos: [{ conteudo: "x" }] })]) {
    const resp = await fetch(`${base}/api/mapa`, {
      method: "POST", headers: { "content-type": "application/json" }, body: corpo,
    });
    assert.equal(resp.status, 400);
    assert.ok(((await resp.json()) as { erro: string }).erro.length > 0);
  }
});

test("rota desconhecida 404 e método errado 405", async () => {
  assert.equal((await fetch(`${base}/nada`)).status, 404);
  assert.equal((await fetch(`${base}/api/mapa`)).status, 405);
});

test("validarArquivos rejeita entradas ruins", () => {
  assert.throws(() => validarArquivos(null), /esperado JSON/);
  assert.throws(() => validarArquivos({ arquivos: [{ caminho: 3 }] }), /caminho/);
  const ok = validarArquivos({ arquivos: [{ caminho: "a.ts" }] });
  assert.equal(ok.arquivos[0].conteudo, "");
});
