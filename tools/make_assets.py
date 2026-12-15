#!/usr/bin/env python3
"""Gera assets/print.png e assets/demo.gif (820x460) do ARA 724.

Desenha o objeto da UI — mapa turístico dobrável — com os dados reais
da demo (Loja da Esquina: 9 arquivos, 124 linhas, roteiro de ~16 min,
8 paradas). O GIF anima a rota tracejada sendo desenhada parada a
parada, com o pino atual quicando. Só PIL, offline.
"""
import math
import pathlib

from PIL import Image, ImageDraw, ImageFont

RAIZ = pathlib.Path(__file__).resolve().parent.parent
W, H = 820, 460

PAPEL = (255, 251, 235)
MESA = (214, 211, 209)
TINTA = (68, 64, 60)
MARROM = (120, 53, 15)
AMBAR = (180, 83, 9)
VERMELHO = (220, 38, 38)
CINZA = (120, 113, 108)
CREME = (255, 247, 237)

PARADAS = [
    ("README.md", "2 min"), ("Makefile", "1 min"), ("package.json", "1 min"),
    ("src/main.ts", "2 min"), ("src/loja.ts", "3 min"), ("src/util.ts", "3 min"),
    ("tests/loja.test.ts", "2 min"), ("docs/guia.md", "2 min"),
]
LINGUAGENS = [("TypeScript", 69.4, AMBAR), ("Markdown", 16.9, (15, 118, 110)),
              ("JSON", 8.9, (29, 78, 216)), ("Make", 4.0, (190, 24, 93))]


def fonte(tamanho, negrito=False):
    nomes = (["DejaVuSerif-Bold.ttf", "DejaVuSans-Bold.ttf"] if negrito
             else ["DejaVuSerif.ttf", "DejaVuSans.ttf"])
    for nome in nomes:
        for base in ("/usr/share/fonts/truetype/dejavu/", "/usr/share/fonts/"):
            try:
                return ImageFont.truetype(base + nome, tamanho)
            except OSError:
                continue
    return ImageFont.load_default()


def pontos_rota():
    return [(90 + i * 92, 348 if i % 2 == 0 else 262) for i in range(len(PARADAS))]


