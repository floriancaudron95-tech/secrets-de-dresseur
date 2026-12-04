// Exporte le calage des bruitages d'un épisode en JSON (lu par scripts/audio.py sfxmix).
// npx tsx scripts/export_cues.ts ep001
import {writeFileSync} from 'fs';
import {SFX} from '../src/episodes/ep001/sfx';
import {FPS, TOTAL_FRAMES} from '../src/episodes/ep001/timing';

const out = 'src/episodes/ep001/sfx_cues.json';
writeFileSync(out, JSON.stringify({fps: FPS, totalFrames: TOTAL_FRAMES, cues: SFX}, null, 1));
console.log(out, SFX.length, 'repères');
