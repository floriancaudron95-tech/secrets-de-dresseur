// ─────────────────────────────────────────────────────────────
//  Décors génériques (pixel art original), monde de 180×320 px virtuels.
//  backdrop(c, nom, f) : city, route, sea, night, office, shop, room, stage, mystery, lab
// ─────────────────────────────────────────────────────────────
import {C} from '../brand/theme';
import {BALL, cloud, desk, dock, grassTile, house, person, pixText, pixTextC, plant, ship, stars, tree, water, woodFloor, gridBg, Look} from '../engine/art';
import {box, circle, Ctx, dither, ellipse, hash, line, rbox, rect, sprite, vgrad} from '../engine/pixel';
import {Accent} from './core';

export type BgName = 'city' | 'route' | 'sea' | 'night' | 'office' | 'shop' | 'room' | 'stage' | 'mystery' | 'lab';
export const BG_NAMES: BgName[] = ['city', 'route', 'sea', 'night', 'office', 'shop', 'room', 'stage', 'mystery', 'lab'];

/** Ville au crépuscule (montagne, immeubles, fenêtres qui s'allument). scroll : 0 → 150. */
export function city(c: Ctx, f: number, scroll = 90) {
  vgrad(c, 0, 0, 180, 420, ['#2a1b5a', C.violetFonce, C.violet, C.roseFonce, C.braise, C.or]);
  circle(c, 128, 250 - scroll * 0.2, 14, '#ffe9a6');
  const fy = 300 - scroll * 0.35;
  for (let y = 0; y < 90; y++) { const w = 12 + y * 1.25; rect(c, 60 - w, fy + y, w * 2, 1, '#5b3c8a'); }
  for (let y = 0; y < 18; y++) { const w = 12 + y * 1.25; rect(c, 60 - w, fy + y, w * 2, 1, y % 5 === 4 ? '#c9c3e8' : '#ece9ff'); }
  const by = 360 - scroll * 0.6;
  for (let i = 0; i < 18; i++) {
    const h = 20 + Math.floor(hash(i * 3.3) * 40), w = 10 + Math.floor(hash(i * 1.7) * 8);
    rect(c, i * 11 - 6, by - h, w, h + 200, '#3a2563');
  }
  const ny = 420 - scroll;
  for (let i = 0; i < 9; i++) {
    const h = 40 + Math.floor(hash(i * 9.1) * 70), w = 20 + Math.floor(hash(i * 4.4) * 6);
    const x = i * 21 - 8;
    rect(c, x, ny - h, w, h + 200, C.nuit);
    rect(c, x, ny - h, w, 1, '#5a4a8a');
    for (let yy = ny - h + 4; yy < ny + 60; yy += 6) for (let xx = x + 3; xx < x + w - 3; xx += 5) {
      if (hash(xx * 1.3 + yy * 7.1 + Math.floor(f / 40) * (hash(xx + yy) > 0.9 ? 1 : 0)) > 0.45) rect(c, xx, yy, 2, 3, hash(xx + yy * 3) > 0.8 ? C.lagon : C.or);
    }
  }
}

/** Route herbeuse vue de dessus, avec un dresseur qui marche vers le haut. */
export function route(c: Ctx, f: number, walker = true) {
  for (let j = 0; j < 20; j++) for (let i = 0; i < 12; i++) grassTile(c, i * 16, j * 16, i * 31 + j * 7);
  rect(c, 70, 0, 40, 320, C.sable);
  dither(c, 70, 0, 2, 320, C.brun, 0.5); dither(c, 108, 0, 2, 320, C.brun, 0.5);
  for (const [x, y] of [[4, 20], [150, 60], [4, 120], [152, 170], [6, 230], [150, 260]]) tree(c, x, y);
  for (let j = 0; j < 5; j++) for (let i = 0; i < 4; i++) {
    const x = 20 + i * 12, y = 150 + j * 10;
    rect(c, x, y, 10, 8, C.foret);
    for (let k = 0; k < 3; k++) rect(c, x + 1 + k * 3, y + 1 + ((Math.floor(f / 6) + i + j) % 2), 2, 4, C.herbe);
  }
  if (walker) person(c, 84, 230 - ((f * 0.5) % 120), 'up', f, {hair: C.rouge}, {walk: true});
}

