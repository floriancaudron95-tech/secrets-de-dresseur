// Primitives de dessin « pixel parfait » sur un canvas basse résolution.
export type Ctx = CanvasRenderingContext2D;

export const r = Math.round;

export function rect(c: Ctx, x: number, y: number, w: number, h: number, col: string) {
  c.fillStyle = col;
  c.fillRect(r(x), r(y), r(w), r(h));
}
export const px = (c: Ctx, x: number, y: number, col: string) => rect(c, x, y, 1, 1, col);

/** Rectangle avec contour 1 px. */
export function box(c: Ctx, x: number, y: number, w: number, h: number, fill: string, line: string) {
  rect(c, x, y, w, h, line);
  rect(c, x + 1, y + 1, w - 2, h - 2, fill);
}
/** Rectangle aux coins arrondis d'un pixel, avec contour. */
export function rbox(c: Ctx, x: number, y: number, w: number, h: number, fill: string, line: string) {
  rect(c, x + 1, y, w - 2, h, line);
  rect(c, x, y + 1, w, h - 2, line);
  rect(c, x + 1, y + 1, w - 2, h - 2, fill);
}

export function circle(c: Ctx, cx: number, cy: number, rad: number, col: string) {
  cx = r(cx); cy = r(cy);
  for (let y = -rad; y <= rad; y++) {
    const w = Math.floor(Math.sqrt(rad * rad - y * y) + 0.5);
    rect(c, cx - w, cy + y, 2 * w + 1, 1, col);
  }
}
export function ellipse(c: Ctx, cx: number, cy: number, rx: number, ry: number, col: string) {
  for (let y = -ry; y <= ry; y++) {
    const w = Math.floor(rx * Math.sqrt(Math.max(0, 1 - (y * y) / (ry * ry))) + 0.5);
    rect(c, r(cx) - w, r(cy) + y, 2 * w + 1, 1, col);
  }
}
export function line(c: Ctx, x0: number, y0: number, x1: number, y1: number, col: string) {
  x0 = r(x0); y0 = r(y0); x1 = r(x1); y1 = r(y1);
  const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1;
  let err = dx + dy;
  c.fillStyle = col;
  for (let i = 0; i < 2000; i++) {
    c.fillRect(x0, y0, 1, 1);
    if (x0 === x1 && y0 === y1) break;
    const e2 = 2 * err;
    if (e2 >= dy) { err += dy; x0 += sx; }
    if (e2 <= dx) { err += dx; y0 += sy; }
  }
}

export const BAYER = [[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]];
/** Remplit les pixels dont le seuil de Bayer est sous `level` (0..1) : tramage rétro. */
export function dither(c: Ctx, x: number, y: number, w: number, h: number, col: string, level: number) {
  if (level <= 0) return;
  if (level >= 1) return rect(c, x, y, w, h, col);
  c.fillStyle = col;
  const t = level * 16;
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const X = r(x) + i, Y = r(y) + j;
    if (BAYER[((Y % 4) + 4) % 4][((X % 4) + 4) % 4] < t) c.fillRect(X, Y, 1, 1);
  }
}
/** Dégradé vertical par bandes tramées entre une liste de couleurs. */
export function vgrad(c: Ctx, x: number, y: number, w: number, h: number, cols: string[]) {
  const n = cols.length - 1;
  for (let j = 0; j < h; j++) {
    const t = (j / Math.max(1, h - 1)) * n;
    const k = Math.min(n - 1, Math.floor(t));
    const f = t - k;
    rect(c, x, y + j, w, 1, cols[k]);
    if (f > 0.02) {
      c.fillStyle = cols[k + 1];
      const T = f * 16, Y = r(y) + j;
      for (let i = 0; i < w; i++) {
        const X = r(x) + i;
        if (BAYER[((Y % 4) + 4) % 4][((X % 4) + 4) % 4] < T) c.fillRect(X, Y, 1, 1);
      }
    }
  }
}

/** Générateur pseudo-aléatoire déterministe (rendu reproductible). */
export function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export const hash = (n: number) => {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
};

// ── Courbes d'animation ─────────────────────────────────────
export const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));
export const lin = (f: number, a: number, b: number) => clamp((f - a) / Math.max(1e-6, b - a));
export const easeOut = (t: number) => 1 - Math.pow(1 - clamp(t), 3);
export const easeIn = (t: number) => Math.pow(clamp(t), 3);
export const easeInOut = (t: number) => { t = clamp(t); return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };
export const backOut = (t: number) => { t = clamp(t); const k = 1.9; return 1 + (k + 1) * Math.pow(t - 1, 3) + k * Math.pow(t - 1, 2); };
/** Rebond amorti (chute d'objet). */
export const bounce = (t: number) => {
  t = clamp(t);
  const n = 7.5625, d = 2.75;
  if (t < 1 / d) return n * t * t;
  if (t < 2 / d) return n * (t -= 1.5 / d) * t + 0.75;
  if (t < 2.5 / d) return n * (t -= 2.25 / d) * t + 0.9375;
  return n * (t -= 2.625 / d) * t + 0.984375;
};
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;

