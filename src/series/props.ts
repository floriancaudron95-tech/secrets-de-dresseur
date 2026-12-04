// ─────────────────────────────────────────────────────────────
//  Objets dessinés (pixel art original) : carte à collectionner, dos de carte,
//  booster, boîtier de gradation, pièces, graphique.
//  Une carte est toujours REDESSINÉE (jamais de scan) : cadre générique, sprite officiel du Pokémon.
// ─────────────────────────────────────────────────────────────
import {C} from '../brand/theme';
import {pixText, pixTextC, sparkle, textWidth} from '../engine/art';
import {circle, Ctx, dither, hash, line, rbox, rect} from '../engine/pixel';
import {front, nameFr} from './core';

export const CARD_W = 84, CARD_H = 116;
export type CardType = 'feu' | 'eau' | 'plante' | 'electrik' | 'psy' | 'combat' | 'normal' | 'tenebres' | 'metal' | 'dragon' | 'fee' | 'incolore';
const TYPE_COL: Record<CardType, [string, string, string]> = {
  feu: [C.braise, '#ffc89a', C.rouge], eau: [C.lagon, '#bfeaff', C.ocean], plante: [C.herbe, '#c9f2a8', C.foret],
  electrik: [C.or, '#fff2a8', C.orFonce], psy: ['#c08ae0', '#ecd2ff', C.violet], combat: ['#d0885a', '#f2d0b0', C.brun],
  normal: ['#d8d4c8', '#f4f2ea', C.grisFonce], tenebres: ['#5a5a7a', '#a8a8c8', C.encre], metal: ['#b9bccc', '#e8eaf2', C.grisFonce],
  dragon: ['#d9b54a', '#f6e6a8', C.orFonce], fee: [C.roseClair, '#ffe6f4', C.roseFonce], incolore: ['#ece9df', '#ffffff', C.gris],
};
export const typeColors = (t?: string) => TYPE_COL[(t as CardType) ?? 'normal'] ?? TYPE_COL.normal;

export type CardOpts = {pokemon: number; name?: string; hp?: number; type?: string; holo?: boolean; f: number; rarity?: 'star' | 'circle' | 'diamond' | 'pen'; noTrainer?: boolean};

