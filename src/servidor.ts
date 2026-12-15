// servidor.ts — HTTP local do ARA 724, só em 127.0.0.1:7240.
// GET / (mapa dobrável), GET /api/health, GET /api/demo,
// POST /api/mapa { nome?, arquivos: [{ caminho, conteudo }] }.

import { createServer } from "node:http";
import type { IncomingMessage, Server, ServerResponse } from "node:http";
import { analisar } from "./mapa.ts";
import type { ArquivoEntrada } from "./mapa.ts";
import { executarDemo } from "./demo.ts";
import { paginaHtml } from "./pagina.ts";

export const PORTA_PADRAO = 7240;
const LIMITE_CORPO = 2 * 1024 * 1024;
const LIMITE_ARQUIVOS = 2000;

function responderJson(res: ServerResponse, status: number, dados: unknown): void {
  const corpo = JSON.stringify(dados);
  res.writeHead(status, {
    "content-type": "application/json; charset=utf-8",
    "content-length": Buffer.byteLength(corpo),
    "cache-control": "no-store",
  });
  res.end(corpo);
}

function lerCorpo(req: IncomingMessage): Promise<string> {
  return new Promise((resolve, reject) => {
    const pedacos: Buffer[] = [];
    let total = 0;
    req.on("data", (pedaco: Buffer) => {
      total += pedaco.length;
      if (total > LIMITE_CORPO) {
        reject(new Error("corpo grande demais (limite 2 MiB)"));
        req.destroy();
        return;
      }
      pedacos.push(pedaco);
    });
    req.on("end", () => resolve(Buffer.concat(pedacos).toString("utf8")));
    req.on("error", reject);
  });
}

export function validarArquivos(dados: unknown): { nome: string; arquivos: ArquivoEntrada[] } {
  if (!dados || typeof dados !== "object") {
    throw new Error("esperado JSON { arquivos: [{ caminho, conteudo }] }");
  }
  const obj = dados as Record<string, unknown>;
  if (!Array.isArray(obj.arquivos) || obj.arquivos.length === 0) {
    throw new Error("campo 'arquivos' deve ser uma lista não vazia");
  }
  if (obj.arquivos.length > LIMITE_ARQUIVOS) {
    throw new Error(`no máximo ${LIMITE_ARQUIVOS} arquivos por mapa`);
  }
  const arquivos: ArquivoEntrada[] = obj.arquivos.map((item, i) => {
    if (!item || typeof item !== "object") throw new Error(`arquivos[${i}] inválido`);
    const reg = item as Record<string, unknown>;
    if (typeof reg.caminho !== "string" || reg.caminho.trim() === "") {
      throw new Error(`arquivos[${i}].caminho deve ser texto não vazio`);
    }
    if (reg.conteudo !== undefined && typeof reg.conteudo !== "string") {
      throw new Error(`arquivos[${i}].conteudo deve ser texto`);
    }
    return { caminho: reg.caminho, conteudo: (reg.conteudo as string) ?? "" };
  });
  const nome = typeof obj.nome === "string" && obj.nome.trim() ? obj.nome.trim() : "repositório";
  return { nome, arquivos };
}

export function criarServidor(): Server {
  return createServer(async (req, res) => {
    const url = new URL(req.url ?? "/", "http://127.0.0.1");
    try {
      if (url.pathname === "/") {
        if (req.method !== "GET") return responderJson(res, 405, { erro: "método não permitido" });
        const html = paginaHtml();
        res.writeHead(200, {
          "content-type": "text/html; charset=utf-8",
          "content-length": Buffer.byteLength(html),
          "cache-control": "no-store",
        });
        return res.end(html);
      }
      if (url.pathname === "/api/health") {
        if (req.method !== "GET") return responderJson(res, 405, { erro: "método não permitido" });
        return responderJson(res, 200, { ok: true, servico: "ara724", versao: "1.0.0" });
      }
      if (url.pathname === "/api/demo") {
        if (req.method !== "GET") return responderJson(res, 405, { erro: "método não permitido" });
        return responderJson(res, 200, executarDemo());
      }
      if (url.pathname === "/api/mapa") {
        if (req.method !== "POST") return responderJson(res, 405, { erro: "use POST /api/mapa" });
        let dados: unknown;
        try {
          dados = JSON.parse(await lerCorpo(req));
        } catch (erro) {
          return responderJson(res, 400, { erro: `JSON inválido: ${(erro as Error).message}` });
        }
        try {
          const { nome, arquivos } = validarArquivos(dados);
          return responderJson(res, 200, analisar(arquivos, nome));
        } catch (erro) {
          return responderJson(res, 400, { erro: (erro as Error).message });
        }
      }
      return responderJson(res, 404, { erro: "rota não encontrada" });
    } catch (erro) {
      return responderJson(res, 500, { erro: (erro as Error).message });
    }
  });
}

export function servir(porta = PORTA_PADRAO): Server {
  const servidor = criarServidor();
  servidor.listen(porta, "127.0.0.1", () => {
    console.log(`ARA 724 · Onboarding de Repo em http://127.0.0.1:${porta}/ (Ctrl+C para parar)`);
  });
  return servidor;
}
