"""Aperçus et documents de contrôle (hors fichiers d'impression).

- planche triptyque (PNG) ;
- gabarit de réserves indicatif, NON IMPRIMABLE (SVG + PDF + PNG) ;
- aperçus des panneaux avec réserves superposées (PNG) ;
- simulation 3D du caisson (PNG), séparée des fichiers d'impression.
"""
import os

import cairosvg
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter

import config as C
import pixelfont as F
import svgout
from raster import Layer

OUTDIR = None
FONT = "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf"
FONTB = "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"


def font(size, bold=False):
    try:
        return ImageFont.truetype(FONTB if bold else FONT, size)
    except OSError:
        return ImageFont.load_default()


# ---------------------------------------------------------------------------
# Triptyque
# ---------------------------------------------------------------------------
def triptych(made, path, scale_px_per_mm=0.5):
    order = ["cote_gauche", "facade", "cote_droit"]
    ims = {}
    for (key, fname, label, width, sp, pp, png) in made:
        im = Image.open(png).convert("RGB")
        w = int(round(width * scale_px_per_mm))
        h = int(round(C.PANEL_H * scale_px_per_mm))
        ims[key] = (im.resize((w, h), Image.LANCZOS), label, width)
    gap = 60
    top, bottom, side = 110, 70, 40
    W = sum(v[0].size[0] for v in ims.values()) + gap * 2 + side * 2
    H = int(C.PANEL_H * scale_px_per_mm) + top + bottom
    out = Image.new("RGB", (W, H), (238, 240, 244))
    d = ImageDraw.Draw(out)
    d.text((side, 20), "Cartes en Mains — habillage nominal 1:1", fill=(20, 24, 40), font=font(26, True))
    d.text((side, 56), "Aperçu réduit, non contractuel. Ordre autour du caisson : côté gauche | façade | côté droit.",
           fill=(70, 76, 96), font=font(15))
    d.text((side, 78), "Réserves matériel non dessinées sur l'impression : voir le gabarit séparé.",
           fill=(70, 76, 96), font=font(15))
    x = side
    for k in order:
        im, label, width = ims[k]
        out.paste(im, (x, top))
        d.rectangle([x - 1, top - 1, x + im.size[0], top + im.size[1]], outline=(150, 156, 170))
        d.text((x, top + im.size[1] + 12), label, fill=(20, 24, 40), font=font(17, True))
        d.text((x, top + im.size[1] + 34), f"{int(width)} x {int(C.PANEL_H)} mm", fill=(70, 76, 96),
               font=font(15))
        x += im.size[0] + gap
    out.save(path, optimize=True)
    return path


def triptych_continuous(made, path, scale_px_per_mm=0.5):
    """Bande continue sans écart, pour vérifier les raccords d'angle."""
    order = ["cote_gauche", "facade", "cote_droit"]
    by = {m[0]: m for m in made}
    parts = []
    for k in order:
        key, fname, label, width, sp, pp, png = by[k]
        im = Image.open(png).convert("RGB")
        parts.append(im.resize((int(round(width * scale_px_per_mm)),
                                int(round(C.PANEL_H * scale_px_per_mm))), Image.LANCZOS))
    W = sum(p.size[0] for p in parts)
    out = Image.new("RGB", (W, parts[0].size[1]))
    x = 0
    seams = []
    for p in parts:
        out.paste(p, (x, 0))
        x += p.size[0]
        seams.append(x)
    d = ImageDraw.Draw(out)
    for sx in seams[:-1]:
        for y in range(0, out.size[1], 16):
            d.line([(sx, y), (sx, y + 7)], fill=(255, 60, 160), width=1)
    out.save(path, optimize=True)
    return path


# ---------------------------------------------------------------------------
# Gabarit de réserves (vectoriel, non imprimable)
# ---------------------------------------------------------------------------
MAG = "#e6007e"
CYAN = "#00a0e0"


def label_paths(s, x_mm, y_mm, scale=1, color=MAG, align="left"):
    """Texte en police pixel converti en chemins (cellules de 2,5 mm)."""
    m = F.text_mask(s)
    h, w = m.shape
    L = Layer(w * scale + 2, h * scale + 2)
    k = np.repeat(np.repeat(m, scale, 0), scale, 1)
    L.mask_fill(k, 0, 1, 1)
    ox = x_mm
    if align == "center":
        ox = x_mm - (w * scale * C.CELL) / 2
    paths = svgout.layer_paths(L.a, C.CELL, ox - C.CELL, y_mm - (F.ACC * scale + 1) * C.CELL, eps=0)
    return "".join(f'<path fill="{color}" d="{d}"/>' for _, d in paths)