def desenhar(progresso=1.0, quique=0):
    """progresso 0..1 desenha a rota; quique desloca o pino atual."""
    img = Image.new("RGB", (W, H), MESA)
    d = ImageDraw.Draw(img, "RGBA")
    # folha do mapa com sombra
    d.rounded_rectangle([36, 36, 796, 436], 6, fill=(0, 0, 0, 60))
    d.rounded_rectangle([30, 30, 790, 430], 6, fill=PAPEL, outline=(214, 211, 209))
    # vincos de dobra (painéis alternados sombreados)
    for i, x in enumerate((220, 410, 600)):
        if i % 2 == 0:
            d.rectangle([x, 30, x + 190, 430], fill=(120, 113, 108, 16))
        for y in range(34, 428, 10):
            d.line([x, y, x, y + 5], fill=(168, 162, 158))
    # grade cartográfica suave
    for x in range(70, 790, 40):
        d.line([x, 30, x, 430], fill=(168, 162, 158, 40))
    for y in range(70, 430, 40):
        d.line([30, y, 790, y], fill=(168, 162, 158, 40))

    # cartela de título
    d.rectangle([52, 48, 560, 118], fill=CREME, outline=AMBAR, width=3)
    d.rectangle([57, 53, 555, 113], outline=AMBAR, width=1)
    d.text((70, 60), "ARA 724 · Onboarding de Repo", font=fonte(24, True), fill=MARROM)
    d.text((70, 90), "Loja da Esquina — 9 arquivos · 124 linhas · roteiro de ~16 min",
           font=fonte(14), fill=CINZA)

    # rosa dos ventos
    cx, cy = 716, 92
    d.ellipse([cx - 30, cy - 30, cx + 30, cy + 30], fill=CREME, outline=AMBAR, width=2)
    d.polygon([(cx, cy - 26), (cx + 7, cy), (cx, cy + 26), (cx - 7, cy)], fill=VERMELHO)
    d.polygon([(cx - 26, cy), (cx, cy - 7), (cx + 26, cy), (cx, cy + 7)], fill=(168, 162, 158))
    d.text((cx - 5, cy - 48), "N", font=fonte(16, True), fill=MARROM)

    # barras de linguagens
    for i, (nome, pct, cor) in enumerate(LINGUAGENS):
        y = 132 + i * 20
        d.text((52, y), nome, font=fonte(13), fill=TINTA)
        d.rounded_rectangle([150, y + 1, 150 + int(pct * 2.4), y + 15], 3, fill=cor)
        d.text((158 + int(pct * 2.4), y), f"{pct}%", font=fonte(13), fill=CINZA)

    # rota tracejada progressiva
    pontos = pontos_rota()
    total_segmentos = len(pontos) - 1
    visivel = progresso * total_segmentos
    for i in range(total_segmentos):
        if visivel <= i:
            break
        fracao = min(1.0, visivel - i)
        x1, y1 = pontos[i]
        x2, y2 = pontos[i + 1]
        xe, ye = x1 + (x2 - x1) * fracao, y1 + (y2 - y1) * fracao
        passos = 14
        for s in range(passos):
            if s % 2 == 1:
                continue
            xa = x1 + (xe - x1) * s / passos
            ya = y1 + (ye - y1) * s / passos
            xb = x1 + (xe - x1) * min(1.0, (s + 1) / passos)
            yb = y1 + (ye - y1) * min(1.0, (s + 1) / passos)
            d.line([xa, ya, xb, yb], fill=AMBAR, width=4)

    # pinos numerados
    atual = min(len(PARADAS) - 1, int(visivel + 0.999)) if progresso < 1 else len(PARADAS) - 1
    for i, ((rotulo, minutos), (x, y)) in enumerate(zip(PARADAS, pontos)):
        if progresso < 1 and i > atual:
            d.ellipse([x - 6, y - 6, x + 6, y + 6], outline=CINZA, width=2)
            continue
        dy = -abs(quique) if i == atual else 0
        d.ellipse([x - 16, y - 16 + dy, x + 16, y + 16 + dy], fill=VERMELHO,
                  outline=CREME, width=3)
        d.text((x - 4, y - 9 + dy), str(i + 1), font=fonte(15, True), fill=(255, 255, 255))
        acima = i % 2 == 1
        ly = y - 44 if acima else y + 24
        dx = 34 if i == 1 else 0  # desvia das barras de linguagem
        largura = d.textlength(rotulo, font=fonte(11))
        d.text((x + dx - largura / 2, ly), rotulo, font=fonte(11), fill=TINTA)
        largura = d.textlength("~" + minutos, font=fonte(10))
        d.text((x + dx - largura / 2, ly - 14 if acima else ly + 14), "~" + minutos,
               font=fonte(10), fill=CINZA)

    # escala em minutos
    d.rectangle([52, 398, 112, 406], fill=TINTA)
    d.rectangle([112, 398, 172, 406], fill=PAPEL, outline=TINTA)
    d.text((52, 410), "0        5        10 min de leitura", font=fonte(11), fill=CINZA)
    d.text((560, 404), "127.0.0.1:7240 · local e privado", font=fonte(12), fill=CINZA)
    return img


def main():
    assets = RAIZ / "assets"
    assets.mkdir(exist_ok=True)
    desenhar(1.0).save(assets / "print.png")
    quadros = []
    for i in range(12):
        progresso = (i + 1) / 12
        quique = int(6 * abs(math.sin(i * math.pi / 3)))
        quadros.append(desenhar(min(1.0, progresso * 1.08), quique))
    quadros[0].save(assets / "demo.gif", save_all=True, append_images=quadros[1:],
                    duration=180, loop=0)
    print("print.png e demo.gif (12 quadros) gerados em", assets)


if __name__ == "__main__":
    main()
