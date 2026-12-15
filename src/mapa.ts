// mapa.ts — núcleo do ARA 724 Onboarding de Repo.
//
// Scanner local e determinístico de um repositório: árvore, linguagens
// por extensão, linhas, manifestos (package.json, Cargo.toml, go.mod,
// pyproject.toml, Makefile), README, entrypoints, comandos, pastas-chave
// com glossário e um roteiro de leitura ordenado com estimativa em
// minutos. Nada sai da máquina; sem git, sem datas, sem rede.

import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative, sep } from "node:path";

export interface ArquivoEntrada {
  caminho: string;
  conteudo: string;
}

export interface Linguagem {
  nome: string;
  arquivos: number;
  linhas: number;
  percentual: number;
}

export interface Manifesto {
  caminho: string;
  tipo: string;
  nome: string | null;
  versao: string | null;
  detalhe: string;
}

export interface PastaChave {
  pasta: string;
  arquivos: number;
  linhas: number;
  significado: string;
}

export interface Parada {
  ordem: number;
  caminho: string;
  motivo: string;
  minutos: number;
}

export interface MapaRepo {
  nome: string;
  tituloReadme: string | null;
  descricaoReadme: string | null;
  totalArquivos: number;
  totalLinhas: number;
  totalBytes: number;
  linguagens: Linguagem[];
  arvore: string[];
  manifestos: Manifesto[];
  entrypoints: string[];
  comandos: string[];
  pastasChave: PastaChave[];
  roteiro: Parada[];
  minutosEstimados: number;
  alertas: string[];
}

const LINGUAGENS: Record<string, string> = {
  ".ts": "TypeScript", ".tsx": "TypeScript", ".js": "JavaScript",
  ".mjs": "JavaScript", ".cjs": "JavaScript", ".jsx": "JavaScript",
  ".py": "Python", ".go": "Go", ".rs": "Rust", ".java": "Java",
  ".kt": "Kotlin", ".c": "C", ".h": "C", ".cpp": "C++", ".cc": "C++",
  ".cs": "C#", ".rb": "Ruby", ".php": "PHP", ".swift": "Swift",
  ".sh": "Shell", ".html": "HTML", ".css": "CSS", ".md": "Markdown",
  ".json": "JSON", ".toml": "TOML", ".yaml": "YAML", ".yml": "YAML",
  ".svg": "SVG", ".sql": "SQL", ".lua": "Lua", ".ex": "Elixir",
  ".erl": "Erlang", ".hs": "Haskell", ".ml": "OCaml", ".clj": "Clojure",
  ".vue": "Vue", ".svelte": "Svelte", ".txt": "Texto",
};

const IGNORAR_PASTAS = new Set([
  ".git", "node_modules", "dist", "build", "target", "__pycache__",
  ".venv", "venv", "coverage", ".next", "vendor", ".idea", ".vscode",
]);
const BINARIOS = new Set([
  ".png", ".jpg", ".jpeg", ".gif", ".ico", ".pdf", ".zip", ".gz",
  ".woff", ".woff2", ".ttf", ".mp3", ".mp4", ".bin", ".exe", ".so",
  ".dll", ".class", ".jar", ".webp", ".lock",
]);
const LIMITE_BYTES = 512 * 1024;
const LIMITE_ARQUIVOS = 5000;

export const GLOSSARIO: Record<string, string> = {
  src: "código-fonte principal",
  lib: "biblioteca / código reutilizável",
  app: "aplicação (rotas e telas)",
  tests: "testes automatizados",
  test: "testes automatizados",
  __tests__: "testes automatizados",
  spec: "especificações e testes",
  docs: "documentação",
  doc: "documentação",
  exemplo: "exemplos de uso",
  exemplos: "exemplos de uso",
  examples: "exemplos de uso",
  assets: "imagens, fontes e mídia",
  public: "arquivos servidos como estão",
  static: "arquivos estáticos",
  bin: "executáveis e lançadores",
  scripts: "scripts de apoio",
  tools: "ferramentas de manutenção",
  config: "configuração",
  ".github": "CI e automações do GitHub",
  migrations: "migrações de banco de dados",
  templates: "modelos de página/texto",
  components: "componentes de interface",
  pages: "páginas / rotas",
  api: "camada de API",
  internal: "código interno (não é API pública)",
  cmd: "comandos executáveis",
  pkg: "pacotes reutilizáveis",
  fixtures: "dados fixos de teste",
  data: "dados do projeto",
  ".": "raiz do repositório",
};