/** Face d'une carte (84×116) dessinée dans un canevas hors écran (pour pouvoir la retourner / zoomer). */
export function cardCanvas(o: CardOpts): HTMLCanvasElement {
  const cv = document.createElement('canvas');
  cv.width = CARD_W; cv.height = CARD_H;
  const c = cv.getContext('2d')!;
  c.imageSmoothingEnabled = false;
  const [main, light, dark] = typeColors(o.type);
  rbox(c, 0, 0, CARD_W, CARD_H, C.or, C.nuit);
  rect(c, 2, 2, CARD_W - 4, 1, '#fff2a8');
  rect(c, 4, 4, CARD_W - 8, CARD_H - 8, main);
  dither(c, 4, 4, CARD_W - 8, CARD_H - 8, light, 0.25);
  // nom + PV
  const name = (o.name ?? nameFr(o.pokemon)).toUpperCase().slice(0, 12);
  pixText(c, name, 7, 7, C.nuit);
  if (o.hp) { const t = `${o.hp} PV`; pixText(c, t, CARD_W - 7 - textWidth(t), 7, C.rougeFonce); }
  // fenêtre d'illustration
  const ax = 8, ay = 15, aw = CARD_W - 16, ah = 50;
  rect(c, ax - 1, ay - 1, aw + 2, ah + 2, C.orFonce);
  rect(c, ax, ay, aw, ah, light);
  for (let y = 0; y < ah; y++) rect(c, ax, ay + y, aw, 1, y < ah * 0.55 ? (y % 6 < 3 ? '#e8f4ff' : '#d8ecff') : (y % 4 < 2 ? light : main));
  const sp = front(o.pokemon);
  const sc = Math.min(1, (aw - 4) / sp.width, (ah - 2) / sp.height);
  const sw = Math.round(sp.width * sc), sh = Math.round(sp.height * sc);
  c.drawImage(sp, Math.round(ax + aw / 2 - sw / 2), Math.round(ay + ah - sh - 1), sw, sh);
  if (o.holo) {
    c.save(); c.beginPath(); c.rect(ax, ay, aw, ah); c.clip();
    const p = (o.f * 1.4) % 160 - 40;
    for (let k = 0; k < 3; k++) {
      c.globalAlpha = 0.28 - k * 0.07;
      c.fillStyle = [C.blanc, C.lagon, C.rose][k];
      c.beginPath(); c.moveTo(ax + p + k * 8, ay); c.lineTo(ax + p + 14 + k * 8, ay); c.lineTo(ax + p - 20 + k * 8, ay + ah); c.lineTo(ax + p - 34 + k * 8, ay + ah); c.fill();
    }
    c.restore();
    for (let k = 0; k < 4; k++) { const t = (o.f + k * 11) % 44; if (t < 8) sparkle(c, ax + 6 + hash(k * 3 + Math.floor((o.f + k * 11) / 44)) * (aw - 12), ay + 4 + hash(k * 7) * (ah - 8), t < 4 ? 1 : 2, C.blanc); }
  }
  rect(c, ax, ay + ah + 2, aw, 3, C.orFonce);
  // attaques (pictogramme d'énergie, ligne de texte, dégâts)
  for (let k = 0; k < 2; k++) {
    const y = ay + ah + 10 + k * 13;
    circle(c, ax + 4, y + 2, 3, C.nuit); circle(c, ax + 4, y + 2, 2, dark);
    rect(c, ax + 10, y + 1, 34 - k * 8, 3, C.nuit);
    rect(c, ax + 10, y + 6, 22 + k * 6, 1, C.ardoise);
    pixText(c, k ? '60' : '20', ax + aw - 9, y, C.nuit);
  }
  rect(c, ax, CARD_H - 18, aw, 1, C.ardoise);
  for (let k = 0; k < 3; k++) rect(c, ax + 2 + k * 24, CARD_H - 15, 14, 2, C.ardoise);
  // symbole de rareté
  const rx = CARD_W - 11, ry = CARD_H - 11;
  if (o.rarity === 'circle') circle(c, rx, ry, 2, C.nuit);
  else if (o.rarity === 'pen') { // plume en diagonale (pointe en bas à gauche)
    for (let k = 0; k < 5; k++) rect(c, rx - 2 + k, ry + 2 - k, 2, 1, C.nuit);
    rect(c, rx - 3, ry + 3, 1, 1, C.nuit); rect(c, rx + 2, ry - 3, 2, 2, C.rougeFonce);
  } else if (o.rarity === 'diamond') { rect(c, rx - 1, ry - 2, 3, 5, C.nuit); rect(c, rx - 2, ry - 1, 5, 3, C.nuit); }
  else { rect(c, rx, ry - 3, 1, 7, C.nuit); rect(c, rx - 3, ry, 7, 1, C.nuit); rect(c, rx - 1, ry - 1, 3, 3, C.nuit); }
  return cv;
}

/** Dos de carte (création originale de la série : losanges et monogramme « SD »). */
export function cardBackCanvas(accent: string): HTMLCanvasElement {
  const cv = document.createElement('canvas');
  cv.width = CARD_W; cv.height = CARD_H;
  const c = cv.getContext('2d')!;
  rbox(c, 0, 0, CARD_W, CARD_H, C.oceanFonce, C.nuit);
  rect(c, 4, 4, CARD_W - 8, CARD_H - 8, C.ocean);
  for (let y = 6; y < CARD_H - 6; y += 8) for (let x = 6 + ((y / 8) % 2) * 4; x < CARD_W - 6; x += 8) { rect(c, x + 1, y, 1, 3, C.oceanFonce); rect(c, x, y + 1, 3, 1, C.oceanFonce); }
  circle(c, CARD_W / 2, CARD_H / 2, 22, C.nuit);
  circle(c, CARD_W / 2, CARD_H / 2, 20, accent);
  circle(c, CARD_W / 2, CARD_H / 2, 15, C.nuit);
  pixTextC(c, 'SD', CARD_W / 2, CARD_H / 2 - 5, C.or, 2);
  rect(c, 4, 4, CARD_W - 8, 1, C.lagon);
  return cv;
}

