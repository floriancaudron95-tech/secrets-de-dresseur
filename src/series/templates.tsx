// ─────────────────────────────────────────────────────────────
//  Gabarits de scène génériques. Chaque scène d'episode.json choisit un « type » ci-dessous
//  et s'ancre sur les mots de la voix off (indices de words.json). Champs : voir TEMPLATES.md.
// ─────────────────────────────────────────────────────────────
import React from 'react';
import {AbsoluteFill, Img, staticFile, useCurrentFrame} from 'remotion';
import {C, FONT, PX} from '../brand/theme';
import {BALL, cartridge, EMOTE, handheld, MIC, person, pixText, pixTextC, rays, sparkle, stars, gridBg, textWidth, Look} from '../engine/art';
import {PixelStage} from '../engine/PixelStage';
import {backOut, bounce, circle, clamp, Ctx, dither, easeIn, easeInOut, easeOut, ellipse, hash, lin, mix, rbox, rect, sprite, variant, vgrad} from '../engine/pixel';
import {Banner, BigText, DialogBox, Flash, NamePlate, pixelOutline, SeriesLogo, SourceTag, Stamp} from '../ui/kit';
import {backdrop, tv} from './backdrops';
import {back, cardPath, front, frNum, icon, nameFr, SceneCtx} from './core';
import {img} from '../engine/assets';
import {Fit, Race} from './diagrams';
import {Macro, Stack} from './macro';
import {booster, CARD_H, CARD_W, cardBackCanvas, cardCanvas, coin, drawCard, lineChart, slab} from './props';

export type T = React.FC<{x: SceneCtx}>;

// ── Aides communes ───────────────────────────────────────────
/** Échelle entière d'un sprite : ×2 pour les petits sprites GBA, ×1 sinon. */
const autoScale = (cv: HTMLCanvasElement, max = 56) => (Math.max(cv.width, cv.height) <= max ? 2 : 1);

type MonOpts = {sil?: string; outline?: string; white?: boolean; alpha?: number; flip?: boolean; scale?: number; jx?: number; backSide?: boolean};
/** Pokémon (sprite officiel) posé par le bas-centre (cx, by). Renvoie sa boîte. */
function mon(c: Ctx, id: number, cx: number, by: number, o: MonOpts = {}) {
  const cv = o.backSide ? back(id) : front(id);
  const s = o.scale ?? autoScale(cv);
  const w = cv.width * s, h = cv.height * s;
  const x = Math.round(cx - w / 2 + (o.jx ?? 0)), y = Math.round(by - h);
  const k = (o.backSide ? 'b' : 'f') + id;
  if (o.outline) sprite(c, variant(cv, 'outline', o.outline, k + 'o' + o.outline), x - s, y - s, {scale: s, flip: o.flip, alpha: o.alpha});
  const im = o.sil ? variant(cv, 'silhouette', o.sil, k + 's' + o.sil) : o.white ? variant(cv, 'white', '#fff', k + 'w') : cv;
  sprite(c, im, x, y, {scale: s, flip: o.flip, alpha: o.alpha});
  return {x, y, w, h};
}
/** Icône de Pokémon tenant dans une case `box` (px virtuels). */
function monIcon(c: Ctx, id: number, cx: number, cy: number, box = 30, o: {dim?: boolean} = {}) {
  const cv = icon(id);
  const s = Math.min(1, box / Math.max(cv.width, cv.height));
  const w = Math.round(cv.width * s), h = Math.round(cv.height * s);
  const im = o.dim ? variant(cv, 'silhouette', C.ardoise, 'i' + id + 'dim') : cv;
  c.drawImage(im, Math.round(cx - w / 2), Math.round(cy - h / 2), w, h);
}
function halo(c: Ctx, cx: number, cy: number, r0: number, col: string, col2: string, level: number) {
  for (let k = 0; k < 3; k++) {
    const rr = r0 - k * Math.round(r0 / 4);
    c.save(); c.beginPath(); c.arc(cx, cy, rr, 0, Math.PI * 2); c.clip();
    dither(c, cx - rr, cy - rr, rr * 2, rr * 2, k % 2 ? col2 : col, level * (0.3 + k * 0.15));
    c.restore();
  }
}
function sparkleRing(c: Ctx, cx: number, cy: number, f: number, rx: number, ry: number, cols: string[], n = 8) {
  for (let q = 0; q < n; q++) {
    const t = (f + q * 7) % 40;
    const ang = q * 2.399 + f / 30;
    sparkle(c, cx + Math.cos(ang) * (rx + t * 0.5), cy + Math.sin(ang) * (ry + t * 0.4), t < 20 ? 2 : 1, cols[q % cols.length]);
  }
}
/** Espaces insécables de la typographie française (pas de « ! » seul en début de ligne). */
const fr = (t: string) => t.replace(/ ([!?:;»])/g, '\u00a0$1').replace(/« /g, '«\u00a0');
const dim = (c: Ctx, level = 0.45) => dither(c, 0, 0, 180, 320, C.nuit, level);
/** Taille du gros texte selon sa longueur (Press Start 2P : 1 caractère ≈ 1 corps). */
const fitSize = (t: string, max = 104, width = 920) => Math.max(36, Math.min(max, Math.floor(width / Math.max(1, t.length))));

const faceCache = new Map<string, HTMLCanvasElement>();
function cardFace(o: {pokemon: number; type?: string; hp?: number; holo?: boolean; name?: string; rarity?: 'star' | 'circle' | 'diamond'}, f: number) {
  if (o.holo) return cardCanvas({...o, f});
  const k = JSON.stringify(o);
  let cv = faceCache.get(k);
  if (!cv) { cv = cardCanvas({...o, f: 0}); faceCache.set(k, cv); }
  return cv;
}
const backCache = new Map<string, HTMLCanvasElement>();
const cardBack = (accent: string) => {
  let cv = backCache.get(accent);
  if (!cv) { cv = cardBackCanvas(accent); backCache.set(accent, cv); }
  return cv;
};


// ── Carte réelle (image officielle, champ « tcg ») ───────────
type Cam = {cx?: number; cy?: number; zoom?: number};
/** Carte réelle en haute définition, posée au-dessus de la scène pixel à l'endroit exact de la carte dessinée.
 *  Reprend le calcul de caméra de PixelStage (sans le tremblement) pour rester calée. */
