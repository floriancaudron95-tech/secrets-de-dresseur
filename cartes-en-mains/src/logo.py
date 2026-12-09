"""Logo « Cartes en Mains » redessiné en vectoriel (chemins, aucune police).

APPROXIMATION : le fichier `logo_original.png` annoncé dans le brief ne figure
pas dans l'archive reçue. Le dessin est reconstitué d'après les maquettes
(`references/maquette_pixel_art.png`, `references/apercu_vectoriel_precedent.png`) :
main noire tenant trois cartes en éventail à liseré or, virgule or sous la
main, mot « CARTES » en capitales grasses italiques noires et « EN MAINS » en
or encadré de deux filets effilés. À remplacer par le fichier maître
vectoriel du client dès qu'il est disponible (voir README).

Les formes sont décrites en unités locales puis transformées (affine) en mm.
"""
import math

from palette import LOGO_BLACK, LOGO_GOLD, LOGO_WHITE, LOGO_CREAM

SKEW = math.tan(math.radians(17))


# ---------------------------------------------------------------------------
# Petit moteur de chemins (commandes absolues M L Q C Z)
# ---------------------------------------------------------------------------
class Path:
    def __init__(self):
        self.cmds = []

    def M(self, p):
        self.cmds.append(("M", [p]))
        return self

    def L(self, p):
        self.cmds.append(("L", [p]))
        return self

    def Q(self, c1, p):
        self.cmds.append(("Q", [c1, p]))
        return self

    def C(self, c1, c2, p):
        self.cmds.append(("C", [c1, c2, p]))
        return self

    def Z(self):
        self.cmds.append(("Z", []))
        return self

    def extend(self, other):
        self.cmds += other.cmds
        return self

    def transformed(self, f):
        out = Path()
        out.cmds = [(k, [f(p) for p in pts]) for k, pts in self.cmds]
        return out

    def d(self):
        parts = []
        for k, pts in self.cmds:
            parts.append(k + " ".join(f"{fmt(x)} {fmt(y)}" for x, y in pts))
        return "".join(parts)


def fmt(v):
    s = f"{v:.3f}".rstrip("0").rstrip(".")
    return "0" if s in ("-0", "") else s


def rounded_poly(pts, r):
    """Polygone fermé à coins arrondis (r scalaire ou liste par sommet)."""
    n = len(pts)
    rs = r if isinstance(r, (list, tuple)) else [r] * n
    p = Path()
    first = True
    for i in range(n):
        a = pts[i - 1]
        b = pts[i]
        cc = pts[(i + 1) % n]
        ri = rs[i]
        if ri <= 0:
            if first:
                p.M(b)
                first = False
            else:
                p.L(b)
            continue
        dab = math.dist(a, b)
        dbc = math.dist(b, cc)
        k1 = min(ri, dab / 2) / dab
        k2 = min(ri, dbc / 2) / dbc
        p1 = (b[0] + (a[0] - b[0]) * k1, b[1] + (a[1] - b[1]) * k1)
        p2 = (b[0] + (cc[0] - b[0]) * k2, b[1] + (cc[1] - b[1]) * k2)
        if first:
            p.M(p1)
            first = False
        else:
            p.L(p1)
        p.Q(b, p2)
    p.Z()
    return p


def rot(p, ang, cx=0, cy=0):
    a = math.radians(ang)
    x, y = p[0] - cx, p[1] - cy
    return (cx + x * math.cos(a) - y * math.sin(a), cy + x * math.sin(a) + y * math.cos(a))


# ---------------------------------------------------------------------------
# Pictogramme : main + 3 cartes (boîte 100 x 100)
# ---------------------------------------------------------------------------
def card_paths(cx, cy, w, h, ang, r=5.0, inset=2.6):
    pts = [(-w / 2, -h / 2), (w / 2, -h / 2), (w / 2, h / 2), (-w / 2, h / 2)]
    outer = rounded_poly([rot((x, y), ang) for x, y in pts], r)
    pin = [(-w / 2 + inset, -h / 2 + inset), (w / 2 - inset, -h / 2 + inset),
           (w / 2 - inset, h / 2 - inset), (-w / 2 + inset, h / 2 - inset)]
    inner = rounded_poly([rot((x, y), ang) for x, y in pin], r - inset * 0.6)
    t = lambda p: (p[0] + cx, p[1] + cy)
    return outer.transformed(t), inner.transformed(t)


CARDS = [  # cx, cy, angle (degrés, sens horaire, y vers le bas)
    (25.0, 47.0, -33.0),
    (41.0, 37.5, -17.0),
    (63.5, 33.5, 6.0),
]
CARD_W, CARD_H = 33.0, 55.0


