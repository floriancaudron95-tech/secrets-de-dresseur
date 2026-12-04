import React, {useLayoutEffect, useMemo, useRef} from 'react';
import {useCurrentFrame} from 'remotion';
import {H, PX, VH, VW, W} from '../brand/theme';
import {Ctx, hash} from './pixel';

export type Camera = {
  /** point du monde (px virtuels) placé au centre de l'écran */
  cx?: number; cy?: number;
  zoom?: number;
  /** tremblement, en pixels virtuels */
  shake?: number;
  rot?: number;
};

type Props = {
  draw: (c: Ctx, f: number) => void;
  camera?: (f: number) => Camera;
  /** taille du monde (par défaut : l'écran virtuel 180×320) */
  w?: number; h?: number;
  style?: React.CSSProperties;
};

/**
 * Scène pixel art : on dessine dans un tampon basse résolution, puis on l'agrandit
 * au plus proche voisin vers le canvas 1080×1920 (aucun flou, pixels toujours nets).
 */
export const PixelStage: React.FC<Props> = ({draw, camera, w = VW, h = VH, style}) => {
  const f = useCurrentFrame();
  const ref = useRef<HTMLCanvasElement>(null);
  const buf = useMemo(() => {
    const cv = document.createElement('canvas');
    cv.width = w; cv.height = h;
    return cv;
  }, [w, h]);

  useLayoutEffect(() => {
    const b = buf.getContext('2d')!;
    b.setTransform(1, 0, 0, 1, 0, 0);
    b.imageSmoothingEnabled = false;
    b.globalAlpha = 1;
    b.clearRect(0, 0, w, h);
    draw(b, f);

    const out = ref.current!.getContext('2d')!;
    out.setTransform(1, 0, 0, 1, 0, 0);
    out.imageSmoothingEnabled = false;
    out.clearRect(0, 0, W, H);
    const cam = {cx: w / 2, cy: h / 2, zoom: 1, shake: 0, rot: 0, ...(camera ? camera(f) : {})};
    const sx = cam.shake ? Math.round((hash(f * 1.7) - 0.5) * 2 * cam.shake) * PX : 0;
    const sy = cam.shake ? Math.round((hash(f * 3.1 + 9) - 0.5) * 2 * cam.shake) * PX : 0;
    // la caméra ne sort jamais du décor : zoom plancher (le monde couvre l'écran) et recentrage.
    // Le zoom reste celui demandé quand il suffit, pour garder une échelle de pixels entière.
    const zoom = Math.max(cam.zoom, W / (w * PX), H / (h * PX));
    const s = PX * zoom;
    const hw = W / 2 / s, hh = H / 2 / s;
    cam.cx = Math.min(Math.max(cam.cx, hw), w - hw);
    cam.cy = Math.min(Math.max(cam.cy, hh), h - hh);
    out.translate(W / 2 + sx, H / 2 + sy);
    if (cam.rot) out.rotate(cam.rot);
    // calage sur la grille écran pour éviter les pixels de largeur inégale
    const ox = Math.round(-cam.cx * s), oy = Math.round(-cam.cy * s);
    out.translate(ox, oy);
    out.scale(s, s);
    // bords prolongés (pixels de bordure étirés) : un tremblement ne découvre jamais le fond
    const E = 40;
    out.drawImage(buf, 0, 0, 1, h, -E, 0, E, h);
    out.drawImage(buf, w - 1, 0, 1, h, w, 0, E, h);
    out.drawImage(buf, 0, 0, w, 1, 0, -E, w, E);
    out.drawImage(buf, 0, h - 1, w, 1, 0, h, w, E);
    out.drawImage(buf, 0, 0, 1, 1, -E, -E, E, E);
    out.drawImage(buf, w - 1, 0, 1, 1, w, -E, E, E);
    out.drawImage(buf, 0, h - 1, 1, 1, -E, h, E, E);
    out.drawImage(buf, w - 1, h - 1, 1, 1, w, h, E, E);
    out.drawImage(buf, 0, 0);
  });

  return <canvas ref={ref} width={W} height={H} style={{position: 'absolute', left: 0, top: 0, width: W, height: H, ...style}} />;
};
