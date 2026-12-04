// ─────────────────────────────────────────────────────────────
//  Bibliothèque d'art pixel ORIGINAL de la série (décors, objets, personnages).
//  Les Pokémon eux-mêmes proviennent des sprites officiels (voir public/pokemon).
// ─────────────────────────────────────────────────────────────
import {C} from '../brand/theme';
import {box, circle, Ctx, dither, ellipse, hash, line, px, rbox, rect, Sprite, sprite, vgrad} from './pixel';

// ── Personnages (vue de dessus, 12×16) ───────────────────────
const PERSON_PAL = {o: C.nuit, H: '#5a3a2a', S: '#ffd2a8', k: C.nuit, T: C.ocean, P: C.encre, B: '#3a2a2a', c: C.rouge, w: C.blanc};
export const PERSON_DOWN: Sprite = {pal: PERSON_PAL, rows: [
  '....oooo....',
  '..ooHHHHoo..',
  '.oHHHHHHHHo.',
  '.oHHHHHHHHo.',
  '.oHHSSSSHHo.',
  '.oHSkSSkSHo.',
  '.oHSSSSSSHo.',
  '..oSSSSSSo..',
  '...oooooo...',
  '..oTTTTTTo..',
  '.oSTTTTTTSo.',
  '.oSTTTTTTSo.',
  '..oTTTTTTo..',
  '..oPPPPPPo..',
  '..oPPooPPo..',
  '..oBBooBBo..',
]};
export const PERSON_UP: Sprite = {pal: PERSON_PAL, rows: [
  '....oooo....',
  '..ooHHHHoo..',
  '.oHHHHHHHHo.',
  '.oHHHHHHHHo.',
  '.oHHHHHHHHo.',
  '.oHHHHHHHHo.',
  '.oHHHHHHHHo.',
  '..oHHHHHHo..',
  '...oooooo...',
  '..oTTTTTTo..',
  '.oSTTTTTTSo.',
  '.oSTTTTTTSo.',
  '..oTTTTTTo..',
  '..oPPPPPPo..',
  '..oPPooPPo..',
  '..oBBooBBo..',
]};
export const PERSON_SIDE: Sprite = {pal: PERSON_PAL, rows: [
  '...oooo.....',
  '..oHHHHoo...',
  '.oHHHHHHHo..',
  '.oHHHHHHHHo.',
  '.oHHHHHSSSo.',
  '.oHHHHSSkSo.',
  '.oHHHHSSSSo.',
  '..oHHSSSSo..',
  '...oooooo...',
  '...oTTTTo...',
  '...oTSTTo...',
  '...oTSTTo...',
  '...oTTTTo...',
  '...oPPPPo...',
  '...oPooPo...',
  '...oBoBBo...',
]};
/** Casquette : on recolore le haut des cheveux. */
export const CAP_PAL = (cap: string) => ({H: cap});

export type Look = {hair?: string; shirt?: string; pants?: string; skin?: string};
export function person(c: Ctx, x: number, y: number, dir: 'down' | 'up' | 'side', f: number, look: Look = {}, o: {flip?: boolean; walk?: boolean} = {}) {
  const s = dir === 'down' ? PERSON_DOWN : dir === 'up' ? PERSON_UP : PERSON_SIDE;
  const pal = {H: look.hair ?? PERSON_PAL.H, T: look.shirt ?? PERSON_PAL.T, P: look.pants ?? PERSON_PAL.P, S: look.skin ?? PERSON_PAL.S};
  const key = JSON.stringify(pal);
  const bob = o.walk ? (Math.floor(f / 4) % 2) : 0;
  // ombre portée
  ellipse(c, x + 6, y + 16, 4, 1, 'rgba(0,0,0,0.28)');
  sprite(c, s, x, y - bob, {pal, palKey: key, flip: o.flip});
}

