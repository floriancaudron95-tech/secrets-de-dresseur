// ─────────────────────────────────────────────────────────────
//  Interfaces rétro réutilisables (calque HTML au-dessus des scènes pixel)
// ─────────────────────────────────────────────────────────────
import React from 'react';
import {useCurrentFrame} from 'remotion';
import {C, FONT, PX} from '../brand/theme';
import {backOut, clamp, easeIn, easeOut, hash, lin} from '../engine/pixel';

/** Contour « pixel » épais en ombres portées (pas de flou). */
export const pixelOutline = (col: string = C.nuit, s = 6, drop = 0) => {
  const d: string[] = [];
  for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) if (dx || dy) d.push(`${dx * s}px ${dy * s}px 0 ${col}`);
  if (drop) d.push(`0 ${s + drop}px 0 ${col}`, `${s}px ${s + drop}px 0 ${col}`, `${-s}px ${s + drop}px 0 ${col}`);
  return d.join(',');
};

/** Panneau à double bordure façon GBA (coins crantés). */
export const Panel: React.FC<{x: number; y: number; w: number; h: number; fill?: string; edge?: string; inner?: string; style?: React.CSSProperties; children?: React.ReactNode}> = ({x, y, w, h, fill = C.craie, edge = C.nuit, inner = C.brume, style, children}) => (
  <div style={{position: 'absolute', left: x, top: y, width: w, height: h, ...style}}>
    <div style={{position: 'absolute', left: PX, top: 0, right: PX, bottom: 0, background: edge}} />
    <div style={{position: 'absolute', left: 0, top: PX, right: 0, bottom: PX, background: edge}} />
    <div style={{position: 'absolute', left: PX * 2, top: PX, right: PX * 2, bottom: PX, background: inner}} />
    <div style={{position: 'absolute', left: PX, top: PX * 2, right: PX, bottom: PX * 2, background: inner}} />
    <div style={{position: 'absolute', left: PX * 2, top: PX * 2, right: PX * 2, bottom: PX * 2, background: fill}} />
    <div style={{position: 'absolute', left: PX * 3, top: PX * 3, right: PX * 3, bottom: PX * 3}}>{children}</div>
  </div>
);

/** Panneau de lieu qui glisse depuis le haut (style signalétique RPG). */
export const Banner: React.FC<{from: number; dur: number; title: string; sub?: string; accent?: string}> = ({from, dur, title, sub, accent = C.or}) => {
  const f = useCurrentFrame() - from;
  if (f < 0 || f > dur) return null;
  const inn = backOut(lin(f, 0, 9)), out = easeIn(lin(f, dur - 8, dur));
  const y = 300 - 240 * (1 - inn) - 300 * out;
  return (
    <Panel x={60} y={y} w={sub ? 640 : 560} h={sub ? 156 : 108} fill={C.encre} inner={accent} edge={C.nuit}>
      <div style={{fontFamily: FONT.jeu, fontWeight: 700, fontSize: 46, color: C.craie, lineHeight: '52px', letterSpacing: 1, whiteSpace: 'nowrap'}}>{title}</div>
      {sub ? <div style={{fontFamily: FONT.titre, fontSize: 24, color: accent, marginTop: 14, whiteSpace: 'nowrap'}}>{sub}</div> : null}
    </Panel>
  );
};

/** Texte qui s'écrit lettre par lettre (boîte de dialogue). */
export const typed = (text: string, f: number, cps = 30) => text.slice(0, Math.max(0, Math.floor((f / 30) * cps)));

export const DialogBox: React.FC<{from: number; to: number; text: string; y?: number; cps?: number; color?: string}> = ({from, to, text, y = 930, cps = 34, color = C.encre}) => {
  const f = useCurrentFrame() - from;
  if (f < 0 || f > to - from) return null;
  const k = easeOut(lin(f, 0, 6));
  const t = typed(text, f - 3, cps);
  const done = t.length >= text.length;
  return (
    <Panel x={60} y={y + (1 - k) * 60} w={960} h={210} fill={C.craie} inner={C.ocean} style={{opacity: k}}>
      <div style={{fontFamily: FONT.jeu, fontWeight: 700, fontSize: 54, color, lineHeight: '66px', padding: '6px 10px'}}>
        {t}
        {done && Math.floor(f / 8) % 2 ? <span style={{color: C.rouge, marginLeft: 12}}>▼</span> : null}
      </div>
    </Panel>
  );
};

