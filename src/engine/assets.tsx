import React, {useEffect, useState} from 'react';
import {continueRender, delayRender, staticFile} from 'remotion';
import {FONTS_TO_LOAD} from '../brand/theme';

const images = new Map<string, HTMLImageElement>();

/** Image préchargée (synchrone). `path` relatif à /public. */
export function img(path: string): HTMLImageElement {
  const im = images.get(path);
  if (!im) throw new Error('image non préchargée : ' + path);
  return im;
}

function load(path: string) {
  return new Promise<void>((res, rej) => {
    if (images.has(path)) return res();
    const im = new Image();
    im.onload = () => { images.set(path, im); res(); };
    im.onerror = () => rej(new Error('échec chargement ' + path));
    im.src = staticFile(path);
  });
}

/** Bloque le rendu tant que polices et images ne sont pas prêtes. */
export const Preload: React.FC<{images: string[]; children: React.ReactNode}> = ({images: list, children}) => {
  const [handle] = useState(() => delayRender('préchargement des ressources'));
  const [ready, setReady] = useState(false);
  useEffect(() => {
    Promise.all([...list.map(load), ...FONTS_TO_LOAD.map((f) => document.fonts.load(f, 'AÉéèàç0123456789'))])
      .then(() => document.fonts.ready)
      .then(() => { setReady(true); continueRender(handle); })
      .catch((e) => { console.error(e); continueRender(handle); });
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  return ready ? <>{children}</> : null;
};
