"""Conversion des grilles de pixels en SVG vectoriel exact.

Chaque calque est découpé en rectangles maximaux (fusion des pixels voisins
de même couleur, horizontalement puis verticalement) et écrit sous forme d'un
`<path>` par couleur : chemins regroupés par couleur, coordonnées en mm.
"""
from collections import defaultdict

import config as C
from palette import hex_of


def fmt(v):
    s = f"{v:.3f}".rstrip("0").rstrip(".")
    return "0" if s in ("-0", "") else s


def grid_rects(a):
    """Rectangles (x0, y0, x1, y1, couleur) couvrant les pixels non transparents."""
    h, w = a.shape
    out = []
    active = {}
    for y in range(h):
        row = a[y]
        runs = []
        x = 0
        while x < w:
            v = int(row[x])
            if v < 0:
                x += 1
                continue
            x1 = x + 1
            while x1 < w and int(row[x1]) == v:
                x1 += 1
            runs.append((x, x1, v))
            x = x1
        nxt = {}
        for r in runs:
            nxt[r] = active.get(r, y)
        for r, y0 in active.items():
            if r not in nxt:
                out.append((r[0], y0, r[1], y, r[2]))
        active = nxt
    for r, y0 in active.items():
        out.append((r[0], y0, r[1], h, r[2]))
    return out


def layer_paths(a, size, ox=0.0, oy=0.0, clip_w=None, clip_h=None, eps=C.EPS, clip_x0=0.0, clip_y0=0.0):
    """Retourne la liste (couleur_hex, d) d'un calque, un chemin par couleur."""
    by_col = defaultdict(list)
    for (x0, y0, x1, y1, col) in grid_rects(a):
        X0 = ox + x0 * size
        Y0 = oy + y0 * size
        X1 = ox + x1 * size + eps
        Y1 = oy + y1 * size + eps
        if clip_w is not None:
            X1 = min(X1, clip_w)
            X0 = max(X0, clip_x0)
        if clip_h is not None:
            Y1 = min(Y1, clip_h)
            Y0 = max(Y0, clip_y0)
        if X1 <= X0 or Y1 <= Y0:
            continue
        by_col[col].append(f"M{fmt(X0)} {fmt(Y0)}h{fmt(X1 - X0)}v{fmt(Y1 - Y0)}h{fmt(X0 - X1)}z")
    out = []
    # ordre stable : couleurs les plus étendues d'abord
    for col in sorted(by_col, key=lambda k: -len(by_col[k])):
        out.append((hex_of(col), "".join(by_col[col])))
    return out


def group(gid, label, paths, extra=""):
    lines = [f'<g id="{gid}" inkscape:groupmode="layer" inkscape:label="{label}"{extra}>']
    for col, d in paths:
        lines.append(f'<path fill="{col}" d="{d}"/>')
    lines.append("</g>")
    return "\n".join(lines)


def document(width_mm, height_mm, title, desc, body, origin=0.0):
    """Document SVG en mm ; origin < 0 décale le viewBox (fond perdu)."""
    o = fmt(origin)
    return (
        '<?xml version="1.0" encoding="UTF-8"?>\n'
        f'<svg xmlns="http://www.w3.org/2000/svg" '
        f'xmlns:inkscape="http://www.inkscape.org/namespaces/inkscape" version="1.1" '
        f'width="{fmt(width_mm)}mm" height="{fmt(height_mm)}mm" '
        f'viewBox="{o} {o} {fmt(width_mm)} {fmt(height_mm)}">\n'
        f"<title>{title}</title>\n<desc>{desc}</desc>\n"
        f"{body}\n</svg>\n"
    )
