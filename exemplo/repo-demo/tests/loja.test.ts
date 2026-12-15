import { test } from "node:test";
import assert from "node:assert/strict";
import { Carrinho } from "../src/loja.ts";
import { formatarPreco } from "../src/util.ts";

test("carrinho soma o total em centavos", () => {
  const carrinho = new Carrinho();
  carrinho.adicionar("cafe", 2);
  carrinho.adicionar("pao", 4);
  assert.equal(carrinho.totalCentavos(), 2 * 1890 + 4 * 120);
});

test("produto desconhecido é recusado", () => {
  assert.throws(() => new Carrinho().adicionar("vinho"), /desconhecido/);
});

test("preço formatado em reais", () => {
  assert.equal(formatarPreco(4260), "R$ 42,60");
});
