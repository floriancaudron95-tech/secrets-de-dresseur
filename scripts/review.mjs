// Planche contact de contrôle d'un épisode générique (2 images par scène + tampon + carte de fin).
// Usage : node scripts/review.mjs <slug> [scale=0.5]   ->  out/<slug>/review/sheet.png
// Prérequis : episodes/<slug>/{episode.json, words.json, timeline.json} (timeline.json : scripts/cues.ts)
import {bundle} from '@remotion/bundler';
import {renderStill, selectComposition} from '@remotion/renderer';
import {execFileSync} from 'node:child_process';
import path from 'node:path';
import fs from 'node:fs';
const [slug, scaleArg] = process.argv.slice(2);
const dir = path.join('episodes', slug);
const read = (f) => JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'));
const tl = read('timeline.json');
const frames = new Set([tl.stampFrom + 12, tl.endCard + 45]);
for (const s of tl.scenes) {
  if (s.type === 'outro') { frames.add(s.from + 20); continue; }
  frames.add(s.from + Math.round(s.dur * 0.3)); frames.add(s.from + Math.round(s.dur * 0.8));
}
const list = [...frames].filter((f) => f >= 0 && f < tl.total).sort((a, b) => a - b);
const outDir = path.join('out', slug, 'review');
fs.rmSync(outDir, {recursive: true, force: true});
fs.mkdirSync(outDir, {recursive: true});
const props = {spec: read('episode.json'), words: read('words.json'), withAudio: false, showSafe: false};
const serveUrl = await bundle({entryPoint: path.resolve('src/index.ts')});
const CLOUD_CHROME = '/opt/pw-browsers/chromium_headless_shell';
const browserExecutable = process.env.REMOTION_CHROME || (fs.existsSync(CLOUD_CHROME) ? CLOUD_CHROME : undefined);
const composition = await selectComposition({serveUrl, id: 'Episode', inputProps: props, browserExecutable});
for (let i = 0; i < list.length; i += 4) {
  await Promise.all(list.slice(i, i + 4).map((fr) => renderStill({composition, serveUrl, frame: fr, inputProps: props, browserExecutable,
    output: path.join(outDir, `f${String(fr).padStart(5, '0')}.png`), scale: Number(scaleArg || 0.5)})));
}
// miniature
const thumb = await selectComposition({serveUrl, id: 'Thumbnail', inputProps: {spec: props.spec}, browserExecutable});
await renderStill({composition: thumb, serveUrl, frame: 0, inputProps: {spec: props.spec}, browserExecutable, output: path.join('out', slug, 'miniature.png')});
execFileSync('python3', ['scripts/sheet.py', outDir, '6', '220'], {stdio: 'inherit'});
console.log(`${list.length} images -> ${outDir}/sheet.png ; miniature -> out/${slug}/miniature.png`);