// ── Bulles d'émotion (9×9) ───────────────────────────────────
const EMO_PAL = {o: C.nuit, w: C.blanc, r: C.rouge, b: C.ocean, y: C.or};
export const EMOTE: Record<string, Sprite> = {
  '!': {pal: EMO_PAL, rows: ['.ooooooo.', 'owwwrwwwo', 'owwwrwwwo', 'owwwrwwwo', 'owwwrwwwo', 'owwwwwwwo', 'owwwrwwwo', '.ooo.ooo.', '....o....']},
  '?': {pal: EMO_PAL, rows: ['.ooooooo.', 'owwbbbwwo', 'owbwwwbwo', 'owwwwbwwo', 'owwwbwwwo', 'owwwwwwwo', 'owwwbwwwo', '.ooo.ooo.', '....o....']},
  '♪': {pal: EMO_PAL, rows: ['.ooooooo.', 'owwwrrrwo', 'owwwrwrwo', 'owwwrwrwo', 'owrrrrrwo', 'owrrwrrwo', 'owwwwwwwo', '.ooo.ooo.', '....o....']},
  '…': {pal: EMO_PAL, rows: ['.ooooooo.', 'owwwwwwwo', 'owwwwwwwo', 'owwwwwwwo', 'owbwbwbwo', 'owwwwwwwo', 'owwwwwwwo', '.ooo.ooo.', '....o....']},
};

// ── Étincelles ────────────────────────────────────────────────
export function sparkle(c: Ctx, x: number, y: number, size: number, col: string = C.blanc) {
  x = Math.round(x); y = Math.round(y);
  if (size <= 0) return;
  px(c, x, y, col);
  for (let i = 1; i <= size; i++) {
    px(c, x + i, y, col); px(c, x - i, y, col); px(c, x, y + i, col); px(c, x, y - i, col);
  }
  if (size >= 3) { px(c, x + 1, y + 1, col); px(c, x - 1, y - 1, col); px(c, x + 1, y - 1, col); px(c, x - 1, y + 1, col); }
}
/** Ciel étoilé qui scintille. */
export function stars(c: Ctx, w: number, h: number, f: number, seed = 1, n = 90, ox = 0, oy = 0) {
  for (let i = 0; i < n; i++) {
    const x = Math.floor(hash(i * 3.3 + seed) * w + ox) % w, y = Math.floor(hash(i * 7.7 + seed * 2) * h + oy) % h;
    const tw = hash(i * 1.9 + seed) * 6.28;
    const v = Math.sin(f / 9 + tw);
    if (v > 0.75 && i % 5 === 0) sparkle(c, x, y, 1, C.craie);
    else px(c, x, y, v > 0 ? C.brume : C.ardoise);
  }
}

// ── Console portable (création originale, sans logo) 60×98 ──
export function handheld(c: Ctx, x: number, y: number, screen?: (c: Ctx, sx: number, sy: number, sw: number, sh: number) => void, body = '#cfcbe0') {
  x = Math.round(x); y = Math.round(y);
  const o = C.nuit, shade = '#a29ebb', light = '#ecebf5';
  rbox(c, x, y, 60, 98, body, o);
  rect(c, x + 56, y + 2, 3, 94, shade);           // flanc droit
  rect(c, x + 2, y + 94, 56, 3, shade);           // bas
  rect(c, x + 2, y + 1, 54, 1, light);
  rect(c, x + 4, y + 3, 52, 1, shade);            // rainure haute
  // cadre d'écran
  rbox(c, x + 5, y + 7, 50, 44, '#565878', o);
  rect(c, x + 6, y + 48, 48, 2, '#46486a');
  circle(c, x + 9, y + 24, 1, C.rouge);            // voyant
  rect(c, x + 8, y + 23, 1, 1, '#ff9a9a');
  // écran
  const sx = x + 14, sy = y + 11, sw = 36, sh = 34;
  rect(c, sx - 1, sy - 1, sw + 2, sh + 2, o);
  rect(c, sx, sy, sw, sh, C.gb3);
  if (screen) {
    c.save();
    c.beginPath(); c.rect(sx, sy, sw, sh); c.clip();
    screen(c, sx, sy, sw, sh);
    c.restore();
  }
  // croix directionnelle
  const dx = x + 8, dy = y + 62;
  rect(c, dx + 4, dy, 5, 13, o); rect(c, dx, dy + 4, 13, 5, o);
  rect(c, dx + 5, dy + 1, 3, 11, '#3b3a52'); rect(c, dx + 1, dy + 5, 11, 3, '#3b3a52');
  px(c, dx + 6, dy + 6, '#2a293f');
  // boutons A / B
  for (const [bx, by] of [[x + 44, y + 63], [x + 36, y + 68]]) {
    circle(c, bx, by, 4, o); circle(c, bx, by, 3, '#b7376e'); px(c, bx - 1, by - 2, '#e86a9e');
  }
  // select / start
  for (const bx of [x + 21, x + 31]) { rect(c, bx, y + 82, 7, 3, o); rect(c, bx + 1, y + 83, 5, 1, '#7d7a96'); }
  // haut-parleur
  for (let i = 0; i < 5; i++) line(c, x + 42 + i * 3, y + 92, x + 47 + i * 3, y + 82, shade);
}