export function extensao(caminho: string): string {
  const nome = caminho.split("/").pop() ?? "";
  const i = nome.lastIndexOf(".");
  return i <= 0 ? "" : nome.slice(i).toLowerCase();
}

export function contarLinhas(conteudo: string): number {
  if (conteudo.length === 0) return 0;
  const partes = conteudo.split("\n");
  return conteudo.endsWith("\n") ? partes.length - 1 : partes.length;
}

export function normalizarCaminho(caminho: string): string {
  return caminho.replace(/\\/g, "/").replace(/^\.\//, "").replace(/^\/+/, "");
}

/** Lê uma pasta local recursivamente (ignora .git, node_modules etc.). */
export function lerPasta(raiz: string): ArquivoEntrada[] {
  const arquivos: ArquivoEntrada[] = [];
  const pilha: string[] = [raiz];
  while (pilha.length > 0 && arquivos.length < LIMITE_ARQUIVOS) {
    const atual = pilha.pop() as string;
    let entradas: string[];
    try {
      entradas = readdirSync(atual).sort();
    } catch {
      continue;
    }
    for (const nome of entradas) {
      const completo = join(atual, nome);
      let info;
      try {
        info = statSync(completo);
      } catch {
        continue;
      }
      if (info.isDirectory()) {
        if (!IGNORAR_PASTAS.has(nome)) pilha.push(completo);
      } else if (info.isFile()) {
        if (BINARIOS.has(extensao(nome)) || info.size > LIMITE_BYTES) continue;
        try {
          const conteudo = readFileSync(completo, "utf8");
          if (conteudo.includes("\0")) continue;
          arquivos.push({
            caminho: normalizarCaminho(relative(raiz, completo).split(sep).join("/")),
            conteudo,
          });
        } catch {
          continue;
        }
      }
    }
  }
  arquivos.sort((a, b) => a.caminho.localeCompare(b.caminho));
  return arquivos;
}

function tituloEDescricaoReadme(conteudo: string): { titulo: string | null; descricao: string | null } {
  let titulo: string | null = null;
  let descricao: string | null = null;
  for (const linhaBruta of conteudo.split("\n")) {
    const linha = linhaBruta.trim();
    if (titulo === null && linha.startsWith("# ")) {
      titulo = linha.slice(2).replace(/[*_`]/g, "").trim();
      continue;
    }
    if (titulo !== null && descricao === null && linha.length > 0 &&
        !linha.startsWith("#") && !linha.startsWith("!") &&
        !linha.startsWith("[") && !linha.startsWith("<") &&
        !linha.startsWith("|") && !linha.startsWith("-")) {
      descricao = linha.replace(/[*_`]/g, "").slice(0, 160);
      break;
    }
  }
  return { titulo, descricao };
}

function analisarManifestos(arquivos: ArquivoEntrada[]): { manifestos: Manifesto[]; comandos: string[] } {
  const manifestos: Manifesto[] = [];
  const comandos: string[] = [];
  for (const arq of arquivos) {
    const base = arq.caminho.split("/").pop() ?? "";
    if (base === "package.json") {
      try {
        const pkg = JSON.parse(arq.conteudo) as Record<string, unknown>;
        const scripts = (pkg.scripts ?? {}) as Record<string, string>;
        const deps = Object.keys((pkg.dependencies ?? {}) as object).length +
          Object.keys((pkg.devDependencies ?? {}) as object).length;
        for (const nome of Object.keys(scripts).sort()) comandos.push(`npm run ${nome}`);
        manifestos.push({
          caminho: arq.caminho, tipo: "Node (package.json)",
          nome: typeof pkg.name === "string" ? pkg.name : null,
          versao: typeof pkg.version === "string" ? pkg.version : null,
          detalhe: `${Object.keys(scripts).length} scripts, ${deps} dependências` +
            (typeof pkg.main === "string" ? `, main: ${pkg.main}` : ""),
        });
      } catch {
        manifestos.push({ caminho: arq.caminho, tipo: "Node (package.json)", nome: null, versao: null, detalhe: "JSON inválido" });
      }
    } else if (base === "Cargo.toml") {
      const nome = arq.conteudo.match(/^\s*name\s*=\s*"([^"]+)"/m)?.[1] ?? null;
      const versao = arq.conteudo.match(/^\s*version\s*=\s*"([^"]+)"/m)?.[1] ?? null;
      comandos.push("cargo test", "cargo run");
      manifestos.push({ caminho: arq.caminho, tipo: "Rust (Cargo.toml)", nome, versao, detalhe: "crate Rust" });
    } else if (base === "go.mod") {
      const modulo = arq.conteudo.match(/^module\s+(\S+)/m)?.[1] ?? null;
      const go = arq.conteudo.match(/^go\s+(\S+)/m)?.[1] ?? null;
      comandos.push("go test ./...", "go run .");
      manifestos.push({ caminho: arq.caminho, tipo: "Go (go.mod)", nome: modulo, versao: go ? `go ${go}` : null, detalhe: "módulo Go" });
    } else if (base === "pyproject.toml") {
      const nome = arq.conteudo.match(/^\s*name\s*=\s*"([^"]+)"/m)?.[1] ?? null;
      const versao = arq.conteudo.match(/^\s*version\s*=\s*"([^"]+)"/m)?.[1] ?? null;
      comandos.push("python -m pytest");
      manifestos.push({ caminho: arq.caminho, tipo: "Python (pyproject.toml)", nome, versao, detalhe: "projeto Python" });
    } else if (base === "Makefile") {
      const alvos = [...arq.conteudo.matchAll(/^([A-Za-z][\w-]*):(?!=)/gm)]
        .map((m) => m[1]).filter((a) => a !== "PHONY");
      for (const alvo of [...new Set(alvos)].sort()) comandos.push(`make ${alvo}`);
      manifestos.push({ caminho: arq.caminho, tipo: "Make (Makefile)", nome: null, versao: null, detalhe: `alvos: ${[...new Set(alvos)].join(", ") || "nenhum"}` });
    } else if (base === "requirements.txt") {
      const pacotes = arq.conteudo.split("\n").filter((l) => l.trim() && !l.trim().startsWith("#")).length;
      manifestos.push({ caminho: arq.caminho, tipo: "Python (requirements.txt)", nome: null, versao: null, detalhe: `${pacotes} pacotes` });
    }
  }
  return { manifestos, comandos: [...new Set(comandos)] };
}

