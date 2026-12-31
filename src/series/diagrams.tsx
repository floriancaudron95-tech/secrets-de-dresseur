// ─────────────────────────────────────────────────────────────
//  Gabarits « démonstration » (moteur v2) : expliquer une idée par le mouvement, sans carte réelle.
//  fit  — une cartouche qui se remplit : { items: [{label, at?: mot, size? (fraction de la mémoire), color?}], hit?: mot (tout se compresse et rentre), stamps?: [{text, at, ok?}], title?, headline? }
//         si la somme des tailles dépasse 1, le dernier bloc dépasse de la cartouche et tremble jusqu'à `hit`.
//  race — deux Pokémon font la course : { items: [{pokemon, label}, {pokemon, label}], at?: mot (départ), until?: mot (arrivée du second), title? }  (le premier est le lent)
// ─────────────────────────────────────────────────────────────
import React from 'react';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {C, FONT, PX} from '../brand/theme';
import {gridBg, pixTextC, rays, sparkle, stars} from '../engine/art';
import {PixelStage} from '../engine/PixelStage';
import {bounce, dither, easeIn, easeInOut, easeOut, ellipse, hash, lin, mix, rbox, rect, sprite, variant} from '../engine/pixel';
import {Banner, BigText, Flash, pixelOutline, Stamp} from '../ui/kit';
import {front, SceneCtx} from './core';
import {Headline} from './macro';

type Item = {label: string; at?: number; size?: number; color?: string; pokemon?: number};

export const Fit: React.FC<{x: SceneCtx}> = ({x}) => {
  const {s, a, dur} = x;
  const f0 = useCurrentFrame();
  const items: Item[] = s.items ?? [];
  const cols = [C.herbe, C.lagon, C.rose, C.or];
  const ts = items.map((q, k) => x.beat(q.at, 0.1 + k * 0.3));
  const tH = typeof s.hit === 'number' ? x.w(s.hit) : 1e9;
  const sizes = items.map((q) => q.size ?? 0.47), total = sizes.reduce((p, q) => p + q, 0);
  const over = total > 1;
  const IX = 47, IW = 86, IB = 170, IH = 96; // intérieur de la cartouche
  const draw = (c: any, f: number) => {
    gridBg(c, 180, 320, f, C.nuit, '#1b1c3a', 0.2); stars(c, 180, 320, f, 9, 60);
    rays(c, 90, 116, 260, f, f >= tH ? C.or : a.main, 14, f >= tH ? 0.34 : 0.2);
    // corps de la cartouche
    rbox(c, 34, 50, 112, 134, '#b8b5c9', C.nuit);
    rect(c, 36, 52, 108, 2, '#dad8e6'); rect(c, 140, 54, 4, 127, '#8f8ca6'); rect(c, 126, 50, 14, 7, C.nuit);
    for (let i = 0; i < 9; i++) rect(c, 44 + i * 10, 175, 6, 6, '#8f8ca6');
    rbox(c, IX - 3, IB - IH - 3, IW + 6, IH + 6, '#24254a', C.nuit);
    for (let j = 0; j <= 8; j++) rect(c, IX, IB - Math.round((IH * j) / 8), IW, 1, '#34366a');
    if (!s.title && !s.headline) pixTextC(c, 'CARTOUCHE', 84, 62, C.nuit);
    // blocs empilés
    const press = easeInOut(lin(f, tH - 2, tH + 9));
    let base = IB;
    items.forEach((q, k) => {
      const t = ts[k];
      const h = Math.round(IH * mix(sizes[k], over ? sizes[k] / total : sizes[k], press));
      const last = k === items.length - 1;
      if (f < t) return;
      const fall = bounce(lin(f, t, t + 16));
      const shake = over && last && f > t + 16 && press < 1 ? Math.round((hash(Math.floor(f / 2)) - 0.5) * 3) : 0;
      const top = base - h, y = Math.round(mix(-60, top, fall)), col = q.color ?? cols[k % 4];
      rbox(c, IX + shake, y, IW, h, col, C.nuit);
      dither(c, IX + 2 + shake, y + h - 12, IW - 4, 10, C.nuit, 0.25);
      rect(c, IX + 2 + shake, y + 1, IW - 4, 1, 'rgba(255,255,255,0.6)');
      if (c.labels) c.labels.push({text: q.label, x: IX + IW / 2 + shake, y: y + h / 2});
      base -= h;
    });
    if (f >= tH + 6) for (let q = 0; q < 10; q++) sparkle(c, 30 + hash(q * 3 + Math.floor(f / 12)) * 120, 50 + hash(q * 7 + Math.floor(f / 12)) * 130, 1 + (q % 2), q % 2 ? C.or : C.blanc);
  };
  const camera = (f: number) => ({zoom: 1.04 + 0.06 * easeInOut(lin(f, 0, dur)), cx: 90, cy: s.headline ? 125 : s.title ? 139 : 150, shake: (f >= tH && f < tH + 7) || ts.some((t) => f >= t + 6 && f < t + 9) ? 2 : 0});
  // étiquettes en police de titre : positions calculées par le même dessin, à vide
  const nul: any = new Proxy({labels: [] as {text: string; x: number; y: number}[]}, {get: (o: any, k) => (k in o ? o[k] : () => ({addColorStop() {}})), set: () => true});
  draw(nul, f0);
  const cam = camera(f0); // même recentrage que PixelStage : la caméra ne sort jamais du décor
  cam.cy = Math.min(Math.max(cam.cy, 160 / cam.zoom), 320 - 160 / cam.zoom);
  return (
    <AbsoluteFill>
      <PixelStage draw={draw} camera={camera} />
      {nul.labels.map((l: {text: string; x: number; y: number}, k: number) => <div key={k} style={{position: 'absolute', left: 540 + (l.x - cam.cx) * PX * cam.zoom - 300, width: 600, top: 960 + (l.y - cam.cy) * PX * cam.zoom - 45, textAlign: 'center', fontFamily: FONT.titre, fontSize: 72, lineHeight: '90px', color: C.blanc, textShadow: pixelOutline(C.nuit, 6, 6)}}>{l.text}</div>)}
      <Flash at={tH} dur={6} color={C.or} peak={0.4} />
      {s.title ? <Banner from={2} dur={dur - 4} title={s.title} accent={a.main} /> : null}
      {s.headline && (f0 < x.tl.stampFrom - s.from || s.from > x.tl.stampFrom) ? <Headline lines={s.headline} /> : null}
      {(s.stamps ?? []).map((q: {text: string; at?: number; until?: number; ok?: boolean}, k: number) => <Stamp key={k} from={x.beat(q.at, 0.6)} to={typeof q.until === 'number' ? x.w(q.until) : dur - 2} text={q.text} x={540} y={820} size={Math.min(72, Math.floor(820 / q.text.length))} color={q.ok ? C.foret : C.rouge} rot={-7} />)}
    </AbsoluteFill>
  );
};

