"""Interface « RPG rétro » : cadres de menus, cartouche du logo, macaron prix
et textes en police pixel. Grille : cellules de 2,5 mm (C.CELL).

Deux calques par panneau : `frames` (cadres, macaron) et `texts` (textes),
séparés pour rester éditables. Le logo vectoriel est placé par build.py dans
la zone intérieure renvoyée par `panel_ui`.
"""
import math
import numpy as np

import config as C
import pixelfont as F
from palette import c
from raster import Layer, T, BAYER4, poly_mask, dilate


def cells(v):
    return int(round(v / C.CELL))


def chamfer_mask(w, h, k):
    """Rectangle w x h dont les coins sont coupés en escalier de k cellules."""
    ys, xs = np.mgrid[0:h, 0:w]
    m = np.ones((h, w), bool)
    for (cx, cy, sx, sy) in [(0, 0, 1, 1), (w - 1, 0, -1, 1), (0, h - 1, 1, -1), (w - 1, h - 1, -1, -1)]:
        dx = (xs - cx) * sx
        dy = (ys - cy) * sy
        m &= ~((dx + dy) < k)
    return m


def erode(m):
    out = m.copy()
    out[1:, :] &= m[:-1, :]
    out[:-1, :] &= m[1:, :]
    out[:, 1:] &= m[:, :-1]
    out[:, :-1] &= m[:, 1:]
    out[0, :] = out[-1, :] = False
    out[:, 0] = out[:, -1] = False
    return out


def window(L, x0, y0, x1, y1, kind="navy"):
    """Fenêtre de menu à bordure or biseautée (coordonnées en cellules).

    Retourne le rectangle intérieur (x0, y0, x1, y1) en cellules.
    """
    w, h = x1 - x0, y1 - y0
    m0 = chamfer_mask(w, h, 4)
    rings = [m0]
    for _ in range(5):
        rings.append(erode(rings[-1]))
    ys, xs = np.mgrid[0:h, 0:w]
    tl = np.minimum(ys, xs) < np.minimum(h - 1 - ys, w - 1 - xs)
    ring = lambda i: rings[i] & ~rings[i + 1]
    out = np.full((h, w), T, dtype=np.int16)
    out[ring(0)] = c("ink")
    out[ring(1) & tl] = c("gold0")
    out[ring(1) & ~tl] = c("gold2")
    out[ring(2) & tl] = c("gold1")
    out[ring(2) & ~tl] = c("gold3")
    out[ring(3) & tl] = c("gold2")
    out[ring(3) & ~tl] = c("gold4")
    out[ring(4)] = c("ink")
    inner = rings[5]
    if kind == "navy":
        # dégradé vertical en bandes tramées
        stops = ["navy2", "navy1", "navy0"]
        for y in range(h):
            f = y / max(1, h - 1) * (len(stops) - 1)
            i = min(int(f), len(stops) - 2)
            t = (f - i - 0.55) / 0.45
            for x in range(w):
                if inner[y, x]:
                    out[y, x] = c(stops[i + 1]) if t > BAYER4[y % 4, x % 4] else c(stops[i])
        # filet clair sous la bordure haute
        top_line = inner & ~np.roll(inner, 1, axis=0)
        out[top_line] = c("navy3")
    elif kind == "cream":
        out[inner] = c("cream")
        sh = inner & (~np.roll(inner, 1, axis=0) | ~np.roll(inner, 1, axis=1))
        out[sh] = c("cream2")
    # ornements d'angle : petits losanges or sur la bordure
    for (cx, cy) in [(5, 5), (w - 6, 5), (5, h - 6), (w - 6, h - 6)]:
        for (dx, dy, col) in [(0, 0, "white"), (-1, 0, "gold1"), (1, 0, "gold1"), (0, -1, "gold1"),
                              (0, 1, "gold1")]:
            pass
    L.blit(out, x0, y0)
    return (x0 + 6, y0 + 6, x1 - 6, y1 - 6)


def starburst(L, cx, cy, r, n=14):
    """Macaron or étoilé, contour encre, ombrage en haut à gauche."""
    pts = []
    for i in range(n * 2):
        a = -math.pi / 2 + i * math.pi / n
        rr = r if i % 2 == 0 else r * 0.84
        pts.append((cx + rr * math.cos(a), cy + rr * math.sin(a)))
    R = int(r) + 4
    box = (int(cx) - R, int(cy) - R)
    local = [(px - box[0], py - box[1]) for px, py in pts]
    m = poly_mask(local, 2 * R, 2 * R)
    outline = dilate(m, 1) & ~m
    outer2 = dilate(m, 2) & ~dilate(m, 1)
    ys, xs = np.mgrid[0:2 * R, 0:2 * R]
    lc = cx - box[0]
    lcy = cy - box[1]
    d = np.hypot(xs + 0.5 - lc, ys + 0.5 - lcy)
    l = (-(xs + 0.5 - lc) - (ys + 0.5 - lcy)) / (r * 1.41)
    out = np.full((2 * R, 2 * R), T, dtype=np.int16)
    out[outer2] = c("gold0")
    out[outline] = c("ink")
    out[m] = c("gold2")
    out[m & (l > 0.22)] = c("gold1")
    out[m & (l > 0.62)] = c("gold0")
    out[m & (l < -0.45)] = c("gold3")
    # anneau intérieur
    ring = m & (np.abs(d - r * 0.74) < 0.8)
    out[ring & (l >= -0.2)] = c("gold3")
    out[ring & (l < -0.2)] = c("gold4")
    L.blit(out, box[0], box[1])


