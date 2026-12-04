import {Config} from '@remotion/cli/config';

// Chromium « headless shell » préinstallé dans l'environnement (à adapter ou supprimer en local).
if (process.env.REMOTION_CHROME) Config.setBrowserExecutable(process.env.REMOTION_CHROME);
// Images intermédiaires en PNG : indispensable pour garder des pixels nets (pas d'artefacts JPEG).
Config.setVideoImageFormat('png');
Config.setPixelFormat('yuv420p');
Config.setCodec('h264');
Config.setCrf(16);
Config.setConcurrency(4);
Config.setOverwriteOutput(true);
