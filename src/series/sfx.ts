// ─────────────────────────────────────────────────────────────
//  Calage automatique des bruitages d'un épisode générique.
//  Chaque gabarit a ses bruitages par défaut, posés sur les MÊMES repères que l'animation
//  (mêmes mots / mêmes fractions que dans templates.tsx : garder les deux fichiers alignés).
//  Une scène peut en ajouter : "sfx": [{"word": 42, "name": "coin", "vol": 0.4}] ou {"at": 12, …} (image relative).
//  Bibliothèque (originale, scripts/audio.py sfx) : alarm appear battle beep blip boom bubble clock coin drop
//  error fanfare glitch jingle jingle_end lock mail pop push reveal rise rocket scratch select sparkle stamp
//  step tick type whoosh wipe.
// ─────────────────────────────────────────────────────────────
import {EpisodeSpec, makeTimeline, sceneBeats, SceneSpan, Timeline, Words} from './timeline';

export type Cue = {at: number; name: string; vol?: number; len?: number};

type Add = (rel: number, name: string, vol?: number, len?: number) => void;
type B = ReturnType<typeof sceneBeats> & {s: SceneSpan; dur: number; add: Add; every: (from: number, to: number, step: number, name: string, vol: number) => void};

const num = (v: unknown) => typeof v === 'number';

/** Bruitages par défaut de chaque gabarit (images relatives au début de la scène). */
const BY_TYPE: Record<string, (b: B) => void> = {
  hook: ({s, beat, w, add}) => {
    add(1, 'beep', 0.35);
    if (num(s.glitch)) add(w(s.glitch), 'glitch', 0.4, 0.5);
    add(beat(s.reveal, 0.6) - 2, 'appear', 0.5);
  },
  place: ({s, beat, add}) => { if (s.title) add(beat(s.at, 0.03), 'whoosh', 0.35); },
  pokemon: ({s, beat, add}) => {
    const tR = s.silhouette ? beat(s.reveal, 0.35) : beat(s.reveal, 0.06);
    if (s.silhouette) { add(tR - 40, 'rise', 0.3, 1.4); add(tR, 'reveal', 0.6, 2.3); }
    else add(Math.max(0, tR - 2), 'appear', 0.4);
    if (s.nameplate !== false) add(tR + 4, 'select', 0.35);
  },
  card: ({s, beat, add}) => {
    add(2, 'whoosh', 0.3);
    if (s.flip !== false) { const tF = beat(s.flip, 0.18); add(tF - 6, 'wipe', 0.25, 0.5); add(tF + 4, 'sparkle', 0.45); }
    if (s.slab) add(beat(s.slabAt, 0.55), 'stamp', 0.45);
    if (s.price) { const tP = beat(s.priceAt, 0.6); add(tP, 'coin', 0.5); add(tP + 6, 'coin', 0.35); add(tP + 12, 'coin', 0.3); }
    ((s.focus ?? []) as {at?: number}[]).forEach((q) => add(beat(q.at, 0.5) - 4, 'whoosh', 0.3));
    ((s.stamps ?? []) as {at?: number}[]).forEach((q) => add(beat(q.at, 0.5), 'stamp', 0.5));
  },
  booster: ({s, beat, add}) => {
    const tO = beat(s.open, 0.3), tR = beat(s.reveal, 0.62);
    add(tO, 'scratch', 0.45);
    for (let k = 0; k < 5; k++) add(tO + 6 + k * 4, 'pop', 0.22);
    add(tR - 30, 'rise', 0.3, 1);
    add(tR, 'reveal', 0.6, 2.3);
  },
  counter: ({s, beat, w, dur, add, every}) => {
    const tA = beat(s.at, 0.08);
    const tB = num(s.until) ? Math.max(tA + 8, w(s.until)) : Math.min(dur - 12, tA + 40);
    every(tA, tB, 3, 'tick', 0.15);
    add(tB, 'coin', 0.45);
    if (s.coins) for (let k = 0; k < 4; k++) add(tA + 6 + k * 9, 'coin', 0.18);
  },
  chart: ({s, beat, dur, add}) => {
    const tA = beat(s.at, 0.08);
    const tB = tA + Math.max(30, Math.round((dur - tA) * 0.65));
    add(tA, 'rise', 0.3, Math.min(2.5, (tB - tA) / 30));
    add(tB, 'sparkle', 0.45);
  },
  quote: ({s, beat, dur, add, every}) => {
    add(beat(s.at, 0.04), 'select', 0.35);
    if (s.text) { const tT = beat(s.textAt, 0.2); const typing = Math.round((String(s.text).length / 34) * 30); every(tT, Math.min(dur - 4, tT + typing, tT + 45), 4, 'type', 0.1); }
  },
  console: ({s, beat, add, every}) => {
    const tA = beat(s.at, 0.25);
    add(2, 'whoosh', 0.3);
    if (s.cart) { add(21, 'drop', 0.5); add(24, 'select', 0.35); }
    const mode = s.screen ?? 'title';
    if (mode === 'glitch') add(Math.max(2, tA), 'glitch', 0.4, 0.6);
    else if (mode === 'pokemon') add(tA, 'appear', 0.4);
    else if (mode === 'menu') add(tA, 'select', 0.4);
    else if (mode === 'text') every(tA, tA + Math.min(40, (s.lines ?? []).join('').length * 2), 3, 'type', 0.12);
    else add(s.cart ? 26 : 4, 'beep', 0.3);
  },
  battle: ({s, beat, w, add}) => {
    add(0, 'battle', 0.45);
    if (num(s.hit)) add(w(s.hit), 'boom', 0.5);
    if (num(s.faint)) add(w(s.faint), 'drop', 0.4);
    if (s.text) add(beat(s.textAt, 0.08), 'blip', 0.3);
  },
  myth: ({s, beat, add}) => {
    add(4, 'bubble', 0.3);
    const tV = beat(s.at, 0.7);
    add(tV, 'stamp', 0.55);
    add(tV + 3, s.ok ? 'coin' : 'error', 0.3);
  },
  compare: ({s, beat, add}) => {
    const items = (s.items ?? []).slice(0, 3) as {at?: number}[];
    const n = Math.max(1, items.length);
    items.forEach((it, k) => add(beat(it.at, 0.06 + k * (0.6 / n)), 'pop', 0.4));
  },
  grid: ({s, beat, dur, add, every}) => {
    const tA = beat(s.at, 0.6);
    const appear = Math.max(12, Math.round(Math.min(tA, dur) * 0.6));
    every(0, appear, 2, 'tick', 0.1);
    if (num(s.highlight)) add(tA, 'select', 0.45);
  },
  tv: ({s, beat, add}) => {
    const tA = beat(s.at, 0.12);
    add(0, 'glitch', 0.18, 0.4);
    add(tA, 'beep', 0.35);
    add(tA + 6, 'whoosh', 0.3);
  },
  macro: ({s, beat, w, add}) => {
    if (s.headline) add(0, 'boom', 0.4); else add(1, 'whoosh', 0.3);
    ((s.spots ?? []) as {at?: number; text?: string; textAt?: number; letters?: number[]}[]).forEach((q) => {
      const t = beat(q.at, 0.3); add(t - 5, 'whoosh', 0.32);
      if (!q.text) return;
      const tT = num(q.textAt) ? w(q.textAt as number) : t + 10;
      if (q.letters) q.letters.forEach((l) => add(w(l), 'pop', 0.45));
      else [...q.text].slice(0, 12).forEach((_, k) => { if (k % 2 === 0) add(tT + k * 2, 'type', 0.22); });
      add((q.letters ? w(q.letters[q.letters.length - 1]) : tT + q.text.length * 2) + 6, 'sparkle', 0.4);
    });
  },
  stack: ({s, beat, add}) => { const c = (s.cards ?? []) as {at?: number}[]; c.forEach((q, k) => add(beat(q.at, 0.04 + k * (0.55 / c.length)), 'whoosh', 0.35)); },
  fit: ({s, beat, w, add}) => {
    if (s.headline) add(0, 'boom', 0.4);
    const it = (s.items ?? []) as {at?: number}[]; it.forEach((q, k) => add(beat(q.at, 0.1 + k * 0.3) + 6, 'drop', 0.5));
    if (num(s.hit)) { add(w(s.hit) - 20, 'rise', 0.3, 0.7); add(w(s.hit) + 2, 'boom', 0.5); add(w(s.hit) + 9, 'sparkle', 0.4); }
    ((s.stamps ?? []) as {at?: number}[]).forEach((q) => add(beat(q.at, 0.6), 'stamp', 0.5));
  },
  race: ({s, beat, w, add}) => { const t = beat(s.at, 0.1); add(t, 'beep', 0.4); add(t + 3, 'whoosh', 0.4); if (num(s.until)) add(w(s.until), 'coin', 0.5); },
  outro: ({s, w, add}) => {
    if (s.verdict) add(2, 'stamp', 0.6);
    const pEnd = num(s.card) ? Math.max(12, w(s.card)) : 36;
    add(pEnd, 'jingle_end', 0.62, 4.2);
  },
};

