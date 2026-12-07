// ─────────────────────────────────────────────────────────────
//  Moteur générique d'épisode : un épisode = episode.json + words.json.
//  Chaque scène choisit un « gabarit » (type) et s'ancre sur un mot de la voix off.
// ─────────────────────────────────────────────────────────────
import {C} from '../brand/theme';
import {trim} from '../engine/art';
import {img} from '../engine/assets';
import namesFr from '../data/names_fr_all.json';

import {AccentName, Beat, EpisodeSpec, sceneBeats, SceneSpan, Timeline} from './timeline';
export * from './timeline';

// ── Couleurs d'accent (1 par dossier). « text » : teinte lisible en sous-titres. ──
export type Accent = {main: string; dark: string; glow: string; text: string};
export const ACCENTS: Record<AccentName, Accent> = {
  rose: {main: C.rose, dark: C.violetFonce, glow: C.roseClair, text: C.rose},
  herbe: {main: C.herbe, dark: C.foretFonce, glow: C.herbeClair, text: C.herbeClair},
  violet: {main: C.violet, dark: C.violetFonce, glow: '#c9b4ff', text: '#c9b4ff'},
  rouge: {main: C.rouge, dark: C.rougeFonce, glow: '#ffb0b0', text: '#ff8a8a'},
  ocean: {main: C.ocean, dark: C.oceanFonce, glow: C.lagon, text: '#8fb6ff'},
  lagon: {main: C.lagon, dark: C.oceanFonce, glow: '#a8ecff', text: C.roseClair},
  or: {main: C.or, dark: C.orFonce, glow: '#fff2a8', text: C.roseClair},
  braise: {main: C.braise, dark: C.rougeFonce, glow: '#ffd0a8', text: C.roseClair},
};

// ── Contexte d'une scène, transmis au gabarit ──
export type SceneCtx = {
  s: SceneSpan;
  ep: EpisodeSpec;
  tl: Timeline;
  a: Accent;
  dur: number;
  /** image (relative au début de la scène) où commence le mot i */
  w: (i: number) => number;
  /** image (relative) où finit le mot i */
  we: (i: number) => number;
  /** repère : mot donné, sinon une fraction de la durée de la scène */
  beat: (word: Beat, frac: number) => number;
};
export function sceneCtx(s: SceneSpan, ep: EpisodeSpec, tl: Timeline): SceneCtx {
  return {s, ep, tl, a: ACCENTS[ep.accent] ?? ACCENTS.rose, dur: s.dur, ...sceneBeats(s, tl)};
}

// ── Sprites officiels (téléchargés par scripts/fetch_sprites.py) ──
export const frontPath = (id: number) => `pokemon/front/${id}.png`;
export const backPath = (id: number) => `pokemon/back/${id}.png`;
export const iconPath = (id: number) => `pokemon/icon/${id}.png`;
export const front = (id: number) => trim(img(frontPath(id)), 'front' + id);
export const back = (id: number) => trim(img(backPath(id)), 'back' + id);
export const icon = (id: number) => trim(img(iconPath(id)), 'icon' + id);
export const nameFr = (id: number) => (namesFr as Record<string, string>)[String(id)] ?? `N°${id}`;

/** Tous les numéros de Pokémon cités par l'épisode (clés « pokemon » et « pokemons », à toute profondeur). */
export function collectPokemon(o: unknown, out = new Set<number>()): Set<number> {
  if (Array.isArray(o)) o.forEach((v) => collectPokemon(v, out));
  else if (o && typeof o === 'object') {
    for (const [k, v] of Object.entries(o)) {
      if ((k === 'pokemon' || k === 'rare' || k === 'ally' || k === 'foe') && typeof v === 'number') out.add(v);
      else if (k === 'pokemons' && Array.isArray(v)) v.forEach((n) => typeof n === 'number' && out.add(n));
      else collectPokemon(v, out);
    }
  }
  return out;
}
/** Image réelle d'une carte (scripts/fetch_cards.py), d'après son identifiant pokemontcg.io (ex. « base1-4 »). */
export const cardPath = (tcg: string) => `cards/${tcg}.png`;
/** Tous les identifiants de cartes réelles cités par l'épisode (clé « tcg », à toute profondeur). */
export function collectTcg(o: unknown, out = new Set<string>()): Set<string> {
  if (Array.isArray(o)) o.forEach((v) => collectTcg(v, out));
  else if (o && typeof o === 'object') for (const [k, v] of Object.entries(o)) { if (k === 'tcg' && typeof v === 'string') out.add(v); else collectTcg(v, out); }
  return out;
}
export function episodeImages(spec: EpisodeSpec): string[] {
  const ids = [...collectPokemon({scenes: spec.scenes, thumbnail: spec.thumbnail})];
  const cards = [...collectTcg(spec.scenes)].map(cardPath);
  const backs = new Set<number>();
  spec.scenes.forEach((s) => { if (s.type === 'battle' && typeof s.ally === 'number') backs.add(s.ally); });
  return [...ids.flatMap((id) => [frontPath(id), iconPath(id)]), ...[...backs].map(backPath), ...cards];
}

/** Nombre au format français : 78 000, 5,3 M. */
export function frNum(v: number, decimals = 0): string {
  const s = v.toFixed(decimals);
  const [i, d] = s.split('.');
  const int = i.replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
  return d ? `${int},${d}` : int;
}