/** Tampon encreur qui s'écrase (FAUX, INTERDIT…). */
export const Stamp: React.FC<{from: number; to?: number; text: string; x: number; y: number; color?: string; size?: number; rot?: number}> = ({from, to = 9999, text, x, y, color = C.rouge, size = 64, rot = -8}) => {
  const f = useCurrentFrame() - from;
  if (f < 0 || f > to - from) return null;
  const s = f < 5 ? 2.4 - 1.4 * easeOut(f / 5) : 1 + 0.04 * Math.max(0, 1 - (f - 5) / 4);
  const op = Math.min(1, f / 2) * (1 - lin(f, to - from - 5, to - from));
  return (
    <div style={{position: 'absolute', left: x, top: y, transform: `translate(-50%,-50%) rotate(${rot}deg) scale(${s})`, opacity: op}}>
      <div style={{fontFamily: FONT.titre, fontSize: size, color, padding: `${size * 0.35}px ${size * 0.5}px`, border: `${PX * 2}px solid ${color}`, background: 'rgba(246,242,228,0.92)', whiteSpace: 'nowrap', boxShadow: `${PX}px ${PX}px 0 ${C.nuit}`, letterSpacing: 2}}>{text}</div>
    </div>
  );
};

/** Cartouche de nom (personne citée). */
export const NamePlate: React.FC<{from: number; to: number; name: string; role: string; y?: number; accent?: string}> = ({from, to, name, role, y = 900, accent = C.or}) => {
  const f = useCurrentFrame() - from;
  if (f < 0 || f > to - from) return null;
  const k = easeOut(lin(f, 0, 8)), out = easeIn(lin(f, to - from - 7, to - from));
  const x = 60 - 900 * (1 - k) - 900 * out;
  return (
    <div style={{position: 'absolute', left: x, top: y}}>
      <div style={{background: accent, padding: '14px 26px 10px', fontFamily: FONT.titre, fontSize: 34, color: C.nuit, display: 'inline-block', boxShadow: `${PX}px ${PX}px 0 ${C.nuit}`}}>{name}</div>
      <div style={{marginTop: 6, marginLeft: 24, background: C.nuit, padding: '10px 22px', fontFamily: FONT.jeu, fontWeight: 700, fontSize: 38, color: C.craie, display: 'inline-block'}}>{role}</div>
    </div>
  );
};

/** Petite mention de source à l'écran (crédibilité). */
export const SourceTag: React.FC<{from: number; to: number; text: string; y?: number}> = ({from, to, text, y = 1160}) => {
  const f = useCurrentFrame() - from;
  if (f < 0 || f > to - from) return null;
  const op = Math.min(1, f / 6) * (1 - lin(f, to - from - 6, to - from));
  return <div style={{position: 'absolute', left: 60, top: y, opacity: op * 0.92, fontFamily: FONT.jeu, fontWeight: 500, fontSize: 30, color: C.craie, background: 'rgba(18,18,42,0.78)', padding: '6px 16px', borderLeft: `${PX}px solid ${C.or}`}}>{text}</div>;
};

/** Gros titre pixel (compteurs, chiffres clés). */
export const BigText: React.FC<{text: string; x: number; y: number; size?: number; color?: string; from?: number; style?: React.CSSProperties; pop?: boolean}> = ({text, x, y, size = 90, color = C.or, from = 0, style, pop = true}) => {
  const f = useCurrentFrame() - from;
  if (f < 0) return null;
  const s = pop ? backOut(lin(f, 0, 8)) : 1;
  return (
    <div style={{position: 'absolute', left: x, top: y, transform: `translate(-50%,-50%) scale(${s})`, fontFamily: FONT.titre, fontSize: size, color, whiteSpace: 'nowrap', textShadow: pixelOutline(C.nuit, Math.max(4, Math.round(size / 14)), 6), ...style}}>{text}</div>
  );
};

