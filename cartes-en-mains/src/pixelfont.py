"""Police pixel originale « Cartes en Mains » (capitales grasses, 8 px de haut).

Dessinée pour l'occasion sur une grille : fûts de 2 pixels, angles arrondis
d'un pixel. Les accents occupent 3 rangées au-dessus de la capitale.
Le rendu produit des masques booléens ; la mise en couleur (dégradé en bandes,
contour, ombre portée) est faite par `render_text`.
"""
import numpy as np

from raster import dilate, shift
from palette import c

CAP = 8      # hauteur de capitale
ACC = 3      # rangées réservées aux accents au-dessus
DESC = 3     # rangées sous la ligne de base (cédille)

G = {
    "A": [".####.", "######", "##..##", "##..##", "######", "######", "##..##", "##..##"],
    "B": ["#####.", "######", "##..##", "#####.", "######", "##..##", "######", "#####."],
    "C": [".#####", "######", "##....", "##....", "##....", "##....", "######", ".#####"],
    "D": ["#####.", "######", "##..##", "##..##", "##..##", "##..##", "######", "#####."],
    "E": ["######", "######", "##....", "#####.", "#####.", "##....", "######", "######"],
    "F": ["######", "######", "##....", "#####.", "#####.", "##....", "##....", "##...."],
    "G": [".#####", "######", "##....", "##.###", "##.###", "##..##", "######", ".#####"],
    "H": ["##..##", "##..##", "##..##", "######", "######", "##..##", "##..##", "##..##"],
    "I": ["##", "##", "##", "##", "##", "##", "##", "##"],
    "J": ["....##", "....##", "....##", "....##", "....##", "##..##", "######", ".####."],
    "K": ["##..##", "##.##.", "####..", "###...", "####..", "##.##.", "##..##", "##..##"],
    "L": ["##....", "##....", "##....", "##....", "##....", "##....", "######", "######"],
    "M": ["##...##", "###.###", "#######", "##.#.##", "##...##", "##...##", "##...##", "##...##"],
    "N": ["##..##", "###.##", "###.##", "######", "##.###", "##.###", "##..##", "##..##"],
    "O": [".####.", "######", "##..##", "##..##", "##..##", "##..##", "######", ".####."],
    "P": ["#####.", "######", "##..##", "##..##", "######", "#####.", "##....", "##...."],
    "Q": [".####.", "######", "##..##", "##..##", "##..##", "##.###", "######", ".#####"],
    "R": ["#####.", "######", "##..##", "######", "#####.", "##.##.", "##..##", "##..##"],
    "S": [".#####", "######", "##....", "#####.", ".#####", "....##", "######", "#####."],
    "T": ["######", "######", "..##..", "..##..", "..##..", "..##..", "..##..", "..##.."],
    "U": ["##..##", "##..##", "##..##", "##..##", "##..##", "##..##", "######", ".####."],
    "V": ["##..##", "##..##", "##..##", "##..##", "##..##", ".####.", ".####.", "..##.."],
    "W": ["##...##", "##...##", "##...##", "##.#.##", "##.#.##", "#######", "###.###", "##...##"],
    "X": ["##..##", "##..##", ".####.", "..##..", "..##..", ".####.", "##..##", "##..##"],
    "Y": ["##..##", "##..##", "##..##", ".####.", "..##..", "..##..", "..##..", "..##.."],
    "Z": ["######", "######", "...##.", "..##..", ".##...", "##....", "######", "######"],
    "0": [".####.", "######", "##..##", "##.###", "###.##", "##..##", "######", ".####."],
    "1": ["..##..", ".###..", "####..", "..##..", "..##..", "..##..", "######", "######"],
    "2": [".####.", "######", "##..##", "...###", ".####.", "###...", "######", "######"],
    "3": ["#####.", "######", "....##", ".####.", ".####.", "....##", "######", "#####."],
    "4": ["...###", "..####", ".##.##", "##..##", "######", "######", "....##", "....##"],
    "5": ["######", "######", "##....", "#####.", "######", "....##", "######", "#####."],
    "6": [".####.", "######", "##....", "#####.", "######", "##..##", "######", ".####."],
    "7": ["######", "######", "...##.", "..##..", "..##..", ".##...", ".##...", ".##..."],
    "8": [".####.", "######", "##..##", ".####.", "######", "##..##", "######", ".####."],
    "9": [".####.", "######", "##..##", "######", ".#####", "....##", "######", ".####."],
    "€": ["...####", "..#####", ".##....", "######.", ".##....", "######.", "..#####", "...####"],
    "-": ["....", "....", "....", "####", "####", "....", "....", "...."],
    ".": ["..", "..", "..", "..", "..", "..", "##", "##"],
    "!": ["##", "##", "##", "##", "##", "..", "##", "##"],
    "•": ["....", "....", ".##.", "####", "####", ".##.", "....", "...."],
    "'": ["##", "##", "#.", "..", "..", "..", "..", ".."],
    "(": [".##", "##.", "##.", "##.", "##.", "##.", "##.", ".##"],
    ")": ["##.", ".##", ".##", ".##", ".##", ".##", ".##", "##."],
    ":": ["..", "##", "##", "..", "..", "##", "##", ".."],
    "/": ["....##", "....##", "...##.", "..##..", "..##..", ".##...", "##....", "##...."],
    ",": ["..", "..", "..", "..", "..", "..", "##", "##"],
    "+": ["......", "..##..", "..##..", "######", "######", "..##..", "..##..", "......"],
}