/** Dessine un canevas de carte avec un retournement horizontal (flip 0 → 1) et une échelle entière ou non. */
export function drawCard(c: Ctx, face: HTMLCanvasElement, backCv: HTMLCanvasElement, cx: number, cy: number, flip: number, scale = 1) {
  const showFace = flip >= 0.5;
  const sx = Math.abs(Math.cos(flip * Math.PI));
  const w = Math.max(1, Math.round(CARD_W * scale * sx)), h = Math.round(CARD_H * scale);
  rect(c, Math.round(cx - w / 2) + 3, Math.round(cy - h / 2) + 4, w, h, 'rgba(0,0,0,0.35)');
  c.drawImage(showFace ? face : backCv, Math.round(cx - w / 2), Math.round(cy - h / 2), w, h);
}

/** Boîtier de gradation (carte sous plastique + étiquette). */
export function slab(c: Ctx, cx: number, cy: number, label: string, grade: string, k = 1) {
  const w = CARD_W + 14, h = CARD_H + 34;
  const x = Math.round(cx - w / 2), y = Math.round(cy - CARD_H / 2 - 26);
  c.save(); c.globalAlpha = k;
  rect(c, x + 1, y, w - 2, 1, C.nuit); rect(c, x + 1, y + h - 1, w - 2, 1, C.nuit);
  rect(c, x, y + 1, 1, h - 2, C.nuit); rect(c, x + w - 1, y + 1, 1, h - 2, C.nuit);
  rect(c, x + 1, y + 22, w - 2, h - 23, 'rgba(200,236,255,0.18)');
  rect(c, x + 1, y + 1, 2, h - 2, 'rgba(255,255,255,0.35)'); rect(c, x + w - 3, y + 1, 2, h - 2, 'rgba(120,140,200,0.35)');
  rect(c, x + 2, y + 2, w - 4, 20, C.craie);
  rect(c, x + 2, y + 2, w - 4, 2, C.rouge);
  pixText(c, label.toUpperCase().slice(0, 17), x + 5, y + 8, C.nuit);
  pixText(c, grade.toUpperCase().slice(0, 8), x + w - 6 - textWidth(grade.slice(0, 8)), y + 14, C.rougeFonce);
  rect(c, x + 2, y + 22, 1, h - 25, C.blanc);
  c.restore();
}