// ── Cartouche (22×26) ────────────────────────────────────────
export function cartridge(c: Ctx, x: number, y: number, labelA: string, labelB: string, glow = 0) {
  x = Math.round(x); y = Math.round(y);
  const o = C.nuit;
  if (glow > 0) dither(c, x - 3, y - 3, 28, 32, C.or, glow * 0.5);
  rect(c, x, y, 22, 26, o);
  rect(c, x + 1, y + 1, 20, 24, '#b8b5c9');
  rect(c, x + 17, y + 1, 4, 3, o);                 // encoche
  rect(c, x + 1, y + 1, 16, 1, '#dad8e6');
  rect(c, x + 20, y + 4, 1, 21, '#8f8ca6');
  // étiquette
  rect(c, x + 3, y + 5, 16, 13, o);
  rect(c, x + 4, y + 6, 14, 11, labelA);
  rect(c, x + 4, y + 13, 14, 4, labelB);
  circle(c, x + 11, y + 10, 2, C.blanc); rect(c, x + 9, y + 10, 5, 1, o);
  // stries
  for (let i = 0; i < 4; i++) rect(c, x + 5 + i * 3, y + 21, 2, 3, '#8f8ca6');
}

// ── Cadenas (14×16) ──────────────────────────────────────────
export const PADLOCK: Sprite = {pal: {o: C.nuit, g: C.or, d: C.orFonce, l: '#fff2a8', s: '#9a9ab0', S: '#d7d7e4'}, rows: [
  '....oooooo....',
  '...oSSSSSSo...',
  '..oSsoooosSo..',
  '..oSo....oSo..',
  '..oSo....oSo..',
  '..oSo....oSo..',
  'oooooooooooooo',
  'ollllllllllldo',
  'olggggggggggdo',
  'olgggoooogggdo',
  'olgggooooggddo',
  'olggggoogggddo',
  'olggggoogggddo',
  'olgggggggggddo',
  'oldddddddddddo',
  'oooooooooooooo',
]};

// ── Escargot & fusée (graphique des ventes) ──────────────────
export const SNAIL: Sprite = {pal: {o: C.nuit, s: C.sable, d: C.brun, y: '#a8e06a', g: C.foret, k: C.nuit}, rows: [
  '......oooo.......',
  '....oossddoo.....',
  '...osssooddso....',
  '..osddsoosdso....',
  '..osdsooodsdso.o.',
  '..osdssssdsdsooyo',
  '...osddddddsoyyko',
  '...oossssssoyyyo.',
  '..oyyyyyyyyyyyo..',
  '.ogggggggggggo...',
  '..ooooooooooo....',
]};
export const ROCKET: Sprite = {pal: {o: C.nuit, w: C.craie, r: C.rouge, b: C.lagon, g: C.grisFonce, y: C.or, f: C.braise}, rows: [
  '....oo....',
  '...orro...',
  '..orrrro..',
  '..owwwwo..',
  '.owwbbwwo.',
  '.owbbbbwo.',
  '.owwbbwwo.',
  '.owwwwwwo.',
  '.owwwwwwo.',
  'orowwwworo',
  'orrowworro',
  'orrowworro',
  'ooooggoooo',
  '...oyyo...',
  '...oyfo...',
  '....ff....',
]};

// ── Micro (interview) ────────────────────────────────────────
export const MIC: Sprite = {pal: {o: C.nuit, g: '#9a99b0', l: '#d9d8e6', d: '#5b5a72', b: C.encre}, rows: [
  '..oooo..',
  '.olgggo.',
  'olglgggo',
  'oglglgdo',
  'olglgdgo',
  'oglgdgdo',
  '.ogdgdo.',
  '..oooo..',
  '...ob...',
  '...ob...',
  '...ob...',
  '...ob...',
  '..obbo..',
  '.obbbbo.',
]};

// ── Nuages ───────────────────────────────────────────────────
export function cloud(c: Ctx, x: number, y: number, s = 1, col: string = C.blanc, shade = '#cfd6f2') {
  const parts = [[0, 4, 6], [7, 0, 8], [16, 3, 7], [23, 6, 5], [10, 6, 7]];
  for (const [dx, dy, rr] of parts) circle(c, x + dx * s, y + dy * s + 1, Math.round(rr * s), shade);
  for (const [dx, dy, rr] of parts) circle(c, x + dx * s, y + dy * s, Math.round(rr * s), col);
}