// ── Cache de calques (décors statiques rendus une seule fois) ─
const layerCache = new Map<string, HTMLCanvasElement>();
export function layer(key: string, w: number, h: number, paint: (c: Ctx) => void): HTMLCanvasElement {
  let cv = layerCache.get(key);
  if (!cv) {
    cv = document.createElement('canvas');
    cv.width = w; cv.height = h;
    const c = cv.getContext('2d')!;
    c.imageSmoothingEnabled = false;
    paint(c);
    layerCache.set(key, cv);
  }
  return cv;
}

// ── Sprites ASCII (créations originales) ────────────────────
export type Sprite = {rows: string[]; pal: Record<string, string>};
const spriteCache = new Map<string, HTMLCanvasElement>();
let spriteId = 0;
const spriteIds = new WeakMap<Sprite, number>();
export function spriteCanvas(s: Sprite, pal?: Record<string, string>, key = ''): HTMLCanvasElement {
  if (!spriteIds.has(s)) spriteIds.set(s, spriteId++);
  const k = spriteIds.get(s) + '|' + key;
  let cv = spriteCache.get(k);
  if (!cv) {
    const h = s.rows.length, w = Math.max(...s.rows.map((l) => l.length));
    cv = document.createElement('canvas');
    cv.width = w; cv.height = h;
    const c = cv.getContext('2d')!;
    const P = {...s.pal, ...(pal || {})};
    s.rows.forEach((row, y) => [...row].forEach((ch, x) => {
      if (ch !== '.' && ch !== ' ' && P[ch]) { c.fillStyle = P[ch]; c.fillRect(x, y, 1, 1); }
    }));
    spriteCache.set(k, cv);
  }
  return cv;
}
export type DrawOpts = {flip?: boolean; alpha?: number; scale?: number; pal?: Record<string, string>; palKey?: string; anchor?: 'tl' | 'c' | 'b'};
export function sprite(c: Ctx, s: Sprite | HTMLCanvasElement | HTMLImageElement, x: number, y: number, o: DrawOpts = {}) {
  const img = 'rows' in s ? spriteCanvas(s, o.pal, o.palKey) : s;
  const sc = o.scale ?? 1;
  const w = img.width * sc, h = img.height * sc;
  let X = x, Y = y;
  if (o.anchor === 'c') { X -= w / 2; Y -= h / 2; }
  if (o.anchor === 'b') { X -= w / 2; Y -= h; }
  c.save();
  if (o.alpha !== undefined) c.globalAlpha = clamp(o.alpha);
  if (o.flip) {
    c.translate(r(X) + r(w), r(Y));
    c.scale(-1, 1);
    c.drawImage(img, 0, 0, r(w), r(h));
  } else c.drawImage(img, r(X), r(Y), r(w), r(h));
  c.restore();
}

/** Variante d'une image : silhouette unie, palette Game Boy, ou flash blanc. */
const variantCache = new Map<string, HTMLCanvasElement>();
export function variant(img: HTMLImageElement | HTMLCanvasElement, kind: 'silhouette' | 'gb' | 'white' | 'outline', col = '#000', key = ''): HTMLCanvasElement {
  const k = (img as HTMLImageElement).src + '|' + kind + '|' + col + '|' + key;
  let cv = variantCache.get(k);
  if (cv) return cv;
  const pad = kind === 'outline' ? 1 : 0;
  cv = document.createElement('canvas');
  cv.width = img.width + pad * 2; cv.height = img.height + pad * 2;
  const c = cv.getContext('2d')!;
  c.drawImage(img, pad, pad);
  const d = c.getImageData(0, 0, cv.width, cv.height);
  const src = new Uint8ClampedArray(d.data);
  const hex = (h: string) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
  const GB = ['#0f380f', '#306230', '#8bac0f', '#9bbc0f'].map(hex);
  const [cr, cg, cb] = hex(col.length === 7 ? col : '#000000');
  for (let i = 0; i < d.data.length; i += 4) {
    const a = src[i + 3];
    if (kind === 'outline') {
      const p = i / 4, x = p % cv.width, y = Math.floor(p / cv.width);
      if (a > 0) continue;
      let near = false;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const X = x + dx, Y = y + dy;
        if (X >= 0 && Y >= 0 && X < cv.width && Y < cv.height && src[(Y * cv.width + X) * 4 + 3] > 0) near = true;
      }
      if (near) { d.data[i] = cr; d.data[i + 1] = cg; d.data[i + 2] = cb; d.data[i + 3] = 255; }
      continue;
    }
    if (a === 0) continue;
    d.data[i + 3] = 255;
    if (kind === 'silhouette') { d.data[i] = cr; d.data[i + 1] = cg; d.data[i + 2] = cb; }
    else if (kind === 'white') { d.data[i] = d.data[i + 1] = d.data[i + 2] = 255; }
    else if (kind === 'gb') {
      const l = (0.3 * src[i] + 0.59 * src[i + 1] + 0.11 * src[i + 2]) / 255;
      const g = GB[Math.min(3, Math.floor(l * 4))];
      d.data[i] = g[0]; d.data[i + 1] = g[1]; d.data[i + 2] = g[2];
    }
  }
  c.putImageData(d, 0, 0);
  variantCache.set(k, cv);
  return cv;
}