/** Port : ciel, mer, quai et navire qui glisse. */
export function sea(c: Ctx, f: number) {
  vgrad(c, 0, 0, 180, 150, ['#3a2a7a', C.violet, C.roseFonce, C.braise, C.or]);
  circle(c, 40, 120, 16, '#ffe9a6');
  cloud(c, 100 + ((f * 0.1) % 40), 40, 1, '#f6d7e8', '#d6a6c8');
  cloud(c, 10 - ((f * 0.08) % 30), 70, 0.8, '#f6d7e8', '#d6a6c8');
  water(c, 0, 140, 180, 180, f);
  ship(c, 20 + ((f * 0.15) % 60) - 30, 130, 120);
  dock(c, 0, 230, 180, 90);
  for (let i = 0; i < 6; i++) { rect(c, 8 + i * 30, 226, 4, 8, C.brunFonce); rect(c, 8 + i * 30, 226, 4, 1, C.brun); }
}

/** Nuit étoilée sur des toits de maisons. */
export function night(c: Ctx, f: number) {
  vgrad(c, 0, 0, 180, 320, ['#07071a', '#111236', '#1d1d55', '#2a2a6e']);
  stars(c, 180, 200, f, 11, 110);
  circle(c, 140, 50, 12, '#fff3c0'); circle(c, 146, 46, 10, '#111236');
  for (let i = 0; i < 5; i++) house(c, -8 + i * 40, 230 + (i % 2) * 6, i % 2 ? C.ocean : C.rougeFonce, C.nuit);
  dither(c, 0, 220, 180, 100, '#000', 0.35);
  for (let i = 0; i < 5; i++) if (hash(i + Math.floor(f / 50)) > 0.3) rect(c, -4 + i * 40 + 33, 246 + (i % 2) * 6, 3, 2, C.or);
  rect(c, 0, 268, 180, 52, '#1a1a3a');
}

const DEVS: Look[] = [{hair: '#2a1e1a', shirt: C.ocean}, {hair: '#3a2a20', shirt: C.braise}, {hair: '#1a1a22', shirt: C.herbe}, {hair: '#6a3a1a', shirt: C.violet}, {hair: '#2a2a2a', shirt: C.rouge}, {hair: '#4a2a1a', shirt: C.lagon}];
/** Bureau de développeurs (vue de dessus), écrans allumés. */
export function office(c: Ctx, f: number, sign = '') {
  woodFloor(c, 0, 0, 180, 320);
  rect(c, 0, 0, 180, 46, '#3b3f6e'); rect(c, 0, 46, 180, 2, C.nuit);
  rbox(c, 10, 8, 60, 30, '#1b1f4a', C.nuit);
  stars(c, 58, 28, f, 9, 14, 0, 0);
  circle(c, 58, 18, 5, '#fff3c0');
  for (let i = 0; i < 6; i++) rect(c, 14 + i * 9, 26 - Math.floor(hash(i) * 10), 7, 12 + Math.floor(hash(i) * 10), C.nuit);
  rect(c, 39, 8, 2, 30, C.nuit);
  rbox(c, 96, 10, 66, 28, C.craie, C.nuit);
  line(c, 102, 18, 120, 14, C.ocean); line(c, 102, 24, 130, 24, C.rouge); circle(c, 145, 22, 6, C.rose); circle(c, 145, 22, 4, C.craie);
  if (sign) pixText(c, sign.slice(0, 6), 134, 30, C.ocean);
  plant(c, 166, 40); plant(c, 2, 40);
  const spots = [[16, 70], [104, 70], [16, 140], [104, 140], [16, 210], [104, 210]];
  spots.forEach(([x, y], k) => {
    desk(c, x + 14, y, f + k * 13, k === 3 ? C.or : C.lagon);
    const typing = Math.floor((f + k * 5) / 4) % 2;
    person(c, x + 23, y + 22 + typing, 'up', f, DEVS[k]);
  });
}

