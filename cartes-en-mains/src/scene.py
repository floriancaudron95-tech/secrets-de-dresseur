"""Illustration pixel art continue sur les trois panneaux.

La bande fait 1630 x 1850 mm (côté gauche | façade | côté droit) soit
326 x 370 pixels de 5 mm. Elle est ensuite découpée par panneau : le
paysage se prolonge d'un panneau à l'autre à travers les angles.

Trois calques : ciel (dégradé tramé, étoiles, nuages), paysage (montagnes,
falaise, cascade, forêt, rivière, prairie) et décor (sprites de premier plan).
"""
import math
import random
import numpy as np

import config as C
from palette import c
from raster import shift, Layer, T, BAYER4, poly_mask
import sprites as S

W = int(round((490 + 650 + 490) / C.ART))   # 326
H = int(round(C.PANEL_H / C.ART))           # 370
XF = int(490 / C.ART)                       # 98 : début de la façade
XR = int((490 + 650) / C.ART)               # 228 : début du côté droit


def mm(v):
    return int(round(v / C.ART))


# ---------------------------------------------------------------------------
# Ciel
# ---------------------------------------------------------------------------
SKY_STOPS = [(0, "sky0"), (30, "sky1"), (62, "sky2"), (96, "sky3"), (130, "sky4"),
             (162, "sky5"), (192, "sky6"), (218, "sky7"), (240, "sky8"), (262, "sky9")]


def sky_color_at(y, x):
    for i in range(len(SKY_STOPS) - 1):
        y0, c0 = SKY_STOPS[i]
        y1, c1 = SKY_STOPS[i + 1]
        if y0 <= y < y1:
            f = (y - y0) / (y1 - y0)
            # bande franche puis transition tramée sur le dernier tiers
            t = (f - 0.62) / 0.38
            if t > BAYER4[y % 4, x % 4]:
                return c1
            return c0
    return SKY_STOPS[-1][1]


def draw_sky(L):
    for y in range(H):
        for x in range(W):
            L.a[y, x] = c(sky_color_at(y, x))


def draw_stars(L, rng):
    # petites étoiles : densité décroissante vers l'horizon
    for _ in range(520):
        x = rng.randrange(W)
        y = int(rng.random() ** 1.6 * 200)
        k = rng.random()
        col = "white" if k < 0.45 else ("sky9" if k < 0.8 else "gold1")
        if y > 130 and col == "white" and rng.random() < 0.5:
            continue
        L.px(x, y, col)
    for _ in range(46):
        x = rng.randrange(2, W - 2)
        y = int(rng.random() ** 1.4 * 180) + 2
        L.blit(S.STAR_WHITE if rng.random() < 0.6 else S.SPARK_SMALL, x - 1, y - 1)