/** Logo de la série. */
export const SeriesLogo: React.FC<{scale?: number; style?: React.CSSProperties}> = ({scale = 1, style}) => (
  <div style={{display: 'inline-flex', flexDirection: 'column', alignItems: 'center', transform: `scale(${scale})`, ...style}}>
    <div style={{fontFamily: FONT.titre, fontSize: 30, color: C.or, letterSpacing: 6, textShadow: pixelOutline(C.nuit, 5, 4)}}>SECRETS DE</div>
    <div style={{fontFamily: FONT.titre, fontSize: 66, color: C.craie, letterSpacing: 2, marginTop: 14, textShadow: pixelOutline(C.nuit, 6, 6)}}>DRESSEUR</div>
  </div>
);

/** Signature d'épisode (après l'accroche) : logo, bandeau « DOSSIER SECRET » et titre. Pas de numéro : chaque épisode est indépendant et republiable. */
export const EpisodeStamp: React.FC<{from: number; dur: number; num: string; title: string; accent: string}> = ({from, dur, num, title, accent}) => {
  const f = useCurrentFrame() - from;
  if (f < 0 || f > dur) return null;
  const inn = easeOut(lin(f, 0, 7)), out = easeIn(lin(f, dur - 7, dur));
  const tx = -1100 * (1 - inn) + 1100 * out;
  const blink = f > 10 && Math.floor(f / 4) % 2 === 0;
  return (
    <div style={{position: 'absolute', left: 0, top: 640, width: 1080, height: 560, transform: `translateX(${tx}px) skewY(-6deg)`}}>
      <div style={{position: 'absolute', inset: 0, background: C.nuit, borderTop: `${PX * 2}px solid ${accent}`, borderBottom: `${PX * 2}px solid ${accent}`}} />
      <div style={{position: 'absolute', left: 0, right: 0, top: 60, display: 'flex', flexDirection: 'column', alignItems: 'center'}}>
        <SeriesLogo scale={0.95} />
        <div style={{fontFamily: FONT.titre, fontSize: 40, color: C.nuit, background: accent, display: 'inline-block', padding: '14px 22px 10px', marginTop: 34}}>DOSSIER SECRET</div>
        <div style={{fontFamily: FONT.jeu, fontWeight: 700, fontSize: 60, color: C.craie, marginTop: 26}}>
          {title}{blink ? <span style={{color: accent}}> ▮</span> : <span style={{opacity: 0}}> ▮</span>}
        </div>
      </div>
    </div>
  );
};

/** Signature v2 : étiquette compacte en haut de l'écran ; l'image du récit reste visible (la v1 masquait tout au moment où l'on décroche). */
export const EpisodeTag: React.FC<{from: number; title: string; accent: string; dur?: number}> = ({from, title, accent, dur = 54}) => {
  const f = useCurrentFrame() - from;
  if (f < 0 || f > dur) return null;
  const y = -260 * (1 - backOut(lin(f, 0, 9))) - 320 * easeIn(lin(f, dur - 8, dur));
  return (
    <div style={{position: 'absolute', left: 0, right: 0, top: 226, transform: `translateY(${y}px)`, display: 'flex', flexDirection: 'column', alignItems: 'center'}}>
      <div style={{background: C.nuit, border: `${PX}px solid ${accent}`, padding: '16px 26px 12px', fontFamily: FONT.titre, fontSize: 28, color: C.or}}>SECRETS DE <span style={{color: C.craie}}>DRESSEUR</span></div>
      <div style={{background: accent, padding: '8px 22px', fontFamily: FONT.jeu, fontWeight: 700, fontSize: 40, color: C.nuit}}>{title}</div>
    </div>
  );
};