const NOMES_ENTRYPOINT = new Set([
  "main.ts", "main.js", "main.py", "main.go", "main.rs", "index.ts",
  "index.js", "index.html", "app.ts", "app.js", "app.py", "server.ts",
  "server.js", "server.py", "__main__.py", "manage.py", "cli.ts",
  "cli.py", "mod.rs", "lib.rs",
]);

export function detectarEntrypoints(arquivos: ArquivoEntrada[]): string[] {
  const achados: string[] = [];
  for (const arq of arquivos) {
    const partes = arq.caminho.split("/");
    const base = partes[partes.length - 1];
    if (NOMES_ENTRYPOINT.has(base) && partes.length <= 3) achados.push(arq.caminho);
    else if (partes[0] === "bin" && partes.length === 2) achados.push(arq.caminho);
    else if (base === "package.json") {
      try {
        const pkg = JSON.parse(arq.conteudo) as Record<string, unknown>;
        if (typeof pkg.main === "string") achados.push(normalizarCaminho(pkg.main));
        const bin = pkg.bin;
        if (typeof bin === "string") achados.push(normalizarCaminho(bin));
        else if (bin && typeof bin === "object") {
          for (const v of Object.values(bin as Record<string, unknown>)) {
            if (typeof v === "string") achados.push(normalizarCaminho(v));
          }
        }
      } catch { /* manifesto inválido já vira alerta */ }
    }
  }
  const existentes = new Set(arquivos.map((a) => a.caminho));
  return [...new Set(achados)].filter((c) => existentes.has(c) || c.startsWith("bin/")).sort();
}

