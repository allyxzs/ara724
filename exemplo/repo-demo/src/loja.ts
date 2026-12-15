// Catálogo e carrinho da Loja da Esquina.

export interface Produto {
  id: string;
  nome: string;
  precoCentavos: number;
}

export const catalogo: Produto[] = [
  { id: "cafe", nome: "Café 500g", precoCentavos: 1890 },
  { id: "pao", nome: "Pão francês (un)", precoCentavos: 120 },
  { id: "leite", nome: "Leite 1L", precoCentavos: 549 },
  { id: "queijo", nome: "Queijo minas 400g", precoCentavos: 2490 },
];

export class Carrinho {
  private quantidades = new Map<string, number>();

  adicionar(id: string, quantidade = 1): void {
    if (!catalogo.some((p) => p.id === id)) throw new Error(`produto desconhecido: ${id}`);
    if (quantidade <= 0) throw new Error("quantidade deve ser positiva");
    this.quantidades.set(id, (this.quantidades.get(id) ?? 0) + quantidade);
  }

  remover(id: string): void {
    this.quantidades.delete(id);
  }

  itens(): { nome: string; precoCentavos: number; quantidade: number }[] {
    return [...this.quantidades.entries()].map(([id, quantidade]) => {
      const produto = catalogo.find((p) => p.id === id) as Produto;
      return { nome: produto.nome, precoCentavos: produto.precoCentavos, quantidade };
    });
  }

  totalCentavos(): number {
    return this.itens().reduce((soma, item) => soma + item.precoCentavos * item.quantidade, 0);
  }

  vazio(): boolean {
    return this.quantidades.size === 0;
  }
}
