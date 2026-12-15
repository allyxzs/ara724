// pagina.ts — UI-objeto do ARA 724: mapa turístico dobrável.
// Papel creme com vincos verticais de dobra, cartela de título, rosa dos
// ventos, rota tracejada com pinos numerados das paradas do roteiro,
// legenda em caixa e escala em minutos de leitura. Funcional: carrega
// GET /api/demo e desenha mapa novo via POST /api/mapa.

export function paginaHtml(): string {
  return `<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>ARA 724 · Onboarding de Repo — mapa turístico do código</title>
<style>
  * { box-sizing: border-box; }
  body { margin:0; font-family: Georgia, "Times New Roman", serif;
    background: repeating-linear-gradient(45deg,#d6d3d1 0 14px,#cfcbc7 14px 28px);
    color:#44403c; padding:22px 14px 40px; }
  .folha { max-width:1060px; margin:0 auto; background:#fffbeb; border:1px solid #d6d3d1;
    border-radius:6px; box-shadow:0 18px 40px rgba(68,64,60,.35); position:relative; overflow:hidden;
    transition: max-width .6s ease; }
  .folha.dobrada { max-width:560px; }
  .vincos { position:absolute; inset:0; pointer-events:none;
    background: repeating-linear-gradient(90deg, transparent 0 calc(25% - 14px),
      rgba(120,113,108,.20) calc(25% - 14px) 25%, rgba(255,255,255,.55) 25% calc(25% + 10px),
      transparent calc(25% + 10px) 50%); }
  .conteudo { position:relative; padding:26px 34px 30px; }
  .cartela { border:3px double #b45309; background:#fff7ed; padding:14px 20px; display:flex;
    gap:18px; align-items:center; justify-content:space-between; flex-wrap:wrap; }
  h1 { margin:0; font-size:30px; color:#78350f; letter-spacing:.5px; }
  .slogan { font-style:italic; color:#92400e; margin-top:2px; }
  .rosa { width:74px; height:74px; flex:none; }
  .resumo { display:flex; gap:10px; flex-wrap:wrap; margin:16px 0 4px; }
  .selo { border:1.5px dashed #b45309; border-radius:999px; padding:4px 14px; background:#fff7ed;
    font-size:14px; }
  .selo b { color:#9a3412; }
  h2 { color:#78350f; font-size:19px; border-bottom:2px solid #f59e0b; padding-bottom:3px;
    margin:22px 0 10px; }
  #rota-wrap { background:
      radial-gradient(circle at 18% 30%, rgba(15,118,110,.10), transparent 42%),
      radial-gradient(circle at 82% 72%, rgba(180,83,9,.12), transparent 46%),
      repeating-linear-gradient(0deg, transparent 0 39px, rgba(168,162,158,.18) 39px 40px),
      repeating-linear-gradient(90deg, transparent 0 39px, rgba(168,162,158,.18) 39px 40px);
    border:1.5px solid #d6d3d1; border-radius:4px; }
  #rota { width:100%; height:auto; display:block; }
  .pino { cursor:pointer; }
  .pino circle { fill:#dc2626; stroke:#fff7ed; stroke-width:3; }
  .pino:hover circle, .pino.ativo circle { fill:#991b1b; }
  .pino text { fill:#fff; font-weight:bold; font-size:14px; text-anchor:middle; }
  .rotulo { font-size:11px; fill:#44403c; text-anchor:middle; }
  #detalhe { border-left:5px solid #dc2626; background:#fff7ed; padding:10px 16px; margin-top:12px;
    min-height:58px; }
  #detalhe b { color:#991b1b; }
  .colunas { display:grid; grid-template-columns:1fr 1fr; gap:26px; }
  @media (max-width:760px){ .colunas{grid-template-columns:1fr;} }
  .legenda { border:2px solid #78716c; background:rgba(255,251,235,.92); padding:12px 16px; }
  .legenda h2 { border:none; margin-top:0; text-transform:uppercase; letter-spacing:2px; font-size:15px; }
  ul { margin:6px 0; padding-left:20px; line-height:1.55; }
  code, pre { font-family:"Courier New", monospace; }
  pre { background:#292524; color:#fde68a; padding:12px 16px; border-radius:4px; overflow:auto;
    font-size:12.5px; line-height:1.5; max-height:300px; }
  .barra { display:flex; align-items:center; gap:8px; margin:5px 0; font-size:14px; }
  .barra .nome { width:110px; text-align:right; }
  .barra .trilho { flex:1; height:14px; background:#e7e5e4; border-radius:3px; overflow:hidden; }
  .barra .enche { height:100%; }
  .escala { display:flex; align-items:center; gap:0; margin-top:18px; font-size:12px; color:#78716c; }
  .escala .seg { width:70px; height:8px; border:1px solid #44403c; }
  .escala .seg.cheio { background:#44403c; }
  textarea { width:100%; min-height:120px; font-family:"Courier New",monospace; font-size:12.5px;
    border:1.5px solid #d6d3d1; border-radius:4px; background:#fffdf5; padding:10px; }
  button { font-family:inherit; font-size:15px; cursor:pointer; border-radius:4px;
    border:2px solid #92400e; background:#b45309; color:#fff7ed; padding:8px 18px; margin:8px 8px 0 0; }
  button.secundario { background:#fff7ed; color:#92400e; }
  button:hover { filter:brightness(1.1); }
  #erro { color:#991b1b; font-weight:bold; }
  footer { text-align:center; color:#78716c; font-style:italic; margin-top:20px; font-size:13px; }
</style>
</head>
<body>
<div class="folha" id="folha">
  <div class="vincos"></div>
  <div class="conteudo">
    <div class="cartela">
      <div>
        <h1>🗺 ARA 724 · Onboarding de Repo</h1>
        <div class="slogan">Repo explicado em minutos — dobre, abra, siga a rota tracejada.</div>
        <div id="titulo-repo" style="margin-top:6px"></div>
      </div>
      <svg class="rosa" viewBox="-40 -40 80 80" aria-label="rosa dos ventos">
        <circle r="30" fill="#fffbeb" stroke="#b45309"/>
        <path d="M0 -28 L7 0 L0 28 L-7 0 Z" fill="#dc2626"/>
        <path d="M-28 0 L0 -7 L28 0 L0 7 Z" fill="#a8a29e"/>
        <text y="-34" text-anchor="middle" font-size="14" font-weight="bold" fill="#78350f">N</text>
      </svg>
    </div>

    <div class="resumo" id="resumo"></div>
    <button class="secundario" id="btn-dobrar" type="button">Dobrar o mapa</button>
    <button class="secundario" id="btn-demo" type="button">Voltar ao repo de demonstração</button>

    <h2>Roteiro de pontos de interesse</h2>
    <div id="rota-wrap"><svg id="rota" viewBox="0 0 960 300" role="img" aria-label="rota de leitura"></svg></div>
    <div id="detalhe">Clique num pino numerado para ver por que aquela parada importa.</div>

    <div class="colunas">
      <div>
        <h2>Território por linguagem</h2>
        <div id="linguagens"></div>
        <h2>Árvore do território</h2>
        <pre id="arvore">carregando…</pre>
      </div>
      <div class="legenda">
        <h2>Legenda</h2>
        <div id="legenda"></div>
        <div class="escala">
          <span>0&nbsp;</span><div class="seg cheio"></div><div class="seg"></div>
          <span>&nbsp;5&nbsp;&nbsp;&nbsp;&nbsp;10 min de leitura</span>
        </div>
      </div>
    </div>

    <h2>Desenhar o mapa de outro repo</h2>
    <p>Cole um JSON <code>{"nome":"meu-repo","arquivos":[{"caminho":"README.md","conteudo":"# Oi"}]}</code>
       — a análise roda aqui, na sua máquina, sem enviar nada para fora.</p>
    <textarea id="entrada" spellcheck="false"></textarea>
    <br><button id="btn-mapa" type="button">Desenhar mapa</button>
    <span id="erro"></span>

    <footer>ARA 724 · mapa local e privado · servidor só em 127.0.0.1:7240</footer>
  </div>
</div>
<script>
const CORES = ["#b45309","#0f766e","#1d4ed8","#be185d","#65a30d","#7c3aed"];
let mapaAtual = null;
const $ = (id) => document.getElementById(id);
const esc = (s) => String(s).replace(/&/g,"&amp;").replace(/</g,"&lt;");

function desenhar(mapa) {
  mapaAtual = mapa;
  $("titulo-repo").innerHTML = "<b>" + esc(mapa.tituloReadme || mapa.nome) + "</b>" +
    (mapa.descricaoReadme ? " — " + esc(mapa.descricaoReadme) : "");
  $("resumo").innerHTML =
    '<span class="selo"><b>' + mapa.totalArquivos + '</b> arquivos</span>' +
    '<span class="selo"><b>' + mapa.totalLinhas + '</b> linhas</span>' +
    '<span class="selo"><b>' + mapa.roteiro.length + '</b> paradas</span>' +
    '<span class="selo">roteiro de <b>~' + mapa.minutosEstimados + ' min</b></span>' +
    (mapa.entrypoints.length ? '<span class="selo">entrada: <b>' + esc(mapa.entrypoints[0]) + '</b></span>' : "");

  const paradas = mapa.roteiro.slice(0, 8);
  const pontos = paradas.map((_, i) => ({ x: 80 + i * (800 / Math.max(1, paradas.length - 1 || 1)), y: i % 2 ? 95 : 205 }));
  let svg = "";
  if (pontos.length > 1) {
    svg += '<path d="M' + pontos.map(p => p.x + " " + p.y).join(" L") +
      '" fill="none" stroke="#b45309" stroke-width="3.5" stroke-dasharray="9 7" stroke-linecap="round"/>';
  }
  paradas.forEach((parada, i) => {
    const p = pontos[i];
    const rotulo = parada.caminho.length > 24 ? "…" + parada.caminho.slice(-23) : parada.caminho;
    svg += '<g class="pino" data-ordem="' + parada.ordem + '">' +
      '<circle cx="' + p.x + '" cy="' + p.y + '" r="17"/>' +
      '<text x="' + p.x + '" y="' + (p.y + 5) + '">' + parada.ordem + '</text></g>' +
      '<text class="rotulo" x="' + p.x + '" y="' + (i % 2 ? p.y - 28 : p.y + 38) + '">' + esc(rotulo) + '</text>' +
      '<text class="rotulo" x="' + p.x + '" y="' + (i % 2 ? p.y - 43 : p.y + 53) + '" fill="#78716c">~' + parada.minutos + ' min</text>';
  });
  $("rota").innerHTML = svg;
  document.querySelectorAll(".pino").forEach((el) => {
    el.addEventListener("click", () => mostrarParada(Number(el.dataset.ordem)));
  });
  if (paradas.length) mostrarParada(paradas[0].ordem);

  $("linguagens").innerHTML = mapa.linguagens.map((l, i) =>
    '<div class="barra"><span class="nome">' + esc(l.nome) + '</span>' +
    '<span class="trilho"><span class="enche" style="display:block;width:' + l.percentual +
    '%;background:' + CORES[i % CORES.length] + '"></span></span>' +
    '<span>' + l.percentual + '% · ' + l.linhas + ' linhas</span></div>').join("");
  $("arvore").textContent = mapa.arvore.join("\\n");

  let legenda = "<ul>";
  for (const p of mapa.pastasChave) {
    legenda += "<li><b>" + esc(p.pasta === "." ? "(raiz)" : p.pasta + "/") + "</b> — " +
      esc(p.significado) + " (" + p.arquivos + " arq)</li>";
  }
  legenda += "</ul>";
  if (mapa.manifestos.length) {
    legenda += "<p><b>Manifestos:</b></p><ul>" + mapa.manifestos.map(m =>
      "<li><code>" + esc(m.caminho) + "</code> — " + esc(m.tipo) +
      (m.nome ? " · " + esc(m.nome) : "") + (m.versao ? " " + esc(m.versao) : "") +
      " (" + esc(m.detalhe) + ")</li>").join("") + "</ul>";
  }
  if (mapa.comandos.length) {
    legenda += "<p><b>Comandos do lugar:</b> <code>" + mapa.comandos.map(esc).join("</code> · <code>") + "</code></p>";
  }
  if (mapa.alertas.length) {
    legenda += "<p><b>⚠ Avisos do guia:</b></p><ul>" +
      mapa.alertas.map(a => "<li>" + esc(a) + "</li>").join("") + "</ul>";
  }
  $("legenda").innerHTML = legenda;
}

function mostrarParada(ordem) {
  const parada = mapaAtual.roteiro.find(p => p.ordem === ordem);
  if (!parada) return;
  document.querySelectorAll(".pino").forEach(el =>
    el.classList.toggle("ativo", Number(el.dataset.ordem) === ordem));
  $("detalhe").innerHTML = "<b>Parada " + parada.ordem + " · <code>" + esc(parada.caminho) +
    "</code></b> (~" + parada.minutos + " min)<br>" + esc(parada.motivo) + ".";
}

async function carregarDemo() {
  $("erro").textContent = "";
  const resp = await fetch("/api/demo");
  desenhar(await resp.json());
}

$("btn-demo").addEventListener("click", carregarDemo);
$("btn-dobrar").addEventListener("click", (ev) => {
  const folha = $("folha");
  folha.classList.toggle("dobrada");
  ev.target.textContent = folha.classList.contains("dobrada") ? "Desdobrar o mapa" : "Dobrar o mapa";
});
$("btn-mapa").addEventListener("click", async () => {
  $("erro").textContent = "";
  let corpo;
  try { corpo = JSON.parse($("entrada").value); }
  catch { $("erro").textContent = "JSON inválido — confira as vírgulas e aspas."; return; }
  const resp = await fetch("/api/mapa", {
    method: "POST", headers: { "content-type": "application/json" },
    body: JSON.stringify(corpo),
  });
  const dados = await resp.json();
  if (!resp.ok) { $("erro").textContent = dados.erro || "não deu para desenhar"; return; }
  desenhar(dados);
});

$("entrada").value = JSON.stringify({
  nome: "meu-repo",
  arquivos: [
    { caminho: "README.md", conteudo: "# Meu Repo\\n\\nFaz uma coisa bem feita.\\n" },
    { caminho: "package.json", conteudo: "{\\"name\\":\\"meu-repo\\",\\"version\\":\\"1.0.0\\",\\"scripts\\":{\\"test\\":\\"node --test\\"}}" },
    { caminho: "src/main.ts", conteudo: "console.log('oi');\\n" },
    { caminho: "tests/main.test.ts", conteudo: "// testes aqui\\n" }
  ]
}, null, 2);
carregarDemo();
</script>
</body>
</html>
`;
}
