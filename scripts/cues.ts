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
const TYPES = ['hook', 'place', 'pokemon', 'card', 'booster', 'counter', 'chart', 'quote', 'console', 'battle', 'myth', 'compare', 'grid', 'tv', 'outro'];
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
  const nested = [...(s.focus ?? []), ...(s.stamps ?? []), ...(s.items ?? [])] as {at?: number}[];
  nested.forEach((q) => { if (typeof q.at === 'number' && (q.at < s.word || q.at >= next)) errors.push(`scène ${s.id} : repère ${q.at} hors de la scène`); });
});
if (spec.scenes[spec.scenes.length - 1]?.type !== 'outro') errors.push('la dernière scène doit être « outro »');
if (spec.scenes[0]?.word !== 0) errors.push('la première scène doit commencer au mot 0');
const tl = makeTimeline(spec, words);
tl.scenes.forEach((s) => {
  const d = s.type === 'outro' ? tl.endCard - s.from : s.dur; // la carte de fin peut durer
  if (d < 45) errors.push(`scène ${s.id} : ${d} images seulement (< 1,5 s)`);
  if (d > 300) errors.push(`scène ${s.id} : ${(d / 30).toFixed(1)} s (> 10 s, trop statique)`);
});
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
