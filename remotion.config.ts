import {Config} from '@remotion/cli/config';

import fs from 'fs';

// Chromium « headless shell » préinstallé dans l'environnement cloud (sinon Remotion télécharge le sien).
const CLOUD_CHROME = '/opt/pw-browsers/chromium_headless_shell';
const chrome = process.env.REMOTION_CHROME || (fs.existsSync(CLOUD_CHROME) ? CLOUD_CHROME : '');
if (chrome) Config.setBrowserExecutable(chrome);
// Images intermédiaires en PNG : indispensable pour garder des pixels nets (pas d'artefacts JPEG).
Config.setVideoImageFormat('png');
Config.setPixelFormat('yuv420p');
Config.setCodec('h264');
Config.setCrf(16);
Config.setConcurrency(4);
Config.setOverwriteOutput(true);
