// Calage des bruitages d'un épisode générique : episodes/<slug>/sfx_cues.json (lu par scripts/audio.py sfxmix).
// Vérifie aussi que chaque scène utilise un gabarit connu et que ses mots-repères existent.
// npx tsx scripts/cues.ts ep002-pikachu-illustrator
import {readFileSync, writeFileSync} from 'fs';
import {join} from 'path';
import {planSfx} from '../src/series/sfx';
import {EpisodeSpec, makeTimeline, Words} from '../src/series/timeline';

const slug = process.argv[2];
if (!slug) throw new Error('usage : tsx scripts/cues.ts <slug>');
const dir = join('episodes', slug);
const spec: EpisodeSpec = JSON.parse(readFileSync(join(dir, 'episode.json'), 'utf8'));
const words: Words = JSON.parse(readFileSync(join(dir, 'words.json'), 'utf8'));

// ── contrôles de cohérence du storyboard ──
const TYPES = ['hook', 'place', 'pokemon', 'card', 'booster', 'counter', 'chart', 'quote', 'console', 'battle', 'myth', 'compare', 'grid', 'tv', 'outro', 'macro', 'stack', 'fit', 'race'];
const errors: string[] = [];
const n = words.words.length;
const WORD_KEYS = ['word', 'reveal', 'glitch', 'textAt', 'at', 'flip', 'slabAt', 'priceAt', 'open', 'until', 'hit', 'faint', 'card', 'sourceAt'];
const RESERVED = ['from', 'dur'];
spec.scenes.forEach((s, k) => {
  RESERVED.forEach((r) => { if (r in s) errors.push(`scène ${s.id} : champ « ${r} » réservé par le moteur`); });
  if (!TYPES.includes(s.type)) errors.push(`scène ${s.id} : gabarit inconnu « ${s.type} »`);
  for (const key of WORD_KEYS) {
    const v = s[key];
    if (typeof v === 'number' && (v < 0 || v >= n)) errors.push(`scène ${s.id} : ${key}=${v} hors du texte (0…${n - 1})`);
  }
  if (k > 0 && s.word <= spec.scenes[k - 1].word) errors.push(`scène ${s.id} : mot d'entrée ${s.word} ≤ scène précédente`);
  for (const key of ['reveal', 'glitch', 'textAt', 'at', 'flip', 'slabAt', 'priceAt', 'open', 'until', 'hit', 'faint', 'card', 'sourceAt']) {
    const v = s[key];
    const next = spec.scenes[k + 1]?.word ?? n;
    if (typeof v === 'number' && (v < s.word || v >= next)) errors.push(`scène ${s.id} : ${key}=${v} hors de la scène (${s.word}…${next - 1})`);
  }
});
spec.scenes.forEach((s, k) => {
  const next = spec.scenes[k + 1]?.word ?? n;
  const nested = [...(s.focus ?? []), ...(s.stamps ?? []), ...(s.items ?? []), ...(s.spots ?? []), ...(s.cards ?? []), ...((s.spots ?? []) as {textAt?: number; letters?: number[]}[]).flatMap((q) => [{at: q.textAt}, ...(q.letters ?? []).map((at) => ({at}))])] as {at?: number}[];
  nested.forEach((q) => { if (typeof q.at === 'number' && (q.at < s.word || q.at >= next)) errors.push(`scène ${s.id} : repère ${q.at} hors de la scène`); });
});
if (spec.scenes[spec.scenes.length - 1]?.type !== 'outro') errors.push('la dernière scène doit être « outro »');
if (spec.scenes[0]?.word !== 0) errors.push('la première scène doit commencer au mot 0');
const tl = makeTimeline(spec, words);
tl.scenes.forEach((s) => {
  const d = s.type === 'outro' ? tl.endCard - s.from : s.dur; // la carte de fin peut durer
  if (d < ((spec.v ?? 1) >= 2 && s.type === 'outro' ? 20 : 45)) errors.push(`scène ${s.id} : ${d} images seulement (< 1,5 s)`);
  if (d > 300) errors.push(`scène ${s.id} : ${(d / 30).toFixed(1)} s (> 10 s, trop statique)`);
});
// ── langage visuel v2 : rythme, accroche lisible sans le son, images réelles, textes qui tiennent ──
if ((spec.v ?? 1) >= 2) {
  const first = spec.scenes[0];
  if (!first.headline) errors.push('v2 : la première scène doit avoir « headline » (accroche lisible sans le son)');
  if (tl.stampFrom > 6.5 * 30) errors.push(`v2 : accroche trop longue (${(tl.stampFrom / 30).toFixed(1)} s, max 6,5 s)`);
  let real = 0;
  tl.scenes.forEach((s) => {
    if (s.type === 'macro' || s.type === 'stack' || s.tcg) real += s.dur;
    const beats = [0, ...[...(s.spots ?? []), ...(s.cards ?? []), ...(s.items ?? []), ...(s.stamps ?? []), s].flatMap((q: {at?: number; textAt?: number; letters?: number[]; reveal?: number; flip?: number; hit?: number; slabAt?: number; priceAt?: number; until?: number}) => [q.at, q.textAt, q.reveal, q.flip, q.hit, q.slabAt, q.priceAt, q.until, ...(q.letters ?? [])])
      .filter((v): v is number => typeof v === 'number').map((v) => tl.wf(v) - s.from), s.type === 'outro' ? tl.endCard - s.from : s.dur].sort((p, q) => p - q);
    const gap = Math.max(...beats.slice(1).map((b, k) => b - beats[k]));
    if (gap > 120) errors.push(`v2 : scène ${s.id} : ${(gap / 30).toFixed(1)} s sans événement visuel (max 4 s)`);
    if (s.sub && String(s.sub).length > 25) errors.push(`v2 : scène ${s.id} : « ${s.sub} » trop long (25 caractères max)`);
    if (s.type === 'console') (s.lines ?? []).forEach((l: string) => { if (l.length > 8) errors.push(`v2 : scène ${s.id} : ligne de console « ${l} » coupée (8 max)`); });
    if (s.type === 'place' && s.bg === 'mystery') errors.push(`v2 : scène ${s.id} : décor « mystery » vide à l'écran`);
  });
  const share = real / tl.total;
  if (spec.category === 'cartes' && share < 0.45) errors.push(`v2 : vraies cartes à l'écran ${Math.round(share * 100)} % du temps (min 45 %)`);
  console.log(`v2 : images réelles ${Math.round(share * 100)} % · accroche ${(tl.stampFrom / 30).toFixed(1)} s`);
}
if (errors.length) { console.error('Storyboard invalide :\n  ' + errors.join('\n  ')); process.exit(1); }

const plan = planSfx(spec, words);
const out = join(dir, 'sfx_cues.json');
writeFileSync(out, JSON.stringify(plan, null, 1));
// repères de contrôle visuel (scripts/review.mjs) : 2 images par scène, le tampon et la carte de fin
const review = {total: tl.total, stampFrom: tl.stampFrom, endCard: tl.endCard,
  scenes: tl.scenes.map((s) => ({id: s.id, type: s.type, from: s.from, dur: s.dur}))};
writeFileSync(join(dir, 'timeline.json'), JSON.stringify(review, null, 1));
console.log(`${out} : ${plan.cues.length} repères, ${tl.scenes.length} scènes, ${(tl.total / tl.fps).toFixed(1)} s`);
console.log(tl.scenes.map((s) => `  ${s.id.padEnd(12)} ${s.type.padEnd(8)} ${(s.from / 30).toFixed(1).padStart(5)} s  ${(s.dur / 30).toFixed(1)} s`).join('\n'));