const RealCard: React.FC<{tcg: string; at: (f: number) => {cx: number; cy: number; flip: number}; camera?: (f: number) => Cam}> = ({tcg, at, camera}) => {
  const f = useCurrentFrame();
  const p = at(f);
  if (p.flip < 0.5) return null;
  const cam = {cx: 90, cy: 160, zoom: 1, ...(camera ? camera(f) : {})};
  const sc = PX * Math.max(cam.zoom ?? 1, 1);
  const hw = 540 / sc, hh = 960 / sc;
  const cx = Math.min(Math.max(cam.cx ?? 90, hw), 180 - hw), cy = Math.min(Math.max(cam.cy ?? 160, hh), 320 - hh);
  const X = 540 + Math.round(-cx * sc) + p.cx * sc, Y = 960 + Math.round(-cy * sc) + p.cy * sc;
  const w = CARD_W * sc, h = CARD_H * sc;
  const sx = Math.abs(Math.cos(p.flip * Math.PI));
  return (
    <Img src={staticFile(cardPath(tcg))} style={{position: 'absolute', left: X - w / 2, top: Y - h / 2, width: w, height: h, borderRadius: 0.045 * w,
      transform: `scaleX(${sx})`, boxShadow: '0 18px 0 rgba(0,0,0,0.35)', imageRendering: 'auto'}} />
  );
};
/** Face « réelle » réduite pour la version pixel (retournement, ombre, boîtier). */
const realFaceCache = new Map<string, HTMLCanvasElement>();
function realFace(tcg: string) {
  let cv = realFaceCache.get(tcg);
  if (!cv) {
    cv = document.createElement('canvas'); cv.width = CARD_W; cv.height = CARD_H;
    const c = cv.getContext('2d')!; c.imageSmoothingEnabled = true; c.drawImage(img(cardPath(tcg)), 0, 0, CARD_W, CARD_H);
    realFaceCache.set(tcg, cv);
  }
  return cv;
}

/** Mention de source optionnelle commune à tous les gabarits : champ « source » (+ « sourceAt »). */
const Source: React.FC<{x: SceneCtx; until?: number}> = ({x, until}) => (x.s.source ? <SourceTag from={x.beat(x.s.sourceAt, 0.25)} to={Math.min(x.dur - 2, until ?? 1e9)} text={x.s.source} y={x.s.sourceY ?? 1150} /> : null);

const Wrap: React.FC<{x: SceneCtx; draw: (c: Ctx, f: number) => void; camera?: (f: number) => {cx?: number; cy?: number; zoom?: number; shake?: number}; sourceUntil?: number; children?: React.ReactNode}> = ({x, draw, camera, sourceUntil, children}) => (
  <AbsoluteFill>
    <PixelStage draw={draw} camera={camera} />
    {children}
    <Source x={x} until={sourceUntil} />
  </AbsoluteFill>
);

// ═════════════════════════════════════════════════════════════
// hook — accroche : objet mystère (Pokémon, carte ou console), révélation sur un mot
// { pokemon? | card?: {pokemon,type,hp,holo, tcg?}, object?: 'pokemon'|'card'|'console', reveal?: mot, glitch?: mot, text?, textAt?: mot }
// ═════════════════════════════════════════════════════════════
export const Hook: T = ({x}) => {
  const {s, a, dur} = x;
  const tR = x.beat(s.reveal, 0.6);
  const tG = typeof s.glitch === 'number' ? x.w(s.glitch) : -999;
  const mode: string = s.object ?? (s.card ? 'card' : s.pokemon ? 'pokemon' : 'console');
  const id: number = s.pokemon ?? s.card?.pokemon ?? 151;
  const zoomOut = Math.min(70, Math.round(dur * 0.5));
  const hookCard = (f: number) => ({cx: 90, cy: 112 + Math.round(Math.sin(f / 9) * 2), flip: easeInOut(lin(f, tR - 8, tR + 6))});
  const draw = (c: Ctx, f: number) => {
    gridBg(c, 180, 320, f, C.nuit, '#1b1c3a', 0.2);
    stars(c, 180, 320, f, 4, 70);
    const on = f >= tR;
    if (f >= tR - 2) {
      const k = easeOut(lin(f, tR - 2, tR + 14));
      rays(c, 90, 112, 260, f, a.main, 16, 0.32 * k);
      halo(c, 90, 112, 56, a.main, a.glow, 0.6 * k);
    }
    const glitch = f >= tG && f < tG + 7;
    const jx = glitch || f < 10 ? Math.round((hash(f) - 0.5) * 6) : 0;
    if (mode === 'card') {
      const face = s.card?.tcg ? realFace(s.card.tcg) : cardFace({type: s.card?.element ?? 'psy', holo: true, hp: s.card?.hp, name: s.card?.name, pokemon: id}, f);
      const p = hookCard(f);
      drawCard(c, face, cardBack(a.main), p.cx + jx, p.cy, p.flip, 1);
    } else if (mode === 'console') {
      handheld(c, 60, 62 + Math.round((1 - easeOut(lin(f, 0, 6))) * 6), (cc, sx, sy, sw, sh) => {
        rect(cc, sx, sy, sw, sh, glitch && f % 2 ? C.gb0 : C.gb3);
        if (f < 4) { for (let i = 0; i < 160; i++) rect(cc, sx + hash(i + f * 9) * sw, sy + hash(i * 3 + f) * sh, 2, 1, C.gb1); return; }
        const cv = front(id);
        const sc = Math.min(1, (sh - 8) / cv.height, (sw - 4) / cv.width);
        const im = on ? variant(cv, 'gb', '#000', 'gb' + id) : variant(cv, 'silhouette', C.gb0, 'gbs' + id);
        const w = Math.round(cv.width * sc), h = Math.round(cv.height * sc);
        cc.drawImage(im, Math.round(sx + sw / 2 - w / 2 + jx), Math.round(sy + sh - h - 1), w, h);
        pixTextC(cc, on ? 'N° ' + String(id).padStart(3, '0') : 'N° ???', sx + sw / 2, sy + 1, C.gb1);
      });
    } else {
      ellipse(c, 90, 152, 34, 5, 'rgba(0,0,0,0.35)');
      mon(c, id, 90, 150 + Math.round(Math.sin(f / 10) * 2), {sil: on ? undefined : '#0b0b1e', outline: on ? a.main : C.ardoise, jx});
      if (!on && Math.floor(f / 10) % 2) pixTextC(c, '?', 90, 60, a.glow, 3, C.nuit);
    }
    if (on) sparkleRing(c, 90, 112, f - tR, 34, 40, [a.glow, C.or], 10);
  };
  const camera = (f: number) => {
    const out = easeOut(lin(f, 0, zoomOut));
    const punch = f >= tR ? 0.18 * Math.max(0, 1 - (f - tR) / 10) : 0;
    return {zoom: mix(2.4, 1.22, out) + 0.1 * easeInOut(lin(f, zoomOut, dur)) + punch, cx: 90, cy: mix(100, 128, out),
      shake: (f >= tG && f < tG + 8) ? 2 : f >= tR && f < tR + 6 ? 1 : 0};
  };
  return (
    <Wrap x={x} draw={draw} camera={camera}>
      {mode === 'card' && s.card?.tcg ? <RealCard tcg={s.card.tcg} at={hookCard} camera={camera} /> : null}
      <Flash at={tR} dur={9} color={a.glow} peak={0.65} />
      {s.text ? <BigText text={s.text} x={540} y={1172} size={fitSize(s.text, 76)} color={C.or} from={x.beat(s.textAt, 0.7)} /> : null}
    </Wrap>
  );
};

