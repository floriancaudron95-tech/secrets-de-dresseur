#!/usr/bin/env python3
"""Vérifications automatiques des livrables (SVG et PDF).

    python3 src/verify.py      # écrit output/RAPPORT_VERIFICATIONS.md

Contrôles :
- SVG : width/height en mm = dimensions nominales, viewBox cohérent ;
  aucune balise image / text / tspan / textPath / font / foreignObject /
  script / style ; aucune référence externe (href, url(), @import) ;
  coordonnées dans les limites du panneau ; couleurs dans la palette.
- PDF : 1 page, MediaBox = mm x 72 / 25,4 (tolérance 0,5 pt) ;
  aucune image (XObject /Image, image en ligne), aucune police ;
  aucune transparence effective ; couleurs en DeviceRGB uniquement ;
  confirmation par pdfimages -list et pdffonts (poppler) si disponibles.
- Composition : textes, cadres et logos hors des réserves provisoires ;
  textes à l'intérieur des marges de sécurité ; prix « DÈS 2 € » ;
  aucun nom de licence dans les textes.
"""
import os
import re
import shutil
import subprocess
import sys
import xml.etree.ElementTree as ET

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)

import config as C  # noqa: E402
from palette import COLORS, LOGO_BLACK, LOGO_GOLD, LOGO_GOLD_LIGHT, LOGO_WHITE, LOGO_CREAM  # noqa: E402

ROOT = os.path.dirname(HERE)
OUT = os.path.join(ROOT, "output")
NS = "{http://www.w3.org/2000/svg}"
FORBIDDEN = ["image", "text", "tspan", "textPath", "font", "font-face", "glyph", "foreignObject",
             "script", "style", "use", "pattern", "filter", "mask", "clipPath"]
ALLOWED_COLORS = {v.lower() for v in COLORS.values()} | {
    c.lower() for c in (LOGO_BLACK, LOGO_GOLD, LOGO_GOLD_LIGHT, LOGO_WHITE, LOGO_CREAM)} | {"none"}
PT = 72.0 / 25.4


def num(s):
    return float(re.sub(r"[a-z%]+$", "", s))


def path_bbox(d):
    """Boîte englobante approximative d'un chemin (absolu M/L/Q/C + h/v relatifs)."""
    xs, ys = [], []
    toks = re.findall(r"[MLQCZhvz]|-?\d+(?:\.\d+)?", d)
    i = 0
    cx = cy = 0.0
    cmd = None
    while i < len(toks):
        t = toks[i]
        if t in "MLQCZhvz":
            cmd = t
            i += 1
            if t in "Zz":
                continue
            continue
        if cmd in ("M", "L", "Q", "C"):
            cx, cy = float(toks[i]), float(toks[i + 1])
            i += 2
        elif cmd == "h":
            cx += float(t)
            i += 1
        elif cmd == "v":
            cy += float(t)
            i += 1
        else:
            i += 1
            continue
        xs.append(cx)
        ys.append(cy)
    return (min(xs), min(ys), max(xs), max(ys)) if xs else None