function montarArvore(arquivos: ArquivoEntrada[]): string[] {
  const linhas: string[] = [];
  const pastasVistas = new Set<string>();
  for (const arq of arquivos) {
    const partes = arq.caminho.split("/");
    for (let i = 1; i < partes.length; i++) {
      const pasta = partes.slice(0, i).join("/");
      if (!pastasVistas.has(pasta)) {
        pastasVistas.add(pasta);
        linhas.push(`${"  ".repeat(i - 1)}${partes[i - 1]}/`);
      }
    }
    linhas.push(`${"  ".repeat(partes.length - 1)}${partes[partes.length - 1]} (${contarLinhas(arq.conteudo)} linhas)`);
  }
  return linhas;
}

function minutosDe(linhas: number, piso: number): number {
  return Math.max(piso, Math.ceil(linhas / 90));
}

function montarRoteiro(
  arquivos: ArquivoEntrada[],
  entrypoints: string[],
  manifestos: Manifesto[],
): Parada[] {
  const porCaminho = new Map(arquivos.map((a) => [a.caminho, a]));
  const paradas: Parada[] = [];
  const usados = new Set<string>();
  const adicionar = (caminho: string | undefined, motivo: string, piso: number): void => {
    if (!caminho || usados.has(caminho)) return;
    const arq = porCaminho.get(caminho);
    if (!arq) return;
    usados.add(caminho);
    paradas.push({
      ordem: paradas.length + 1, caminho, motivo,
      minutos: minutosDe(contarLinhas(arq.conteudo), piso),
    });
  };

  const readme = arquivos.find((a) => /^readme\.md$/i.test(a.caminho)) ??
    arquivos.find((a) => /^readme\.md$/i.test(a.caminho.split("/").pop() ?? ""));
  adicionar(readme?.caminho, "o cartão de visitas: o que o projeto promete", 2);
  for (const m of manifestos) adicionar(m.caminho, `manifesto ${m.tipo}: nome, versão e comandos`, 1);
  for (const e of entrypoints.slice(0, 2)) adicionar(e, "porta de entrada: onde a execução começa", 2);

  // Núcleo: maiores arquivos de código fora de testes/docs.
  const codigo = arquivos
    .filter((a) => !usados.has(a.caminho))
    .filter((a) => !/(^|\/)(tests?|__tests__|spec|docs?|exemplos?|examples)\//.test(a.caminho))
    .filter((a) => [".ts", ".js", ".py", ".go", ".rs", ".java", ".rb", ".php", ".c", ".cpp", ".cs"].includes(extensao(a.caminho)))
    .sort((a, b) => contarLinhas(b.conteudo) - contarLinhas(a.conteudo) || a.caminho.localeCompare(b.caminho));
  for (const arq of codigo.slice(0, 3)) {
    adicionar(arq.caminho, "coração do projeto (arquivo de código dos maiores)", 3);
  }

  const teste = arquivos
    .filter((a) => /(^|\/)(tests?|__tests__|spec)\//.test(a.caminho) || /\.(test|spec)\.[a-z]+$/.test(a.caminho) || /_test\.[a-z]+$/.test(a.caminho))
    .sort((a, b) => a.caminho.localeCompare(b.caminho))[0];
  adicionar(teste?.caminho, "como o projeto prova que funciona", 2);

  const doc = arquivos.find((a) => a.caminho.startsWith("docs/") && a.caminho.endsWith(".md"));
  adicionar(doc?.caminho, "documentação guiada, depois de ver o código", 2);

  const config = arquivos.find((a) => /(^|\/)(\.github\/workflows\/[^/]+\.ya?ml|Dockerfile|\.env\.example)$/.test(a.caminho));
  adicionar(config?.caminho, "CI/ambiente: como roda fora da sua máquina", 1);

  return paradas;
}

/** Analisa uma lista de arquivos e devolve o mapa completo do repo. */
export function analisar(entradas: ArquivoEntrada[], nome = "repositório"): MapaRepo {
  const arquivos = entradas
    .map((a) => ({ caminho: normalizarCaminho(a.caminho), conteudo: a.conteudo ?? "" }))
    .filter((a) => a.caminho.length > 0)
    .sort((a, b) => a.caminho.localeCompare(b.caminho));

  let totalLinhas = 0;
  let totalBytes = 0;
  const porLinguagem = new Map<string, { arquivos: number; linhas: number }>();
  const porPasta = new Map<string, { arquivos: number; linhas: number }>();
  for (const arq of arquivos) {
    const linhas = contarLinhas(arq.conteudo);
    totalLinhas += linhas;
    totalBytes += Buffer.byteLength(arq.conteudo, "utf8");
    const lingua = LINGUAGENS[extensao(arq.caminho)] ??
      (arq.caminho.split("/").pop() === "Makefile" ? "Make" : "Outros");
    const reg = porLinguagem.get(lingua) ?? { arquivos: 0, linhas: 0 };
    reg.arquivos += 1; reg.linhas += linhas;
    porLinguagem.set(lingua, reg);
    const topo = arq.caminho.includes("/") ? arq.caminho.split("/")[0] : ".";
    const regPasta = porPasta.get(topo) ?? { arquivos: 0, linhas: 0 };
    regPasta.arquivos += 1; regPasta.linhas += linhas;
    porPasta.set(topo, regPasta);
  }

  const linguagens: Linguagem[] = [...porLinguagem.entries()]
    .map(([nomeL, r]) => ({
      nome: nomeL, arquivos: r.arquivos, linhas: r.linhas,
      percentual: totalLinhas === 0 ? 0 : Math.round((r.linhas / totalLinhas) * 1000) / 10,
    }))
    .sort((a, b) => b.linhas - a.linhas || a.nome.localeCompare(b.nome));

  const readme = arquivos.find((a) => /^readme\.md$/i.test(a.caminho)) ??
    arquivos.find((a) => /^readme\.md$/i.test(a.caminho.split("/").pop() ?? ""));
  const { titulo, descricao } = readme
    ? tituloEDescricaoReadme(readme.conteudo)
    : { titulo: null, descricao: null };

  const { manifestos, comandos } = analisarManifestos(arquivos);
  const entrypoints = detectarEntrypoints(arquivos);
  const roteiro = montarRoteiro(arquivos, entrypoints, manifestos);

  const pastasChave: PastaChave[] = [...porPasta.entries()]
    .map(([pasta, r]) => ({
      pasta, arquivos: r.arquivos, linhas: r.linhas,
      significado: GLOSSARIO[pasta] ?? "pasta do projeto (abra e veja os nomes)",
    }))
    .sort((a, b) => b.linhas - a.linhas || a.pasta.localeCompare(b.pasta));

  const alertas: string[] = [];
  if (!readme) alertas.push("sem README: comece pelo manifesto e pelo entrypoint");
  if (manifestos.length === 0) alertas.push("sem manifesto reconhecido (package.json, Cargo.toml, go.mod, pyproject.toml, Makefile)");
  if (entrypoints.length === 0) alertas.push("nenhum entrypoint óbvio (main/index/app/server/bin)");
  const temTeste = arquivos.some((a) => /(^|\/)(tests?|__tests__|spec)\//.test(a.caminho) || /\.(test|spec)\.[a-z]+$/.test(a.caminho));
  if (!temTeste) alertas.push("sem pasta de testes visível");
  for (const arq of arquivos) {
    const linhas = contarLinhas(arq.conteudo);
    if (linhas > 1000) alertas.push(`arquivo gigante: ${arq.caminho} (${linhas} linhas) — leia por partes`);
  }

  return {
    nome, tituloReadme: titulo, descricaoReadme: descricao,
    totalArquivos: arquivos.length, totalLinhas, totalBytes,
    linguagens, arvore: montarArvore(arquivos), manifestos,
    entrypoints, comandos, pastasChave, roteiro,
    minutosEstimados: roteiro.reduce((s, p) => s + p.minutos, 0),
    alertas,
  };
}

export function formatarMapa(mapa: MapaRepo): string {
  const linhas: string[] = [];
  linhas.push(`🗺  Mapa de ${mapa.nome}${mapa.tituloReadme ? ` — ${mapa.tituloReadme}` : ""}`);
  if (mapa.descricaoReadme) linhas.push(`   ${mapa.descricaoReadme}`);
  linhas.push(`   ${mapa.totalArquivos} arquivos · ${mapa.totalLinhas} linhas · ${mapa.totalBytes} bytes · roteiro de ~${mapa.minutosEstimados} min`);
  linhas.push("");
  linhas.push("Linguagens (por linhas):");
  for (const l of mapa.linguagens) {
    linhas.push(`  ${l.nome.padEnd(12)} ${String(l.percentual).padStart(5)}%  ${l.arquivos} arq · ${l.linhas} linhas`);
  }
  linhas.push("");
  linhas.push("Árvore:");
  for (const linha of mapa.arvore) linhas.push(`  ${linha}`);
  if (mapa.manifestos.length > 0) {
    linhas.push("");
    linhas.push("Manifestos:");
    for (const m of mapa.manifestos) {
      linhas.push(`  ${m.caminho} — ${m.tipo}${m.nome ? ` · ${m.nome}` : ""}${m.versao ? ` ${m.versao}` : ""} (${m.detalhe})`);
    }
  }
  if (mapa.entrypoints.length > 0) {
    linhas.push("");
    linhas.push(`Entrypoints: ${mapa.entrypoints.join(", ")}`);
  }
  if (mapa.comandos.length > 0) {
    linhas.push(`Comandos: ${mapa.comandos.join(" · ")}`);
  }
  linhas.push("");
  linhas.push("Pastas-chave (glossário):");
  for (const p of mapa.pastasChave) {
    linhas.push(`  ${p.pasta === "." ? "(raiz)" : p.pasta + "/"} — ${p.significado} (${p.arquivos} arq, ${p.linhas} linhas)`);
  }
  linhas.push("");
  linhas.push(...formatarRoteiro(mapa).split("\n"));
  if (mapa.alertas.length > 0) {
    linhas.push("");
    linhas.push("⚠ Avisos do guia:");
    for (const a of mapa.alertas) linhas.push(`  - ${a}`);
  }
  return linhas.join("\n") + "\n";
}

export function formatarRoteiro(mapa: MapaRepo): string {
  const linhas = [`Roteiro de leitura (~${mapa.minutosEstimados} min no total):`];
  for (const parada of mapa.roteiro) {
    linhas.push(`  ${parada.ordem}. ${parada.caminho} (~${parada.minutos} min) — ${parada.motivo}`);
  }
  if (mapa.roteiro.length === 0) linhas.push("  (nenhuma parada: pasta vazia?)");
  return linhas.join("\n");
}
