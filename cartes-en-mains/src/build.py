#!/usr/bin/env python3
"""Générateur reproductible de l'habillage « Cartes en Mains ».

    python3 src/build.py                  # SVG + PDF + aperçus + gabarit + rapport + README + ZIP
    python3 src/build.py --fast           # SVG + PDF seulement (aperçus basse définition)
    python3 src/build.py --fond-perdu 10  # en plus : variantes avec 10 mm de fond perdu

Sorties dans output/. Aucune image matricielle n'entre dans les SVG/PDF :
les pixels sont des rectangles vectoriels, les textes des chemins.
"""
import os
import subprocess
import sys

import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)

import cairosvg  # noqa: E402

import config as C  # noqa: E402
import scene  # noqa: E402
import ui  # noqa: E402
import logo  # noqa: E402
import svgout  # noqa: E402
from palette import LOGO_CREAM  # noqa: E402

ROOT = os.path.dirname(HERE)
OUT = os.path.join(ROOT, "output")
PREV = os.path.join(OUT, "apercus")


def panel_offsets():
    """Abscisse (mm) de chaque panneau dans la bande continue gauche|façade|droite."""
    x = 0.0
    out = {}
    for key, fname, label, w in C.PANELS:
        out[key] = x
        x += w
    return out


def place_logo(kind, rect, pad=8.0):
    x0, y0, x1, y1 = rect
    ratio = logo.lockup_size(kind, 100.0) / 100.0
    wa = (x1 - x0) - 2 * pad
    ha = (y1 - y0) - 2 * pad
    w = min(wa, ha / ratio)
    h = w * ratio
    lx = x0 + ((x1 - x0) - w) / 2
    ly = y0 + ((y1 - y0) - h) / 2
    svg, _ = logo.lockup_svg(kind, lx, ly, w, sep=LOGO_CREAM)
    return svg


def art_window(a, a0, a1, nb):
    """Colonnes a0..a1 de la bande, élargies de nb pixels de chaque côté et en
    haut/bas. Hors de la bande (bords extérieurs, haut, bas), le décor est
    prolongé en miroir du dernier pixel ; aux raccords d'angle, c'est le vrai
    décor du panneau voisin."""
    if nb == 0:
        return a[:, a0:a1]
    padded = np.pad(a, nb, mode="symmetric")
    return padded[:, a0:a1 + 2 * nb]


def build_panel_svg(key, label, width, art, xoff, bleed=0.0):
    sky, land, deco = art
    a0 = int(round(xoff / C.ART))
    a1 = a0 + int(round(width / C.ART))
    H = C.PANEL_H
    nb = int(round(bleed / C.ART))
    b = nb * C.ART
    body = []
    for gid, lab, L in [("calque-1-ciel", "1 Ciel", sky),
                        ("calque-2-paysage", "2 Paysage", land),
                        ("calque-3-decor", "3 Décor", deco)]:
        paths = svgout.layer_paths(art_window(L.a, a0, a1, nb), C.ART, ox=-b, oy=-b,
                                   clip_w=width + b, clip_h=H + b, clip_x0=-b, clip_y0=-b)
        body.append(svgout.group(gid, lab, paths))
    frames, texts, logos = ui.panel_ui(key, width)
    body.append(svgout.group("calque-4-cadres", "4 Cadres et macarons",
                             svgout.layer_paths(frames.a, C.CELL, clip_w=width, clip_h=H)))
    body.append(svgout.group("calque-5-textes", "5 Textes (vectorisés)",
                             svgout.layer_paths(texts.a, C.CELL, clip_w=width, clip_h=H)))
    lg = ['<g id="calque-6-logo" inkscape:groupmode="layer" inkscape:label="6 Logo">']
    for kind, rect in logos:
        lg.append(place_logo(kind, rect))
    lg.append("</g>")
    body.append("\n".join(lg))
    title = f"Cartes en Mains — {label} {svgout.fmt(width)} x {svgout.fmt(H)} mm (habillage nominal 1:1)"
    desc = ("Habillage nominal à l'échelle 1:1, à adapter au gabarit mécanique du fabricant. "
            "Pas un bon à tirer. RVB (sRVB). Pixel art en aplats vectoriels, textes vectorisés.")
    if b:
        title += f", fond perdu {svgout.fmt(b)} mm"
        desc += (f" Variante avec {svgout.fmt(b)} mm de fond perdu sur chaque bord : "
                 f"format fini de 0,0 à {svgout.fmt(width)},{svgout.fmt(H)} dans le repère du document.")
    return svgout.document(width + 2 * b, H + 2 * b, title, desc, "\n".join(body), origin=-b)


def export_pdf(svg_path, pdf_path):
    cairosvg.svg2pdf(url=svg_path, write_to=pdf_path)


def export_png(pdf_path, png_base, dpi):
    subprocess.run(["pdftoppm", "-r", str(dpi), "-png", "-singlefile", pdf_path, png_base],
                   check=True)
    return png_base + ".png"


def build_bleed_variants(art, bleed):
    """Variantes avec fond perdu (option), dans output/variantes_fond_perdu/."""
    if bleed % C.ART:
        raise SystemExit(f"Fond perdu de {bleed} mm : il doit être un multiple de {C.ART:g} mm.")
    d = os.path.join(OUT, "variantes_fond_perdu")
    os.makedirs(d, exist_ok=True)
    offs = panel_offsets()
    for key, fname, label, width in C.PANELS:
        b = svgout.fmt(bleed)
        name = f"{fname}_fond_perdu_{b}mm"
        sp = os.path.join(d, name + ".svg")
        with open(sp, "w", encoding="utf-8") as f:
            f.write(build_panel_svg(key, label, width, art, offs[key], bleed=bleed))
        export_pdf(sp, os.path.join(d, name + ".pdf"))
        print("ok", name)


def main(fast=False):
    os.makedirs(OUT, exist_ok=True)
    os.makedirs(PREV, exist_ok=True)
    art = scene.build()
    offs = panel_offsets()
    made = []
    for key, fname, label, width in C.PANELS:
        svg = build_panel_svg(key, label, width, art, offs[key])
        sp = os.path.join(OUT, fname + ".svg")
        with open(sp, "w", encoding="utf-8") as f:
            f.write(svg)
        pp = os.path.join(OUT, fname + ".pdf")
        export_pdf(sp, pp)
        png = export_png(pp, os.path.join(PREV, fname + "_apercu"), 40 if not fast else 25)
        made.append((key, fname, label, width, sp, pp, png))
        print("ok", fname)
    if not fast:
        import previews
        import verify
        import package
        previews.all_previews(made, art)
        all_ok = verify.main()
        package.write_readme(all_ok)
        package.make_zip()
        if not all_ok:
            print("ATTENTION : au moins un contrôle échoue (output/RAPPORT_VERIFICATIONS.md).")
    return made


if __name__ == "__main__":
    args = sys.argv[1:]
    bleed = C.BLEED
    if "--fond-perdu" in args:
        bleed = float(args[args.index("--fond-perdu") + 1])
    made = main(fast="--fast" in args)
    if bleed:
        build_bleed_variants(scene.build(), bleed)
