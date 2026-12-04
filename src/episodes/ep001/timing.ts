import voice from './words.json';
import board from './storyboard.json';

export const FPS = board.fps;
export type Word = {text: string; start: number; end: number; para: number};
export const WORDS: Word[] = voice.words;

/** Image (frame) absolue où commence le mot n°i de la voix off. */
export const wf = (i: number) => Math.round(WORDS[i].start * FPS);
/** Image absolue où finit le mot n°i. */
export const wfe = (i: number) => Math.round(WORDS[i].end * FPS);

export const VOICE_FRAMES = Math.ceil(voice.duration * FPS);
export const TOTAL_FRAMES = Math.ceil((voice.duration + board.tail) * FPS);

export type SceneSpan = {id: string; from: number; dur: number; music: string};
const lead = Math.round(board.lead * FPS);
export const SCENES: SceneSpan[] = board.scenes.map((s, k) => {
  const from = k === 0 ? 0 : wf(s.word) - lead;
  const next = k + 1 < board.scenes.length ? wf(board.scenes[k + 1].word) - lead : TOTAL_FRAMES;
  return {id: s.id, from, dur: next - from, music: s.music};
});
export const scene = (id: string) => SCENES.find((s) => s.id === id)!;
/** Image du mot i, relative au début de la scène `id`. */
export const rel = (id: string, i: number) => wf(i) - scene(id).from;

/** Apparition du tampon d'épisode (« #001 ») : juste après la fin de l'accroche. */
export const STAMP_FROM = Math.round(WORDS[19].end * FPS) + 4;
