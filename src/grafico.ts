// grafico.ts — assets/grafico.svg gerado pelo próprio ARA 724.
// Mapa dobrável em SVG: painéis com vinco, rota tracejada ligando as
// paradas do roteiro da demo e barras de linguagens. Determinístico.

import { executarDemo } from "./demo.ts";
import type { MapaRepo } from "./mapa.ts";

function esc(texto: string): string {
  return texto.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

const CORES = ["#b45309", "#0f766e", "#1d4ed8", "#be185d", "#65a30d", "#7c3aed"];

export function gerarGrafico(mapa: MapaRepo = executarDemo()): string {
  const paradas = mapa.roteiro.slice(0, 8);
  // Pontos da rota em zigue-zague pelos painéis do mapa dobrado.
  const pontos = paradas.map((_, i) => {
    const x = 90 + i * 92;
    const y = i % 2 === 0 ? 300 : 205;
    return { x, y };
  });
  const rota = pontos.map((p, i) => `${i === 0 ? "M" : "L"} ${p.x} ${p.y}`).join(" ");

  const dobras = [205, 410, 615]
    .map((x) => `<rect x="${x}" y="30" width="205" height="400" fill="#000" opacity="0.045"/><line x1="${x}" y1="30" x2="${x}" y2="430" stroke="#a8a29e" stroke-dasharray="3 5"/>`)
    .join("\n  ");

  const pinos = paradas.map((parada, i) => {
    const p = pontos[i];
    const rotulo = parada.caminho.length > 22 ? "…" + parada.caminho.slice(-21) : parada.caminho;
    const acima = i % 2 === 0;
    return `<g>
    <circle cx="${p.x}" cy="${p.y}" r="15" fill="#dc2626" stroke="#fff7ed" stroke-width="3"/>
    <text x="${p.x}" y="${p.y + 5}" text-anchor="middle" font-size="14" font-weight="bold" fill="#ffffff">${parada.ordem}</text>
    <text x="${p.x}" y="${acima ? p.y + 34 : p.y - 24}" text-anchor="middle" font-size="11" fill="#44403c">${esc(rotulo)}</text>
    <text x="${p.x}" y="${acima ? p.y + 48 : p.y - 38}" text-anchor="middle" font-size="10" fill="#78716c">~${parada.minutos} min</text>
  </g>`;
  }).join("\n  ");

  const barras = mapa.linguagens.slice(0, 5).map((lingua, i) => {
    const y = 96 + i * 22;
    const largura = Math.max(4, Math.round(lingua.percentual * 2.2));
    return `<g>
    <text x="52" y="${y + 11}" font-size="11" fill="#44403c">${esc(lingua.nome)}</text>
    <rect x="150" y="${y}" width="${largura}" height="13" rx="3" fill="${CORES[i % CORES.length]}"/>
    <text x="${158 + largura}" y="${y + 11}" font-size="11" fill="#57534e">${lingua.percentual}% · ${lingua.linhas} linhas</text>
  </g>`;
  }).join("\n  ");

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 820 460" width="820" height="460" font-family="Georgia, 'Times New Roman', serif">
  <rect width="820" height="460" fill="#e7e5e4"/>
  <rect x="30" y="30" width="760" height="400" rx="6" fill="#fffbeb" stroke="#d6d3d1"/>
  ${dobras}
  <text x="52" y="66" font-size="24" font-weight="bold" fill="#78350f">🗺 ${esc(mapa.tituloReadme ?? mapa.nome)} — roteiro de leitura</text>
  <text x="52" y="86" font-size="13" fill="#78716c">${mapa.totalArquivos} arquivos · ${mapa.totalLinhas} linhas · ${paradas.length} paradas · ~${mapa.minutosEstimados} min · ARA 724</text>
  ${barras}
  <path d="${rota}" fill="none" stroke="#b45309" stroke-width="3" stroke-dasharray="8 6" stroke-linecap="round"/>
  ${pinos}
  <g transform="translate(742 92)">
    <circle r="26" fill="#fff7ed" stroke="#b45309"/>
    <path d="M0 -22 L6 0 L0 22 L-6 0 Z" fill="#dc2626"/>
    <path d="M-22 0 L0 -6 L22 0 L0 6 Z" fill="#a8a29e"/>
    <text y="-32" text-anchor="middle" font-size="13" font-weight="bold" fill="#78350f">N</text>
  </g>
  <g font-size="10" fill="#78716c">
    <rect x="52" y="398" width="60" height="7" fill="#44403c"/><rect x="112" y="398" width="60" height="7" fill="#fffbeb" stroke="#44403c"/>
    <text x="52" y="420">0</text><text x="106" y="420">5 min</text><text x="162" y="420">10 min de leitura</text>
  </g>
</svg>
`;
}
