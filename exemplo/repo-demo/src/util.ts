// Utilidades de formatação da loja.

export function formatarPreco(centavos: number): string {
  const reais = Math.floor(centavos / 100);
  const resto = String(centavos % 100).padStart(2, "0");
  return `R$ ${reais},${resto}`;
}

export function plural(quantidade: number, singular: string, pluralForma: string): string {
  return quantidade === 1 ? singular : pluralForma;
}