// ═════════════════════════════════════════════════════════════
// place — décor + bandeau de lieu/date { bg, title, sub?, at?: mot, sign?, pokemons?: [n…] (défilé d'icônes) }
// ═════════════════════════════════════════════════════════════
export const Place: T = ({x}) => {
  const {s, a, dur} = x;
  const tB = x.beat(s.at, 0.03);
  const parade: number[] = s.pokemons ?? [];
  const draw = (c: Ctx, f: number) => {
    backdrop(c, s.bg ?? 'city', f, a, {scroll: 30 + 110 * easeInOut(lin(f, 0, dur)), sign: s.sign, walker: s.walker});
    parade.slice(0, 8).forEach((id, k) => {
      const px0 = ((f * 0.9 + k * (200 / Math.max(1, parade.length))) % 220) - 20;
      const bob = Math.floor((f + k * 3) / 5) % 2;
      ellipse(c, px0, 184, 9, 2, 'rgba(0,0,0,0.3)');
      monIcon(c, id, px0, 172 - bob, 30);
    });
  };
  const camera = (f: number) => ({zoom: 1.1 - 0.08 * easeInOut(lin(f, 0, dur)), cy: 150});
  return (
    <Wrap x={x} draw={draw} camera={camera}>
      {s.title ? <Banner from={tB} dur={Math.max(20, Math.min(dur - tB - 2, 90))} title={s.title} sub={s.sub} accent={a.main} /> : null}
    </Wrap>
  );
};

// ═════════════════════════════════════════════════════════════
// pokemon — un Pokémon en vedette { pokemon, bg?, silhouette?: bool, reveal?: mot, label?, role?, shiny? }
// ═════════════════════════════════════════════════════════════
export const Pokemon: T = ({x}) => {
  const {s, a, dur} = x;
  const id: number = s.pokemon;
  const tR = s.silhouette ? x.beat(s.reveal, 0.35) : x.beat(s.reveal, 0.06);
  const big = autoScale(front(id)) === 1;
  const draw = (c: Ctx, f: number) => {
    if (s.bg) { backdrop(c, s.bg, f, a, {scroll: 100}); dim(c, 0.4); }
    else { vgrad(c, 0, 0, 180, 320, [C.nuit, a.dark, a.dark, C.nuit]); stars(c, 180, 320, f, 7, 60); }
    const on = f >= tR;
    const k = easeOut(lin(f, tR - 2, tR + 12));
    rays(c, 90, 112, 240, f, on ? a.main : C.ardoise, 14, 0.22 + 0.12 * k);
    halo(c, 90, 112, 52, a.main, a.glow, 0.35 + 0.35 * k);
    ellipse(c, 90, 139, 36, 6, C.nuit); ellipse(c, 90, 138, 34, 5, a.dark);
    const enter = backOut(lin(f, 0, 10));
    const by = 138 - Math.round((1 - enter) * -30) + Math.round(Math.sin(f / 12) * 1.5);
    const white = on && f < tR + 4;
    mon(c, id, 90, by, {sil: on ? undefined : C.nuit, outline: on ? C.nuit : a.glow, white});
    if (on) sparkleRing(c, 90, 108, f - tR, 40, 44, [a.glow, C.or, C.blanc], 9);
  };
  const camera = (f: number) => {
    const punch = f >= tR && s.silhouette ? 0.16 * Math.max(0, 1 - (f - tR) / 10) : 0;
    return {zoom: (big ? 1.3 : 1.12) + 0.1 * easeInOut(lin(f, 0, dur)) + punch, cy: 122};
  };
  const name = (s.label ?? nameFr(id)).toUpperCase();
  return (
    <Wrap x={x} draw={draw} camera={camera}>
      {s.silhouette ? <Flash at={tR} dur={8} color={a.glow} peak={0.6} /> : null}
      {s.nameplate === false ? null : <NamePlate from={tR + 4} to={dur - 3} name={name} role={fr(s.role ?? `N° ${String(id).padStart(4, '0')}`)} y={1068} accent={a.main} />}
    </Wrap>
  );
};

// ═════════════════════════════════════════════════════════════
// card — carte qui se retourne : vraie carte si « tcg » (id pokemontcg.io, ex. 'base1-4', image via scripts/fetch_cards.py), sinon redessinée
// { tcg?, pokemon, element?: 'electrik'|'feu'|…, hp?, holo?, name?, rarity?: 'star'|'circle'|'diamond'|'pen', flip?: mot | false, bg?,
//   slab?: {label, grade}, slabAt?: mot, price?: '5 275 000 $', priceAt?: mot,
//   focus?: [{at: mot, on: 'top'|'corner'|'art'|'card'}]  (gros plan sur un détail de la carte),
//   stamps?: [{text, at: mot, until?: mot, ok?: bool}] }
// ═════════════════════════════════════════════════════════════
export const Card: T = ({x}) => {
  const {s, a, dur} = x;
  const tF = s.flip === false ? -999 : x.beat(s.flip, 0.18);
  const tS = s.slab ? x.beat(s.slabAt, 0.55) : 99999;
  const tP = s.price ? x.beat(s.priceAt, 0.6) : 99999;
  const opts = {pokemon: s.pokemon, type: s.element, hp: s.hp, holo: s.holo ?? true, name: s.name, rarity: s.rarity};
  // gros plans : points de la carte (centre 90, 114 ; 84×116) et zoom associé
  const SPOTS: Record<string, [number, number, number]> = {card: [90, 160, 1], top: [90, 80, 3], corner: [118, 177, 3.2], art: [90, 119, 2.2]}; // détail vers y ≈ 650 px
  const focus: {t: number; spot: [number, number, number]}[] = (s.focus ?? []).map((q: {at?: number; on: string}) => ({t: x.beat(q.at, 0.5), spot: SPOTS[q.on] ?? SPOTS.card}));
  const stamps: {text: string; at?: number; until?: number; ok?: boolean}[] = s.stamps ?? [];
  const cardAt = (f: number) => ({cx: 90, cy: 114 + Math.round((1 - backOut(lin(f, 0, 12))) * 200) + Math.round(Math.sin(f / 14) * 2),
    flip: s.flip === false ? 1 : easeInOut(lin(f, tF - 8, tF + 8))});
  const draw = (c: Ctx, f: number) => {
    if (s.bg) { backdrop(c, s.bg, f, a, {scroll: 100}); dim(c, 0.5); }
    else { gridBg(c, 180, 320, f, C.nuit, '#1b1c3a', 0.2); stars(c, 180, 320, f, 9, 60); }
    const k = easeOut(lin(f, tF, tF + 14));
    rays(c, 90, 112, 260, f, a.main, 14, 0.12 + 0.2 * k);
    halo(c, 90, 112, 64, a.main, a.glow, 0.25 + 0.3 * k);
    const {cy, flip} = cardAt(f);
    drawCard(c, s.tcg ? realFace(s.tcg) : cardFace(opts, f), cardBack(a.main), 90, cy, flip, 1);
    if (f >= tS) slab(c, 90, cy, s.slab.label, s.slab.grade, easeOut(lin(f, tS, tS + 8)));
    if (f >= tF + 8 && opts.holo) for (let q = 0; q < 4; q++) { const t = (f + q * 13) % 50; if (t < 10) sparkle(c, 54 + hash(q * 3 + Math.floor((f + q * 13) / 50)) * 72, cy - 50 + hash(q * 7) * 100, t < 5 ? 1 : 2, C.blanc); }
    if (f >= tP) for (let q = 0; q < 14; q++) {
      const t = f - tP - q * 3; if (t < 0) continue;
      coin(c, 10 + hash(q * 5.3) * 160, -10 + t * (2.2 + hash(q) * 1.4), f + q);
    }
  };
  const camera = (f: number) => {
    const punch = f >= tF ? 0.08 * Math.max(0, 1 - (f - tF) / 10) : 0;
    let [cx, cy, z] = [90, 160, 1 + 0.06 * easeInOut(lin(f, 0, dur))];
    for (const q of focus) {
      const k = easeInOut(lin(f, q.t - 4, q.t + 10));
      if (k > 0) [cx, cy, z] = [mix(cx, q.spot[0], k), mix(cy, q.spot[1], k), mix(z, q.spot[2], k)];
    }
    return {zoom: z + punch, cx, cy};
  };
  return (
    <Wrap x={x} draw={draw} camera={camera} sourceUntil={s.price ? tP - 2 : undefined}>
      {s.tcg ? <RealCard tcg={s.tcg} at={cardAt} camera={camera} /> : null}
      {s.price ? <BigText text={s.price} x={540} y={1162} size={fitSize(s.price, 80)} color={C.or} from={tP} /> : null}
      {stamps.map((st, k) => (
        <Stamp key={k} from={x.beat(st.at, 0.5)} to={typeof st.until === 'number' ? x.w(st.until) : dur - 2} text={st.text} x={540} y={k % 2 ? 1120 : 330}
          size={fitSize(st.text, 60, 760)} color={st.ok ? C.foret : C.rouge} rot={k % 2 ? 5 : -6} />
      ))}
    </Wrap>
  );
};