export function planSfx(spec: EpisodeSpec, words: Words): {fps: number; totalFrames: number; cues: Cue[]} {
  const tl: Timeline = makeTimeline(spec, words);
  const cues: Cue[] = [];
  const push = (at: number, name: string, vol = 1, len?: number) => {
    if (at < 0 || at >= tl.total) return;
    cues.push({at: Math.round(at), name, vol, ...(len ? {len} : {})});
  };
  tl.scenes.forEach((s, k) => {
    const bt = sceneBeats(s, tl);
    const add: Add = (rel, name, vol, len) => push(s.from + Math.min(rel, s.dur - 1), name, vol, len);
    const every = (from: number, to: number, step: number, name: string, vol: number) => { for (let t = from; t < to; t += step) add(t, name, vol, 0.2); };
    // volet de pixels (signature) à l'entrée de chaque scène
    if (k > 0 && s.wipe !== false) push(s.from - 6, 'wipe', 0.32, 0.6);
    BY_TYPE[s.type]?.({...bt, s, dur: s.dur, add, every});
    (s.sfx ?? []).forEach((c) => {
      const at = num(c.word) ? tl.wf(c.word as number) : s.from + (c.at ?? 0);
      push(at, c.name, c.vol ?? 0.4, c.len);
    });
  });
  // signature de série : tampon #00X après l'accroche
  push(tl.stampFrom, 'jingle', (spec.v ?? 1) >= 2 ? 0.4 : 0.62, (spec.v ?? 1) >= 2 ? 2 : 3.4);
  // un seul bruitage d'un même nom par image, et pas de doublon serré (< 2 images)
  cues.sort((a, b) => a.at - b.at);
  const out: Cue[] = [];
  for (const c of cues) if (!out.some((o) => o.name === c.name && Math.abs(o.at - c.at) < 2)) out.push(c);
  return {fps: tl.fps, totalFrames: tl.total, cues: out};
}