def hand_path():
    """Paume et poignet (le pouce est dessiné à part)."""
    p = Path()
    p.M((38.5, 77.5))
    p.L((51.0, 65.0))
    p.C((55.0, 62.0), (60.0, 61.5), (64.0, 61.0))
    p.L((80.0, 57.5))
    p.C((84.5, 56.5), (89.0, 56.0), (90.5, 58.5))
    p.C((92.0, 61.0), (91.5, 64.5), (90.5, 67.5))
    p.L((86.0, 84.0))
    p.L((83.0, 100.0))
    p.L((55.5, 100.0))
    p.L((54.5, 91.0))
    p.C((49.0, 88.5), (43.0, 85.5), (39.5, 81.5))
    p.C((38.0, 80.0), (37.8, 78.5), (38.5, 77.5))
    p.Z()
    return p


def thumb_path():
    """Pouce posé en diagonale sur la carte avant."""
    p = Path()
    p.M((83.0, 64.0))
    p.C((77.0, 61.5), (70.0, 57.0), (64.5, 52.0))
    p.C((61.5, 49.0), (59.5, 46.5), (57.0, 46.0))
    p.C((54.0, 45.5), (52.5, 48.0), (53.5, 51.0))
    p.C((55.5, 57.0), (60.5, 63.5), (66.5, 67.5))
    p.C((71.0, 70.5), (78.0, 71.5), (84.0, 71.0))
    p.Z()
    return p


def joint_patch():
    """Raccord noir pouce/paume (masque le liseré à la base du pouce)."""
    p = Path()
    p.M((76.0, 63.0)).L((88.0, 61.5)).L((88.0, 72.0)).L((76.0, 70.5)).Z()
    return p


def swoosh_path():
    p = Path()
    p.M((27.0, 97.5))
    p.C((35.0, 93.0), (45.0, 90.0), (54.5, 89.0))
    p.L((54.8, 91.0))
    p.C((46.0, 92.0), (37.0, 94.5), (27.0, 97.5))
    p.Z()
    return p


def icon_elements(sep):
    """Liste (chemin, attributs) dans l'ordre de dessin, unités locales."""
    els = []
    for (cx, cy, ang) in CARDS:
        outer, inner = card_paths(cx, cy, CARD_W, CARD_H, ang, r=4.0, inset=2.2)
        els.append((outer, {"fill": LOGO_BLACK, "stroke": sep, "stroke-width": 2.6,
                            "stroke-linejoin": "round"}))
        els.append((inner, {"fill": "none", "stroke": LOGO_GOLD, "stroke-width": 1.7,
                            "stroke-linejoin": "round"}))
    hand = hand_path()
    els.append((hand, {"fill": LOGO_BLACK, "stroke": sep, "stroke-width": 2.6,
                       "stroke-linejoin": "round"}))
    els.append((thumb_path(), {"fill": LOGO_BLACK, "stroke": sep, "stroke-width": 2.0,
                               "stroke-linejoin": "round"}))
    els.append((joint_patch(), {"fill": LOGO_BLACK}))
    els.append((swoosh_path(), {"fill": LOGO_GOLD}))
    return els


