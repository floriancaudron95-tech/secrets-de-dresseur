import React from 'react';
import {AbsoluteFill} from 'remotion';
import {C, FONT, PX} from '../../brand/theme';
import {rays, sparkle, stars, trim} from '../../engine/art';
import {img, Preload} from '../../engine/assets';
import {PixelStage} from '../../engine/PixelStage';
import {dither, hash, rect, variant, vgrad} from '../../engine/pixel';
import {pixelOutline, SeriesLogo} from '../../ui/kit';

// Miniature verticale 1080×1920. Tout l'essentiel tient dans le recadrage 3:4 des grilles de profil
// (bande centrale y = 240 → 1680) : logo, titre, Mew, accroche.
const MEW_Y = 178; // centre de Mew (pixels virtuels)

const draw = (c: CanvasRenderingContext2D) => {
  vgrad(c, 0, 0, 180, 320, ['#0d0b26', '#1d1150', '#3b1d7a', C.violet, C.roseFonce]);
  stars(c, 180, 320, 0, 7, 110);
  rays(c, 90, MEW_Y, 300, 6, C.rose, 14, 0.22);
  rays(c, 90, MEW_Y, 300, 30, C.or, 7, 0.12);
  // halo
  for (let k = 0; k < 4; k++) {
    const r = 58 - k * 11;
    c.save(); c.beginPath(); c.arc(90, MEW_Y, r, 0, Math.PI * 2); c.clip();
    dither(c, 90 - r, MEW_Y - r, r * 2, r * 2, k % 2 ? C.roseClair : C.rose, 0.18 + k * 0.1);
    c.restore();
  }
  // pixels « glitch » : le Pokémon qui n'aurait pas dû être là
  for (let k = 0; k < 46; k++) {
    const x = Math.floor(hash(k * 3.1) * 22) * 8, y = 142 + Math.floor(hash(k * 7.3) * 13) * 8;
    if (Math.abs(x + 4 - 90) < 44 && Math.abs(y + 4 - MEW_Y) < 40) continue;
    rect(c, x, y, hash(k) > 0.6 ? 8 : 4, 4, [C.rose, C.lagon, C.or, C.roseClair, C.violet][k % 5]);
  }
  // Mew (sprite officiel FRLG, ×2) avec contour sombre
  const m = trim(img('pokemon/frlg/151.png'), 'frlg151');
  const out = variant(m, 'silhouette', C.nuit, 'thumbSil');
  for (const [dx, dy] of [[-2, 0], [2, 0], [0, -2], [0, 2], [3, 3]]) {
    c.drawImage(out, 90 - m.width + dx, MEW_Y - m.height + dy, m.width * 2, m.height * 2);
  }
  c.drawImage(m, 90 - m.width, MEW_Y - m.height, m.width * 2, m.height * 2);
  for (const [x, y, s] of [[34, 140, 4], [148, 150, 3], [140, 214, 4], [42, 210, 2], [120, 120, 2]]) sparkle(c, x, y, s, C.roseClair);
};

const Line: React.FC<{text: string; size: number; color: string; top: number}> = ({text, size, color, top}) => (
  <div style={{position: 'absolute', left: 0, right: 0, top, textAlign: 'center', fontFamily: FONT.titre, fontSize: size, color, lineHeight: 1, textShadow: pixelOutline(C.nuit, Math.round(size / 11), Math.round(size / 9))}}>{text}</div>
);

export const Ep001Thumbnail: React.FC = () => (
  <Preload images={['pokemon/frlg/151.png']}>
    <AbsoluteFill style={{background: C.nuit}}>
      <PixelStage draw={draw} />
      <div style={{position: 'absolute', left: 0, right: 0, top: 262, display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 28}}>
        <SeriesLogo scale={0.82} />
        <div style={{fontFamily: FONT.titre, fontSize: 40, color: C.nuit, background: C.or, padding: '16px 18px 12px', boxShadow: `${PX}px ${PX}px 0 ${C.nuit}`, transform: 'rotate(-4deg)'}}>#001</div>
      </div>
      <Line text="IL N'AURAIT" size={78} color={C.craie} top={492} />
      <Line text="JAMAIS DÛ" size={96} color={C.or} top={600} />
      <Line text="ÊTRE LÀ" size={78} color={C.craie} top={728} />
      <div style={{position: 'absolute', left: 0, right: 0, top: 1452, display: 'flex', justifyContent: 'center'}}>
        <div style={{fontFamily: FONT.jeu, fontWeight: 700, fontSize: 58, color: C.blanc, background: C.rouge, padding: '14px 34px', border: `${PX}px solid ${C.nuit}`, boxShadow: `${PX}px ${PX}px 0 ${C.nuit}`, transform: 'rotate(-3deg)'}}>
          Le secret de <span style={{color: C.roseClair}}>MEW</span>, n°151
        </div>
      </div>
    </AbsoluteFill>
  </Preload>
);