/** Booster scellé (création originale) 60×96, déchiré au sommet quand tear > 0. */
export function booster(c: Ctx, x: number, y: number, col: string, f: number, tear = 0) {
  x = Math.round(x); y = Math.round(y);
  const w = 60, h = 96;
  rect(c, x + 4, y + 5, w, h, 'rgba(0,0,0,0.35)');
  rect(c, x, y + 6, w, h - 12, C.nuit);
  rect(c, x + 1, y + 7, w - 2, h - 14, col);
  for (let j = 0; j < h - 14; j += 3) dither(c, x + 1, y + 7 + j, w - 2, 1, C.blanc, 0.08 + 0.06 * Math.sin(j / 5 + f / 8));
  const sh = (f * 1.2) % 120 - 30;
  for (let k = 0; k < 6; k++) rect(c, x + 1 + Math.round(sh) + k, y + 7, 1, h - 14, 'rgba(255,255,255,0.35)');
  // sertissage haut / bas
  for (const yy of [y, y + h - 7]) {
    if (yy === y && tear > 0) continue;
    rect(c, x, yy, w, 7, C.nuit); rect(c, x + 1, yy + 1, w - 2, 5, '#c9c6d8');
    for (let i = 0; i < w - 2; i += 2) rect(c, x + 1 + i, yy + 1, 1, 5, '#9a97ae');
  }
  if (tear > 0) {
    const off = Math.round(tear * 40);
    rect(c, x + off, y - Math.round(tear * 20), w, 7, C.nuit); rect(c, x + 1 + off, y + 1 - Math.round(tear * 20), w - 2, 5, '#c9c6d8');
    for (let i = 0; i < w; i += 4) rect(c, x + i, y + 6, 2, 1 + (i % 8 ? 1 : 0), C.nuit);
  }
  // emblème
  circle(c, x + w / 2, y + 44, 17, C.nuit);
  circle(c, x + w / 2, y + 44, 15, C.or);
  circle(c, x + w / 2, y + 44, 11, col);
  pixTextC(c, '?', x + w / 2, y + 39, C.blanc, 2, C.nuit);
  rect(c, x + 8, y + 70, w - 16, 9, C.nuit);
  pixTextC(c, 'BOOSTER', x + w / 2, y + 72, C.or);
}

/** Pièce d'or (8×8) qui tourne. */
export function coin(c: Ctx, x: number, y: number, f: number) {
  const ph = Math.floor(f / 3) % 4, w = [8, 6, 2, 6][ph];
  x = Math.round(x); y = Math.round(y);
  rect(c, x + (8 - w) / 2, y, w, 8, C.nuit);
  if (w > 2) { rect(c, x + (8 - w) / 2 + 1, y + 1, w - 2, 6, C.or); rect(c, x + (8 - w) / 2 + 1, y + 1, 1, 4, '#fff2a8'); }
  else rect(c, x + 3, y + 1, 2, 6, C.orFonce);
}

/** Graphique rétro : courbe qui progresse (progress 0 → 1) sur des valeurs données. Renvoie la pointe. */
export function lineChart(c: Ctx, x: number, y: number, w: number, h: number, values: number[], progress: number, col: string) {
  rbox(c, x, y, w, h, C.craie, C.nuit);
  rect(c, x + 1, y + 1, w - 2, 9, C.ocean);
  const gx = x + 10, gy = y + 16, gw = w - 20, gh = h - 30;
  rect(c, gx - 1, gy, 1, gh + 1, C.nuit); rect(c, gx - 1, gy + gh, gw + 1, 1, C.nuit);
  for (let i = 1; i < 5; i++) dither(c, gx, gy + (i * gh) / 5, gw, 1, C.gris, 0.5);
  const max = Math.max(...values) * 1.05, n = values.length;
  const pt = (t: number) => {
    const u = t * (n - 1), i = Math.min(n - 2, Math.floor(u)), r = u - i;
    const v = n === 1 ? values[0] : values[i] + (values[i + 1] - values[i]) * r;
    return {x: gx + t * gw, y: gy + gh - (v / max) * gh};
  };
  let prev = pt(0);
  const steps = 80;
  for (let k = 1; k <= steps * progress; k++) {
    const p = pt(k / steps);
    line(c, prev.x, prev.y, p.x, p.y, col); line(c, prev.x, prev.y + 1, p.x, p.y + 1, C.nuit);
    prev = p;
  }
  for (let i = 0; i < n; i++) {
    const t = n === 1 ? 0 : i / (n - 1);
    if (t <= progress + 1e-6) { const p = pt(t); rect(c, Math.round(p.x) - 1, Math.round(p.y) - 1, 3, 3, C.nuit); rect(c, Math.round(p.x), Math.round(p.y), 1, 1, C.blanc); }
  }
  return {tip: prev, gx, gy, gw, gh};
}