// ── Sol / tuiles ─────────────────────────────────────────────
export function grassTile(c: Ctx, x: number, y: number, seed: number) {
  rect(c, x, y, 16, 16, C.herbe);
  for (let i = 0; i < 5; i++) {
    const gx = x + Math.floor(hash(seed * 9 + i) * 14) + 1, gy = y + Math.floor(hash(seed * 5 + i * 3) * 13) + 2;
    px(c, gx, gy, C.foret); px(c, gx + 1, gy - 1, C.foret); px(c, gx + 2, gy, C.foret);
  }
  if (hash(seed * 1.3) > 0.8) { px(c, x + 6, y + 6, C.rouge); px(c, x + 5, y + 7, C.craie); px(c, x + 7, y + 7, C.craie); px(c, x + 6, y + 8, C.craie); }
}
export function tree(c: Ctx, x: number, y: number) {
  ellipse(c, x + 8, y + 22, 7, 2, 'rgba(0,0,0,0.25)');
  rect(c, x + 6, y + 14, 4, 8, C.brunFonce); rect(c, x + 7, y + 14, 2, 7, C.brun);
  circle(c, x + 8, y + 9, 8, C.nuit);
  circle(c, x + 8, y + 9, 7, C.foretFonce);
  circle(c, x + 7, y + 8, 6, C.foret);
  circle(c, x + 6, y + 6, 3, C.herbe);
  px(c, x + 5, y + 5, C.herbeClair);
}
export function water(c: Ctx, x: number, y: number, w: number, h: number, f: number) {
  rect(c, x, y, w, h, C.ocean);
  for (let j = 0; j < h; j += 6) for (let i = 0; i < w; i += 10) {
    const ph = Math.floor(f / 8 + i * 0.3 + j * 0.7) % 4;
    const xx = x + i + ((j / 6) % 2) * 5 + ph;
    rect(c, xx, y + j + 2, 3, 1, C.lagon);
    if (ph === 1) px(c, xx + 1, y + j + 1, C.blanc);
  }
}

// ── Maison / bâtiment (vue 3/4 façon RPG) ────────────────────
export function house(c: Ctx, x: number, y: number, roof: string = C.rouge, roofDark: string = C.rougeFonce) {
  rect(c, x, y + 10, 40, 22, C.nuit);
  rect(c, x + 1, y + 11, 38, 20, C.craie);
  rect(c, x + 1, y + 27, 38, 4, C.sable);
  // toit
  for (let i = 0; i < 12; i++) rect(c, x - 2 + 0, y + i, 44, 1, i % 3 === 0 ? roofDark : roof);
  rect(c, x - 2, y - 1, 44, 1, C.nuit); rect(c, x - 2, y + 12, 44, 1, C.nuit);
  // porte & fenêtres
  box(c, x + 16, y + 19, 8, 12, C.brun, C.nuit);
  px(c, x + 22, y + 25, C.or);
  for (const wx of [x + 4, x + 29]) { box(c, wx, y + 16, 8, 7, C.lagon, C.nuit); rect(c, wx + 1, y + 17, 3, 2, C.blanc); }
}
export function office(c: Ctx, x: number, y: number, w = 64, h = 60) {
  rect(c, x, y, w, h, C.nuit);
  rect(c, x + 1, y + 1, w - 2, h - 2, '#cfc6b2');
  rect(c, x + 1, y + 1, w - 2, 6, '#5a5f8c');
  for (let j = 0; j < 4; j++) for (let i = 0; i < 5; i++) {
    const wx = x + 5 + i * 11, wy = y + 11 + j * 11;
    box(c, wx, wy, 8, 7, (i + j) % 3 === 0 ? C.or : C.lagon, C.nuit);
  }
  box(c, x + w / 2 - 6, y + h - 13, 12, 12, C.encre, C.nuit);
}