# ---------------------------------------------------------------------------
# Logotype : CARTES (capitale 100) / EN MAINS (capitale 44)
# ---------------------------------------------------------------------------
def _letters_cartes():
    """Lettres de CARTES (droites, avant inclinaison), capitale = 100.

    Capitales très larges à pans coupés : fûts 30, barres 24.
    """
    sw, hb, ch = 30.0, 24.0, 15.0
    r = 2.0
    out = []
    gap = 12.0
    x = 0.0

    def add(pts, col=LOGO_BLACK, holes=()):
        p = rounded_poly([(x + a, b) for a, b in pts], r)
        for hpts in holes:
            p.extend(rounded_poly([(x + a, b) for a, b in hpts], 1.5))
        out.append((p, col))

    # C
    w = 118.0
    add([(ch, 0), (w, 0), (w, hb), (sw + 8, hb), (sw, hb + 8), (sw, 100 - hb - 8), (sw + 8, 100 - hb),
         (w, 100 - hb), (w, 100), (ch, 100), (0, 100 - ch), (0, ch)])
    x += w + gap
    # A (sans barre noire ; coin or à l'intérieur de la jambe gauche)
    w = 122.0
    top_l = 58.0
    k = top_l / 100.0           # pente de la jambe gauche
    ia_y = hb + 2               # sommet du contre-poinçon
    ib_x = (w - sw) - k * (100 - ia_y)
    add([(top_l, 0), (w, 0), (w, 100), (w - sw, 100), (w - sw, ia_y), (ib_x, 100), (0, 100)])
    gy0, gy1 = 60.0, 84.0
    gx0 = ib_x + k * (100 - gy0) - 2
    gx1 = ib_x + k * (100 - gy1) - 2
    out.append((rounded_poly([(x + gx0 - 2, gy0), (x + gx0 + 34, gy0), (x + gx1 + 26, gy1),
                              (x + gx1 - 2, gy1)], 1.2), LOGO_GOLD))
    x += w + gap - 6
    # R
    w = 116.0
    add([(0, 0), (w - ch, 0), (w, ch), (w, 44), (w - 12, 58), (w, 100), (w - 32, 100), (w - 46, 64),
         (sw, 64), (sw, 100), (0, 100)],
        holes=[[(sw, hb), (w - sw, hb), (w - sw, 64 - hb), (sw, 64 - hb)]])
    x += w + gap
    # T
    w = 110.0
    add([(0, 0), (w, 0), (w, hb), (w / 2 + sw / 2, hb), (w / 2 + sw / 2, 100), (w / 2 - sw / 2, 100),
         (w / 2 - sw / 2, hb), (0, hb)])
    x += w + gap
    # E
    w = 106.0
    add([(ch * 0.7, 0), (w, 0), (w, hb), (sw, hb), (sw, 38), (w - 14, 38), (w - 14, 62), (sw, 62),
         (sw, 100 - hb), (w, 100 - hb), (w, 100), (ch * 0.7, 100), (0, 100 - ch * 0.7), (0, ch * 0.7)])
    x += w + gap
    # S
    w = 116.0
    add([(ch, 0), (w, 0), (w, hb), (sw, hb), (sw, 38), (w - ch, 38), (w, 38 + ch), (w, 100 - ch),
         (w - ch, 100), (0, 100), (0, 100 - hb), (w - sw, 100 - hb), (w - sw, 62), (ch, 62),
         (0, 62 - ch), (0, ch)])
    x += w
    return out, x


def _letters_enmains():
    """EN MAINS (capitale 50, fûts 13, barres 11) — or."""
    H_, sw, hb = 50.0, 13.0, 11.0
    out = []
    gap = 11.0
    x = 0.0

    def add(pts, holes=()):
        p = rounded_poly([(x + a, b) for a, b in pts], 1.3)
        for hpts in holes:
            p.extend(rounded_poly([(x + a, b) for a, b in hpts], 0.8))
        out.append((p, LOGO_GOLD))

    def E():
        nonlocal x
        w = 52.0
        add([(4, 0), (w, 0), (w, hb), (sw, hb), (sw, 19.5), (w - 6, 19.5), (w - 6, 30.5), (sw, 30.5),
             (sw, H_ - hb), (w, H_ - hb), (w, H_), (4, H_), (0, H_ - 4), (0, 4)])
        x += w + gap

    def N():
        nonlocal x
        w = 60.0
        add([(0, 0), (sw + 4, 0), (w - sw, 31), (w - sw, 0), (w, 0), (w, H_), (w - sw - 4, H_),
             (sw, 19), (sw, H_), (0, H_)])
        x += w + gap

    def M():
        nonlocal x
        w = 74.0
        add([(0, 0), (sw + 5, 0), (w / 2, 25), (w - sw - 5, 0), (w, 0), (w, H_), (w - sw, H_),
             (w - sw, 20), (w / 2 + 3, 41), (w / 2 - 3, 41), (sw, 20), (sw, H_), (0, H_)])
        x += w + gap

    def A():
        nonlocal x
        w = 64.0
        add([(w / 2 - 9, 0), (w / 2 + 9, 0), (w, H_), (w - 15, H_), (w - 19.5, 39), (19.5, 39), (15, H_),
             (0, H_)], holes=[[(w / 2, 13), (w - 24, 28.5), (24, 28.5)]])
        x += w + gap

    def I():
        nonlocal x
        add([(0, 0), (sw, 0), (sw, H_), (0, H_)])
        x += sw + gap

    def S():
        nonlocal x
        w = 56.0
        add([(6, 0), (w, 0), (w, hb), (sw, hb), (sw, 19.5), (w - 6, 19.5), (w, 25.5), (w, H_ - 6),
             (w - 6, H_), (0, H_), (0, H_ - hb), (w - sw, H_ - hb), (w - sw, 30.5), (6, 30.5),
             (0, 24.5), (0, 6)])
        x += w

    E(); N()
    x += 22
    M(); A(); I(); N(); S()
    return out, x