def check_svg(path, w_mm, h_mm, palette_strict=True):
    res = []
    raw = open(path, encoding="utf-8").read()
    root = ET.fromstring(raw.encode("utf-8"))
    W, H = root.get("width"), root.get("height")
    vb = root.get("viewBox")
    ok_units = W.endswith("mm") and H.endswith("mm")
    ok_dims = abs(num(W) - w_mm) < 1e-6 and abs(num(H) - h_mm) < 1e-6
    vbv = [float(v) for v in vb.split()]
    ok_vb = vbv == [0.0, 0.0, w_mm, h_mm]
    res.append(("width/height en mm", ok_units, f"{W} x {H}"))
    res.append(("dimensions nominales", ok_dims, f"attendu {w_mm:g} x {h_mm:g} mm"))
    res.append(("viewBox cohérent", ok_vb, vb))
    found = {}
    for el in root.iter():
        tag = el.tag.replace(NS, "")
        if tag in FORBIDDEN:
            found[tag] = found.get(tag, 0) + 1
    res.append(("aucune balise image/texte/police/script/filtre", not found,
                ", ".join(f"{k}:{v}" for k, v in found.items()) or "aucune"))
    ext = re.findall(r'(?:href\s*=|url\s*\(|@import)', raw)
    res.append(("aucune ressource externe (href, url(), @import)", not ext, f"{len(ext)} occurrence(s)"))
    n_paths = 0
    bad_bounds = 0
    colors = set()
    for el in root.iter(NS + "path"):
        n_paths += 1
        for attr in ("fill", "stroke"):
            v = el.get(attr)
            if v:
                colors.add(v.lower())
        bb = path_bbox(el.get("d", ""))
        if bb and (bb[0] < -1e-6 or bb[1] < -1e-6 or bb[2] > w_mm + 1e-6 or bb[3] > h_mm + 1e-6):
            bad_bounds += 1
    for el in root.iter(NS + "rect"):
        n_paths += 1
        for attr in ("fill", "stroke"):
            v = el.get(attr)
            if v:
                colors.add(v.lower())
    res.append(("tracés dans les limites du panneau", bad_bounds == 0, f"{bad_bounds} hors limites / {n_paths}"))
    if palette_strict:
        off = sorted(c for c in colors if c not in ALLOWED_COLORS)
        res.append(("couleurs limitées à la palette documentée", not off,
                    f"{len(colors)} couleurs" + (f", hors palette : {off}" if off else "")))
    return res, n_paths, len(colors)


def pdf_resources_scan(pdf_path):
    from pypdf import PdfReader
    r = PdfReader(pdf_path)
    images = fonts = 0
    seen = set()

    def walk(res):
        nonlocal images, fonts
        if res is None:
            return
        res = res.get_object()
        if "/Font" in res:
            fonts += len(res["/Font"].get_object())
        xo = res.get("/XObject")
        if xo:
            for k, v in xo.get_object().items():
                o = v.get_object()
                if id(o) in seen:
                    continue
                seen.add(id(o))
                st = o.get("/Subtype")
                if st == "/Image":
                    images += 1
                elif st == "/Form":
                    walk(o.get("/Resources"))
        pat = res.get("/Pattern")
        if pat:
            for k, v in pat.get_object().items():
                walk(v.get_object().get("/Resources"))
    inline = 0
    alpha = []
    other_cs = 0
    rgb = 0
    for p in r.pages:
        walk(p.get("/Resources"))
        cs = p.get_contents()  # un flux vide est « faux » : tester None explicitement
        data = cs.get_data() if cs is not None else b""
        inline += len(re.findall(rb"(?:^|\s)BI\s", data))
        rgb += len(re.findall(rb"(?:^|\s)(?:rg|RG)(?=\s)", data))
        other_cs += len(re.findall(rb"(?:^|\s)(?:k|K|g|G|cs|CS|sc|SC|scn|SCN)(?=\s)", data))
        gs = p["/Resources"].get_object().get("/ExtGState")
        for k, v in (gs.get_object().items() if gs else []):
            v = v.get_object()
            alpha.append((float(v.get("/CA", 1)), float(v.get("/ca", 1)),
                          str(v.get("/SMask", "/None")), str(v.get("/BM", "/Normal"))))
    mb = r.pages[0].mediabox
    return len(r.pages), float(mb.width), float(mb.height), images, fonts, inline, alpha, rgb, other_cs


def check_pdf(path, w_mm, h_mm):
    res = []
    n, wpt, hpt, images, fonts, inline, alpha, rgb, other_cs = pdf_resources_scan(path)
    ew, eh = w_mm * PT, h_mm * PT
    res.append(("1 page", n == 1, str(n)))
    res.append(("format 1:1 (MediaBox = mm x 72 / 25,4 ± 0,5 pt)",
                abs(wpt - ew) <= 0.5 and abs(hpt - eh) <= 0.5,
                f"{wpt:.2f} x {hpt:.2f} pt (attendu {ew:.2f} x {eh:.2f}) = "
                f"{wpt / PT:.2f} x {hpt / PT:.2f} mm"))
    res.append(("aucune image matricielle (XObject /Image)", images == 0, str(images)))
    res.append(("aucune image en ligne (BI … EI)", inline == 0, str(inline)))
    res.append(("aucune police (textes vectorisés)", fonts == 0, str(fonts)))
    opaque = all(a == (1.0, 1.0, "/None", "/Normal") for a in alpha)
    res.append(("aucune transparence effective (opacité 1, sans masque ni mode de fusion)", opaque,
                f"{len(alpha)} état(s) graphique(s), opacité 1" if opaque else str(alpha)))
    res.append(("couleurs en DeviceRGB uniquement (opérateurs rg/RG)", rgb > 0 and other_cs == 0,
                f"{rgb} rg/RG, {other_cs} autre(s)"))
    if shutil.which("pdfimages"):
        out = subprocess.run(["pdfimages", "-list", path], capture_output=True, text=True).stdout
        rows = [l for l in out.splitlines()[2:] if l.strip()]
        res.append(("pdfimages -list : aucune image", not rows, f"{len(rows)} ligne(s)"))
    if shutil.which("pdffonts"):
        out = subprocess.run(["pdffonts", path], capture_output=True, text=True).stdout
        rows = [l for l in out.splitlines()[2:] if l.strip()]
        res.append(("pdffonts : aucune police", not rows, f"{len(rows)} ligne(s)"))
    return res