// ── Bureau de développement (vue de dessus) ──────────────────
export function woodFloor(c: Ctx, x: number, y: number, w: number, h: number) {
  rect(c, x, y, w, h, '#9a6a45');
  for (let j = 0; j < h; j += 5) {
    rect(c, x, y + j, w, 1, '#7d5236');
    for (let i = (j / 5) % 2 ? 0 : 12; i < w; i += 24) rect(c, x + i, y + j, 1, 5, '#7d5236');
    dither(c, x, y + j + 2, w, 1, '#a8784f', 0.5);
  }
}
/** Bureau avec écran cathodique, vu de dessus/face. */
export function desk(c: Ctx, x: number, y: number, f: number, glow: string = C.lagon, on = true) {
  x = Math.round(x); y = Math.round(y);
  rect(c, x, y + 10, 30, 12, C.nuit);
  rect(c, x + 1, y + 11, 28, 10, '#b7895a');
  rect(c, x + 1, y + 11, 28, 2, '#d3a873');
  // écran cathodique
  rect(c, x + 7, y - 4, 16, 15, C.nuit);
  rect(c, x + 8, y - 3, 14, 13, '#e3dcc6');
  rect(c, x + 10, y - 1, 10, 8, C.nuit);
  if (on) {
    rect(c, x + 10, y - 1, 10, 8, '#16324a');
    for (let k = 0; k < 3; k++) {
      const len = 2 + Math.floor(hash(k * 7 + Math.floor(f / 6)) * 6);
      rect(c, x + 11, y + 1 + k * 2, len, 1, glow);
    }
    if (Math.floor(f / 15) % 2) px(c, x + 11 + 7, y + 5, C.blanc);
  }
  // clavier
  rect(c, x + 8, y + 13, 14, 4, C.nuit);
  rect(c, x + 9, y + 14, 12, 2, '#cfc9b6');
  rect(c, x + 24, y + 14, 3, 4, C.nuit);              // souris
}
export function plant(c: Ctx, x: number, y: number) {
  box(c, x + 2, y + 8, 8, 6, C.braise, C.nuit);
  circle(c, x + 6, y + 5, 5, C.nuit);
  circle(c, x + 6, y + 5, 4, C.foret);
  px(c, x + 4, y + 3, C.herbe); px(c, x + 7, y + 2, C.herbe); px(c, x + 8, y + 5, C.herbe);
}

// ── ROM / mémoire ────────────────────────────────────────────
const BYTE_COLS = [C.ocean, C.lagon, C.violet, C.ardoise, C.foret, C.encre, '#33507a'];
export function memoryGrid(c: Ctx, x: number, y: number, cols: number, rows: number, cell: number, f: number, seed = 3) {
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
    const hsh = hash(i * 13.1 + j * 71.7 + seed);
    const flick = hash(i + j * 3 + Math.floor(f / 5) * 17) > 0.985;
    rect(c, x + i * cell, y + j * cell, cell - (cell > 2 ? 1 : 0), cell - (cell > 2 ? 1 : 0), flick ? C.lagon : BYTE_COLS[Math.floor(hsh * BYTE_COLS.length)]);
  }
}

