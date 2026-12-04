// Rend des images fixes de contrôle et une planche contact.
// Usage : node scripts/stills.mjs <composition> <dossier> <frame1,frame2,...> [scale]
import {bundle} from '@remotion/bundler';
import {renderStill, selectComposition} from '@remotion/renderer';
import path from 'node:path';
import fs from 'node:fs';
const [comp, outDir, framesArg, scaleArg] = process.argv.slice(2);
const frames = framesArg.split(',').map(Number);
fs.mkdirSync(outDir, {recursive: true});
const serveUrl = await bundle({entryPoint: path.resolve('src/index.ts')});
const props = {withAudio: false, showSafe: false};
const CLOUD_CHROME = '/opt/pw-browsers/chromium_headless_shell';
process.env.REMOTION_CHROME ||= fs.existsSync(CLOUD_CHROME) ? CLOUD_CHROME : '';
const composition = await selectComposition({serveUrl, id: comp, inputProps: props, browserExecutable: process.env.REMOTION_CHROME});
const out = [];
for (let i = 0; i < frames.length; i += 4) {
  await Promise.all(frames.slice(i, i + 4).map(async (fr) => {
    const p = path.join(outDir, `f${String(fr).padStart(5, '0')}.png`);
    await renderStill({composition, serveUrl, output: p, frame: fr, inputProps: props, browserExecutable: process.env.REMOTION_CHROME, scale: Number(scaleArg || 0.5)});
    out.push(p);
  }));
}
console.log('ok', out.length);