// ═════════════════════════════════════════════════════════════
// booster — ouverture : { color?, open?: mot, reveal?: mot, rare: n°, type?, hp?, bg? }
// ═════════════════════════════════════════════════════════════
export const Booster: T = ({x}) => {
  const {s, a, dur} = x;
  const tO = x.beat(s.open, 0.3), tR = x.beat(s.reveal, 0.62);
  const col = s.color ?? a.main;
  const draw = (c: Ctx, f: number) => {
    if (s.bg) { backdrop(c, s.bg, f, a, {scroll: 100}); dim(c, 0.5); }
    else { gridBg(c, 180, 320, f, C.nuit, '#1b1c3a', 0.2); stars(c, 180, 320, f, 3, 60); }
    if (f < tR) {
      const shake = f < tO ? Math.round(Math.sin(f * 1.7) * lin(f, tO - 30, tO) * 2) : 0;
      halo(c, 90, 108, 50, a.main, a.glow, 0.3 + 0.3 * lin(f, tO - 20, tO));
      booster(c, 60 + shake, 60, col, f, f >= tO ? easeOut(lin(f, tO, tO + 10)) : 0);
      // cartes qui jaillissent (dos)
      for (let k = 0; k < 5; k++) {
        const t = lin(f, tO + 4 + k * 4, tO + 18 + k * 4);
        if (t <= 0) continue;
        const ang = -Math.PI / 2 + (k - 2) * 0.42;
        const e = easeOut(t);
        drawCard(c, cardBack(a.main), cardBack(a.main), 90 + Math.cos(ang) * 70 * e, 96 + Math.sin(ang) * 46 * e, 0, 0.5);
      }
    } else {
      const k = easeOut(lin(f, tR, tR + 12));
      rays(c, 90, 112, 260, f, a.main, 16, 0.3 * k);
      halo(c, 90, 112, 64, a.main, a.glow, 0.6 * k);
      const face = cardFace({pokemon: s.rare, type: s.element, hp: s.hp, holo: true, rarity: 'star'}, f);
      drawCard(c, face, cardBack(a.main), 90, 116 + Math.round((1 - backOut(lin(f, tR, tR + 10))) * 60), easeInOut(lin(f, tR, tR + 10)), 1);
      sparkleRing(c, 90, 116, f - tR, 50, 64, [a.glow, C.or, C.blanc], 10);
    }
  };
  const camera = (f: number) => ({zoom: 1.02 + 0.06 * easeInOut(lin(f, 0, dur)) + (f >= tR ? 0.1 * Math.max(0, 1 - (f - tR) / 10) : 0), cx: 90, cy: 160, shake: f >= tO && f < tO + 5 ? 1 : 0});
  return (
    <Wrap x={x} draw={draw} camera={camera}>
      <Flash at={tR} dur={8} color={a.glow} peak={0.55} />
    </Wrap>
  );
};

// ═════════════════════════════════════════════════════════════
// counter — chiffre clé qui défile : { value, start? (valeur de départ), prefix?, suffix?, decimals?, at?: mot, until?: mot, label?, coins?: bool, pokemon? }
// (champs réservés par le moteur, à ne pas utiliser dans une scène : id, word, type, music, wipe, sfx, from, dur)
// ═════════════════════════════════════════════════════════════
export const Counter: T = ({x}) => {
  const {s, a, dur} = x;
  const tA = x.beat(s.at, 0.08);
  const tB = typeof s.until === 'number' ? Math.max(tA + 8, x.w(s.until)) : Math.min(dur - 12, tA + 40);
  const f = useCurrentFrame();
  const v0 = s.start ?? 0;
  const v = v0 + (s.value - v0) * easeOut(lin(f, tA, tB));
  const text = `${s.prefix ?? ''}${frNum(f >= tB ? s.value : v, s.decimals ?? 0)}${s.suffix ?? ''}`;
  const finalText = `${s.prefix ?? ''}${frNum(s.value, s.decimals ?? 0)}${s.suffix ?? ''}`;
  const draw = (c: Ctx, fr: number) => {
    gridBg(c, 180, 320, fr, C.nuit, '#1b1c3a', 0.25);
    const done = fr >= tB;
    rays(c, 90, 140, 260, fr, done ? a.main : C.ardoise, 16, done ? 0.3 : 0.12);
    if (s.pokemon) { ellipse(c, 90, 99, 22, 3, 'rgba(0,0,0,0.35)'); mon(c, s.pokemon, 90, 98 + Math.round(Math.sin(fr / 9) * 2), {outline: C.nuit, scale: 1}); }
    if (s.coins) for (let q = 0; q < 22; q++) {
      const t = fr - tA - q * 2; if (t < 0) continue;
      coin(c, 6 + hash(q * 5.3) * 166, -10 + ((t * (2 + hash(q) * 1.5)) % 340), fr + q);
    }
    if (done) sparkleRing(c, 90, 140, fr - tB, 70, 20, [C.or, a.glow], 10);
  };
  const camera = (fr: number) => ({zoom: 1.05 + 0.05 * easeInOut(lin(fr, 0, dur)) + (fr >= tB ? 0.08 * Math.max(0, 1 - (fr - tB) / 8) : 0), shake: fr >= tB && fr < tB + 5 ? 1 : 0});
  return (
    <Wrap x={x} draw={draw} camera={camera}>
      {s.label ? <div style={{position: 'absolute', left: 60, right: 60, top: s.pokemon ? 640 : 520, textAlign: 'center', fontFamily: FONT.jeu, fontWeight: 700, fontSize: 58, color: C.craie, textShadow: pixelOutline(C.nuit, 5, 4), opacity: lin(f, 2, 8)}}>{s.label}</div> : null}
      {f >= 4 ? <BigText text={text} x={540} y={s.pokemon ? 830 : 800} size={fitSize(finalText, 110)} color={f >= tB ? C.or : C.lagon} from={4} /> : null}
      <Flash at={tB} dur={6} color={C.or} peak={0.35} />
    </Wrap>
  );
};