// ── Enveloppe, carte postale, boîte aux lettres, camionnette ─
export function envelope(c: Ctx, x: number, y: number, col: string = C.craie) {
  box(c, x, y, 14, 10, col, C.nuit);
  line(c, x + 1, y + 1, x + 7, y + 5, C.nuit); line(c, x + 12, y + 1, x + 7, y + 5, C.nuit);
  rect(c, x + 10, y + 6, 2, 2, C.rouge);
}
export function postcard(c: Ctx, x: number, y: number, seed: number) {
  const cols = [C.craie, '#fff3c4', '#dff1ff', '#ffe0ef'];
  box(c, x, y, 10, 7, cols[Math.floor(hash(seed) * 4)], C.nuit);
  rect(c, x + 6, y + 2, 2, 2, [C.rouge, C.ocean, C.foret][Math.floor(hash(seed * 3) * 3)]);
  rect(c, x + 2, y + 2, 3, 1, C.ardoise); rect(c, x + 2, y + 4, 2, 1, C.ardoise);
}
export function postbox(c: Ctx, x: number, y: number) {
  rect(c, x + 2, y + 14, 8, 10, C.nuit); rect(c, x + 4, y + 14, 4, 10, C.grisFonce);
  rbox(c, x, y, 12, 16, C.rouge, C.nuit);
  rect(c, x + 1, y + 1, 10, 2, '#ff7a7a');
  rect(c, x + 2, y + 5, 8, 2, C.nuit);
  rect(c, x + 9, y + 3, 1, 12, C.rougeFonce);
}
export function van(c: Ctx, x: number, y: number, dir: 1 | -1 = 1) {
  // vue de dessus, orientée horizontalement
  ellipse(c, x + 13, y + 13, 13, 2, 'rgba(0,0,0,0.25)');
  rbox(c, x, y, 26, 13, C.craie, C.nuit);
  const cab = dir === 1 ? x + 18 : x + 1;
  rect(c, cab, y + 2, 7, 9, C.rouge);
  rect(c, dir === 1 ? cab + 4 : cab, y + 3, 3, 7, C.lagon);
  rect(c, x + 3, y + 5, 12, 3, C.rouge);
}
/** Camion du port (vue 3/4, 46×30), cabine à droite. */
export function truck(c: Ctx, x: number, y: number, shake = 0) {
  x = Math.round(x + shake); y = Math.round(y);
  ellipse(c, x + 23, y + 28, 24, 3, 'rgba(0,0,0,0.3)');
  // caisse
  rect(c, x, y, 30, 22, C.nuit);
  rect(c, x + 1, y + 1, 28, 20, '#f2f0e8');
  rect(c, x + 1, y + 1, 28, 3, '#ffffff');
  rect(c, x + 1, y + 17, 28, 4, '#d6d3c6');
  for (let i = 0; i < 4; i++) rect(c, x + 6 + i * 6, y + 5, 1, 11, '#d6d3c6');
  // cabine
  rect(c, x + 29, y + 6, 16, 16, C.nuit);
  rect(c, x + 30, y + 7, 14, 14, C.ocean);
  rect(c, x + 30, y + 7, 14, 2, '#5b8ee8');
  rect(c, x + 35, y + 9, 8, 5, C.lagon); rect(c, x + 36, y + 10, 3, 1, C.blanc);
  rect(c, x + 31, y + 9, 3, 7, C.oceanFonce);
  rect(c, x + 44, y + 16, 2, 3, C.or);
  // châssis et roues
  rect(c, x + 1, y + 21, 44, 3, C.nuit);
  for (const wx of [x + 9, x + 37]) { circle(c, wx, y + 24, 4, C.nuit); circle(c, wx, y + 24, 2, C.grisFonce); px(c, wx, y + 24, C.gris); }
}
/** Paquebot (vue 3/4) : coque, ponts, cheminées. */
export function ship(c: Ctx, x: number, y: number, w: number) {
  // superstructure
  rect(c, x + 24, y - 14, w - 60, 16, C.nuit);
  rect(c, x + 25, y - 13, w - 62, 14, C.craie);
  for (let i = x + 28; i < x + w - 40; i += 6) rect(c, i, y - 9, 3, 3, C.ocean);
  for (const fx of [x + 48, x + 76]) { rect(c, fx, y - 30, 10, 17, C.nuit); rect(c, fx + 1, y - 29, 8, 15, C.rouge); rect(c, fx + 1, y - 29, 8, 4, C.nuit); }
  // coque
  rect(c, x, y, w, 30, C.nuit);
  rect(c, x + 1, y + 1, w - 2, 19, C.blanc);
  rect(c, x + 1, y + 1, w - 2, 2, '#dfe6f5');
  rect(c, x + 1, y + 20, w - 2, 9, C.oceanFonce);
  rect(c, x + 1, y + 20, w - 2, 1, C.rouge);
  for (let i = 8; i < w - 8; i += 9) { circle(c, x + i, y + 11, 2, C.nuit); circle(c, x + i, y + 11, 1, C.lagon); }
  // proue effilée
  for (let k = 0; k < 30; k++) rect(c, x + w - 1 + Math.floor(k / 3), y + k, 20, 1, k < 1 ? C.nuit : C.ocean);
}
export function dock(c: Ctx, x: number, y: number, w: number, h: number) {
  rect(c, x, y, w, h, '#a9774a');
  for (let i = 0; i < w; i += 6) rect(c, x + i, y, 1, h, '#7d5236');
  rect(c, x, y + h - 1, w, 1, C.nuit);
}

// ── Magazine (couverture originale) ──────────────────────────
export function magazine(c: Ctx, x: number, y: number, w: number, h: number, f: number) {
  rect(c, x + 3, y + 3, w, h, 'rgba(0,0,0,0.35)');
  rect(c, x, y, w, h, C.nuit);
  rect(c, x + 1, y + 1, w - 2, h - 2, C.or);
  rect(c, x + 1, y + 1, w - 2, Math.round(h * 0.22), C.rouge);
  // éclats manga
  const cx = x + w / 2, cy = y + h * 0.62;
  for (let k = 0; k < 16; k++) {
    const a = (k / 16) * Math.PI * 2 + f / 40;
    line(c, cx, cy, cx + Math.cos(a) * w, cy + Math.sin(a) * w, k % 2 ? C.braise : '#ffe27a');
  }
  rect(c, x, y, w, 1, C.nuit); rect(c, x, y + h - 1, w, 1, C.nuit); rect(c, x, y, 1, h, C.nuit); rect(c, x + w - 1, y, 1, h, C.nuit);
  rect(c, x + 1, y + 1, 3, h - 2, C.rougeFonce);
}

