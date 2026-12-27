// ─────────────────────────────────────────────────────────────
//  Gabarits « image réelle » (moteur v2) : la vraie carte en grand, filmée comme un objet.
//  macro — caméra continue sur une carte réelle : vue entière puis gros plans, cadre de visée, décodage lettre à lettre.
//  { tcg, headline?: [2 lignes max] (lisible sans le son dès l'image 0), start?: [x,y,l,h],
//    spots?: [{at: mot, rect?: [x,y,l,h] (fractions de l'image ; absent = carte entière), text?, textAt?: mot, sub?, letters?: [mots], frame?: bool}] }
//  stack — éventail de vraies cartes : { cards: [{tcg, at?: mot, label?}] (2 à 5), title? }
// ─────────────────────────────────────────────────────────────
import React from 'react';
import {AbsoluteFill, Img, staticFile, useCurrentFrame} from 'remotion';
import {C, FONT, PX} from '../brand/theme';
import {gridBg, rays, stars} from '../engine/art';
import {img} from '../engine/assets';
import {PixelStage} from '../engine/PixelStage';
import {backOut, easeInOut, easeOut, lin, mix} from '../engine/pixel';
import {BigText, pixelOutline, SourceTag} from '../ui/kit';
import {cardPath, SceneCtx} from './core';

type Rect = [number, number, number, number];
type Spot = {at?: number; rect?: Rect; text?: string; textAt?: number; sub?: string; letters?: number[]; frame?: boolean};
const FULL: Rect = [0, 0, 1, 1];
/** Zone utile de l'image : au-dessus des sous-titres, sous l'en-tête des réseaux. */
const VIEW = {cx: 540, w: 940};

const Bg: React.FC<{x: SceneCtx}> = ({x}) => (
  <PixelStage draw={(c, f) => { gridBg(c, 180, 320, f, C.nuit, '#1b1c3a', 0.2); stars(c, 180, 320, f, 9, 60); rays(c, 90, 108, 260, f, x.a.main, 14, 0.26); }} />
);

export const Headline: React.FC<{lines: string[]; y?: number}> = ({lines, y = 236}) => (
  <div style={{position: 'absolute', left: 30, right: 30, top: y, textAlign: 'center'}}>
    {lines.slice(0, 2).map((l, k) => (
      <div key={k} style={{fontFamily: FONT.titre, fontSize: Math.min(66, Math.floor(960 / Math.max(1, l.length))), lineHeight: 1.45, color: k ? C.or : C.blanc, textShadow: pixelOutline(C.nuit, 7, 6), whiteSpace: 'nowrap'}}>{l}</div>
    ))}
  </div>
);

