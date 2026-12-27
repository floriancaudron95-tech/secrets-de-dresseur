// ─────────────────────────────────────────────────────────────
//  Données d'un épisode et ligne de temps. Module PUR (aucun import navigateur) :
//  il sert aussi aux scripts Node (calage des bruitages, contrôles).
// ─────────────────────────────────────────────────────────────
export type AccentName = 'rose' | 'herbe' | 'violet' | 'rouge' | 'ocean' | 'lagon' | 'or' | 'braise';

export type Beat = number | undefined;
export type SfxCue = {word?: number; at?: number; name: string; vol?: number; len?: number};

/** Une scène du storyboard. Les champs libres sont propres à chaque gabarit (voir TEMPLATES.md). */
export type SceneSpec = {
  id: string;
  /** mot de la voix off qui ouvre la scène */
  word: number;
  /** style musical de la section (hook, context, secret, build, playful, slow, glitch, hype, triumph, dream, outro) */
  music: string;
  /** gabarit visuel */
  type: string;
  /** false : pas de volet de pixels à l'entrée de la scène */
  wipe?: boolean;
  /** bruitages supplémentaires ancrés sur des mots */
  sfx?: SfxCue[];
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  [k: string]: any;
};

export type EpisodeSpec = {
  episode: string;          // « ep002 »
  num: number;              // 2
  slug: string;             // « ep002-pikachu-illustrator »
  title: string;            // titre long (métadonnées)
  stamp: string;            // titre du tampon, 2 à 4 mots en capitales
  accent: AccentName;
  /** version du langage visuel : 2 = tampon discret, images réelles en grand, rythme resserré (contrôles renforcés) */
  v?: number;
  /** images de cartes absentes de pokemontcg.io / TCGdex : {nom: {url}} (scripts/fetch_cards.py) */
  cards?: Record<string, {url: string; page?: string; crop?: number[]}>;
  category: 'cartes' | 'jeux' | 'origines' | 'anime' | 'pop';
  fps: number;
  tail: number;
  lead: number;
  /** index du dernier mot de l'accroche : le tampon #00X arrive juste après */
  hookEnd: number;
  /** temps forts musicaux (crash + grosse caisse) sur ces mots */
  hits?: number[];
  /** sous-titres : mot en minuscules → nom | nombre | vedette | alerte */
  keywords: Record<string, 'nom' | 'nombre' | 'vedette' | 'alerte'>;
  scenes: SceneSpec[];
  thumbnail: {pokemon?: number; tcg?: string; lines: string[]; banner: string; bannerHighlight?: string; bg?: string};
};

export type Words = {duration: number; words: {text: string; start: number; end: number; para?: number}[]};

// ── Ligne de temps ──
export type SceneSpan = SceneSpec & {from: number; dur: number};
export type Timeline = {
  fps: number;
  words: Words['words'];
  total: number;
  scenes: SceneSpan[];
  stampFrom: number;
  /** début de la carte de fin (sous-titres masqués ensuite) */
  endCard: number;
  wf: (i: number) => number;
  wfe: (i: number) => number;
};

export function makeTimeline(spec: EpisodeSpec, voice: Words): Timeline {
  const fps = spec.fps;
  const W = voice.words;
  const safe = (i: number) => W[Math.max(0, Math.min(W.length - 1, i))];
  const wf = (i: number) => Math.round(safe(i).start * fps);
  const wfe = (i: number) => Math.round(safe(i).end * fps);
  const total = Math.ceil((voice.duration + spec.tail) * fps);
  const lead = Math.round(spec.lead * fps);
  const scenes: SceneSpan[] = spec.scenes.map((s, k) => {
    const from = k === 0 ? 0 : wf(s.word) - lead;
    const next = k + 1 < spec.scenes.length ? wf(spec.scenes[k + 1].word) - lead : total;
    return {...s, from, dur: next - from};
  });
  const outro = scenes[scenes.length - 1];
  const endCard = outro.from + (outro.type === 'outro' ? (outro.card !== undefined ? wf(outro.card) - outro.from : 36) : outro.dur);
  return {fps, words: W, total, scenes, stampFrom: wfe(spec.hookEnd) + 4, endCard, wf, wfe};
}


/** Repères d'une scène, en images relatives à son début. */
export function sceneBeats(s: SceneSpan, tl: Timeline) {
  const w = (i: number) => tl.wf(i) - s.from;
  const we = (i: number) => tl.wfe(i) - s.from;
  /** mot donné, sinon une fraction de la durée de la scène */
  const beat = (word: Beat, frac: number) => (typeof word === 'number' ? w(word) : Math.round(s.dur * frac));
  return {w, we, beat};
}
