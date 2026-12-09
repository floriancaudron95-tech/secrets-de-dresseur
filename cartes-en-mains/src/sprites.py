"""Sprites originaux, dessinés sur grille (pixels de 5 mm dans l'illustration).

Aucun de ces motifs ne reprend un sprite, un objet ou un personnage existant :
ce sont des conventions génériques de paysage (arbres, nuages, rochers,
cristaux, coffre, panneau, château lointain) dessinées pour ce projet.
Les générateurs procéduraux prennent un `rng` pour varier les formes.
"""
import math
import numpy as np

from raster import shift, T, sprite, disc_mask, dilate
from palette import c


# ---------------------------------------------------------------------------
# Étincelles et étoiles
# ---------------------------------------------------------------------------
SPARK_BIG = sprite([
    "....a....",
    "....a....",
    "....b....",
    "...aba...",
    "aabbcbbaa",
    "...aba...",
    "....b....",
    "....a....",
    "....a....",
], {"a": "gold3", "b": "gold1", "c": "white"})

SPARK_MED = sprite([
    "...a...",
    "...b...",
    "..aba..",
    "abbcbba",
    "..aba..",
    "...b...",
    "...a...",
], {"a": "gold2", "b": "gold1", "c": "white"})

SPARK_SMALL = sprite([
    ".a.",
    "aba",
    ".a.",
], {"a": "gold2", "b": "gold0"})

STAR_WHITE = sprite([
    ".a.",
    "aba",
    ".a.",
], {"a": "sky8", "b": "white"})