def hatch(x, y, w, h, step=12.0, color=MAG, sw=0.8):
    segs = []
    k = -h
    while k < w:
        x0, y0 = x + k, y + h
        x1, y1 = x + k + h, y
        # découpe au rectangle
        if x0 < x:
            y0 -= (x - x0)
            x0 = x
        if x1 > x + w:
            y1 += (x1 - (x + w))
            x1 = x + w
        if x1 > x0:
            segs.append(f"M{x0:.2f} {y0:.2f}L{x1:.2f} {y1:.2f}")
        k += step
    return f'<path d="{"".join(segs)}" stroke="{color}" stroke-width="{sw}" fill="none" stroke-opacity="0.55"/>'


def template_svg(path_svg):
    gap = 60.0
    margin = 60.0
    top = 170.0
    widths = [(k, lab, w) for (k, f, lab, w) in C.PANELS]
    order = ["cote_gauche", "facade", "cote_droit"]
    widths.sort(key=lambda t: order.index(t[0]))
    W = sum(w for _, _, w in widths) + gap * 2 + margin * 2
    H = C.PANEL_H + top + 150
    parts = [f'<rect width="{W}" height="{H}" fill="#ffffff"/>']
    parts.append(label_paths("GABARIT DE CONTRÔLE - NON IMPRIMABLE", margin, 40, 2, "#000000"))
    parts.append(label_paths("ZONES ESTIMÉES D'APRÈS PHOTO : À REMPLACER PAR LE TRACÉ DU FABRICANT",
                             margin, 110, 1, MAG))
    x = margin
    for key, lab, w in widths:
        y = top
        parts.append(f'<g id="gabarit-{key}">')
        parts.append(f'<rect x="{x}" y="{y}" width="{w}" height="{C.PANEL_H}" fill="#f4f6fb" '
                     f'stroke="#000000" stroke-width="1.5"/>')
        # bandes d'angle et haut arrondi
        for bx in (x, x + w - C.CORNER_BAND):
            parts.append(f'<rect x="{bx}" y="{y}" width="{C.CORNER_BAND}" height="{C.PANEL_H}" '
                         f'fill="{CYAN}" fill-opacity="0.18"/>')
        parts.append(f'<rect x="{x}" y="{y}" width="{w}" height="{C.TOP_BAND}" fill="{CYAN}" '
                     f'fill-opacity="0.18"/>')
        # zone de sécurité texte
        parts.append(f'<rect x="{x + C.SAFE_SIDE}" y="{y + C.SAFE_TOP}" '
                     f'width="{w - 2 * C.SAFE_SIDE}" height="{C.PANEL_H - C.SAFE_TOP - C.SAFE_BOTTOM}" '
                     f'fill="none" stroke="{CYAN}" stroke-width="1" stroke-dasharray="8 6"/>')
        for rid, rlab, (rx, ry, rw, rh) in C.RESERVES[key]:
            X, Y = x + rx, y + ry
            parts.append(f'<rect x="{X}" y="{Y}" width="{rw}" height="{rh}" fill="{MAG}" '
                         f'fill-opacity="0.08" stroke="{MAG}" stroke-width="2"/>')
            parts.append(hatch(X, Y, rw, rh))
            txt = {"ecran": "ÉCRAN", "terminal": "TPE", "trappe": "TRAPPE"}.get(rid, rid.upper())
            parts.append(label_paths(txt, X + rw / 2, Y + rh / 2 - 24, 1, MAG, "center"))
            parts.append(label_paths("(ESTIMÉ)", X + rw / 2, Y + rh / 2 + 12, 1, MAG, "center"))
        parts.append(label_paths(lab.upper(), x, y + C.PANEL_H + 30, 1, "#000000"))
        parts.append(label_paths(f"{int(w)} X {int(C.PANEL_H)} MM", x, y + C.PANEL_H + 62, 1, "#000000"))
        parts.append("</g>")
        x += w + gap
    leg_y = H - 44
    parts.append(label_paths("MAGENTA : RÉSERVE MATÉRIEL. CYAN : ANGLES ARRONDIS / ZONE DE SÉCURITÉ TEXTE",
                             margin, leg_y, 1, "#000000"))
    body = "\n".join(parts)
    svg = svgout.document(W, H, "Cartes en Mains — gabarit de réserves indicatif (NON IMPRIMABLE)",
                          "Document de contrôle. Positions estimées, pas un tracé de découpe.", body)
    with open(path_svg, "w", encoding="utf-8") as f:
        f.write(svg)
    return W, H