export const Race: React.FC<{x: SceneCtx}> = ({x}) => {
  const {s, a, dur} = x;
  const items: Item[] = (s.items ?? []).slice(0, 2);
  const tA = x.beat(s.at, 0.1), tB = typeof s.until === 'number' ? Math.max(tA + 14, x.w(s.until)) : tA + 30;
  const draw = (c: any, f: number) => {
    gridBg(c, 180, 320, f, a.dark, C.nuit, 0.25); stars(c, 180, 320, f, 12, 50);
    items.forEach((q, k) => {
      const y = k ? 182 : 112, fast = k === 1;
      rect(c, 0, y - 6, 180, 16, C.nuit); rect(c, 0, y - 5, 180, 14, fast ? a.dark : C.ardoise);
      for (let i = 0; i < 10; i++) rect(c, ((i * 22 - f * (fast && f >= tA ? 6 : 1)) % 220 + 220) % 220 - 20, y + 1, 12, 2, 'rgba(255,255,255,0.35)');
      for (let j = 0; j < 7; j++) for (let i = 0; i < 2; i++) rect(c, 164 + i * 4, y - 5 + j * 2, 4, 2, (i + j) % 2 ? C.blanc : C.nuit);
      const p = fast ? easeIn(lin(f, tA, tB)) : 0.42 * lin(f, tA, tB + 40);
      const cv = front(q.pokemon!), cx = Math.round(mix(30, 142, p));
      if (fast && f > tA && p < 1) for (let i = 0; i < 6; i++) rect(c, cx - 34 - hash(i + f) * 30, y - 40 + i * 7, 18, 1, C.blanc);
      ellipse(c, cx, y, 18, 3, 'rgba(0,0,0,0.4)');
      sprite(c, variant(cv, 'outline', C.nuit, 'f' + q.pokemon + 'o'), cx - Math.round(cv.width / 2) - 1, y - cv.height - 1 - (Math.floor(f / 4) % 2));
      sprite(c, cv, cx - Math.round(cv.width / 2), y - cv.height - (Math.floor(f / 4) % 2));
      if (fast && f >= tB) for (let i = 0; i < 8; i++) sparkle(c, 110 + hash(i + Math.floor(f / 6)) * 66, y - 50 + hash(i * 5 + Math.floor(f / 6)) * 50, 2, i % 2 ? C.or : C.blanc);
    });
  };
  return (
    <AbsoluteFill>
      <PixelStage draw={draw} camera={(f: number) => ({zoom: 1 + 0.05 * easeOut(lin(f, 0, dur)), cx: 90, cy: 160, shake: f >= tB && f < tB + 5 ? 2 : 0})} />
      {s.title ? <Banner from={2} dur={dur - 4} title={s.title} accent={a.main} /> : null}
      {items.map((q, k) => <BigText key={k} text={q.label} x={k ? 250 : 800} y={k ? 850 : 560} size={56} color={k ? C.or : C.craie} from={k ? tB : 4} />)}
    </AbsoluteFill>
  );
};