// ── Flammes ──────────────────────────────────────────────────
export function flames(c: Ctx, x: number, y: number, w: number, hmax: number, f: number, seed = 1) {
  for (let i = 0; i < w; i++) {
    const n = hash(i * 0.7 + seed) * 0.5 + 0.5 * Math.sin(i * 0.45 + f * 0.5 + seed) * 0.5 + 0.5 * hash(i + Math.floor(f / 2) * 31);
    const hh = Math.round(hmax * (0.35 + 0.65 * n));
    rect(c, x + i, y - hh, 1, hh, C.rouge);
    rect(c, x + i, y - Math.round(hh * 0.7), 1, Math.round(hh * 0.7), C.braise);
    rect(c, x + i, y - Math.round(hh * 0.35), 1, Math.round(hh * 0.35), C.or);
  }
}

// ── Rayons de lumière (révélations) ──────────────────────────
export function rays(c: Ctx, cx: number, cy: number, rad: number, f: number, col: string, n = 12, level = 0.5) {
  c.save();
  c.globalAlpha = level;
  c.fillStyle = col;
  for (let k = 0; k < n; k++) {
    const a = (k / n) * Math.PI * 2 + f / 60;
    c.beginPath();
    c.moveTo(cx, cy);
    c.lineTo(cx + Math.cos(a - 0.09) * rad, cy + Math.sin(a - 0.09) * rad);
    c.lineTo(cx + Math.cos(a + 0.09) * rad, cy + Math.sin(a + 0.09) * rad);
    c.fill();
  }
  c.restore();
}

/** Fond « dossier secret » : quadrillage sombre tramé. */
export function gridBg(c: Ctx, w: number, h: number, f: number, base: string = C.nuit, lineCol: string = C.encre, scroll = 0.25) {
  rect(c, 0, 0, w, h, base);
  const o = Math.floor(f * scroll) % 10;
  for (let x = -10 + o; x < w; x += 10) rect(c, x, 0, 1, h, lineCol);
  for (let y = -10 + o; y < h; y += 10) rect(c, 0, y, w, 1, lineCol);
}

/** Lignes de vitesse type manga. */
export function speedLines(c: Ctx, cx: number, cy: number, w: number, h: number, f: number, col: string, n = 36) {
  for (let k = 0; k < n; k++) {
    const a = (k / n) * Math.PI * 2 + hash(k) * 0.2;
    const r0 = 40 + hash(k * 3 + Math.floor(f / 2)) * 40;
    line(c, cx + Math.cos(a) * r0, cy + Math.sin(a) * r0, cx + Math.cos(a) * (w + h), cy + Math.sin(a) * (w + h), col);
  }
}

/** Fenêtre de graphique rétro. */
export function chartFrame(c: Ctx, x: number, y: number, w: number, h: number) {
  rbox(c, x, y, w, h, C.craie, C.nuit);
  rect(c, x + 1, y + 1, w - 2, 9, C.ocean);
  rect(c, x + 8, y + 16, 1, h - 26, C.nuit);
  rect(c, x + 8, y + h - 10, w - 16, 1, C.nuit);
  for (let i = 1; i < 5; i++) dither(c, x + 9, y + 16 + i * ((h - 26) / 5), w - 18, 1, C.gris, 0.5);
}

export function bgVignette(c: Ctx, w: number, h: number, col = '#000', level = 0.35) {
  dither(c, 0, 0, w, 6, col, level); dither(c, 0, h - 6, w, 6, col, level);
  dither(c, 0, 0, 4, h, col, level); dither(c, w - 4, 0, 4, h, col, level);
}

export {vgrad};