def overlay(made, path, scale_px_per_mm=0.5):
    """Aperçu des panneaux avec les réserves superposées (contrôle)."""
    order = ["cote_gauche", "facade", "cote_droit"]
    by = {m[0]: m for m in made}
    s = scale_px_per_mm
    parts = []
    for k in order:
        key, fname, label, width, sp, pp, png = by[k]
        im = Image.open(png).convert("RGBA").resize((int(width * s), int(C.PANEL_H * s)), Image.LANCZOS)
        ov = Image.new("RGBA", im.size, (0, 0, 0, 0))
        d = ImageDraw.Draw(ov)
        for bx in (0, width - C.CORNER_BAND):
            d.rectangle([bx * s, 0, (bx + C.CORNER_BAND) * s, C.PANEL_H * s], fill=(0, 160, 224, 60))
        d.rectangle([0, 0, width * s, C.TOP_BAND * s], fill=(0, 160, 224, 60))
        d.rectangle([C.SAFE_SIDE * s, C.SAFE_TOP * s, (width - C.SAFE_SIDE) * s,
                     (C.PANEL_H - C.SAFE_BOTTOM) * s], outline=(0, 200, 255, 220), width=2)
        for rid, rlab, (rx, ry, rw, rh) in C.RESERVES[key]:
            d.rectangle([rx * s, ry * s, (rx + rw) * s, (ry + rh) * s], fill=(230, 0, 126, 90),
                        outline=(255, 0, 140, 255), width=3)
            d.text((rx * s + 6, ry * s + 6), rlab, fill=(255, 255, 255, 255), font=font(14, True))
        parts.append(Image.alpha_composite(im, ov).convert("RGB"))
    gap = 20
    W = sum(p.size[0] for p in parts) + gap * 2
    out = Image.new("RGB", (W, parts[0].size[1] + 40), (238, 240, 244))
    x = 0
    for p in parts:
        out.paste(p, (x, 40))
        x += p.size[0] + gap
    ImageDraw.Draw(out).text((8, 10), "Contrôle : réserves estimées (magenta), angles et zone de "
                             "sécurité (cyan) — NON IMPRIMABLE", fill=(20, 24, 40), font=font(16, True))
    out.save(path, optimize=True)


# ---------------------------------------------------------------------------
# Simulation 3D
# ---------------------------------------------------------------------------
def _coeffs(dst, src):
    """Coefficients PIL PERSPECTIVE (dst quad -> src quad)."""
    A, B = [], []
    for (x, y), (u, v) in zip(dst, src):
        A.append([x, y, 1, 0, 0, 0, -u * x, -u * y])
        A.append([0, 0, 0, x, y, 1, -v * x, -v * y])
        B += [u, v]
    return np.linalg.solve(np.array(A, float), np.array(B, float)).tolist()


def _face(img, quad, size, shade=1.0):
    w, h = img.size
    co = _coeffs(quad, [(0, 0), (w, 0), (w, h), (0, h)])
    face = img.convert("RGBA").transform(size, Image.PERSPECTIVE, co, Image.BICUBIC)
    if shade != 1.0:
        r, g, b, a = face.split()
        rgb = Image.merge("RGB", (r, g, b)).point(lambda v: int(v * shade))
        face = Image.merge("RGBA", (*rgb.split(), a))
    mask = Image.new("L", size, 0)
    ImageDraw.Draw(mask).polygon(quad, fill=255)
    face.putalpha(Image.composite(face.split()[3], Image.new("L", size, 0), mask))
    return face