export const Macro: React.FC<{x: SceneCtx}> = ({x}) => {
  const f = useCurrentFrame();
  const {s, a, dur} = x;
  const im = img(cardPath(s.tcg));
  const ratio = im.height / im.width;
  const head: string[] | undefined = s.headline;
  const spots: (Spot & {t: number})[] = [{at: undefined, rect: s.start as Rect | undefined, t: -99, frame: false}, ...((s.spots ?? []) as Spot[]).map((q) => ({...q, t: x.beat(q.at, 0.3)}))];
  // cadrage d'un rectangle : centre visé et largeur de l'image à l'écran
  const two = (head?.length ?? 0) > 1;
  const viewH = head ? 640 : 720, cyView = two ? 805 : head ? 780 : 690;
  const pose = (r: Rect = FULL) => {
    const full = r[2] >= 0.99;
    const W = full ? Math.min(VIEW.w * 0.76, (two ? 730 : head ? 830 : 930) / ratio) : Math.min(VIEW.w / r[2], viewH * 0.62 / (r[3] * ratio), 4200);
    return {W, px: r[0] + r[2] / 2, py: r[1] + r[3] / 2, cy: full ? cyView : cyView - 60, full: full ? 1 : 0};
  };
  let p = pose(spots[0].rect), cur = 0;
  spots.forEach((q, k) => {
    if (!k) return;
    const e = easeInOut(lin(f, q.t - 6, q.t + 9));
    if (e <= 0) return;
    const n = pose(q.rect);
    p = {W: Math.exp(mix(Math.log(p.W), Math.log(n.W), e)), px: mix(p.px, n.px, e), py: mix(p.py, n.py, e), cy: mix(p.cy, n.cy, e), full: mix(p.full, n.full, e)};
    if (e > 0.5) cur = k;
  });
  const q = spots[cur];
  const drift = 1 + 0.05 * easeInOut(lin(f, Math.max(0, q.t), Math.max(q.t + 20, spots[cur + 1]?.t ?? dur)));
  const W = p.W * drift, H = W * ratio;
  const left = VIEW.cx - p.px * W, top = p.cy - p.py * H;
  const enter = s.enter === false || head ? 1 : backOut(lin(f, 0, 10));
  const tilt = p.full * Math.sin(f / 16) * 9;
  const r = q.rect;
  const age = f - q.t;
  const showFrame = r && q.frame !== false && age >= 6;
  const fx = r ? VIEW.cx - (r[2] * W) / 2 : 0, fy = r ? p.cy - (r[3] * H) / 2 : 0, fw = r ? r[2] * W : 0, fh = r ? r[3] * H : 0;
  const pad = 18 + 26 * (1 - easeOut(lin(age, 6, 13)));
  const tT = q.text ? (typeof q.textAt === 'number' ? x.w(q.textAt) : q.t + 10) : 1e9;
  const tileY = Math.min(1020, fy + fh + 70);
  const chars = (q.text ?? '').split('');
  const size = Math.min(104, Math.floor(860 / Math.max(1, chars.length)) - 10);
  return (
    <AbsoluteFill>
      <Bg x={x} />
      <AbsoluteFill style={{perspective: 1600}}>
        <div style={{position: 'absolute', left, top: top + (1 - enter) * 900, width: W, height: H, transform: `rotateY(${tilt}deg) rotateX(${tilt * 0.35}deg)`, borderRadius: W * 0.045, overflow: 'hidden', boxShadow: '0 22px 0 rgba(0,0,0,0.4)'}}>
          <Img src={staticFile(cardPath(s.tcg))} style={{width: '100%', height: '100%', display: 'block'}} />
          <div style={{position: 'absolute', inset: 0, opacity: 0.3 * p.full, mixBlendMode: 'screen', background: `linear-gradient(115deg, transparent ${(f * 2.2) % 170 - 40}%, ${a.glow} ${(f * 2.2) % 170 - 25}%, transparent ${(f * 2.2) % 170 - 10}%)`}} />
        </div>
      </AbsoluteFill>
      {showFrame ? <div style={{position: 'absolute', left: fx - pad, top: fy - pad, width: fw + pad * 2, height: fh + pad * 2, border: `${PX}px solid ${C.or}`, boxShadow: `0 0 0 3000px rgba(18,18,42,${0.62 * lin(age, 6, 13)})`}} /> : null}
      <div style={{position: 'absolute', left: 0, right: 0, top: 1130, bottom: 0, background: 'linear-gradient(transparent, rgba(18,18,42,0.88) 120px, rgba(18,18,42,0.88) 300px, rgba(18,18,42,0.5) 460px)'}} />
      {q.text && r ? (
        <div style={{position: 'absolute', left: 0, right: 0, top: tileY, display: 'flex', justifyContent: 'center', gap: 8}}>
          {chars.map((ch, k) => {
            const t0 = q.letters && typeof q.letters[k] === 'number' ? x.w(q.letters[k]) : tT + k * 2;
            const e = backOut(lin(f, t0, t0 + 7));
            if (ch === ' ') return <div key={k} style={{width: size * 0.45}} />;
            return <div key={k} style={{transform: `scale(${f < t0 ? 0 : e})`, width: size, height: size * 1.16, display: 'flex', alignItems: 'center', justifyContent: 'center', background: C.nuit, border: `${Math.max(3, PX / 2)}px solid ${a.main}`, fontFamily: FONT.titre, fontSize: size * 0.68, color: C.or}}>{ch}</div>;
          })}
        </div>
      ) : null}
      {q.sub && f >= tT + 8 ? <div style={{position: 'absolute', left: 40, right: 40, top: (q.text && r ? tileY + size * 1.16 + 18 : 1090), textAlign: 'center', fontFamily: FONT.jeu, fontWeight: 700, fontSize: 48, color: C.craie, textShadow: pixelOutline(C.nuit, 5, 4), opacity: lin(f, tT + 8, tT + 14)}}>{q.sub}</div> : null}
      {q.text && !r ? <BigText text={q.text} x={540} y={1120} size={Math.min(84, Math.floor(920 / q.text.length))} from={tT} /> : null}
      {head && f < x.tl.stampFrom - s.from || (head && s.from > x.tl.stampFrom) ? <Headline lines={head!} /> : null}
      {s.source ? <SourceTag from={x.beat(s.sourceAt, 0.25)} to={dur - 2} text={s.source} y={1190} /> : null}
    </AbsoluteFill>
  );
};

export const Stack: React.FC<{x: SceneCtx}> = ({x}) => {
  const f = useCurrentFrame();
  const {s} = x;
  const cards: {tcg: string; at?: number; label?: string}[] = (s.cards ?? []).slice(0, 5);
  const n = cards.length, W = n > 3 ? 400 : n > 2 ? 470 : 560;
  return (
    <AbsoluteFill>
      <Bg x={x} />
      {cards.map((c, k) => {
        const t = x.beat(c.at, 0.04 + k * (0.55 / n)), e = backOut(lin(f, t, t + 10));
        if (f < t) return null;
        const im = img(cardPath(c.tcg)), o = k - (n - 1) / 2;
        const last = k === n - 1 || f < x.beat(cards[k + 1]?.at, 0.04 + (k + 1) * (0.55 / n));
        return (
          <div key={k} style={{position: 'absolute', left: 540 - W / 2 + o * (n > 2 ? 200 : 330), top: (n > 2 ? 380 : 290) + Math.abs(o) * 34 + (1 - e) * 1100, width: W, transform: `rotate(${o * 8}deg) scale(${last ? 1.06 : 1})`, zIndex: last ? 9 : k}}>
            <Img src={staticFile(cardPath(c.tcg))} style={{width: W, height: (W * im.height) / im.width, borderRadius: W * 0.045, boxShadow: '0 16px 0 rgba(0,0,0,0.4)'}} />
          </div>
        );
      })}
      {cards.map((c, k) => { const t = x.beat(c.at, 0.04 + k * (0.55 / n)), u = k + 1 < n ? x.beat(cards[k + 1].at, 0.04 + (k + 1) * (0.55 / n)) : 1e9; return c.label && f >= t && f < u ? <BigText key={'l' + k} text={c.label} x={540} y={1130} size={Math.min(66, Math.floor(900 / c.label.length))} from={t} /> : null; })}
      {s.title ? <Headline lines={[s.title]} /> : null}
    </AbsoluteFill>
  );
};