GOLD_TXT = ["gold0", "gold0", "gold1", "gold1", "gold2", "gold2", "gold3", "gold3"]
WHITE_TXT = ["white", "white", "white", "white", "cloud1", "cloud1", "cloud2", "cloud2"]
INK_TXT = ["ink"] * 8


def text(L, s, x, y, scale, style="gold", align="center", condensed=False):
    if style == "gold":
        return F.render_text(L, s, x, y, scale, GOLD_TXT, outline="ink", shadow="ink",
                             align=align, condensed=condensed)
    if style == "white":
        return F.render_text(L, s, x, y, scale, WHITE_TXT, outline="ink", shadow="ink",
                             align=align, condensed=condensed)
    if style == "ink":
        return F.render_text(L, s, x, y, scale, INK_TXT, align=align, condensed=condensed)
    raise ValueError(style)


def cursor(L, x, y, scale):
    """Curseur de menu (triangle) en cellules, pointe à droite."""
    rows = ["#...", "##..", "###.", "####", "###.", "##..", "#..."]
    m = np.array([[ch == "#" for ch in r] for r in rows])
    big = np.zeros((m.shape[0] + 2, m.shape[1] + 2), bool)
    big[1:-1, 1:-1] = m
    ring = dilate(big, 1) & ~big
    k = lambda a: np.repeat(np.repeat(a, scale, 0), scale, 1)
    L.mask_fill(k(ring), "ink", x - scale, y - scale)
    L.mask_fill(k(big), "white", x - scale, y - scale)


def price(T_, cx, cy, r, big_scale, small_scale):
    """Macaron « DÈS 2 € » centré en (cx, cy) cellules."""
    frames, texts = T_
    starburst(frames, cx, cy, r)
    h_acc = F.ACC * small_scale
    h_des = F.CAP * small_scale
    h_prix = F.CAP * big_scale
    gap = max(3, small_scale * 2)
    total = h_acc + h_des + gap + h_prix
    y_des = int(round(cy - total / 2 + h_acc))
    y_prix = y_des + h_des + gap
    text(texts, C.TXT_PRIX_DES, int(cx), y_des, small_scale, "ink")
    text(texts, C.TXT_PRIX, int(cx), y_prix, big_scale, "ink")


def panel_ui(key, width_mm):
    """Construit les calques d'interface d'un panneau.

    Retourne (frames, texts, logos) ; logos = liste de (type, rect_mm)."""
    w = cells(width_mm)
    h = cells(C.PANEL_H)
    frames = Layer(w, h)
    texts = Layer(w, h)
    logos = []
    lay = C.LAYOUT[key]

    def rect_cells(r):
        return tuple(cells(v) for v in r)

    if key == "facade":
        # macaron prix (à droite du terminal)
        p = lay["prix"]
        price((frames, texts), cells(p["cx"]), cells(p["cy"]), cells(p["r"]), 3, 2)
        # cartouche crème du logo
        x0, y0, x1, y1 = rect_cells(lay["logo"])
        ix0, iy0, ix1, iy1 = window(frames, x0, y0, x1, y1, "cream")
        logos.append(("v", tuple(v * C.CELL for v in (ix0, iy0, ix1, iy1))))
        # fenêtre texte
        x0, y0, x1, y1 = rect_cells(lay["texte"])
        ix0, iy0, ix1, iy1 = window(frames, x0, y0, x1, y1, "navy")
        cx = (x0 + x1) // 2
        # 3 lignes : DISTRIBUTEUR DE (x1), CARTES À (x2), COLLECTIONNER (x2)
        hh = 8 + 6 + 6 + 16 + 8 + 16
        ty = (iy0 + iy1) // 2 - hh // 2 + 1
        text(texts, C.TXT_DISTRIB, cx, ty, 1, "white")
        text(texts, C.TXT_CARTES_A, cx, ty + 8 + 12, 2, "gold")
        text(texts, C.TXT_COLLECT, cx, ty + 8 + 12 + 16 + 8, 2, "gold")
    else:
        x0, y0, x1, y1 = rect_cells(lay["logo"])
        ix0, iy0, ix1, iy1 = window(frames, x0, y0, x1, y1, "cream")
        logos.append(("v", tuple(v * C.CELL for v in (ix0, iy0, ix1, iy1))))
        if key == "cote_droit":
            x0, y0, x1, y1 = rect_cells(lay["texte"])
            ix0, iy0, ix1, iy1 = window(frames, x0, y0, x1, y1, "navy")
            cx = (x0 + x1) // 2
            hh = 6 + 16 + 9 + 16
            ty = (iy0 + iy1) // 2 - hh // 2 + 6
            text(texts, C.TXT_CARTES_A, cx, ty, 2, "gold")
            text(texts, C.TXT_COLLECT, cx, ty + 16 + 9, 2, "gold", condensed=True)
        else:
            x0, y0, x1, y1 = rect_cells(lay["menu"])
            ix0, iy0, ix1, iy1 = window(frames, x0, y0, x1, y1, "navy")
            n = len(C.TXT_VERBES)
            block = 6 + 16                      # accents + capitale (échelle 2)
            gap = (iy1 - iy0 - n * block) // (n + 1)
            wmax = max(F.text_width(t, condensed=True) for t in C.TXT_VERBES) * 2
            curw = 4 * 2 + 5
            bx = (x0 + x1) // 2 - (wmax + curw) // 2 + curw
            ty = iy0 + gap + 6
            for i, t in enumerate(C.TXT_VERBES):
                text(texts, t, bx, ty, 2, "gold", align="left", condensed=True)
                if i == 0:
                    cursor(texts, bx - curw, ty + 1, 2)
                ty += block + gap
        p = lay["prix"]
        price((frames, texts), cells(p["cx"]), cells(p["cy"]), cells(p["r"]), 4, 2)
    return frames, texts, logos