ACCENTS = {
    "À": ("A", [".##...", "..##..", "......"]),
    "È": ("E", [".##...", "..##..", "......"]),
    "É": ("E", ["...##.", "..##..", "......"]),
    "Ê": ("E", ["..##..", ".#..#.", "......"]),
    "Ô": ("O", ["..##..", ".#..#.", "......"]),
}
CEDILLA = {"Ç": ("C", ["...##.", "..##..", "......"])}

SPACE_W = 3


def glyph_mask(ch):
    """Masque (ACC + CAP, largeur) d'un caractère."""
    if ch == " ":
        return np.zeros((ACC + CAP + DESC, SPACE_W), dtype=bool)
    if ch == "\u202f":   # espace fine insécable (avant €)
        return np.zeros((ACC + CAP + DESC, 1), dtype=bool)
    acc = ced = None
    if ch in ACCENTS:
        base, acc = ACCENTS[ch]
        rows = G[base]
    elif ch in CEDILLA:
        base, ced = CEDILLA[ch]
        rows = G[base]
    else:
        rows = G[ch]
    w = max(len(r) for r in rows)
    m = np.zeros((ACC + CAP + DESC, w), dtype=bool)
    for y, r in enumerate(rows):
        for x, k in enumerate(r):
            if k == "#":
                m[ACC + y, x] = True
    for extra, y0 in ((acc, 0), (ced, ACC + CAP)):
        if extra:
            for y, r in enumerate(extra):
                for x, k in enumerate(r):
                    if k == "#":
                        m[y0 + y, x] = True
    return m


def condense(m):
    """Variante étroite : retire une colonne en double sans amincir un fût."""
    h, w = m.shape
    if w < 6:
        return m
    for j in (2, 1, 3, 0, 4):
        if j + 1 >= w:
            continue
        if not (m[:, j] == m[:, j + 1]).all():
            continue
        thin = False
        for y in range(h):
            if m[y, j] and m[y, j + 1]:
                left = m[y, j - 1] if j - 1 >= 0 else False
                right = m[y, j + 2] if j + 2 < w else False
                if not left and not right:
                    thin = True
                    break
        if thin:
            continue
        return np.delete(m, j, axis=1)
    return m


def text_mask(s, spacing=1, condensed=False):
    masks = [glyph_mask(ch) for ch in s]
    if condensed:
        masks = [condense(m) for m in masks]
    w = sum(m.shape[1] for m in masks) + spacing * (len(masks) - 1)
    out = np.zeros((ACC + CAP + DESC, w), dtype=bool)
    x = 0
    for m in masks:
        out[:, x:x + m.shape[1]] |= m
        x += m.shape[1] + spacing
    return out


def text_width(s, spacing=1, condensed=False):
    return text_mask(s, spacing, condensed).shape[1]


def render_text(layer, s, x, y, scale, fill, outline=None, shadow=None,
                spacing=1, align="left", shadow_off=(1, 1), outline_r=1, condensed=False):
    """Dessine le texte sur `layer`.

    x, y : position (cellules) du coin haut gauche de la CAPITALE (les accents
    débordent au-dessus). scale : taille d'un pixel de police en cellules.
    fill : nom de couleur, ou liste de couleurs par rangée (0..CAP-1) pour un
    dégradé en bandes. outline / shadow : noms de couleur ou None.
    Retourne la largeur dessinée (cellules).
    """
    m = text_mask(s, spacing, condensed)
    pad = 2
    h, w = m.shape
    big = np.zeros((h + 2 * pad, w + 2 * pad), dtype=bool)
    big[pad:pad + h, pad:pad + w] = m
    if align == "center":
        x = x - (w * scale) // 2
    elif align == "right":
        x = x - w * scale
    ox = x - pad * scale
    oy = y - (ACC + pad) * scale

    def put(mask, col):
        k = np.repeat(np.repeat(mask, scale, 0), scale, 1)
        layer.mask_fill(k, col, ox, oy)

    ring = dilate(big, outline_r) if outline else big
    if shadow:
        put(shift(ring, *shadow_off) & ~ring, shadow)
    if outline:
        put(ring & ~big, outline)
    if isinstance(fill, (list, tuple)):
        for row in range(big.shape[0]):
            r = row - pad - ACC
            rr = min(max(r, 0), len(fill) - 1)
            rowmask = np.zeros_like(big)
            rowmask[row] = big[row]
            if rowmask.any():
                put(rowmask, fill[rr])
    else:
        put(big, fill)
    return w * scale
