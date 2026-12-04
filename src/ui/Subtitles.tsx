import React, {useMemo} from 'react';
import {useCurrentFrame} from 'remotion';
import {C, FONT, KW, SAFE} from '../brand/theme';
import {backOut, clamp, lin} from '../engine/pixel';
import {pixelOutline} from './kit';

export type SubWord = {text: string; start: number; end: number};
type Chunk = {words: SubWord[]; from: number; to: number};

const ENDS = /[.,!?:…]$/;
const clean = (t: string) => t.toLowerCase().replace(/[\s  .,!?:…«»]/g, '');

/** Regroupe les mots en courtes lignes (≤ 3 mots / ~18 caractères), coupées à la ponctuation. */
export function chunkWords(words: SubWord[], fps: number, maxWords = 3, maxChars = 16): Chunk[] {
  const out: SubWord[][] = [];
  let cur: SubWord[] = [];
  words.forEach((w, i) => {
    const len = cur.reduce((a, x) => a + x.text.length + 1, 0);
    const prev = cur[cur.length - 1];
    const gap = prev ? w.start - prev.end : 0;
    if (cur.length && (cur.length >= maxWords || len + w.text.length > maxChars || ENDS.test(prev.text) || gap > 0.3)) {
      out.push(cur); cur = [];
    }
    cur.push(w);
    if (i === words.length - 1) out.push(cur);
  });
  return out.map((ws, k) => {
    const from = Math.round(ws[0].start * fps) - 2;
    const nextStart = k + 1 < out.length ? Math.round(out[k + 1][0].start * fps) - 2 : Infinity;
    const to = Math.min(nextStart, Math.round(ws[ws.length - 1].end * fps) + 18);
    return {words: ws, from, to};
  });
}

export type Keywords = Record<string, string>;

/** Sous-titres dynamiques, synchronisés mot à mot, placés hors des interfaces des réseaux sociaux.
 *  palette : couleur de chaque catégorie de mot-clé (par défaut KW ; le moteur générique ajoute « vedette »). */
export const Subtitles: React.FC<{words: SubWord[]; fps: number; keywords: Keywords; hide?: number[][]; palette?: Record<string, string>}> = ({words, fps, keywords, hide = [], palette = KW as Record<string, string>}) => {
  const f = useCurrentFrame();
  const chunks = useMemo(() => chunkWords(words, fps), [words, fps]);
  if (hide.some(([a, b]) => f >= a && f <= b)) return null;
  const ch = chunks.find((c) => f >= c.from && f < c.to);
  if (!ch) return null;
  const k = f - ch.from;
  const pop = backOut(lin(k, 0, 6));
  return (
    <div style={{position: 'absolute', left: SAFE.left + 30, width: 1080 - SAFE.left - SAFE.right - 60, top: SAFE.subY - 70, height: 180, display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
      <div style={{transform: `scale(${0.82 + 0.18 * pop})`, opacity: clamp(k / 2), textAlign: 'center', lineHeight: '96px'}}>
        {ch.words.map((w, i) => {
          const ws = Math.round(w.start * fps);
          const active = f >= ws - 1;
          const kw = keywords[clean(w.text)];
          const lift = active ? backOut(lin(f, ws - 1, ws + 3)) : 0;
          const current = f >= ws - 1 && f < Math.round(w.end * fps) + 2;
          return (
            <span key={i} style={{
              display: 'inline-block', margin: '0 10px', fontFamily: FONT.sousTitre, fontWeight: 800, fontSize: 72,
              color: kw ? palette[kw] ?? C.or : C.blanc, opacity: active ? 1 : 0.62,
              transform: `translateY(${-8 * lift * (current ? 1 : 0.4)}px) scale(${current ? 1.06 : 1})`,
              textShadow: pixelOutline(C.nuit, 6, 6), letterSpacing: 0.5, whiteSpace: 'nowrap',
            }}>{w.text}</span>
          );
        })}
      </div>
    </div>
  );
};