// ═════════════════════════════════════════════════════════════
// chart — courbe : { values: [..], title?, labels?: [début, fin], at?: mot, tip?: 'x 500' }
// ═════════════════════════════════════════════════════════════
export const Chart: T = ({x}) => {
  const {s, a, dur} = x;
  const tA = x.beat(s.at, 0.08);
  const tB = tA + Math.max(30, Math.round((dur - tA) * 0.65));
  const draw = (c: Ctx, f: number) => {
    gridBg(c, 180, 320, f, C.nuit, '#1b1c3a', 0.2);
    const p = easeInOut(lin(f, tA, tB));
    const r = lineChart(c, 12, 58, 156, 100, s.values, p, a.main);
    if (s.title) pixText(c, String(s.title).slice(0, 36), 16, 61, C.blanc);
    if (s.labels) { pixText(c, s.labels[0], 20, 161, C.craie); pixText(c, s.labels[1], 166 - textWidth(s.labels[1]), 161, C.craie); }
    if (p > 0) sparkle(c, r.tip.x, r.tip.y, 1 + (Math.floor(f / 4) % 2), C.or);
  };
  return (
    <Wrap x={x} draw={draw} camera={(f) => ({zoom: 1 + 0.06 * easeInOut(lin(f, 0, dur)), cx: 90, cy: 160})}>
      {s.tip ? <BigText text={s.tip} x={540} y={1130} size={fitSize(s.tip, 84)} color={C.or} from={tB} /> : null}
    </Wrap>
  );
};

// ═════════════════════════════════════════════════════════════
// quote — une personne parle : { name, role, text?, at?: mot, textAt?: mot, bg?: 'stage'|'office'|'lab'|…, look?: {hair, shirt} }
// ═════════════════════════════════════════════════════════════
export const Quote: T = ({x}) => {
  const {s, a, dur} = x;
  const tN = x.beat(s.at, 0.04), tT = x.beat(s.textAt, 0.2);
  const look: Look = s.look ?? {hair: '#2a1e1a', shirt: a.main};
  const draw = (c: Ctx, f: number) => {
    backdrop(c, s.bg ?? 'stage', f, a, {sign: s.sign ?? '', scroll: 100});
    dither(c, 0, 0, 180, 320, C.nuit, 0.15);
    const talk = f >= tT && f < dur - 10 && Math.floor(f / 5) % 2 === 0;
    ellipse(c, 90, 155, 12, 3, 'rgba(0,0,0,0.35)');
    person(c, 84, 138 + (talk ? 1 : 0), 'down', f, look);
    sprite(c, MIC, 96, 142);
  };
  // personnage vers y ≈ 650 px : entre le cartouche (300) et la boîte de dialogue (880)
  return (
    <Wrap x={x} draw={draw} camera={(f) => ({zoom: 2.3 + 0.2 * easeInOut(lin(f, 0, dur)), cx: 92, cy: 160})}>
      <NamePlate from={tN} to={dur - 3} name={String(s.name).toUpperCase()} role={s.role ?? ''} y={300} accent={a.main} />
      {s.text ? <DialogBox from={tT} to={dur - 2} text={fr(s.text)} y={900} /> : null}
    </Wrap>
  );
};

// ═════════════════════════════════════════════════════════════
// console — console portable : { screen: 'title'|'pokemon'|'text'|'glitch'|'menu', lines?: [..], pokemon?, at?: mot, cart?: [couleurA, couleurB] }
// ═════════════════════════════════════════════════════════════
export const Console: T = ({x}) => {
  const {s, a, dur} = x;
  const tA = x.beat(s.at, 0.25);
  const lines: string[] = s.lines ?? [];
  const draw = (c: Ctx, f: number) => {
    gridBg(c, 180, 320, f, a.dark, C.nuit, 0.25);
    stars(c, 180, 320, f, 12, 50);
    halo(c, 90, 100, 60, a.main, a.glow, 0.3);
    const hy = 52 + Math.round((1 - easeOut(lin(f, 0, 10))) * 120);
    if (s.cart) {
      const t = lin(f, 6, 22);
      if (t < 1) cartridge(c, 79, mix(-30, hy - 22, easeIn(t)), s.cart[0] ?? C.rouge, s.cart[1] ?? C.braise);
    }
    handheld(c, 60, hy, (cc, sx, sy, sw, sh) => {
      const on = f >= 22 || !s.cart;
      rect(cc, sx, sy, sw, sh, on ? C.gb3 : '#7a8a3a');
      if (!on) return;
      const mode = s.screen ?? 'title';
      if (mode === 'glitch' || (mode !== 'glitch' && f >= tA && f < tA + 6 && s.glitchAt)) {
        for (let i = 0; i < 60; i++) rect(cc, sx + hash(i + f * 9) * sw, sy + hash(i * 3 + f) * sh, 1 + hash(i) * 6, 1, [C.gb0, C.gb1, C.gb2][i % 3]);
        if (lines[0]) pixTextC(cc, lines[0].slice(0, 9), sx + sw / 2 + Math.round((hash(f) - 0.5) * 4), sy + 14, C.gb0);
        return;
      }
      if (mode === 'pokemon' && s.pokemon) {
        const cv = front(s.pokemon);
        const sc = Math.min(1, (sh - 10) / cv.height, (sw - 4) / cv.width);
        const w = Math.round(cv.width * sc), h = Math.round(cv.height * sc);
        const im = f >= tA ? variant(cv, 'gb', '#000', 'gb' + s.pokemon) : variant(cv, 'silhouette', C.gb0, 'gbs' + s.pokemon);
        cc.drawImage(im, Math.round(sx + sw / 2 - w / 2), Math.round(sy + sh - h - 1), w, h);
        if (lines[0]) pixTextC(cc, lines[0].slice(0, 9), sx + sw / 2, sy + 1, C.gb1);
        return;
      }
      if (mode === 'menu') {
        const sel = f >= tA ? Math.min(lines.length - 1, s.select ?? lines.length - 1) : 0;
        lines.slice(0, 5).forEach((l, k) => pixText(cc, l.slice(0, 8), sx + 5, sy + 3 + k * 6, C.gb0));
        if (Math.floor(f / 8) % 2 || f >= tA) pixText(cc, '>', sx + 1, sy + 3 + sel * 6, C.gb1);
        return;
      }
      // title / text : lignes tapées
      const total = lines.join('').length;
      const shown = mode === 'text' ? Math.floor(lin(f, tA, tA + total * 2) * total) : total;
      let left = shown;
      lines.slice(0, 5).forEach((l, k) => {
        const t = l.slice(0, Math.max(0, left)).slice(0, 9); left -= l.length;
        pixTextC(cc, t, sx + sw / 2, sy + 4 + k * 7, k === 0 ? C.gb0 : C.gb1);
      });
      if (mode === 'title' && Math.floor(f / 10) % 2) pixTextC(cc, 'START', sx + sw / 2, sy + sh - 7, C.gb1);
    });
  };
  return <Wrap x={x} draw={draw} camera={(f) => ({zoom: 1.5 + 0.45 * easeInOut(lin(f, 0, dur)), cy: 92})} />;
};