/** Petite boutique de cartes : étagères de boosters, vitrine, vendeur. */
export function shop(c: Ctx, f: number, a: Accent, sign = '') {
  rect(c, 0, 0, 180, 150, '#4a3070');
  for (let x = 0; x < 180; x += 12) rect(c, x, 0, 1, 150, '#55387e');
  rbox(c, 40, 6, 100, 16, C.or, C.nuit);
  pixTextC(c, (sign || 'CARTES').slice(0, 12), 90, 11, C.nuit);
  const packs = [a.main, C.rouge, C.lagon, C.herbe, C.or, C.violet];
  for (let row = 0; row < 3; row++) {
    const y = 32 + row * 36;
    rect(c, 6, y + 24, 168, 4, C.brun); rect(c, 6, y + 27, 168, 1, C.brunFonce);
    for (let i = 0; i < 11; i++) {
      const x = 10 + i * 15, col = packs[(i + row * 2) % packs.length];
      rect(c, x, y + 4, 11, 20, C.nuit); rect(c, x + 1, y + 5, 9, 18, col);
      dither(c, x + 1, y + 5, 9, 18, C.blanc, 0.18);
      rect(c, x + 1, y + 5, 9, 2, C.craie);
      const sh = (f * 0.6 + i * 9 + row * 17) % 60;
      if (sh < 9) rect(c, x + 1 + Math.floor(sh), y + 6, 1, 16, C.blanc);
    }
  }
  woodFloor(c, 0, 150, 180, 170);
  person(c, 120, 140 + (Math.floor(f / 30) % 2), 'down', f, {hair: '#3a2a20', shirt: a.main});
  // comptoir vitré
  rect(c, 6, 160, 168, 46, C.nuit);
  rect(c, 7, 161, 166, 44, '#b7895a');
  rect(c, 10, 164, 160, 30, '#a8ecff');
  dither(c, 10, 164, 160, 30, C.lagon, 0.4);
  for (let i = 0; i < 9; i++) {
    const x = 16 + i * 17, y = 168 + (i % 2) * 2;
    rect(c, x, y, 11, 15, C.nuit); rect(c, x + 1, y + 1, 9, 13, C.or); rect(c, x + 2, y + 2, 7, 6, packs[i % packs.length]);
  }
  rect(c, 10, 164, 160, 1, C.blanc);
}

/** Chambre d'enfant : télé cathodique, console, lit, poster. */
export function room(c: Ctx, f: number, screen?: (c: Ctx, x: number, y: number, w: number, h: number) => void) {
  rect(c, 0, 0, 180, 130, '#e8d9b5');
  for (let x = 0; x < 180; x += 10) rect(c, x, 0, 4, 130, '#efe4c6');
  rect(c, 0, 128, 180, 3, C.brun);
  rbox(c, 14, 20, 42, 34, '#7fc8f0', C.nuit); cloud(c, 22, 30, 0.6); rect(c, 34, 20, 2, 34, C.nuit);
  rbox(c, 120, 14, 40, 52, C.craie, C.nuit); rect(c, 123, 17, 34, 46, C.ocean);
  sprite(c, BALL, 134, 30, {scale: 1});
  pixTextC(c, 'GO!', 140, 52, C.or);
  rect(c, 0, 131, 180, 189, '#b0464a');
  dither(c, 0, 131, 180, 189, '#c0565a', 0.5);
  rbox(c, 4, 160, 54, 70, C.lagon, C.nuit); rect(c, 6, 162, 50, 16, C.craie);
  tv(c, 64, 92, f, screen);
  person(c, 84, 190, 'up', f, {hair: '#2a1e1a', shirt: C.rouge});
}

/** Télé cathodique 56×46 (création originale). */
export function tv(c: Ctx, x: number, y: number, f: number, screen?: (c: Ctx, x: number, y: number, w: number, h: number) => void) {
  rect(c, x + 4, y + 46, 48, 12, C.brunFonce); rect(c, x + 5, y + 47, 46, 10, C.brun);
  rbox(c, x, y, 56, 46, '#3a3a52', C.nuit);
  rect(c, x + 2, y + 2, 52, 2, '#55557a');
  const sx = x + 5, sy = y + 5, sw = 36, sh = 30;
  rect(c, sx - 1, sy - 1, sw + 2, sh + 2, C.nuit);
  rect(c, sx, sy, sw, sh, '#1d2a3a');
  if (screen) { c.save(); c.beginPath(); c.rect(sx, sy, sw, sh); c.clip(); screen(c, sx, sy, sw, sh); c.restore(); }
  for (let j = 0; j < sh; j += 2) dither(c, sx, sy + j, sw, 1, '#000', 0.18);
  rect(c, sx, sy, sw, 1, 'rgba(255,255,255,0.35)');
  for (let k = 0; k < 3; k++) { circle(c, x + 48, y + 10 + k * 9, 2, C.nuit); circle(c, x + 48, y + 10 + k * 9, 1, '#8a8aa8'); }
  rect(c, x + 45, y + 36, 7, 4, C.nuit);
  line(c, x + 20, y, x + 12, y - 12, C.nuit); line(c, x + 36, y, x + 44, y - 12, C.nuit);
  if (Math.floor(f / 20) % 2) rect(c, x + 46, y + 38, 2, 1, C.rouge);
}

