// Porta de entrada da Loja da Esquina.
import { Carrinho, catalogo } from "./loja.ts";
import { formatarPreco } from "./util.ts";

const carrinho = new Carrinho();
carrinho.adicionar("cafe", 2);
carrinho.adicionar("pao", 4);

for (const item of carrinho.itens()) {
  console.log(item.nome, formatarPreco(item.precoCentavos));
}
console.log("total:", formatarPreco(carrinho.totalCentavos()));
console.log("itens no catálogo:", catalogo.length);
