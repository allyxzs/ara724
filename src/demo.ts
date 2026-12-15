// demo.ts — demonstração determinística e offline do ARA 724.
// Escaneia o repo-mini real em exemplo/repo-demo (Loja da Esquina):
// sem datas, sem git blame, sem rede — mesmos números em qualquer clone.

import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { analisar, formatarMapa, lerPasta } from "./mapa.ts";
import type { MapaRepo } from "./mapa.ts";

export function pastaExemplo(): string {
  const aqui = dirname(fileURLToPath(import.meta.url));
  return join(aqui, "..", "exemplo", "repo-demo");
}

export function executarDemo(): MapaRepo {
  return analisar(lerPasta(pastaExemplo()), "exemplo/repo-demo");
}

export function relatorioDemo(mapa: MapaRepo): string {
  return (
    "ARA 724 · Onboarding de Repo — demonstração\n" +
    "Repo explicado em minutos: o mapa turístico do código.\n\n" +
    formatarMapa(mapa)
  );
}