// ═════════════════════════════════════════════════════════════
// battle — combat façon GBA (interface originale) : { foe, ally, text?, textAt?: mot, hit?: mot, faint?: mot, foeLevel?, allyLevel? }
// ═════════════════════════════════════════════════════════════
export const Battle: T = ({x}) => {
  const {s, a, dur} = x;
  const tH = typeof s.hit === 'number' ? x.w(s.hit) : -999;
  const tF = typeof s.faint === 'number' ? x.w(s.faint) : 99999;
  const tT = x.beat(s.textAt, 0.08);
  const hpBar = (c: Ctx, bx: number, by: number, ratio: number) => {
    rect(c, bx, by, 52, 5, C.nuit); rect(c, bx + 1, by + 1, 50, 3, '#3a3a52');
    const col = ratio > 0.5 ? C.herbe : ratio > 0.2 ? C.or : C.rouge;
    rect(c, bx + 1, by + 1, Math.round(50 * clamp(ratio)), 3, col);
  };
  const draw = (c: Ctx, f: number) => {
    c.save(); c.translate(0, 10);
    vgrad(c, 0, -10, 180, 120, ['#8fd8f8', '#c8f0ff', '#f6f2e4']);
    rect(c, 0, 110, 180, 210, '#b8e07a');
    for (let j = 110; j < 320; j += 6) dither(c, 0, j, 180, 1, '#a0cc68', 0.5);
    // plateformes
    ellipse(c, 128, 86, 34, 8, '#8cba5a'); ellipse(c, 128, 85, 32, 7, '#c9ec98');
    ellipse(c, 54, 152, 40, 9, '#8cba5a'); ellipse(c, 54, 151, 38, 8, '#c9ec98');
    // adversaire
    const hit = f >= tH && f < tH + 12;
    const fall = easeIn(lin(f, tF, tF + 12));
    const enter = easeOut(lin(f, 0, 12));
    if (fall < 1) {
      c.save(); c.beginPath(); c.rect(0, 0, 180, 86); c.clip();
      mon(c, s.foe, 128 + Math.round((1 - enter) * 80) + (hit ? Math.round((hash(f) - 0.5) * 4) : 0), 84 + Math.round(fall * 60), {white: hit && f % 4 < 2, scale: 1});
      c.restore();
    }
    // allié (de dos)
    mon(c, s.ally, 54 - Math.round((1 - enter) * 80), 152 + Math.round(Math.sin(f / 8)), {backSide: true, scale: autoScale(back(s.ally), 48)});
    // encarts PV (création originale)
    const foeRatio = f < tH ? 1 : mix(1, s.foeHpAfter ?? (tF < 99999 ? 0 : 0.35), easeOut(lin(f, tH + 4, tH + 24)));
    rbox(c, 6, 34, 78, 24, C.craie, C.nuit); rect(c, 7, 35, 76, 2, a.main);
    pixText(c, nameFr(s.foe).toUpperCase().slice(0, 10), 10, 39, C.nuit); pixText(c, `N${s.foeLevel ?? 50}`, 68, 39, C.ardoise);
    hpBar(c, 26, 48, foeRatio); pixText(c, 'PV', 10, 48, C.rougeFonce);
    rbox(c, 92, 100, 78, 28, C.craie, C.nuit); rect(c, 93, 101, 76, 2, a.main);
    pixText(c, nameFr(s.ally).toUpperCase().slice(0, 10), 96, 105, C.nuit); pixText(c, `N${s.allyLevel ?? 50}`, 154, 105, C.ardoise);
    hpBar(c, 114, 114, 1); pixText(c, 'PV', 96, 114, C.rougeFonce);
    if (hit) for (let q = 0; q < 6; q++) sparkle(c, 128 + (hash(q + f) - 0.5) * 40, 60 + (hash(q * 3 + f) - 0.5) * 40, 2, C.or);
    c.restore();
  };
  // comme sur GBA, la boîte de texte recouvre le bas de la scène (pieds du Pokémon allié)
  return (
    <Wrap x={x} draw={draw} camera={(f) => ({zoom: 1.08, cx: 90, cy: 150, shake: f >= tH && f < tH + 6 ? 2 : 0})}>
      {s.text ? <DialogBox from={tT} to={dur - 2} text={fr(s.text)} y={1000} /> : null}
      <Flash at={tH} dur={5} color="#fff" peak={0.5} />
    </Wrap>
  );
};