LICENCES = ["POKE", "POKÉ", "PIKA", "NINTENDO", "GAME FREAK", "CREATURES", "MAGIC", "YU-GI",
            "YUGI", "LORCANA", "ONE PIECE", "DRAGON BALL", "DIGIMON"]


def check_composition():
    """Contrôles de mise en page sur les calques d'interface (grille de 2,5 mm)."""
    import numpy as np
    import ui
    from raster import T
    res = []
    for key, fname, label, w in C.PANELS:
        frames, texts, logos = ui.panel_ui(key, w)
        hits = []
        for rid, lab, (rx, ry, rw, rh) in C.RESERVES[key]:
            ys = slice(int(ry // C.CELL), int(np.ceil((ry + rh) / C.CELL)))
            xs = slice(int(rx // C.CELL), int(np.ceil((rx + rw) / C.CELL)))
            for nm, L in (("cadres", frames), ("textes", texts)):
                n = int((L.a[ys, xs] != T).sum())
                if n:
                    hits.append(f"{nm} dans {rid} ({n} cellules)")
            for kind, (x0, y0, x1, y1) in logos:
                if x0 < rx + rw and x1 > rx and y0 < ry + rh and y1 > ry:
                    hits.append(f"logo dans {rid}")
        if C.RESERVES[key]:
            res.append((f"{label} : textes, cadres et logo hors des réserves provisoires", not hits,
                        "; ".join(hits) or f"{len(C.RESERVES[key])} réserve(s) libres"))
        yy, xx = np.nonzero(texts.a != T)
        mx0, mx1 = xx.min() * C.CELL, w - (xx.max() + 1) * C.CELL
        my0, my1 = yy.min() * C.CELL, C.PANEL_H - (yy.max() + 1) * C.CELL
        ok = mx0 >= C.SAFE_SIDE and mx1 >= C.SAFE_SIDE and my0 >= C.SAFE_TOP and my1 >= C.SAFE_BOTTOM
        res.append((f"{label} : textes dans les marges de sécurité "
                    f"({C.SAFE_SIDE:g} mm côtés, {C.SAFE_TOP:g} haut, {C.SAFE_BOTTOM:g} bas)", ok,
                    f"marges mesurées : g {mx0:g}, d {mx1:g}, h {my0:g}, b {my1:g} mm"))
    prix = (C.TXT_PRIX_DES + " " + C.TXT_PRIX).replace("\u202f", " ")
    res.append(("prix affiché « DÈS 2 € » (jamais 1 €)",
                C.TXT_PRIX_DES == "DÈS" and C.TXT_PRIX.startswith("2") and "1" not in C.TXT_PRIX, prix))
    txt = " ".join([C.TXT_DISTRIB, C.TXT_CARTES_A, C.TXT_COLLECT, C.TXT_PRIX_DES, C.TXT_PRIX]
                   + C.TXT_VERBES).upper()
    found = [t for t in LICENCES if t in txt]
    res.append(("aucun nom de licence dans les textes", not found, ", ".join(found) or "aucun"))
    return res


def main():
    lines = ["# Rapport de vérifications automatiques", "",
             "Généré par `src/verify.py` après `src/build.py`. Chaque ligne indique le contrôle, "
             "le résultat et la valeur mesurée.", ""]
    all_ok = True
    files = [(f"{fname}", w) for (k, fname, lab, w) in C.PANELS]
    for fname, w in files:
        svg = os.path.join(OUT, fname + ".svg")
        pdf = os.path.join(OUT, fname + ".pdf")
        lines.append(f"## {fname}")
        lines.append("")
        lines.append(f"- Taille SVG : {os.path.getsize(svg) / 1024:.0f} Kio ; PDF : "
                     f"{os.path.getsize(pdf) / 1024:.0f} Kio")
        sres, npaths, ncol = check_svg(svg, w, C.PANEL_H)
        lines.append(f"- {npaths} tracés vectoriels, {ncol} couleurs")
        lines.append("")
        lines.append("| Contrôle | Résultat | Mesure |")
        lines.append("|---|---|---|")
        for name, ok, val in sres + check_pdf(pdf, w, C.PANEL_H):
            all_ok &= ok
            lines.append(f"| {name} | {'OK' if ok else 'ÉCHEC'} | {val} |")
        lines.append("")
    lines.append("## Composition (les trois panneaux)")
    lines.append("")
    lines.append("| Contrôle | Résultat | Mesure |")
    lines.append("|---|---|---|")
    for name, ok, val in check_composition():
        all_ok &= ok
        lines.append(f"| {name} | {'OK' if ok else 'ÉCHEC'} | {val} |")
    lines.append("")
    tpl = os.path.join(OUT, "04_gabarit_reserves_indicatif_NON_IMPRIMABLE.svg")
    if os.path.exists(tpl):
        root = ET.parse(tpl).getroot()
        tw, th = num(root.get("width")), num(root.get("height"))
        lines.append("## 04_gabarit_reserves_indicatif_NON_IMPRIMABLE (document de contrôle)")
        lines.append("")
        lines.append("| Contrôle | Résultat | Mesure |")
        lines.append("|---|---|---|")
        sres, _, _ = check_svg(tpl, tw, th, palette_strict=False)
        for name, ok, val in sres + check_pdf(tpl[:-4] + ".pdf", tw, th):
            if name.startswith("aucune transparence"):
                # document de contrôle : hachures semi-transparentes voulues, non bloquant
                lines.append(f"| {name} | info (non imprimable) | {val} |")
                continue
            all_ok &= ok
            lines.append(f"| {name} | {'OK' if ok else 'ÉCHEC'} | {val} |")
        lines.append("")
    lines.append(f"**Bilan : {'tous les contrôles automatiques sont passés' if all_ok else 'AU MOINS UN CONTRÔLE ÉCHOUE'}.**")
    lines.append("")
    lines.append("## Ce que ces contrôles ne couvrent pas")
    lines.append("")
    lines += [
        "- Conformité au gabarit mécanique réel (non fourni) : positions de l'écran, du terminal, "
        "de la trappe, des serrures, des angles et des plis. Le contrôle « hors des réserves » "
        "porte sur des réserves estimées, pas sur des cotes du fabricant.",
        "- Absence de propriété intellectuelle de tiers dans le dessin : relue visuellement, "
        "elle ne peut pas être prouvée par un script (le contrôle automatique ne porte que sur "
        "les textes).",
        "- Fidélité du logo : redessiné d'après les maquettes, le fichier maître du client "
        "n'ayant pas été fourni.",
        "- Fonds perdus, traits de coupe et marges de pose : non définis, à fixer avec le fabricant.",
        "- Rendu colorimétrique : fichiers en RVB (sRVB), sans profil de sortie ; la conversion "
        "vers l'espace du traceur (CMJN ou autre) reste à faire avec le profil du fabricant et à "
        "valider sur une épreuve.",
        "- Conformité PDF/X : non vérifiée ; les PDF ne sont pas présentés comme PDF/X.",
        "- Les aperçus PNG et la simulation 3D sont des contrôles visuels ; ils ne font pas partie "
        "des fichiers d'impression.",
        "- Variantes avec fond perdu (`--fond-perdu`), si elles ont été générées : non vérifiées "
        "par ce script.",
    ]
    path = os.path.join(OUT, "RAPPORT_VERIFICATIONS.md")
    with open(path, "w", encoding="utf-8") as f:
        f.write("\n".join(lines) + "\n")
    print("\n".join(lines))
    return all_ok


if __name__ == "__main__":
    sys.exit(0 if main() else 1)