def draw_clouds(L, rng):
    spots = [
        # (x, y, largeur) — placés dans les ciels visibles (marges d'écran, sous les cadres)
        (100, 44, 34), (226, 96, 36), (104, 152, 30), (221, 172, 30),
        (16, 204, 30), (238, 202, 32), (318, 206, 36), (86, 206, 26),
    ]
    for (x, y, w) in spots:
        cl = S.cloud(w, rng)
        L.blit(cl, x - w // 2, y - cl.shape[0])


def draw_sparkles(L):
    big = [(104, 120), (222, 24), (108, 64), (218, 140), (6, 192), (320, 180), (250, 222),
           (90, 186), (150, 200), (200, 214)]
    for (x, y) in big:
        L.blit(S.SPARK_BIG, x - 4, y - 4)
    med = [(110, 10), (216, 60), (102, 98), (224, 128), (40, 188), (276, 196), (128, 214),
           (180, 200), (300, 226), (70, 240)]
    for (x, y) in med:
        L.blit(S.SPARK_MED, x - 3, y - 3)


# ---------------------------------------------------------------------------
# Montagnes
# ---------------------------------------------------------------------------
def random_walk(n, rng, step=0.6, lim=2.5):
    v, out = 0.0, []
    for _ in range(n):
        v += rng.uniform(-step, step)
        v = max(-lim, min(lim, v))
        out.append(v)
    return out


def mountain(L, px, py, base, sl, sr, pal, rng, snow=0, haze=None, creases=3):
    """Montagne à facettes : versant gauche éclairé, droit à l'ombre."""
    n = base - py
    nl = random_walk(n, rng, 0.55, 2.2)
    nr = random_walk(n, rng, 0.55, 2.2)
    rw = random_walk(n, rng, 0.45, 3.0)
    snow_edge = [snow + rng.choice([-1, 0, 0, 1, 2]) for _ in range(W)]
    for d in range(n):
        y = py + d
        if y < 0 or y >= H:
            continue
        xl = int(round(px - d * sl + nl[d] * min(1, d / 4)))
        xr = int(round(px + d * sr + nr[d] * min(1, d / 4)))
        ridge = int(round(px + rw[d] * min(1, d / 6) + d * 0.12))
        tt = d / max(1, n)
        for x in range(max(0, xl), min(W, xr + 1)):
            lit = x < ridge
            col = pal["lit"] if lit else pal["shadow"]
            if lit and tt < 0.42 and (0.42 - tt) / 0.42 * 0.8 > BAYER4[y % 4, x % 4]:
                col = pal["hi"]
            elif not lit and tt > 0.25 and x > ridge + 1 and (tt - 0.25) * 1.1 > BAYER4[y % 4, x % 4] + 0.35:
                col = pal["shadow_dk"]
            if x == xl and lit and d > 1:
                col = pal["hi"]
            if snow and d < snow_edge[x % W] + (0 if lit else -1):
                col = pal["snow_lit"] if lit else pal["snow_sh"]
            if haze and d > n - 10:
                t = (d - (n - 10)) / 10
                if t > BAYER4[y % 4, x % 4]:
                    col = haze
            L.a[y, x] = c(col)
        if 0 <= ridge < W and d > 0 and not (snow and d < snow):
            L.a[y, ridge] = c(pal["shadow_dk"])
    # crevasses sur le versant éclairé
    for k in range(creases):
        d0 = int(n * rng.uniform(0.12, 0.45))
        x = int(round(px + rw[d0] * min(1, d0 / 6) + d0 * 0.12)) - 1
        y = py + d0
        length = int(n * rng.uniform(0.18, 0.35))
        for j in range(length):
            xl = px - (y - py) * sl
            if x <= xl + 1 or y >= base - 6 or y >= H:
                break
            if L.get(x, y) == c(pal["lit"]):
                L.a[y, x] = c(pal["mid"])
                if L.get(x + 1, y) == c(pal["lit"]):
                    L.a[y, x + 1] = c(pal["hi"])
            elif L.get(x, y) in (c(pal["snow_lit"]), c(pal["snow_sh"])):
                L.a[y, x] = c(pal["snow_sh"])
            if y - py < snow + 5 and snow and L.get(x - 1, y) == c(pal["lit"]):
                L.a[y, x - 1] = c(pal["snow_lit"])
            y += 1
            if rng.random() < 0.55:
                x -= 1
    # stries claires sur le versant d'ombre
    for k in range(creases - 1):
        d0 = int(n * rng.uniform(0.15, 0.5))
        x = int(round(px + rw[d0] * min(1, d0 / 6) + d0 * 0.12)) + 2
        y = py + d0
        for j in range(int(n * rng.uniform(0.15, 0.3))):
            xr = px + (y - py) * sr
            if x >= xr - 1 or y >= base - 6 or y >= H:
                break
            if L.get(x, y) == c(pal["shadow"]):
                L.a[y, x] = c(pal["mid"])
            y += 1
            if rng.random() < 0.5:
                x += 1


FAR = {"lit": "mfar1", "hi": "mfar0", "mid": "mfar2", "shadow": "mfar3", "shadow_dk": "mfar4",
       "snow_lit": "snow0", "snow_sh": "snow2"}
NEAR = {"lit": "rock1", "hi": "rock0", "mid": "rock2", "shadow": "rock3", "shadow_dk": "rock4",
        "snow_lit": "snow0", "snow_sh": "snow2"}


def draw_far_mountains(L, rng):
    peaks = [
        (4, 150, 0.9, 1.0, 9), (26, 132, 0.95, 0.9, 12), (50, 146, 0.9, 1.0, 10),
        (76, 160, 0.95, 0.95, 8), (106, 176, 0.95, 0.95, 7), (140, 186, 0.95, 0.95, 7),
        (176, 182, 0.95, 0.95, 7), (210, 170, 0.95, 0.95, 7),
        (236, 152, 1.0, 0.9, 9), (258, 128, 0.9, 1.0, 13), (284, 142, 0.95, 0.9, 10),
        (306, 134, 0.9, 0.95, 11), (326, 152, 0.9, 0.9, 8),
    ]
    for (x, y, sl, sr, snow) in peaks:
        mountain(L, x, y, 258, sl, sr, FAR, rng, snow=snow, haze="sky8", creases=4)


# ---------------------------------------------------------------------------
# Collines, falaise, cascade
# ---------------------------------------------------------------------------
def hills(L, rng, y0, amp, freq, phase, pal, xr=(0, W)):
    """Collines arrondies ombrées par la pente."""
    prev = None
    for x in range(xr[0], xr[1]):
        h = y0 + amp * math.sin(x * freq + phase) + amp * 0.45 * math.sin(x * freq * 2.3 + phase * 1.7)
        top = int(round(h))
        slope = 0 if prev is None else top - prev
        prev = top
        for y in range(max(0, top), H):
            d = y - top
            if d == 0:
                col = pal[3] if slope <= 0 else pal[2]
            elif d < 3:
                col = pal[2] if slope <= 0 else pal[1]
            else:
                col = pal[1] if (slope <= 0 or d > 5) else pal[0]
                if d > 6:
                    col = pal[0] if BAYER4[y % 4, x % 4] < 0.5 else pal[1]
            L.a[y, x] = c(col)


def cliff(L, rng, dy=0):
    """Plateau rocheux du côté gauche, avec château et cascade."""
    top = []
    for x in range(0, 66):
        t = 224 + dy + int(round(1.4 * math.sin(x * 0.35) + rng.uniform(-0.4, 0.4)))
        top.append(t)
    # bord droit : falaise qui descend vers l'angle façade
    pts = [(0, 300 + dy)]
    for x, t in enumerate(top):
        pts.append((x, t))
    pts += [(66, 230 + dy), (74, 252 + dy), (86, 268 + dy), (98, 280 + dy), (106, 292 + dy),
            (106, 310 + dy), (0, 310 + dy)]
    m = poly_mask(pts, W, H)
    # roche en cellules irrégulières (blocs naturels, arêtes éclairées en haut)
    ys, xs = np.mgrid[0:H, 0:W]
    seeds = [(rng.uniform(-4, 112), rng.uniform(216 + dy, 314 + dy)) for _ in range(95)]
    sx = np.array([p[0] for p in seeds])[:, None, None]
    sy = np.array([p[1] for p in seeds])[:, None, None]
    d = ((xs[None] + 0.5 - sx) * 0.62) ** 2 + (ys[None] + 0.5 - sy) ** 2
    cell = np.argmin(d, axis=0)
    up = shift(cell, 0, 1) != cell
    dn = shift(cell, 0, -1) != cell
    rt = shift(cell, -1, 0) != cell
    lf = shift(cell, 1, 0) != cell
    # profondeur relative dans la cellule (ombre en bas)
    cy_of = sy[:, 0, 0][cell]
    low = (ys + 0.5 - cy_of) > 1.5
    base = np.where(low & (BAYER4[ys % 4, xs % 4] < 0.5), c("rock3"), c("rock2"))
    tone = cell % 5 == 0
    base = np.where(tone & ~low, c("rock1"), base)
    L.a[m] = base[m]
    L.a[m & (lf | up)] = c("rock1")
    L.a[m & rt] = c("rock3")
    L.a[m & dn] = c("rock4")
    # face éclairée près du haut
    for x, t in enumerate(top):
        for d in range(1, 4):
            if L.get(x, t + d) in (c("rock2"), c("rock3")):
                L.a[t + d, x] = c("rock1")
    # lèvre herbeuse du plateau avec franges
    for x, t in enumerate(top):
        L.a[t - 1, x] = c("g5")
        L.a[t, x] = c("g4")
        L.a[t + 1, x] = c("g3")
        if x % 3 == 0:
            L.a[t + 2, x] = c("g2")
        if x % 7 == 2:
            L.a[t + 3, x] = c("g2")
        if x % 4 == 1:
            L.a[t - 2, x] = c("g6")
    # herbe sur la pente vers la façade
    for (x0, y0, x1, y1) in [(66, 230, 74, 252), (74, 252, 86, 268), (86, 268, 98, 280), (98, 280, 106, 292)]:
        y0 += dy
        y1 += dy
        for x in range(x0, x1):
            y = int(y0 + (x - x0) * (y1 - y0) / (x1 - x0))
            L.a[y - 1, x] = c("g5")
            L.a[y, x] = c("g4")
            L.a[y + 1, x] = c("g3")
            L.a[y + 2, x] = c("g2")
    return top


def waterfall(L, D, rng, x0, x1, y0, y1):
    """Cascade : colonnes de stries claires, écume en bas."""
    for x in range(x0, x1):
        k = x - x0
        base = ["w2", "w3", "w3", "w4", "w3", "w2", "w3", "w4", "w2"][k % 9]
        for y in range(y0, y1):
            col = base
            if (y * 3 + k * 7) % 11 < 2:
                col = "white"
            elif (y + k * 5) % 7 == 0:
                col = "w4"
            if x == x0 or x == x1 - 1:
                col = "w1"
            L.a[y, x] = c(col)
    # lèvre au sommet
    for x in range(x0 - 1, x1 + 1):
        L.a[y0, x] = c("w4")
        L.a[y0 - 1, x] = c("w2")
    # écume
    for i in range(7):
        cx = x0 + (x1 - x0) * i / 6
        r = 3.2 + (1.5 if i in (2, 3, 4) else 0)
        D.ellipse(cx, y1 + 1, r, r * 0.65, "cloud0")
    for i in range(5):
        cx = x0 + (x1 - x0) * i / 4
        D.ellipse(cx + 1, y1 + 3, 2.6, 1.6, "cloud1")


# ---------------------------------------------------------------------------
# Forêt, sol, rivière, chemin
# ---------------------------------------------------------------------------
def forest(L, rng, xr, base_fn, hmin, hmax, dark, step=(3, 6)):
    x = xr[0]
    while x < xr[1]:
        h = rng.randint(hmin, hmax)
        tr = S.pine(h, rng, dark=dark)
        by = base_fn(x)
        L.blit(tr, x - tr.shape[1] // 2, by - tr.shape[0])
        x += rng.randint(*step)


def ground(L, rng, top_fn, x0=0, x1=W):
    """Prairie : herbe texturée, assombrie vers le bas."""
    for x in range(x0, x1):
        t = top_fn(x)
        for y in range(max(0, t), H):
            d = y - t
            if d == 0:
                col = "g6"
            elif d == 1:
                col = "g5"
            elif d < 14:
                col = "g4"
            elif d < 30:
                col = "g4" if BAYER4[y % 4, x % 4] > (d - 14) / 16 else "g3"
            else:
                col = "g3"
            L.a[y, x] = c(col)
    # touffes et grains
    for _ in range(int((x1 - x0) * 2.2)):
        x = rng.randrange(x0, x1)
        t = top_fn(x)
        y = rng.randrange(t + 3, H - 1)
        if L.get(x, y) in (c("g4"), c("g3")):
            if rng.random() < 0.55:
                L.blit(S.TUFT if rng.random() < 0.5 else S.TUFT2, x - 1, y - 1)
            else:
                L.px(x, y, "g2")
                L.px(x + 1, y, "g2")


def river(L, rng, pts, widths, xstretch=1.6, ystretch=0.5):
    """Rivière : polyligne avec largeur variable, berges, reflets."""
    water = np.zeros((H, W), bool)
    for (p, q, wa, wb) in zip(pts[:-1], pts[1:], widths[:-1], widths[1:]):
        steps = int(max(abs(q[0] - p[0]), abs(q[1] - p[1])) * 2) + 1
        for i in range(steps + 1):
            t = i / steps
            x = p[0] + (q[0] - p[0]) * t
            y = p[1] + (q[1] - p[1]) * t
            w = wa + (wb - wa) * t
            x0, x1 = int(round(x - w * xstretch)), int(round(x + w * xstretch))
            y0, y1 = int(round(y - w * ystretch)), int(round(y + w * ystretch))
            water[max(0, y0):min(H, y1 + 1), max(0, x0):min(W, x1 + 1)] = True
    L.mask_fill(water, "w2")
    up = water & ~shift(water, 0, 1)
    down = water & ~shift(water, 0, -1)
    left = water & ~shift(water, 1, 0)
    right = water & ~shift(water, -1, 0)
    # zone d'ombre sous la berge haute/gauche
    shade = water & (shift(up, 0, 1) | shift(left, 1, 0))
    L.mask_fill(shade, "w1")
    L.mask_fill(up | left, "w0")
    L.mask_fill(down | right, "w1")
    out_dn = (shift(down, 0, 1) | shift(right, 1, 0)) & ~water
    L.mask_fill(out_dn, "dirt1")
    out_dn2 = (shift(down, 0, 2)) & ~water & ~out_dn
    L.mask_fill(out_dn2, "dirt0")
    out_up = (shift(up, 0, -1) | shift(left, -1, 0)) & ~water
    L.mask_fill(out_up, "g2")
    # reflets horizontaux
    edge = up | down | left | right
    for _ in range(int(water.sum() / 10)):
        y = rng.randrange(H)
        x = rng.randrange(W)
        if water[y, x] and not edge[y, x]:
            ln = rng.randint(2, 6)
            for k in range(ln):
                if x + k < W and water[y, x + k] and not edge[y, x + k]:
                    L.a[y, x + k] = c("w4" if k < ln - 1 else "w3")
            if rng.random() < 0.15:
                L.px(x + 1, y, "white")
    return water


def path(L, pts, widths):
    m = np.zeros((H, W), bool)
    for (p, q, wa, wb) in zip(pts[:-1], pts[1:], widths[:-1], widths[1:]):
        steps = int(abs(q[1] - p[1]) + abs(q[0] - p[0])) * 2 + 1
        for i in range(steps + 1):
            t = i / steps
            x = p[0] + (q[0] - p[0]) * t
            y = p[1] + (q[1] - p[1]) * t
            w = wa + (wb - wa) * t
            yy = int(round(y))
            if 0 <= yy < H:
                m[yy, max(0, int(round(x - w / 2))):min(W, int(round(x + w / 2)) + 1)] = True
    L.mask_fill(m, "dirt2")
    edge_l = m & ~shift(m, 1, 0)
    edge_r = m & ~shift(m, -1, 0)
    L.mask_fill(edge_l, "dirt3")
    L.mask_fill(edge_r, "dirt1")
    ys, xs = np.mgrid[0:H, 0:W]
    speck = m & (((xs * 7 + ys * 13) % 17) == 0) & ~edge_l & ~edge_r
    L.mask_fill(speck, "dirt1")
    speck2 = m & (((xs * 5 + ys * 11) % 19) == 3) & ~edge_l & ~edge_r
    L.mask_fill(speck2, "dirt3")
    return m


def bridge(D, x0, x1, y):
    """Petit pont de planches."""
    for x in range(x0, x1):
        for dy in range(0, 4):
            col = "wood3" if dy == 0 else ("wood2" if dy < 3 else "wood0")
            if (x - x0) % 3 == 2 and dy > 0:
                col = "wood1"
            D.px(x, y + dy, col)
    # garde-corps
    for x in range(x0, x1):
        D.px(x, y - 3, "wood2")
        D.px(x, y - 4, "wood3")
    for x in range(x0, x1 + 1, 4):
        D.vline(min(x, x1 - 1), y - 4, y - 1, "wood1")
    D.vline(x0, y - 4, y + 4, "wood0")
    D.vline(x1 - 1, y - 4, y + 4, "wood0")


# ---------------------------------------------------------------------------
# Assemblage
# ---------------------------------------------------------------------------
def build():
    rng = random.Random(C.SEED)
    sky = Layer(W, H)
    land = Layer(W, H)
    deco = Layer(W, H)
    DY = -38   # remontée de l'horizon par rapport au premier jet

    draw_sky(sky)
    draw_stars(sky, rng)
    draw_clouds(sky, rng)
    draw_sparkles(sky)

    # 1. montagnes lointaines
    draw_far_mountains(land, rng)

    # 2. collines bleu-vert lointaines
    hills(land, rng, 286 + DY, 4, 0.045, 0.6, ["g1", "g2", "g3", "g4"])
    # 3. montagnes proches à droite (enneigées) + contreforts boisés
    for (px_, py_, sl, sr, sn, cr) in [(244, 180, 0.72, 0.7, 7, 4), (300, 160, 0.7, 0.75, 9, 6),
                                       (272, 192, 0.7, 0.72, 6, 4), (322, 178, 0.7, 0.7, 7, 4)]:
        mountain(land, px_, py_, 266, sl, sr, NEAR, rng, snow=sn, creases=cr)
    hills(land, rng, 238, 5, 0.09, 1.3, ["g1", "g2", "g3", "g4"], xr=(228, W))
    forest(land, rng, (232, W + 4), lambda x: 242 + int(3 * math.sin(x * 0.09 + 1.3)), 7, 11, False, (4, 7))
    hills(land, rng, 246, 4, 0.13, 0.2, ["g1", "g2", "g3", "g4"], xr=(228, W))

    # 4. falaise + château + cascade (côté gauche)
    CDY = DY + 18          # falaise un peu plus basse : dégage le macaron prix
    top = cliff(land, rng, CDY)
    cas = S.castle()
    land.blit(cas, 4, top[16] - cas.shape[0] + 1)

    # 5. forêt arrière (sombre) puis avant
    def fb_back(x):
        return 300 + DY + int(2 * math.sin(x * 0.11))

    def fb_front(x):
        return 309 + DY + int(2 * math.sin(x * 0.07 + 1.0))

    forest(land, rng, (60, W + 4), fb_back, 10, 16, True, (2, 4))
    waterfall(land, deco, rng, 46, 54, 226 + CDY, 266)
    forest(land, rng, (54, W + 4), fb_front, 13, 20, False, (3, 6))

    # 6. prairie (s'assombrit vers le bas : bas de caisson moins salissant)
    def gtop(x):
        return 312 + DY + int(round(2 * math.sin(x * 0.05) + 1.5 * math.sin(x * 0.13 + 2)))

    ground(land, rng, gtop)
    for y in range(H - 26, H):
        for x in range(W):
            t = (y - (H - 26)) / 26
            if land.get(x, y) in (c("g4"), c("g3"), c("g5"), c("g6")):
                if t > 0.62:
                    land.a[y, x] = c("g1") if BAYER4[y % 4, x % 4] < (t - 0.62) * 3 else c("g2")
                elif BAYER4[y % 4, x % 4] < t * 1.4:
                    land.a[y, x] = c("g2")

    # 7. rivière : du bassin de la cascade, elle descend vers le spectateur
    #    en s'élargissant (côté gauche), puis sort par le bas du panneau.
    rp = [(50, 264), (56, 272), (52, 282), (40, 292), (36, 304), (44, 318), (40, 334),
          (26, 348), (18, 362), (14, 374)]
    rw = [2.0, 2.4, 2.8, 3.2, 3.6, 4.2, 5.0, 6.0, 7.2, 8.4]
    river(land, rng, rp, rw, xstretch=1.5, ystretch=0.7)
    # ruisseau côté droit vers le lac
    river(land, rng, [(236, 266), (244, 272), (256, 276), (262, 283), (258, 291), (266, 300),
                      (280, 305), (288, 311)],
          [1.2, 1.4, 1.6, 1.7, 1.9, 2.1, 2.3, 2.5])
    # lac
    ys, xs = np.mgrid[0:H, 0:W]
    LY = 316
    lake = ((xs + 0.5 - 298) / 24) ** 2 + ((ys + 0.5 - LY) / 6.5) ** 2 <= 1
    land.mask_fill(lake, "w2")
    land.mask_fill(lake & ~shift(lake, 0, 1), "w0")
    land.mask_fill(lake & ~shift(lake, 0, -1), "w1")
    for dy_, x0, x1 in [(-3, 284, 292), (-1, 296, 310), (2, 286, 298), (-2, 304, 312), (3, 300, 306)]:
        land.hline(x0, x1, LY + dy_, "w4")
    land.mask_fill(shift(lake & ~shift(lake, 0, -1), 0, 1) & ~lake, "dirt1")

    # 8. chemin (côté droit) : du bas du panneau jusqu'au pont puis à la grotte
    path(land, [(256, 371), (252, 352), (260, 334), (254, 306), (256, 288), (254, 276), (258, 268)],
         [14, 12, 9, 6, 5, 4, 3])
    bridge(deco, 247, 263, 279)

    # 9. sous-bois : buissons le long de la lisière
    for x in range(4, W, 9):
        b = S.bush(rng.randint(7, 11), rng)
        y = gtop(x) + 1
        if 244 < x < 268:
            continue
        deco.blit(b, x - b.shape[1] // 2, y - b.shape[0] + 2)

    # 10. premier plan
    # côté gauche : grand feuillu d'angle, rochers, cristaux, fleurs
    t1 = S.round_tree(15, rng)
    deco.blit(t1, 58, 366 - t1.shape[0])
    t2 = S.round_tree(10, rng)
    deco.blit(t2, -10, 318 - t2.shape[0])
    p1 = S.pine(30, rng)
    deco.blit(p1, 86 - p1.shape[1] // 2, 312 - p1.shape[0])
    cc4 = S.crystal_cluster(1.0, "mg", rng, "cy")
    deco.blit(cc4, 60, 314 - cc4.shape[0])
    # côté droit : grotte aux cristaux, coffre, sapins et feuillu d'angle
    cave = Layer(W, H)
    cave.ellipse(312, 282, 22, 15, "rock3")
    cave.ellipse(310, 280, 20, 13, "rock2")
    cave.ellipse(305, 276, 13, 8, "rock1")
    cave.ellipse(312, 288, 9, 7, "rock5")
    cave.ellipse(312, 290, 7, 5, "mg4")
    mm_ = cave.a != T
    mm_[:, :288] = False
    mm_[292:, :] = False
    deco.a[mm_] = cave.a[mm_]
    cc2 = S.crystal_cluster(1.1, "mg", rng, "cy")
    deco.blit(cc2, 290, 298 - cc2.shape[0])
    cc3 = S.crystal_cluster(0.9, "cy", rng)
    deco.blit(cc3, 312, 300 - cc3.shape[0])
    deco.blit(S.CHEST, 232, 340 - S.CHEST.shape[0])
    for (x, h, by) in [(238, 32, 306), (320, 30, 340)]:
        p = S.pine(h, rng)
        deco.blit(p, x - p.shape[1] // 2, by - p.shape[0])
    t3 = S.round_tree(15, rng)
    deco.blit(t3, W - t3.shape[1] + 12, 366 - t3.shape[0])
    deco.blit(S.SIGN, 266, 348 - S.SIGN.shape[0])
    # façade, bas : cristaux, rochers, petits arbres d'angle
    cc = S.crystal_cluster(1.3, "cy", rng, "mg")
    deco.blit(cc, XF + 70, 368 - cc.shape[0])
    t4 = S.round_tree(9, rng)
    deco.blit(t4, XF - 4, 370 - t4.shape[0])
    t5 = S.round_tree(9, rng)
    deco.blit(t5, XR - t5.shape[1] + 6, 370 - t5.shape[0])

    rocks = [(XF + 30, 366, 8), (XF + 96, 366, 7), (48, 352, 8), (58, 330, 6), (248, 364, 7),
             (290, 362, 10), (XF + 56, 362, 5), (XF + 112, 360, 5), (28, 292, 6), (110, 300, 6),
             (34, 330, 5), (8, 344, 6)]
    for (x, y, w) in rocks:
        r = S.rock(w, rng)
        deco.blit(r, x - w // 2, y - r.shape[0])

    flowers = [S.FLOWER_RED, S.FLOWER_PINK, S.FLOWER_WHITE, S.FLOWER_GOLD]
    for _ in range(110):
        x = rng.randrange(2, W - 2)
        y = rng.randrange(284, 360)
        if land.get(x, y) in (c("g4"), c("g3")) and deco.get(x, y) == T:
            deco.blit(rng.choice(flowers), x - 1, y - 1)

    # cartes stylisées : à gauche du terminal, en façade
    lx, ly = C.LAYOUT["facade"]["cartes"]
    bx, by = XF + mm(lx), mm(ly)
    deco.blit(S.card("mg"), bx, by + 5)
    deco.blit(S.card("mg"), bx + 14, by + 5)
    deco.blit(S.card("cy"), bx + 7, by)
    deco.blit(S.SPARK_MED, bx - 2, by - 4)
    deco.blit(S.SPARK_SMALL, bx + 26, by - 2)

    # oiseaux
    for (x, y) in [(40, 176), (48, 172), (284, 116), (120, 200)]:
        deco.blit(S.BIRD, x, y)

    return sky, land, deco