// ═════════════════════════════════════════════════════════════
// myth — rumeur puis verdict : { claim, verdict: 'FAUX'|'VRAI'|'RUMEUR'…, at?: mot, bg?, ok?: bool (verdict vert) }
// ═════════════════════════════════════════════════════════════
export const Myth: T = ({x}) => {
  const {s, a, dur} = x;
  const tV = x.beat(s.at, 0.7);
  const draw = (c: Ctx, f: number) => {
    backdrop(c, s.bg ?? 'night', f, a, {scroll: 100});
    dim(c, 0.3);
    const px0 = s.pokemon ? 62 : 84;
    ellipse(c, px0 + 6, 141, 12, 3, 'rgba(0,0,0,0.35)');
    person(c, px0, 124, 'down', f, {hair: C.brun, shirt: C.rouge});
    const em = f < tV ? EMOTE['?'] : EMOTE['!'];
    sprite(c, em, px0 + 2, 104 + (Math.floor(f / 10) % 2));
    if (s.pokemon) {
      const k = easeOut(lin(f, 6, 18));
      for (let q = 0; q < 3; q++) circle(c, px0 + 16 + q * 5, 118 - q * 4, 1 + q, C.craie);
      mon(c, s.pokemon, 118, 138, {alpha: 0.9 * k, sil: f < tV ? a.dark : undefined, outline: f < tV ? a.glow : C.nuit, scale: 1});
    }
  };
  // scène entre y ≈ 250 et 870 px : la boîte de dialogue occupe 880 → 1100
  return (
    <Wrap x={x} draw={draw} camera={(f) => ({zoom: 1.6 + 0.12 * easeInOut(lin(f, 0, dur)), cx: 90, cy: 150})}>
      <DialogBox from={3} to={dur - 2} text={fr(`« ${s.claim} »`)} y={880} />
      <Stamp from={tV} text={s.verdict} x={540} y={520} size={fitSize(s.verdict, 64, 700)} color={s.ok ? C.foret : C.rouge} rot={-7} />
    </Wrap>
  );
};

// ═════════════════════════════════════════════════════════════
// compare — 2 ou 3 éléments côte à côte : { items: [{pokemon?, label, value?, at?: mot}], title? }
// ═════════════════════════════════════════════════════════════
export const Compare: T = ({x}) => {
  const {s, a, dur} = x;
  const items: {pokemon?: number; label: string; value?: string; at?: number}[] = (s.items ?? []).slice(0, 3);
  const n = Math.max(1, items.length);
  const xs = n === 1 ? [90] : n === 2 ? [52, 128] : [38, 90, 142];
  const zoom = n === 3 ? 1.08 : 1.3;
  const vx = (vxp: number) => 540 + (vxp - 90) * PX * zoom; // abscisse vidéo d'un point virtuel
  const ts = items.map((it, k) => x.beat(it.at, 0.06 + k * (0.6 / n)));
  const f = useCurrentFrame();
  const draw = (c: Ctx, fr: number) => {
    gridBg(c, 180, 320, fr, C.nuit, '#1b1c3a', 0.2);
    items.forEach((it, k) => {
      const t = backOut(lin(fr, ts[k], ts[k] + 10));
      if (t <= 0) return;
      const cx = xs[k];
      halo(c, cx, 76, 28, k % 2 ? C.lagon : a.main, a.glow, 0.35 * t);
      ellipse(c, cx, 101, 22, 4, C.nuit); ellipse(c, cx, 100, 20, 3, a.dark);
      if (it.pokemon) mon(c, it.pokemon, cx, 100 - Math.round((1 - t) * 30) + Math.round(Math.sin(fr / 10 + k) * 1.5), {outline: C.nuit, scale: n === 3 ? 1 : autoScale(front(it.pokemon), 34)});
    });
    if (n === 2) pixTextC(c, 'VS', 90, 70, C.or, 2, C.nuit);
  };
  // Pokémon entre y ≈ 300 et 800 px, étiquettes dessous (830 → 1150)
  return (
    <Wrap x={x} draw={draw} camera={(fr) => ({zoom: zoom + 0.04 * easeInOut(lin(fr, 0, dur)), cx: 90, cy: 120})}>
      {s.title ? <Banner from={2} dur={dur - 4} title={s.title} accent={a.main} /> : null}
      {items.map((it, k) => {
        const op = lin(f, ts[k] + 4, ts[k] + 10);
        return (
          <div key={k} style={{position: 'absolute', left: vx(xs[k]) - 160, width: 320, top: n === 3 ? 760 : 850, textAlign: 'center', opacity: op}}>
            <div style={{fontFamily: FONT.jeu, fontWeight: 700, fontSize: n === 3 ? 44 : 56, color: C.craie, textShadow: pixelOutline(C.nuit, 5, 4), lineHeight: 1.1}}>{it.label}</div>
            {it.value ? <div style={{marginTop: 22, fontFamily: FONT.titre, fontSize: n === 3 ? 34 : 44, color: C.or, textShadow: pixelOutline(C.nuit, 5, 5), whiteSpace: 'nowrap'}}>{it.value}</div> : null}
          </div>
        );
      })}
    </Wrap>
  );
};

// ═════════════════════════════════════════════════════════════
// grid — grille de Pokémon (Pokédex) : { pokemons: [..], highlight?: n°, at?: mot, title? }
// ═════════════════════════════════════════════════════════════
export const Grid: T = ({x}) => {
  const {s, a, dur} = x;
  const ids: number[] = (s.pokemons ?? []).slice(0, 16);
  const cols = ids.length <= 9 ? 3 : 4;
  const cell = cols === 3 ? 38 : 32;
  const rows = Math.ceil(ids.length / cols);
  const x0 = 90 - (cols * cell) / 2, y0 = 110 - (rows * cell + 24) / 2 + 18;
  const tA = x.beat(s.at, 0.6);
  const hi = ids.indexOf(s.highlight ?? -1);
  const appear = Math.max(12, Math.round(Math.min(tA, dur) * 0.6));
  const draw = (c: Ctx, f: number) => {
    gridBg(c, 180, 320, f, '#7a1c2c', '#8f2638', 0.3);
    rbox(c, x0 - 6, y0 - 18, cols * cell + 12, rows * cell + 24, C.craie, C.nuit);
    rect(c, x0 - 5, y0 - 17, cols * cell + 10, 10, a.main);
    pixTextC(c, String(s.title ?? 'POKÉDEX').slice(0, 26), 90, y0 - 14, C.nuit);
    ids.forEach((id, k) => {
      const i = k % cols, j = Math.floor(k / cols);
      const t = backOut(lin(f, (k / ids.length) * appear, (k / ids.length) * appear + 6));
      if (t <= 0) return;
      const cx = x0 + i * cell + cell / 2, cy = y0 + j * cell + cell / 2;
      const isHi = k === hi && f >= tA;
      rbox(c, x0 + i * cell + 1, y0 + j * cell + 1, cell - 2, cell - 2, isHi ? a.main : '#dfe6f5', C.nuit);
      monIcon(c, id, cx, cy - Math.round((1 - t) * 6), cell - 10, {dim: hi >= 0 && f >= tA && !isHi});
      pixTextC(c, String(id).padStart(3, '0'), cx, y0 + j * cell + cell - 7, C.ardoise);
    });
    if (hi >= 0 && f >= tA) {
      const i = hi % cols, j = Math.floor(hi / cols);
      const bx = x0 + i * cell, by = y0 + j * cell;
      if (Math.floor((f - tA) / 6) % 2 === 0) { rect(c, bx - 1, by - 1, cell + 2, 2, C.or); rect(c, bx - 1, by + cell - 1, cell + 2, 2, C.or); rect(c, bx - 1, by, 2, cell, C.or); rect(c, bx + cell - 1, by, 2, cell, C.or); }
    }
  };
  const camera = (f: number) => {
    if (hi < 0 || f < tA) return {zoom: 1, cx: 90, cy: 160};
    const i = hi % cols, j = Math.floor(hi / cols);
    const k = easeInOut(lin(f, tA, tA + 14));
    return {zoom: mix(1, 2.1, k), cx: mix(90, x0 + i * cell + cell / 2, k), cy: mix(160, y0 + j * cell + cell / 2 + 12, k)};
  };
  return <Wrap x={x} draw={draw} camera={camera} />;
};