/** Petit rappel de la série en haut à droite. */
export const BrandBug: React.FC<{num: string; hideFrom?: number[][]}> = ({num, hideFrom = []}) => {
  const f = useCurrentFrame();
  const hidden = hideFrom.some(([a, b]) => f >= a && f <= b);
  if (hidden) return null;
  return (
    <div style={{position: 'absolute', right: 150, top: 236, fontFamily: FONT.titre, fontSize: 18, color: C.craie, background: 'rgba(18,18,42,0.72)', padding: '10px 14px 8px', borderBottom: `${PX}px solid ${C.rose}`, letterSpacing: 1}}>
      SECRETS DE DRESSEUR <span style={{color: C.rose}}>{num}</span>
    </div>
  );
};

/** Effet d'écran : léger quadrillage LCD pour l'âme « console ». */
export const LcdOverlay: React.FC<{opacity?: number}> = ({opacity = 0.07}) => (
  <div style={{position: 'absolute', inset: 0, pointerEvents: 'none', opacity, backgroundImage: `linear-gradient(rgba(0,0,0,0.9) 1px, transparent 1px), linear-gradient(90deg, rgba(0,0,0,0.9) 1px, transparent 1px)`, backgroundSize: `${PX}px ${PX}px`}} />
);

export const Flash: React.FC<{at: number; dur?: number; color?: string; peak?: number}> = ({at, dur = 8, color = '#fff', peak = 0.9}) => {
  const f = useCurrentFrame() - at;
  if (f < 0 || f > dur) return null;
  return <div style={{position: 'absolute', inset: 0, background: color, opacity: peak * (1 - f / dur)}} />;
};

/** Transition signature : blocs de pixels en diagonale (couvre puis découvre). */
export const PixelWipe: React.FC<{at: number; half?: number; color?: string; accent?: string; dir?: 1 | -1}> = ({at, half = 7, color = C.nuit, accent = C.rose, dir = 1}) => {
  const f = useCurrentFrame() - at;
  if (f < -half || f > half) return null;
  const cols = 18, rows = 32, B = 60;
  const blocks: React.ReactNode[] = [];
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
    const d = ((dir === 1 ? i : cols - 1 - i) / cols) * 0.6 + (j / rows) * 0.4; // ordre diagonal
    const jitter = hash(i * 31 + j * 7) * 0.15;
    const p = f < 0 ? clamp(((f + half) / half - (d + jitter) * 0.7) / 0.3) : 1 - clamp((f / half - (d + jitter) * 0.7) / 0.3);
    if (p <= 0) continue;
    const s = Math.ceil((p * B) / PX) * PX;
    const isAccent = hash(i * 5.1 + j * 3.3) > 0.93;
    blocks.push(<div key={i + '-' + j} style={{position: 'absolute', left: i * B + (B - s) / 2, top: j * B + (B - s) / 2, width: s, height: s, background: isAccent ? accent : color}} />);
  }
  return <div style={{position: 'absolute', inset: 0}}>{blocks}</div>;
};

/** Glitch : tranches décalées et bandes colorées (bug). */
export const Glitch: React.FC<{from: number; to: number; intensity?: number}> = ({from, to, intensity = 1}) => {
  const f = useCurrentFrame();
  if (f < from || f > to) return null;
  const bars: React.ReactNode[] = [];
  const n = Math.round(6 + 8 * intensity);
  for (let k = 0; k < n; k++) {
    const h0 = hash(k * 9.1 + f * 1.3);
    if (h0 < 0.35) continue;
    const y = Math.floor(hash(k * 3.7 + f) * 320) * PX, hh = (1 + Math.floor(hash(k + f * 2.1) * 6)) * PX;
    const x = Math.floor((hash(k * 1.1 + f * 0.7) - 0.5) * 40) * PX;
    const col = [C.rose, C.lagon, C.or, C.nuit, C.blanc][Math.floor(hash(k * 2 + f) * 5)];
    bars.push(<div key={k} style={{position: 'absolute', left: x, top: y, width: 1080 + Math.abs(x), height: hh, background: col, opacity: 0.55 + 0.4 * hash(k + f)}} />);
  }
  return <div style={{position: 'absolute', inset: 0, mixBlendMode: 'normal'}}>{bars}</div>;
};
