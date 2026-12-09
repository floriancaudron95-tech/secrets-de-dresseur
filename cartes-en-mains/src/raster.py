"""Grille de pixels indexés (palette) et primitives de dessin.

Une `Layer` est un tableau d'indices de palette ; -1 = transparent.
Tout le dessin est fait pixel par pixel sur une grille entière : le passage
au vectoriel (svgout.py) convertit ensuite chaque pixel en aplat exact.
"""
import math
import numpy as np

from palette import c

T = -1  # transparent

# Matrice de Bayer 4x4 pour les tramages ordonnés
BAYER4 = np.array([[0, 8, 2, 10],
                   [12, 4, 14, 6],
                   [3, 11, 1, 9],
                   [15, 7, 13, 5]]) / 16.0


class Layer:
    def __init__(self, w, h):
        self.w, self.h = w, h
        self.a = np.full((h, w), T, dtype=np.int16)

    # -- base ------------------------------------------------------------
    def px(self, x, y, col):
        if 0 <= x < self.w and 0 <= y < self.h:
            self.a[y, x] = col if isinstance(col, (int, np.integer)) else c(col)

    def get(self, x, y):
        if 0 <= x < self.w and 0 <= y < self.h:
            return int(self.a[y, x])
        return T

    def rect(self, x0, y0, x1, y1, col):
        """Remplit [x0, x1) x [y0, y1)."""
        ci = col if isinstance(col, (int, np.integer)) else c(col)
        x0, x1 = max(0, int(x0)), min(self.w, int(x1))
        y0, y1 = max(0, int(y0)), min(self.h, int(y1))
        if x1 > x0 and y1 > y0:
            self.a[y0:y1, x0:x1] = ci

    def mask_fill(self, mask, col, x=0, y=0):
        """Remplit les pixels où mask est vrai (mask placé en x, y)."""
        ci = col if isinstance(col, (int, np.integer)) else c(col)
        mh, mw = mask.shape
        X0, Y0 = max(0, x), max(0, y)
        X1, Y1 = min(self.w, x + mw), min(self.h, y + mh)
        if X1 <= X0 or Y1 <= Y0:
            return
        sub = mask[Y0 - y:Y1 - y, X0 - x:X1 - x]
        reg = self.a[Y0:Y1, X0:X1]
        reg[sub] = ci

    def blit(self, arr, x, y):
        """Copie un tableau d'indices (T = transparent) en x, y."""
        mh, mw = arr.shape
        X0, Y0 = max(0, x), max(0, y)
        X1, Y1 = min(self.w, x + mw), min(self.h, y + mh)
        if X1 <= X0 or Y1 <= Y0:
            return
        sub = arr[Y0 - y:Y1 - y, X0 - x:X1 - x]
        reg = self.a[Y0:Y1, X0:X1]
        m = sub != T
        reg[m] = sub[m]

    def hline(self, x0, x1, y, col):
        self.rect(min(x0, x1), y, max(x0, x1) + 1, y + 1, col)

    def vline(self, x, y0, y1, col):
        self.rect(x, min(y0, y1), x + 1, max(y0, y1) + 1, col)

    def line(self, x0, y0, x1, y1, col):
        """Ligne de Bresenham (pixel art)."""
        x0, y0, x1, y1 = int(x0), int(y0), int(x1), int(y1)
        dx, dy = abs(x1 - x0), -abs(y1 - y0)
        sx = 1 if x0 < x1 else -1
        sy = 1 if y0 < y1 else -1
        err = dx + dy
        while True:
            self.px(x0, y0, col)
            if x0 == x1 and y0 == y1:
                break
            e2 = 2 * err
            if e2 >= dy:
                err += dy
                x0 += sx
            if e2 <= dx:
                err += dx
                y0 += sy

    def ellipse(self, cx, cy, rx, ry, col):
        ys, xs = np.mgrid[0:self.h, 0:self.w]
        m = ((xs + 0.5 - cx) / rx) ** 2 + ((ys + 0.5 - cy) / ry) ** 2 <= 1.0
        self.mask_fill(m, col)

    def poly(self, pts, col):
        self.mask_fill(poly_mask(pts, self.w, self.h), col)


def poly_mask(pts, w, h, x0=0, y0=0):
    """Masque booléen (h, w) des pixels dont le centre est dans le polygone."""
    ys, xs = np.mgrid[0:h, 0:w]
    px = xs + 0.5 + x0
    py = ys + 0.5 + y0
    inside = np.zeros((h, w), dtype=bool)
    n = len(pts)
    j = n - 1
    for i in range(n):
        xi, yi = pts[i]
        xj, yj = pts[j]
        cond = ((yi > py) != (yj > py))
        with np.errstate(divide="ignore", invalid="ignore"):
            xint = (xj - xi) * (py - yi) / (yj - yi + 1e-12) + xi
        inside ^= cond & (px < xint)
        j = i
    return inside


def disc_mask(r):
    """Disque pixel de rayon r (centre sur un pixel)."""
    n = int(math.ceil(r)) * 2 + 1
    ys, xs = np.mgrid[0:n, 0:n]
    cc = n // 2
    return (xs - cc) ** 2 + (ys - cc) ** 2 <= r * r + r * 0.6


def dilate(mask, r=1, diag=True):
    """Dilatation binaire (contours pixel)."""
    out = mask.copy()
    h, w = mask.shape
    for dy in range(-r, r + 1):
        for dx in range(-r, r + 1):
            if not diag and abs(dx) + abs(dy) > r:
                continue
            if dx == 0 and dy == 0:
                continue
            sh = np.zeros_like(mask)
            ys0, ys1 = max(0, dy), min(h, h + dy)
            xs0, xs1 = max(0, dx), min(w, w + dx)
            sh[ys0:ys1, xs0:xs1] = mask[ys0 - dy:ys1 - dy, xs0 - dx:xs1 - dx]
            out |= sh
    return out


def shift(mask, dx, dy):
    h, w = mask.shape
    sh = np.zeros_like(mask)
    ys0, ys1 = max(0, dy), min(h, h + dy)
    xs0, xs1 = max(0, dx), min(w, w + dx)
    sh[ys0:ys1, xs0:xs1] = mask[ys0 - dy:ys1 - dy, xs0 - dx:xs1 - dx]
    return sh


def sprite(rows, mapping):
    """Sprite ASCII -> tableau d'indices. '.' ou ' ' = transparent."""
    h = len(rows)
    w = max(len(r) for r in rows)
    arr = np.full((h, w), T, dtype=np.int16)
    for y, row in enumerate(rows):
        for x, ch in enumerate(row):
            if ch in ". ":
                continue
            arr[y, x] = c(mapping[ch])
    return arr


def flip_h(arr):
    return arr[:, ::-1].copy()


def upscale(arr, k):
    return np.repeat(np.repeat(arr, k, axis=0), k, axis=1)