/** Salle d'événement : scène, projecteurs, public. */
export function stage(c: Ctx, f: number, a: Accent, sign = '') {
  rect(c, 0, 0, 180, 320, '#16122e');
  for (let x = 0; x < 180; x += 8) rect(c, x, 0, 4, 150, '#211a44');
  rbox(c, 20, 10, 140, 20, a.main, C.nuit);
  if (sign) pixTextC(c, sign.slice(0, 32), 90, 17, C.nuit);
  rect(c, 0, 150, 180, 22, '#5a3826'); rect(c, 0, 150, 180, 2, '#8c5a3a'); rect(c, 0, 172, 180, 3, C.nuit);
  c.save();
  for (const [x0, ph] of [[10, 0], [170, 2]]) {
    const sway = Math.sin(f / 30 + ph) * 18;
    c.globalAlpha = 0.16; c.fillStyle = C.craie;
    c.beginPath(); c.moveTo(x0, 0); c.lineTo(90 + sway - 24, 172); c.lineTo(90 + sway + 24, 172); c.fill();
  }
  c.restore();
  for (let row = 0; row < 6; row++) for (let i = 0; i < 11; i++) {
    const x = 6 + i * 16 + (row % 2) * 8, y = 190 + row * 22 + (Math.floor((f + i * 7 + row * 3) / 12) % 2);
    circle(c, x, y, 6, row % 2 ? '#2a2550' : '#231f45');
    circle(c, x, y - 1, 5, ['#3a2a20', '#1a1a22', '#6a3a1a', '#2a1e1a'][(i + row) % 4]);
  }
}

/** Fond « dossier secret » : quadrillage, étoiles et halo d'accent. */
export function mystery(c: Ctx, f: number, a: Accent) {
  gridBg(c, 180, 320, f, C.nuit, '#1b1c3a', 0.2);
  stars(c, 180, 320, f, 4, 70);
  dither(c, 20, 50, 140, 160, a.dark, 0.22);
}

/** Archives / labo : étagères de classeurs, lampe, bureau. */
export function lab(c: Ctx, f: number) {
  rect(c, 0, 0, 180, 320, '#2c3156');
  for (let row = 0; row < 4; row++) {
    const y = 10 + row * 38;
    rect(c, 4, y + 30, 172, 4, C.brun);
    for (let i = 0; i < 16; i++) {
      const x = 6 + i * 10 + Math.floor(hash(i + row * 9) * 2);
      const h = 18 + Math.floor(hash(i * 3 + row) * 10);
      const col = [C.rouge, C.ocean, C.or, C.herbe, C.violet, C.craie][Math.floor(hash(i * 7 + row * 5) * 6)];
      box(c, x, y + 30 - h, 8, h, col, C.nuit); rect(c, x + 2, y + 34 - h, 4, 2, C.craie);
    }
  }
  woodFloor(c, 0, 168, 180, 152);
  rect(c, 30, 196, 120, 34, C.nuit); rect(c, 31, 197, 118, 30, '#b7895a');
  circle(c, 128, 190, 6, C.or); dither(c, 100, 176, 56, 30, '#fff2a8', 0.2 + 0.05 * Math.sin(f / 8));
  rect(c, 60, 202, 30, 20, C.craie); for (let k = 0; k < 4; k++) rect(c, 63, 205 + k * 4, 20 - (k % 2) * 6, 1, C.ardoise);
  ellipse(c, 90, 240, 30, 3, 'rgba(0,0,0,0.25)');
}

/** Dessine le décor nommé. */
export function backdrop(c: Ctx, name: string, f: number, a: Accent, opt: {scroll?: number; sign?: string; screen?: (c: Ctx, x: number, y: number, w: number, h: number) => void; walker?: boolean} = {}) {
  switch (name as BgName) {
    case 'city': return city(c, f, opt.scroll ?? 90);
    case 'route': return route(c, f, opt.walker ?? true);
    case 'sea': return sea(c, f);
    case 'night': return night(c, f);
    case 'office': return office(c, f, opt.sign);
    case 'shop': return shop(c, f, a, opt.sign);
    case 'room': return room(c, f, opt.screen);
    case 'stage': return stage(c, f, a, opt.sign);
    case 'lab': return lab(c, f);
    default: return mystery(c, f, a);
  }
}