def wordmark_elements():
    """Logotype en unités : CARTES (capitale 100), EN MAINS centré dessous."""
    cartes, wc = _letters_cartes()
    enm, we = _letters_enmains()
    els = []
    for (p, col) in cartes:
        els.append((p.transformed(lambda q: (q[0] + (100 - q[1]) * SKEW, q[1])), col))
    total_w = wc + 100 * SKEW
    y0 = 120.0
    eh = 50.0
    ex = (total_w - (we + eh * SKEW)) / 2 - 6
    for (p, col) in enm:
        els.append((p.transformed(lambda q, ex=ex: (q[0] + ex + (eh - q[1]) * SKEW, q[1] + y0)), col))
    # filets effilés de part et d'autre
    ly = y0 + eh / 2
    lx0 = ex - 18
    lx1 = ex + we + eh * SKEW + 14
    L_ = 96
    left = Path().M((lx0 - L_, ly + 0.6)).L((lx0, ly - 3.2)).L((lx0 - 2.5, ly + 3.2)).Z()
    right = Path().M((lx1 + 2.5, ly - 3.2)).L((lx1 + L_, ly - 0.6)).L((lx1, ly + 3.2)).Z()
    els.append((left, LOGO_GOLD))
    els.append((right, LOGO_GOLD))
    bbox = (min(0, lx0 - L_), 0, max(total_w, lx1 + L_), y0 + eh)
    return els, bbox


# ---------------------------------------------------------------------------
# Sortie SVG
# ---------------------------------------------------------------------------
def _style(attrs):
    out = []
    for k, v in attrs.items():
        if isinstance(v, float):
            v = fmt(v)
        out.append(f'{k}="{v}"')
    return " ".join(out)


def lockup_svg(kind, x, y, width, sep=LOGO_CREAM, outline=None):
    """Logo positionné en mm. kind = 'h' (horizontal) ou 'v' (empilé).

    (x, y) = coin haut gauche, width = largeur totale en mm.
    outline : couleur d'un contour de contraste autour de tout le logo
    (pour un usage sur fond foncé), ou None.
    Retourne (svg, hauteur_mm).
    """
    wm, (bx0, by0, bx1, by1) = wordmark_elements()
    wm_w = bx1 - bx0
    wm_h = by1 - by0
    icon = icon_elements(sep)
    if kind == "h":
        icon_s = 2.15           # pictogramme 100 -> 215 unités logotype
        gapu = -6
        tot_w = 100 * icon_s + gapu + wm_w
        tot_h = max(100 * icon_s, wm_h)
        s = width / tot_w
        ix, iy = 0, (tot_h - 100 * icon_s) / 2
        wx, wy = 100 * icon_s + gapu - bx0, (tot_h - wm_h) / 2 + 6
    else:
        icon_s = 4.1
        gapu = 2
        tot_w = max(100 * icon_s, wm_w)
        tot_h = 100 * icon_s + gapu + wm_h
        s = width / tot_w
        ix, iy = (tot_w - 100 * icon_s) / 2 - 10 * icon_s, 0
        wx, wy = (tot_w - wm_w) / 2 - bx0, 100 * icon_s + gapu
    fi = lambda p: (x + (ix + p[0] * icon_s) * s, y + (iy + p[1] * icon_s) * s)
    fw = lambda p: (x + (wx + p[0]) * s, y + (wy + p[1]) * s)
    parts = []
    if outline:
        ow = 14.0 * s
        parts.append('<g id="logo-contour">')
        for (p, attrs) in icon:
            if attrs.get("fill", "none") == "none":
                continue
            parts.append(f'<path d="{p.transformed(fi).d()}" fill="{outline}" stroke="{outline}" '
                         f'stroke-width="{fmt(ow)}" stroke-linejoin="round"/>')
        for (p, col) in wm:
            parts.append(f'<path d="{p.transformed(fw).d()}" fill="{outline}" stroke="{outline}" '
                         f'stroke-width="{fmt(ow)}" stroke-linejoin="round"/>')
        parts.append('</g>')
    parts.append('<g id="logo-pictogramme">')
    for (p, attrs) in icon:
        a = dict(attrs)
        if "stroke-width" in a:
            a["stroke-width"] = a["stroke-width"] * icon_s * s
        parts.append(f'<path d="{p.transformed(fi).d()}" {_style(a)}/>')
    parts.append('</g><g id="logo-logotype">')
    for (p, col) in wm:
        parts.append(f'<path d="{p.transformed(fw).d()}" fill="{col}" fill-rule="evenodd"/>')
    parts.append('</g>')
    return "\n".join(parts), tot_h * s


def lockup_size(kind, width):
    _, h = lockup_svg(kind, 0, 0, width)
    return h