// ═════════════════════════════════════════════════════════════
// tv — anime à la télé (chambre, téléviseur cathodique) : { pokemon?, at?: mot (allumage), title?, sub? }
// ═════════════════════════════════════════════════════════════
export const Tv: T = ({x}) => {
  const {s, a, dur} = x;
  const tA = x.beat(s.at, 0.12);
  const draw = (c: Ctx, f: number) => {
    backdrop(c, 'room', f, a, {screen: (cc, sx, sy, sw, sh) => {
      if (f < tA) { for (let i = 0; i < 120; i++) rect(cc, sx + hash(i + f * 7) * sw, sy + hash(i * 5 + f) * sh, 2, 1, hash(i + f) > 0.5 ? C.gris : C.grisFonce); return; }
      vgrad(cc, sx, sy, sw, sh, [a.glow, a.main]);
      if (s.pokemon) {
        const cv = front(s.pokemon);
        const sc = Math.min(1, (sh - 4) / cv.height, (sw - 4) / cv.width);
        const w = Math.round(cv.width * sc), h = Math.round(cv.height * sc);
        cc.drawImage(cv, Math.round(sx + sw / 2 - w / 2), Math.round(sy + sh - h - 1 + Math.sin(f / 6)), w, h);
      } else sprite(cc, BALL, sx + sw / 2 - 6, sy + sh / 2 - 6);
    }});
  };
  const camera = (f: number) => {
    const k = easeInOut(lin(f, Math.max(0, tA - 4), tA + 30));
    return {zoom: mix(1.15, 3.2, k), cx: mix(90, 87, k), cy: mix(150, 112, k)};
  };
  return (
    <Wrap x={x} draw={draw} camera={camera}>
      {s.title ? <Banner from={Math.max(2, tA + 6)} dur={Math.max(20, dur - tA - 10)} title={s.title} sub={s.sub} accent={a.main} /> : null}
    </Wrap>
  );
};

// ═════════════════════════════════════════════════════════════
// outro — conclusion puis carte de fin : { question, card?: mot, pokemon?, verdict?, ok?: bool, bg? }
// ═════════════════════════════════════════════════════════════
export const Outro: T = ({x}) => {
  const {s, a, ep} = x;
  const pEnd = typeof s.card === 'number' ? Math.max(12, x.w(s.card)) : 36;
  const star: number | undefined = s.pokemon;
  const draw = (c: Ctx, f: number) => {
    if (f < pEnd) {
      backdrop(c, s.bg ?? 'night', f, a, {scroll: 100});
      dim(c, 0.3);
      ellipse(c, 90, 141, 12, 3, 'rgba(0,0,0,0.35)');
      person(c, 84, 124, 'down', f, {hair: C.brun, shirt: a.main});
      sprite(c, EMOTE['…'], 86, 104);
      return;
    }
    gridBg(c, 180, 320, f, '#1d1240', '#2a1a58', 0.25);
    stars(c, 180, 320, f, 33, 80);
    // Pokémon entre le logo (≈ y 420) et la question (y 1050) : pied à y virtuel 170 (≈ y 1020 vidéo)
    const cy = 152 + Math.round(Math.sin(f / 10) * 3);
    halo(c, 90, cy - 16, 40, a.main, a.glow, 0.5 + 0.15 * Math.sin(f / 6));
    if (star) {
      const b = bounce(lin(f, pEnd, pEnd + 16));
      ellipse(c, 90, 171, 18, 3, 'rgba(0,0,0,0.35)');
      mon(c, star, 90, 170 - Math.round((1 - b) * 40), {outline: C.nuit});
    } else sprite(c, BALL, 84, 144);
    sparkleRing(c, 90, cy - 16, f - pEnd, 40, 30, [a.glow, C.or], 6);
  };
  const End: React.FC = () => {
    const f = useCurrentFrame();
    if (f < pEnd) return null;
    const k = f - pEnd;
    return (
      <>
        <div style={{position: 'absolute', left: 0, right: 0, top: 300, display: 'flex', justifyContent: 'center', transform: `scale(${backOut(lin(k, 0, 10))})`}}>
          <SeriesLogo scale={1.15} />
        </div>
        <div style={{position: 'absolute', left: 60, right: 60, top: 1050, textAlign: 'center', opacity: lin(k, 6, 12), fontFamily: FONT.jeu, fontWeight: 700, fontSize: s.question.length > 40 ? 48 : s.question.length > 26 ? 56 : 66, lineHeight: 1.15, color: C.craie, textShadow: pixelOutline(C.nuit, 5, 4)}}>
          {s.question}
        </div>
        <div style={{position: 'absolute', left: 0, right: 0, top: 1210, display: 'flex', justifyContent: 'center', opacity: lin(k, 14, 20)}}>
          <div style={{fontFamily: FONT.jeu, fontWeight: 700, fontSize: 44, color: C.nuit, background: C.or, padding: '14px 28px', border: `${PX}px solid ${C.nuit}`, boxShadow: `${PX}px ${PX}px 0 ${C.nuit}`}}>Dis-le en commentaire !</div>
        </div>
        <div style={{position: 'absolute', left: 0, right: 0, top: 1360, textAlign: 'center', opacity: lin(k, 22, 28), fontFamily: FONT.titre, fontSize: 28, color: C.lagon}}>ABONNE-TOI POUR D'AUTRES SECRETS</div>
      </>
    );
  };
  return (
    <Wrap x={x} draw={draw} camera={(f) => (f < pEnd ? {zoom: 1.9, cx: 92, cy: 120} : {zoom: 1})}>
      {s.verdict ? <Stamp from={2} to={pEnd} text={s.verdict} x={540} y={560} size={fitSize(s.verdict, 52, 720)} color={s.ok ? C.foret : C.rouge} rot={-7} /> : null}
      <End />
    </Wrap>
  );
};

export const TEMPLATES: Record<string, T> = {
  hook: Hook, place: Place, pokemon: Pokemon, card: Card, booster: Booster, counter: Counter, chart: Chart,
  quote: Quote, console: Console, battle: Battle, myth: Myth, compare: Compare, grid: Grid, tv: Tv, outro: Outro, macro: Macro, stack: Stack, fit: Fit, race: Race,
};
export const TEMPLATE_NAMES = Object.keys(TEMPLATES);
/** Hauteur d'une carte (export utile aux tests). */
export const _CARD_H = CARD_H;