// ── Police pixel 3×5 (textes dessinés dans les scènes) ──────
const GLYPHS: Record<string, string> = {
  A: '010101111101101', B: '110101110101110', C: '011100100100011', D: '110101101101110', E: '111100110100111',
  F: '111100110100100', G: '011100101101011', H: '101101111101101', I: '111010010010111', J: '001001001101010',
  K: '101101110101101', L: '100100100100111', M: '101111111101101', N: '110101101101101', O: '010101101101010',
  P: '110101110100100', Q: '010101101110011', R: '110101110101101', S: '011100010001110', T: '111010010010010',
  U: '101101101101111', V: '101101101101010', W: '101101111111101', X: '101101010101101', Y: '101101010010010',
  Z: '111001010100111', '0': '111101101101111', '1': '010110010010111', '2': '110001010100111', '3': '110001010001110',
  '4': '101101111001001', '5': '111100110001110', '6': '011100111101111', '7': '111001010010010', '8': '111101111101111',
  '9': '111101111001110', '?': '110001010000010', '!': '010010010000010', '#': '101111101111101', '.': '000000000000010',
  ':': '000010000010000', '-': '000000111000000', '/': '001001010100100', '%': '101001010100101', '+': '000010111010000',
  "'": '010010000000000', ' ': '000000000000000', '×': '000101010101000', '°': '010101010000000',
  '(': '010100100100010', ')': '010001001001010', '$': '011110010011110', '€': '011100110100011', ',': '000000000010100',
  '=': '000111000111000', '<': '001010100010001', '>': '100010001010100', '"': '101101000000000', '&': '010101010101011',
  '«': '000011110011000', '»': '000110011110000', '*': '000101010101000', '_': '000000000000111', '·': '000000010000000',
};
const DEACCENT: Record<string, string> = {É: 'E', È: 'E', Ê: 'E', À: 'A', Â: 'A', Ç: 'C', Ô: 'O', Û: 'U', Ù: 'U', Î: 'I', Ï: 'I'};
export function textWidth(t: string, scale = 1) { return (t.length * 4 - 1) * scale; }
export function pixText(c: Ctx, t: string, x: number, y: number, col: string, scale = 1, shadow?: string) {
  t = t.toUpperCase();
  if (shadow) pixText(c, t, x + scale, y + scale, shadow, scale);
  c.fillStyle = col;
  [...t].forEach((ch, k) => {
    const g = GLYPHS[DEACCENT[ch] ?? ch] ?? GLYPHS['?'];
    for (let i = 0; i < 15; i++) if (g[i] === '1') c.fillRect(Math.round(x) + (k * 4 + (i % 3)) * scale, Math.round(y) + Math.floor(i / 3) * scale, scale, scale);
    if (DEACCENT[ch] && ch !== 'Ç') c.fillRect(Math.round(x) + (k * 4 + 1) * scale, Math.round(y) - 2 * scale, scale, scale);
  });
}
export function pixTextC(c: Ctx, t: string, cx: number, y: number, col: string, scale = 1, shadow?: string) {
  pixText(c, t, cx - textWidth(t, scale) / 2, y, col, scale, shadow);
}

// ── Balle de capture (dessin original) 12×12 ────────────────
export const BALL: Sprite = {pal: {o: C.nuit, r: C.rouge, l: '#ff8a8a', w: C.blanc, g: C.gris}, rows: [
  '...oooooo...',
  '..orrrrrro..',
  '.orllrrrrro.',
  'orrlrrrrrrro',
  'orrrrrrrrrro',
  'oooooowooooo',
  'oooooowooooo',
  'owwwwwwwwwgo',
  'owwwwwwwwwgo',
  '.owwwwwwwgo.',
  '..owwwwggo..',
  '...oooooo...',
]};

/** Image officielle recadrée sur ses pixels opaques (cache). */
const trimCache = new Map<string, HTMLCanvasElement>();
export function trim(im: HTMLImageElement | HTMLCanvasElement, key: string): HTMLCanvasElement {
  let cv = trimCache.get(key);
  if (cv) return cv;
  const t = document.createElement('canvas');
  t.width = im.width; t.height = im.height;
  const tc = t.getContext('2d')!;
  tc.drawImage(im, 0, 0);
  const d = tc.getImageData(0, 0, t.width, t.height).data;
  let x0 = t.width, y0 = t.height, x1 = 0, y1 = 0;
  for (let y = 0; y < t.height; y++) for (let x = 0; x < t.width; x++) if (d[(y * t.width + x) * 4 + 3] > 0) {
    x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y);
  }
  cv = document.createElement('canvas');
  cv.width = Math.max(1, x1 - x0 + 1); cv.height = Math.max(1, y1 - y0 + 1);
  cv.getContext('2d')!.drawImage(t, -x0, -y0);
  trimCache.set(key, cv);
  return cv;
}