# ---------------------------------------------------------------------------
# Arbres
# ---------------------------------------------------------------------------
def pine(h, rng, dark=False):
    """Sapin en étages. h = hauteur totale en pixels."""
    trunk = max(2, h // 8)
    fh = h - trunk
    maxhw = max(2, int(round(h * 0.27)))
    w = maxhw * 2 + 1
    arr = np.full((h, w), T, dtype=np.int16)
    cx = maxhw
    n_t = max(2, fh // 5)
    pal = (["g0", "g1", "g2", "g3", "g4"] if dark else ["g1", "g2", "g3", "g4", "g5"])
    for y in range(fh):
        t = y / max(1, fh - 1)
        tier = min(n_t - 1, int(t * n_t))
        pos = (t * n_t) - tier
        hw = int(round(0.6 + t * maxhw * 0.62 + pos * maxhw * 0.42))
        hw = min(hw, maxhw)
        for dx in range(-hw, hw + 1):
            x = cx + dx
            if dx < -hw * 0.25:
                col = pal[3]
            elif dx <= 0:
                col = pal[2]
            elif dx < hw:
                col = pal[1]
            else:
                col = pal[0]
            if pos > 0.78 and abs(dx) >= hw - 1:
                col = pal[0] if dx > 0 else pal[2]
            if dx == -hw and pos > 0.35:
                col = pal[4]
            arr[y, x] = c(col)
        if y == 0:
            arr[y, cx] = c(pal[4])
    for y in range(fh, h):
        arr[y, cx] = c("wood1")
        if trunk > 2 and maxhw > 3:
            arr[y, cx - 1] = c("wood2")
    return arr


def round_tree(r, rng, trunk_h=None, pal=None):
    """Feuillu en grappes ombrées (lumière en haut à gauche)."""
    pal = pal or ["g1", "g2", "g3", "g4", "g5", "g6"]
    trunk_h = trunk_h if trunk_h is not None else max(3, int(r * 0.7))
    W = int(r * 2.6) + 4
    H = int(r * 2.3) + trunk_h + 3
    arr = np.full((H, W), T, dtype=np.int16)
    cx = W // 2
    cy = int(r * 1.15) + 1
    # tronc
    tw = max(2, int(r * 0.28))
    for y in range(cy, H):
        for x in range(cx - tw // 2, cx - tw // 2 + tw):
            arr[y, x] = c("wood2") if x < cx else c("wood1")
        arr[y, cx - tw // 2 - 1 + tw] = c("wood0")
    # racines
    yb = H - 1
    arr[yb, cx - tw // 2 - 1] = c("wood1")
    arr[yb, cx - tw // 2 + tw] = c("wood0")
    # grappes : de l'arrière (bas droite) vers l'avant (haut gauche)
    puffs = []
    k = 7
    for i in range(k):
        a = (i / k) * 2 * math.pi + rng.uniform(-0.3, 0.3)
        d = r * rng.uniform(0.45, 0.62)
        pr = r * rng.uniform(0.48, 0.62)
        puffs.append((cx + math.cos(a) * d * 1.1, cy + math.sin(a) * d * 0.85, pr))
    puffs.append((cx, cy, r * 0.75))
    puffs.sort(key=lambda p: (p[0] + p[1]), reverse=True)
    ys, xs = np.mgrid[0:H, 0:W]
    canopy = np.zeros((H, W), dtype=bool)
    for (px_, py_, pr) in puffs:
        dx = xs + 0.5 - px_
        dy = ys + 0.5 - py_
        m = dx * dx + dy * dy <= pr * pr
        canopy |= m
        # ombrage par grappe
        l = (-(dx) * 0.6 - dy * 0.8) / pr  # -1..1
        shade = np.full((H, W), 2)
        shade[l > -0.55] = 3
        shade[l > 0.05] = 4
        shade[l > 0.55] = 5
        for s in (2, 3, 4, 5):
            sel = m & (shade == s)
            arr[sel] = c(pal[s - 1]) if s == 2 else c(pal[s - 1])
    # contour sombre en bas à droite
    edge = canopy & ~shift(canopy, 0, -1) | canopy & ~shift(canopy, -1, 0)
    arr[edge] = c(pal[0])
    # quelques reflets
    for _ in range(int(r)):
        x = int(cx + rng.uniform(-r * 0.8, r * 0.2))
        y = int(cy + rng.uniform(-r * 0.9, 0))
        if 0 <= y < H and 0 <= x < W and canopy[y, x] and arr[y, x] == c(pal[4]):
            arr[y, x] = c(pal[5])
    return arr


def bush(w, rng, pal=None):
    pal = pal or ["g1", "g2", "g3", "g4", "g5", "g6"]
    h = max(4, int(w * 0.55))
    arr = np.full((h, w), T, dtype=np.int16)
    ys, xs = np.mgrid[0:h, 0:w]
    puffs = []
    n = max(2, w // 4)
    for i in range(n):
        px_ = (i + 0.5) * w / n + rng.uniform(-0.5, 0.5)
        pr = rng.uniform(0.32, 0.45) * w / n * 2.0
        puffs.append((px_, h - pr * 0.9, pr))
    puffs.sort(key=lambda p: p[0] + p[1], reverse=True)
    mask = np.zeros((h, w), bool)
    for (px_, py_, pr) in puffs:
        dx = xs + 0.5 - px_
        dy = ys + 0.5 - py_
        m = (dx * dx + dy * dy <= pr * pr) & (ys < h)
        mask |= m
        l = (-(dx) * 0.6 - dy * 0.8) / pr
        sh = np.where(l > 0.5, 4, np.where(l > 0.0, 3, np.where(l > -0.5, 2, 1)))
        for s in (1, 2, 3, 4):
            arr[m & (sh == s)] = c(pal[s])
    edge = mask & ~shift(mask, -1, 0)
    arr[edge] = c(pal[0])
    arr[h - 1][mask[h - 1]] = c(pal[0])
    return arr


# ---------------------------------------------------------------------------
# Nuages
# ---------------------------------------------------------------------------
def cloud(w, rng, h=None):
    """Nuage pixel bombé : dôme central, bouffées latérales, ventre ombré."""
    h = h or max(6, int(w * 0.46))
    arr = np.full((h, w), T, dtype=np.int16)
    ys, xs = np.mgrid[0:h, 0:w]
    base = h - 1
    puffs = []
    n = max(3, w // 5)
    rmax = (h - 1) / 1.55
    for i in range(n):
        t = (i + 0.5) / n
        bump = math.sin(t * math.pi) ** 0.9
        pr = (0.34 + 0.66 * bump) * rmax * rng.uniform(0.82, 1.0)
        px_ = 1 + t * (w - 2)
        puffs.append((px_, base - pr * 0.55, pr))
    mask = np.zeros((h, w), bool)
    for (px_, py_, pr) in puffs:
        mask |= (xs + 0.5 - px_) ** 2 + (ys + 0.5 - py_) ** 2 <= pr * pr
    mask[base + 1:] = False
    arr[mask] = c("cloud0")
    for (px_, py_, pr) in puffs:
        dx = xs + 0.5 - px_
        dy = ys + 0.5 - py_
        d2 = dx * dx + dy * dy
        inner = (d2 <= pr * pr) & mask
        # ombre propre en bas à droite de chaque bouffée
        arr[inner & (dx * 0.55 + dy * 0.85 > pr * 0.38)] = c("cloud1")
    # ventre plat ombré
    belly = max(1, h // 5)
    for y in range(base - belly, base + 1):
        arr[y][mask[y]] = c("cloud2")
    arr[base][mask[base]] = c("cloud3")
    # liseré inférieur droit
    edge = mask & ~shift(mask, -1, 0) & (ys > h * 0.4)
    arr[edge] = c("cloud3")
    return arr


# ---------------------------------------------------------------------------
# Rochers, fleurs, herbes
# ---------------------------------------------------------------------------
def rock(w, rng, pal=("rock5", "rock4", "rock3", "rock2", "rock1", "rock0")):
    h = max(3, int(w * 0.62))
    arr = np.full((h, w), T, dtype=np.int16)
    ys, xs = np.mgrid[0:h, 0:w]
    cx, cy = w / 2, h * 0.95
    rx, ry = w / 2, h * 0.95
    m = ((xs + 0.5 - cx) / rx) ** 2 + ((ys + 0.5 - cy) / ry) ** 2 <= 1.0
    # facettes
    l = (-(xs + 0.5 - cx) * 0.7 - (ys + 0.5 - cy) * 0.7) / max(rx, ry)
    sh = np.where(l > 0.55, 4, np.where(l > 0.2, 3, np.where(l > -0.2, 2, 1)))
    for s in (1, 2, 3, 4):
        arr[m & (sh == s)] = c(pal[s])
    edge = m & (~shift(m, -1, 0) | ~shift(m, 0, -1))
    arr[edge] = c(pal[0])
    if w >= 4:
        hx = int(cx - rx * 0.45)
        hy = int(cy - ry * 0.7)
        if 0 <= hy < h and 0 <= hx < w and m[hy, hx]:
            arr[hy, hx] = c(pal[5])
    return arr


FLOWER_RED = sprite([".a.", "aba", ".c."], {"a": "red0", "b": "gold1", "c": "g2"})
FLOWER_PINK = sprite([".a.", "aba", ".c."], {"a": "pink", "b": "white", "c": "g2"})
FLOWER_WHITE = sprite([".a.", "aba", ".c."], {"a": "white", "b": "gold1", "c": "g2"})
FLOWER_GOLD = sprite([".a.", "aba", ".c."], {"a": "gold1", "b": "orange", "c": "g2"})
TUFT = sprite(["a.a", ".b."], {"a": "g6", "b": "g5"})
TUFT2 = sprite([".a.", "aba"], {"a": "g6", "b": "g5"})


# ---------------------------------------------------------------------------
# Cristaux (originaux : prismes hexagonaux facettés)
# ---------------------------------------------------------------------------
def crystal(h, w, hue="cy"):
    """Prisme pointu vertical, facette gauche claire, droite sombre."""
    k = [f"{hue}0", f"{hue}1", f"{hue}2", f"{hue}3", f"{hue}4"]
    arr = np.full((h, w), T, dtype=np.int16)
    tip = max(2, w // 2 + 1)
    cx = (w - 1) / 2
    for y in range(h):
        if y < tip:
            hw = (y + 1) * (w / 2) / tip
        else:
            hw = w / 2
        for x in range(w):
            dx = x + 0.5 - (cx + 0.5)
            if abs(dx) <= hw:
                if dx < -hw * 0.35:
                    col = k[1]
                elif dx < 0.01:
                    col = k[2]
                elif dx < hw * 0.6:
                    col = k[3]
                else:
                    col = k[4]
                arr[y, x] = c(col)
    # arête lumineuse
    for y in range(1, h - 1):
        x = int(cx - w * 0.18)
        if 0 <= x < w and arr[y, x] != T and y % 4 != 3:
            arr[y, x] = c(k[0])
    arr[0, int(cx)] = c(k[0])
    return arr


def crystal_cluster(scale, hue, rng, hue2=None):
    """Grappe de 3 à 5 cristaux inclinés, posée sur un socle rocheux."""
    hue2 = hue2 or hue
    W = int(16 * scale) + 4
    H = int(18 * scale) + 4
    arr = np.full((H, W), T, dtype=np.int16)
    specs = [(-0.32, 0.62, hue2), (0.30, 0.70, hue2), (-0.12, 0.85, hue), (0.12, 1.0, hue), (0.02, 0.5, hue2)]
    specs = specs[: 4 + (1 if scale > 1 else 0)]
    specs.sort(key=lambda s: s[1])
    for off, hf, hh in specs:
        ch = max(5, int(H * 0.9 * hf))
        cw = max(3, int(5 * scale * (0.7 + 0.3 * hf)))
        if cw % 2 == 0:
            cw += 1
        cr = crystal(ch, cw, hh)
        x = int(W / 2 + off * W - cw / 2)
        y = H - ch - 1
        m = cr != T
        sub = arr[y:y + ch, x:x + cw]
        sub[m] = cr[m]
    # socle
    for x in range(1, W - 1):
        arr[H - 1, x] = c("rock4")
        if 2 <= x < W - 2:
            arr[H - 2, x] = c("rock3") if arr[H - 2, x] == T else arr[H - 2, x]
    return arr


# ---------------------------------------------------------------------------
# Objets
# ---------------------------------------------------------------------------
CHEST = sprite([
    "..kkkkkkkkkkkk..",
    ".kbbbbbbbbbbbbk.",
    "kbaaaaaaaaaaaabk",
    "kbaaaaaaaaaaaabk",
    "kggggggggggggggk",
    "khhhhhhGGhhhhhhk",
    "kddddddGGddddddk",
    "kbaaaaaGGaaaaabk",
    "kbaaaaaaaaaaaabk",
    "kbaaaaaaaaaaaabk",
    "kggggggggggggggk",
    "kddddddddddddddk",
    ".kkkkkkkkkkkkkk.",
], {"k": "wood0", "a": "wood2", "b": "wood3", "d": "wood1",
    "g": "gold2", "h": "gold3", "G": "gold0"})

SIGN = sprite([
    "kkkkkkkkkkkk.",
    "kbbbbbbbbbbbk",
    "kbaaaaaaaaaak",
    "kbaaggaggaaak",
    "kbaaaaaaaaaak",
    "kddddddddddk.",
    "kkkkkkkkkkkk.",
    ".....kbk.....",
    ".....kbk.....",
    ".....kbk.....",
    ".....kak.....",
    "....kkakk....",
], {"k": "wood0", "a": "wood2", "b": "wood3", "d": "wood1", "g": "gold3"})


def card(variant="cy"):
    """Carte stylisée originale : cadre or, fond nuit, cristal au centre."""
    rows = [
        ".kkkkkkkkkkkkk.",
        "kGGGGGGGGGGGGGk",
        "kGnnnnnnnnnnnHk",
        "kGnmmmmmmmmmnHk",
        "kGnm.......mnHk",
        "kGnm.......mnHk",
        "kGnm.......mnHk",
        "kGnm.......mnHk",
        "kGnm.......mnHk",
        "kGnm.......mnHk",
        "kGnm.......mnHk",
        "kGnm.......mnHk",
        "kGnm.......mnHk",
        "kGnmmmmmmmmmnHk",
        "kGnnnnnnnnnnnHk",
        "kGnLLLLLLLLLnHk",
        "kGnnnnnnnnnnnHk",
        "kGnLLLLLnnnnnHk",
        "kGnnnnnnnnnnnHk",
        "kHHHHHHHHHHHHHk",
        ".kkkkkkkkkkkkk.",
    ]
    arr = sprite([r.replace(".", "o") if 3 < i < 13 else r for i, r in enumerate(rows)],
                 {"k": "ink", "G": "gold1", "H": "gold3", "n": "navy1", "m": "navy2",
                  "L": "navy3", "o": "navy0"})
    # transparence des coins
    arr[0, 0] = arr[0, -1] = arr[-1, 0] = arr[-1, -1] = T
    # cristal / gemme centrale
    gem = sprite([
        "...a...",
        "..aba..",
        ".abbbc.",
        "abbbccd",
        ".bbccd.",
        "..ccd..",
        "...d...",
    ], {"a": f"{variant}0", "b": f"{variant}1", "c": f"{variant}2", "d": f"{variant}3"})
    gy, gx = 5, 4
    m = gem != T
    sub = arr[gy:gy + 7, gx:gx + 7]
    sub[m] = gem[m]
    return arr


def castle():
    """Château lointain générique (silhouette bleutée, toits bleus)."""
    rows = [
        "..........f.................",
        "..........ff........f.......",
        "..........f.........ff......",
        ".........rr.........f.......",
        "........rRRr.......rr.......",
        ".......rRRRRr.....rRRr......",
        "......rRRRRRRr...rRRRRr.....",
        "......wWWWWWww...wWWWWw.....",
        "......wWwkWWww...wWkWWw.....",
        "......wWwkWWww...wWkWWw.....",
        "..w.w.wWWWWWwww.wwWWWWw.w.w.",
        "..wwwwwWWWWWwwwwwwWWWWwwwww.",
        "..wWWWWWWWWWWWWWWWWWWWWWWww.",
        "..wWWkWWWWWWWWWWWWWWWkWWWww.",
        "..wWWkWWWWWWWWWWWWWWWkWWWww.",
        "..wWWWWWWWWkkkkWWWWWWWWWWww.",
        "..wWWWWWWWkkkkkkWWWWWWWWWww.",
        "..wWWWWWWWkkkkkkWWWWWWWWWww.",
        "..wwwwwwwwkkkkkkwwwwwwwwwww.",
    ]
    return sprite(rows, {"f": "gold2", "r": "roof1", "R": "roof0", "w": "cas2",
                         "W": "cas1", "k": "cas3"})


BIRD = sprite(["a...a", ".a.a.", "..a.."], {"a": "navy1"})
BIRD2 = sprite(["aa.aa", "..a.."], {"a": "navy1"})