def _hardware(front_img, s):
    """Dessine écran / terminal / trappe sur une copie de la façade (simulation seulement)."""
    im = front_img.copy().convert("RGB")
    d = ImageDraw.Draw(im)
    res = {r[0]: r[2] for r in C.RESERVES["facade"]}
    if "ecran" in res:
        x, y, w, h = res["ecran"]
        d.rounded_rectangle([x * s, y * s, (x + w) * s, (y + h) * s], radius=8 * s, fill=(18, 20, 26))
        d.rectangle([(x + 14) * s, (y + 14) * s, (x + w - 14) * s, (y + h - 14) * s], fill=(32, 44, 70))
        d.text(((x + w / 2) * s, (y + h / 2) * s), "écran\n(interface\nnon incluse)", fill=(150, 170, 210),
               font=font(int(26 * s), True), anchor="mm", align="center")
    if "terminal" in res:
        x, y, w, h = res["terminal"]
        cx = x + w / 2
        d.rounded_rectangle([(cx - 55) * s, (y + 20) * s, (cx + 55) * s, (y + 170) * s], radius=10 * s,
                            fill=(40, 42, 48))
        d.rectangle([(cx - 38) * s, (y + 40) * s, (cx + 38) * s, (y + 100) * s], fill=(90, 120, 160))
    if "trappe" in res:
        x, y, w, h = res["trappe"]
        d.rectangle([(x + 10) * s, (y + 20) * s, (x + w - 10) * s, (y + h - 20) * s],
                    outline=(20, 20, 26), width=max(1, int(3 * s)))
    return im


def simulation_3d(made, path):
    by = {m[0]: m for m in made}
    s = 0.6
    load = lambda k: Image.open(by[k][6]).convert("RGB").resize(
        (int(by[k][3] * s), int(C.PANEL_H * s)), Image.LANCZOS)
    front = _hardware(load("facade"), s)
    right = load("cote_droit")
    left = load("cote_gauche")
    W, H = 1700, 1300
    canvas = Image.new("RGB", (W, H), (236, 238, 242))
    d = ImageDraw.Draw(canvas)
    # Arête d'angle la plus proche = la plus haute ; arêtes lointaines plus courtes.
    fq = [(190, 150), (580, 96), (580, 1150), (190, 1092)]       # façade (vue droite)
    rq = [(580, 96), (760, 150), (760, 1086), (580, 1150)]        # côté droit
    lq = [(950, 150), (1130, 96), (1130, 1150), (950, 1086)]      # côté gauche
    fq2 = [(1130, 96), (1520, 150), (1520, 1092), (1130, 1150)]   # façade (vue gauche)
    for (fqq, sq, side, title) in [(fq, rq, right, "Vue 3/4 avant droite"),
                                   (fq2, lq, left, "Vue 3/4 avant gauche")]:
        # ombre au sol
        sh = Image.new("L", (W, H), 0)
        xs = [p[0] for p in fqq + sq]
        ImageDraw.Draw(sh).ellipse([min(xs) - 30, 1150, max(xs) + 40, 1215], fill=120)
        sh = sh.filter(ImageFilter.GaussianBlur(18))
        canvas.paste((150, 152, 160), (0, 0), sh)
        # socle
        for q, col in ((fqq, (225, 226, 230)), (sq, (205, 206, 212))):
            base = [q[3], q[2], (q[2][0], q[2][1] + 34), (q[3][0], q[3][1] + 34)]
            d.polygon(base, fill=col, outline=(180, 182, 188))
        canvas.paste(_face(front, fqq, (W, H)), (0, 0), _face(front, fqq, (W, H)))
        sf = _face(side, sq, (W, H), shade=0.82)
        canvas.paste(sf, (0, 0), sf)
        d.text(((min(xs) + max(xs)) / 2, 1250), title, fill=(30, 34, 50), font=font(24, True), anchor="mm")
    d.text((W / 2, 40), "Simulation 3D indicative — angles arrondis, perspective et matériel simplifiés "
           "(ne sert pas à l'impression)", fill=(30, 34, 50), font=font(22, True), anchor="mm")
    canvas.save(path, optimize=True)


def all_previews(made, art):
    out = os.path.dirname(made[0][4])
    prev = os.path.join(out, "apercus")
    triptych(made, os.path.join(prev, "planche_triptyque.png"))
    triptych_continuous(made, os.path.join(prev, "bande_continue_raccords.png"))
    overlay(made, os.path.join(prev, "controle_reserves_superposees.png"))
    simulation_3d(made, os.path.join(prev, "simulation_3d.png"))
    tsvg = os.path.join(out, "04_gabarit_reserves_indicatif_NON_IMPRIMABLE.svg")
    template_svg(tsvg)
    tpdf = tsvg[:-4] + ".pdf"
    cairosvg.svg2pdf(url=tsvg, write_to=tpdf)
    cairosvg.svg2png(url=tsvg, write_to=os.path.join(prev, "gabarit_reserves_apercu.png"),
                     output_width=1400)
    print("ok aperçus")
