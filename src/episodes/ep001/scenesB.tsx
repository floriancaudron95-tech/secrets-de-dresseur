import React from 'react';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {C, FONT, PX} from '../../brand/theme';
import {
  BALL, cartridge, chartFrame, cloud, dock, EMOTE, flames, grassTile, gridBg, handheld, house, magazine, MIC, office,
  person, pixText, pixTextC, postbox, postcard, rays, ROCKET, ship, SNAIL, sparkle, speedLines, stars, tree, trim, truck, van, water,
} from '../../engine/art';
import {img} from '../../engine/assets';
import {PixelStage} from '../../engine/PixelStage';
import {backOut, bounce, box, circle, clamp, dither, easeIn, easeInOut, easeOut, ellipse, hash, lin, line, mix, rbox, rect, sprite, variant, vgrad} from '../../engine/pixel';
import {Banner, BigText, DialogBox, Flash, Glitch, NamePlate, Panel, pixelOutline, SeriesLogo, SourceTag, Stamp} from '../../ui/kit';
import bwMeta from '../../../public/pokemon/bw/151_strip.json';
import {officeRoom} from './scenesA';
import {rel} from './timing';

const frlg = (n: number) => trim(img(`pokemon/frlg/${n}.png`), 'frlg' + n);
const icon = () => trim(img('pokemon/icons/151.png'), 'icon151');
const mewRB = () => trim(img('pokemon/rb/151.png'), 'rb151');

// ═════════════════════════════════════════════════════════════
// 6. UNE FARCE ENTRE DÉVELOPPEURS — présent mais introuvable
// ═════════════════════════════════════════════════════════════
export const Prank: React.FC = () => {
  const a = (i: number) => rel('prank', i);
  const tMew = a(94), tMais = a(99), tImp = a(100), tNorm = a(103);
  const p2 = tMew - 4, p3 = tMais - 2;
  const draw = (c: CanvasRenderingContext2D, f: number) => {
    if (f < p2) {
      officeRoom(c, f, 1);
      // Mew qui dépasse derrière l'écran du bureau n°4
      const peek = easeOut(lin(f, 10, 24)) * 13 - (f > p2 - 10 ? easeIn(lin(f, p2 - 10, p2)) * 13 : 0);
      c.save(); c.beginPath(); c.rect(0, 0, 180, 136); c.clip();
      sprite(c, icon(), 130 - 11, 136 - peek, {});
      c.restore();
      if (peek > 10 && Math.floor(f / 8) % 3 === 0) sparkle(c, 142, 124, 2, C.roseClair);
      // les développeurs rient
      for (const [x, y, k] of [[129, 76, 0], [96, 150, 1]] as const) {
        if (f > 8 && Math.floor((f + k * 9) / 12) % 2) sprite(c, EMOTE['♪'], x, y);
      }
      return;
    }
    if (f < p3) {
      gridBg(c, 180, 320, f, '#0c1c3a', '#11284e', 0.3);
      // cartouche aux rayons X
      c.save(); c.translate(90, 92); c.scale(3, 3); c.translate(-11, -13);
      cartridge(c, 0, 0, C.ocean, C.lagon);
      c.restore();
      dither(c, 57, 53, 66, 78, '#0c1c3a', 0.5);
      rbox(c, 70, 70, 40, 34, '#1c3d2e', C.lagon);       // puce
      for (let k = 0; k < 6; k++) { rect(c, 66, 74 + k * 5, 4, 2, C.or); rect(c, 110, 74 + k * 5, 4, 2, C.or); }
      const blink = Math.floor(f / 6) % 2;
      sprite(c, icon(), 90, 87, {anchor: 'c'});
      if (blink) sparkle(c, 104, 76, 2, C.or);
      const scan = 50 + ((f * 3) % 90);
      rect(c, 55, scan, 70, 1, C.lagon);
      return;
    }
    // fiche Pokédex : introuvable
    gridBg(c, 180, 320, f, '#3a0f2a', '#4a1636', 0.3);
    rbox(c, 8, 40, 164, 150, C.rouge, C.nuit);
    rbox(c, 14, 52, 72, 72, '#e8f4f0', C.nuit);
    dither(c, 15, 53, 70, 70, '#cfe6de', 0.5);
    const m = frlg(151);
    const hit = f >= tImp + 10 && f < tImp + 20;
    sprite(c, hit && f % 2 ? variant(m, 'white', '#fff', 'w151') : m, 50, 88 + Math.round(Math.sin(f / 7) * 2), {anchor: 'c'});
    rbox(c, 90, 52, 76, 132, C.craie, C.nuit);
    rbox(c, 14, 130, 72, 54, C.encre, C.nuit);
    pixText(c, 'N°151', 20, 138, C.or, 2);
    pixText(c, 'MEW', 20, 158, C.rose, 3);
    // la balle lancée rebondit
    if (f >= tImp - 4 && f < tImp + 30) {
      const t = lin(f, tImp - 4, tImp + 10);
      let bx = mix(-10, 44, t), by = mix(230, 80, t) - Math.sin(t * Math.PI) * 50;
      if (f >= tImp + 10) { const u = lin(f, tImp + 10, tImp + 30); bx = mix(44, 0, u); by = 80 + u * u * 200; }
      c.save(); c.translate(bx, by); c.rotate(f * 0.6); sprite(c, BALL, -6, -6); c.restore();
      if (f >= tImp + 10 && f < tImp + 14) sparkle(c, 44, 80, 5, C.or);
    }
  };
  const Content: React.FC = () => {
    const f = useCurrentFrame();
    if (f >= p2 && f < p3) {
      const rows = [['149', 'Dracolosse'], ['150', 'Mewtwo'], ['151', 'Mew']];
      return (
        <Panel x={90} y={850} w={900} h={340} fill={C.craie} inner={C.lagon}>
          <div style={{fontFamily: FONT.titre, fontSize: 26, color: C.ocean, marginBottom: 14}}>CONTENU DE LA CARTOUCHE</div>
          {rows.map(([n, name], k) => {
            const isMew = n === '151';
            const shown = f >= p2 + 6 + k * 5;
            return (
              <div key={n} style={{display: 'flex', justifyContent: 'space-between', fontFamily: FONT.jeu, fontWeight: 700, fontSize: 48, lineHeight: '74px', padding: '0 14px', opacity: shown ? 1 : 0, background: isMew && Math.floor(f / 6) % 2 ? C.roseClair : 'transparent', color: isMew ? C.roseFonce : C.encre}}>
                <span>N°{n} {name}</span><span style={{color: C.foret}}>✔</span>
              </div>
            );
          })}
        </Panel>
      );
    }
    if (f >= p3) {
      const lines: [string, string, string][] = [['ESPÈCE', 'Nouveau', C.encre], ['LIEU', '???', C.encre], ['CAPTURE', 'IMPOSSIBLE', C.rouge]];
      return (
        <div style={{position: 'absolute', left: 90 * PX + 24, top: 52 * PX + 30, width: 76 * PX - 48}}>
          {lines.map(([k, v, col], i) => (
            <div key={k} style={{marginBottom: 34, opacity: f >= p3 + 4 + i * 6 && (i < 2 || f >= tImp + 12) ? 1 : 0}}>
              <div style={{fontFamily: FONT.titre, fontSize: 22, color: C.ardoise}}>{k}</div>
              <div style={{fontFamily: FONT.jeu, fontWeight: 700, fontSize: 46, color: col, marginTop: 6}}>{v}</div>
            </div>
          ))}
        </div>
      );
    }
    return null;
  };
  const camera = (f: number) => (f < p2 ? {zoom: mix(1.5, 2.3, easeOut(lin(f, 0, 30))), cx: mix(110, 126, easeOut(lin(f, 0, 30))), cy: 140} : {zoom: 1, shake: f >= tImp + 10 && f < tImp + 14 ? 1 : 0});
  return (
    <AbsoluteFill>
      <PixelStage draw={draw} camera={camera} />
      <Content />
      <Stamp from={tNorm - 6} text="INTROUVABLE" x={540} y={1110} size={50} rot={-5} />
    </AbsoluteFill>
  );
};

// ═════════════════════════════════════════════════════════════
// 7. DÉMARRAGE DISCRET (illustration, sans chiffres)
// ═════════════════════════════════════════════════════════════
const chartPt = (t: number) => ({x: 26 + t * 124, y: 152 - t * 10 - Math.sin(t * 9) * 1.5});
function salesChart(c: CanvasRenderingContext2D, f: number, progress: number, boom = 0) {
  chartFrame(c, 10, 46, 160, 124);
  pixText(c, 'VENTES', 16, 49, C.blanc, 1);
  let prev = chartPt(0);
  const steps = 60;
  for (let k = 1; k <= steps * progress; k++) {
    const t = k / steps;
    let p = chartPt(t);
    if (boom > 0 && t > 0.55) p = {x: p.x, y: mix(p.y, 152 - Math.pow((t - 0.55) / 0.45, 1.6) * 96, easeOut(boom))};
    line(c, prev.x, prev.y, p.x, p.y, boom > 0 && t > 0.55 ? C.rouge : C.ocean);
    line(c, prev.x, prev.y + 1, p.x, p.y + 1, boom > 0 && t > 0.55 ? C.rougeFonce : C.oceanFonce);
    prev = p;
  }
  return prev;
}
export const Sales: React.FC = () => {
  const draw = (c: CanvasRenderingContext2D, f: number) => {
    gridBg(c, 180, 320, f, C.nuit, C.encre, 0.15);
    const tip = salesChart(c, f, mix(0.05, 0.45, easeOut(lin(f, 0, 70))));
    sprite(c, SNAIL, tip.x - 15, tip.y - 11);
    if (Math.floor(f / 10) % 2) sprite(c, EMOTE['…'], tip.x - 6, tip.y - 24);
  };
  return (
    <AbsoluteFill>
      <PixelStage draw={draw} camera={(f) => ({zoom: mix(2.1, 2.5, lin(f, 0, 70)), cx: mix(52, 66, lin(f, 0, 70)), cy: 140})} />
    </AbsoluteFill>
  );
};

// ═════════════════════════════════════════════════════════════
// 8. UN BUG IMPRÉVU — Mew apparaît chez certains joueurs
// ═════════════════════════════════════════════════════════════
function route(c: CanvasRenderingContext2D, f: number) {
  for (let j = 0; j < 20; j++) for (let i = 0; i < 12; i++) grassTile(c, i * 16, j * 16, i * 31 + j * 7);
  rect(c, 70, 0, 40, 320, C.sable);
  dither(c, 70, 0, 2, 320, C.brun, 0.5); dither(c, 108, 0, 2, 320, C.brun, 0.5);
  for (const [x, y] of [[4, 20], [150, 60], [4, 120], [152, 170], [6, 230], [150, 260]]) tree(c, x, y);
  // hautes herbes
  for (let j = 0; j < 5; j++) for (let i = 0; i < 4; i++) {
    const x = 20 + i * 12, y = 150 + j * 10;
    rect(c, x, y, 10, 8, C.foret);
    for (let k = 0; k < 3; k++) { rect(c, x + 1 + k * 3, y + 1 + ((f / 6 + i + j) % 2), 2, 4, C.herbe); }
  }
}
export const Bug: React.FC = () => {
  const a = (i: number) => rel('bug', i);
  const tBug = a(115), tMew = a(117);
  const pBattle = tMew - 6;
  const draw = (c: CanvasRenderingContext2D, f: number) => {
    if (f < pBattle) {
      route(c, f);
      const py = mix(250, 170, lin(f, 0, pBattle));
      person(c, 84, py, 'up', f, {hair: '#2a1a1a', shirt: C.rouge}, {walk: true});
      if (f >= tBug) {
        const amt = easeIn(lin(f, tBug, pBattle));
        for (let k = 0; k < 120 * amt; k++) {
          const x = Math.floor(hash(k * 3.1 + Math.floor(f / 2)) * 22) * 8, y = Math.floor(hash(k * 7.7 + Math.floor(f / 3)) * 40) * 8;
          const col = [C.rose, C.lagon, C.nuit, C.or, C.violet, C.blanc][k % 6];
          rect(c, x, y, 8, 8, col);
          if (k % 3 === 0) pixText(c, ['?', '#', '%', '!'][k % 4], x + 2, y + 1, C.nuit);
        }
      }
      return;
    }
    // ── combat ──
    vgrad(c, 0, 0, 180, 150, ['#9fdcf0', '#d7f2f6', '#f4f8e8']);
    for (let k = 0; k < 4; k++) cloud(c, ((k * 53 + f * 0.2) % 220) - 30, 20 + k * 13, 0.6);
    rect(c, 0, 150, 180, 170, '#8fd07a');
    dither(c, 0, 150, 180, 170, '#7cc06a', 0.5);
    ellipse(c, 122, 128, 40, 9, '#5aa04a'); ellipse(c, 122, 127, 38, 7, '#b5e28a'); ellipse(c, 122, 126, 30, 5, '#c9ee9e');
    const m = frlg(151);
    const k = f - pBattle;
    const x = mix(-40, 122, easeOut(lin(k, 2, 16)));
    const glitchMew = hash(f * 1.3) > 0.85;
    sprite(c, glitchMew ? variant(m, 'silhouette', C.violet, 'gl') : m, x, 128 - Math.round(Math.sin(f / 6) * 1), {anchor: 'b'});
    // boîte de PV ennemie
    rbox(c, 8, 44, 92, 30, C.craie, C.nuit);
    rect(c, 9, 45, 90, 2, C.blanc);
    pixText(c, 'MEW', 14, 49, C.nuit, 2);
    pixText(c, 'N.?', 74, 51, C.nuit, 1);
    rect(c, 28, 63, 66, 5, C.nuit); pixText(c, 'PV', 14, 63, C.or, 1);
    rect(c, 29, 64, 64, 3, C.herbe);
    // résidus de glitch
    for (let q = 0; q < 6; q++) if (hash(q + f * 0.9) > 0.6) rect(c, 100 + hash(q * 2 + f) * 50, 70 + hash(q * 5 + f) * 60, 3, 2, [C.rose, C.lagon, C.nuit][q % 3]);
  };
  return (
    <AbsoluteFill>
      <PixelStage draw={draw} camera={(f) => ({zoom: f < pBattle ? mix(1, 1.25, lin(f, 0, pBattle)) : 1, cx: 90, cy: f < pBattle ? 190 : 160, shake: f >= tBug && f < pBattle ? 1 : 0})} />
      <Glitch from={tBug} to={pBattle + 4} intensity={1} />
      <Flash at={pBattle - 4} dur={4} color="#000" peak={1} />
      <Flash at={pBattle} dur={6} />
      <DialogBox from={pBattle + 6} to={999} text="Un MEW sauvage apparaît !" y={950} />
    </AbsoluteFill>
  );
};

// ═════════════════════════════════════════════════════════════
// 9. LES RUMEURS S'ENFLAMMENT
// ═════════════════════════════════════════════════════════════
const KIDS = [
  {x: 64, y: 104, dir: 'side' as const, flip: false, look: {hair: C.rouge, shirt: C.ocean}},
  {x: 104, y: 104, dir: 'side' as const, flip: true, look: {hair: '#1d1b2a', shirt: C.or}},
  {x: 84, y: 86, dir: 'down' as const, flip: false, look: {hair: '#6a4a2a', shirt: C.herbe}},
  {x: 70, y: 126, dir: 'up' as const, flip: false, look: {hair: '#2a2a2a', shirt: C.violet}},
  {x: 98, y: 126, dir: 'up' as const, flip: false, look: {hair: C.braise, shirt: C.rose}},
];
export const Rumors: React.FC = () => {
  const a = (i: number) => rel('rumors', i);
  const tFire = a(124);
  const draw = (c: CanvasRenderingContext2D, f: number) => {
    vgrad(c, 0, 0, 180, 320, ['#e9c995', C.sable, '#d9b06a']);
    for (let k = 0; k < 40; k++) rect(c, hash(k) * 180, hash(k * 3) * 320, 2, 1, '#c99a5a');
    for (let x = 0; x < 180; x += 8) { rect(c, x, 30, 2, 16, C.brunFonce); } rect(c, 0, 32, 180, 2, C.brun); rect(c, 0, 40, 180, 2, C.brun);
    tree(c, 2, 46); tree(c, 160, 56); house(c, 120, 230, C.ocean, C.oceanFonce);
    KIDS.forEach((k, i) => person(c, k.x, k.y + (Math.floor((f + i * 4) / 5) % 2), k.dir, f, k.look, {flip: k.flip}));
    if (f >= tFire - 2) {
      const h = 30 + 70 * easeOut(lin(f, tFire - 2, tFire + 14));
      flames(c, 0, 322, 180, h, f, 3);
      dither(c, 0, 0, 180, 320, C.braise, 0.12 * easeOut(lin(f, tFire, tFire + 10)));
    }
  };
  const bubbles: [string, number, number, number][] = [['MEW ?!', 150, 360, 2], ['IL EXISTE !', 520, 300, 7], ['J’L’AI VU !', 610, 820, 12], ['151 ?!', 120, 860, 17], ['C’EST UN BUG ?', 330, 1030, 22], ['NON, C’EST VRAI !', 560, 560, 27]];
  const Bubbles: React.FC = () => {
    const f = useCurrentFrame();
    return (
      <>
        {bubbles.map(([t, x, y, d]) => {
          const k = f - d;
          if (k < 0) return null;
          const s = backOut(lin(k, 0, 6));
          return (
            <div key={t} style={{position: 'absolute', left: x, top: y, transform: `scale(${s}) rotate(${(hash(d) - 0.5) * 8}deg)`, transformOrigin: 'left bottom'}}>
              <div style={{fontFamily: FONT.jeu, fontWeight: 700, fontSize: 46, color: C.nuit, background: C.craie, padding: '10px 22px', border: `${PX}px solid ${C.nuit}`, whiteSpace: 'nowrap', boxShadow: `${PX}px ${PX}px 0 ${C.nuit}`}}>{t}</div>
            </div>
          );
        })}
      </>
    );
  };
  return (
    <AbsoluteFill>
      <PixelStage draw={draw} camera={(f) => ({zoom: mix(1.5, 1.8, lin(f, 0, 58)), cx: 88, cy: 118, shake: f >= tFire && f < tFire + 6 ? 1 : 0})} />
      <Bubbles />
    </AbsoluteFill>
  );
};

// ═════════════════════════════════════════════════════════════
// 10. LE CONCOURS COROCORO — 20 Mew à gagner
// ═════════════════════════════════════════════════════════════
export const CoroCoro: React.FC = () => {
  const a = (i: number) => rel('corocoro', i);
  const tMag = a(127), tConc = a(131), t20 = a(132);
  const magY = (f: number) => mix(-200, 44, bounce(lin(f, tMag - 6, tMag + 12)));
  const draw = (c: CanvasRenderingContext2D, f: number) => {
    rect(c, 0, 0, 180, 320, C.or);
    speedLines(c, 90, 130, 180, 320, f, C.braise, 40);
    if (f < tMag - 6) { pixTextC(c, '?', 90, 110, C.rouge, 8); return; }
    const y = magY(f);
    magazine(c, 22, y, 136, 168, f);
    if (f < t20) {
      const sil = variant(mewRB(), 'silhouette', C.nuit, 'rbsil3');
      c.drawImage(sil, 90 - sil.width, Math.round(y + 64), sil.width * 2, sil.height * 2);
      if (Math.floor(f / 8) % 2) pixTextC(c, '?', 132, y + 66, C.rouge, 3);
    }
    if (f >= t20) {
      const ic = icon();
      for (let k = 0; k < 20; k++) {
        const t0 = t20 + k * 1.1;
        if (f < t0) continue;
        const s = backOut(lin(f, t0, t0 + 5));
        const col = k % 5, row = Math.floor(k / 5);
        const cx = 40 + col * 25, cy = y + 76 + row * 26;
        c.save(); c.translate(cx, cy); c.scale(s, s); sprite(c, ic, -ic.width / 2, -ic.height / 2); c.restore();
      }
    }
  };
  const Over: React.FC = () => {
    const f = useCurrentFrame();
    if (f < tMag - 6) return null;
    const y = magY(f) * PX;
    return (
      <>
        <div style={{position: 'absolute', left: 30 * PX, top: y + 6 * PX, width: 124 * PX, textAlign: 'center', fontFamily: FONT.titre, fontSize: 50, color: C.blanc, textShadow: pixelOutline(C.nuit, 5, 4)}}>COROCORO</div>
        <div style={{position: 'absolute', left: 30 * PX, top: y + 21 * PX, width: 124 * PX, textAlign: 'center', fontFamily: FONT.jeu, fontWeight: 700, fontSize: 32, color: C.or}}>MAGAZINE · 1996</div>
        {f >= tConc - 2 ? (
          <div style={{position: 'absolute', left: 600, top: y + 30 * PX, transform: `rotate(12deg) scale(${backOut(lin(f, tConc - 2, tConc + 6))})`, fontFamily: FONT.titre, fontSize: 40, color: C.nuit, background: C.lagon, padding: '16px 20px 12px', border: `${PX}px solid ${C.nuit}`}}>CONCOURS !</div>
        ) : null}
        {f >= t20 ? <BigText text="20 MEW À GAGNER" x={540} y={y + 52 * PX} size={50} color={C.roseClair} from={t20} /> : null}
      </>
    );
  };
  return (
    <AbsoluteFill>
      <PixelStage draw={draw} camera={(f) => ({zoom: 1, shake: f >= tMag + 4 && f < tMag + 10 ? 2 : 0})} />
      <Over />
    </AbsoluteFill>
  );
};

// ═════════════════════════════════════════════════════════════
// 11. LA CARTOUCHE PART PAR LA POSTE… et revient avec Mew
// ═════════════════════════════════════════════════════════════
const ROAD_Y = 140;
export const Mail: React.FC = () => {
  const a = (i: number) => rel('mail', i);
  const tEnv = a(139), tPoste = a(142), tPour = a(145), tAjoute = a(148), tMew = a(149);
  const pLab = tPour - 3;
  const vanPos = (f: number) => {
    const t = lin(f, tPoste + 2, pLab - 2);
    if (t < 0.55) return {x: mix(74, 132, t / 0.55), y: ROAD_Y, d: 1 as const};
    return {x: 132, y: mix(ROAD_Y, 76, (t - 0.55) / 0.45), d: 1 as const};
  };
  const draw = (c: CanvasRenderingContext2D, f: number) => {
    if (f < pLab) {
      for (let j = 0; j < 20; j++) for (let i = 0; i < 12; i++) grassTile(c, i * 16, j * 16, i * 13 + j * 29);
      rect(c, 20, ROAD_Y - 8, 128, 16, C.sable); rect(c, 124, 70, 16, ROAD_Y - 62, C.sable);
      dither(c, 20, ROAD_Y - 8, 128, 1, C.brun, 0.6); dither(c, 20, ROAD_Y + 7, 104, 1, C.brun, 0.6);
      office(c, 100, 12, 64, 58);
      house(c, 8, 90);
      postbox(c, 64, 104);
      for (const [x, y] of [[6, 20], [46, 40], [150, 96], [8, 170], [60, 166], [150, 170]]) tree(c, x, y);
      person(c, 50, 116, 'down', f, {hair: '#1d1b2a', shirt: C.ocean});
      // cartouche -> enveloppe -> boîte aux lettres
      if (f >= tEnv - 2 && f < tPoste + 4) {
        const t = lin(f, tEnv + 6, tPoste + 2);
        const ex = mix(56, 70, t), ey = mix(104, 104, t) - Math.sin(t * Math.PI) * 20;
        if (f < tEnv + 6) cartridge(c, 45, 82 - easeOut(lin(f, tEnv - 2, tEnv + 4)) * 6, C.rouge, C.braise);
        else { c.save(); c.translate(ex, ey); c.rotate(t * 1.2); c.translate(-7, -5); sprite(c, layerEnvelope(), 0, 0); c.restore(); }
      }
      if (f >= tPoste) {
        const v = vanPos(f);
        van(c, v.x - 13, v.y - 6, 1);
      }
      return;
    }
    // ── le programmateur ajoute Mew dans la cartouche ──
    gridBg(c, 180, 320, f, '#13203f', '#1b2d55', 0.25);
    rbox(c, 24, 104, 132, 70, '#d9d2bd', C.nuit);       // appareil
    rect(c, 26, 106, 128, 3, '#efe9d8');
    rbox(c, 34, 116, 70, 46, '#0e2238', C.nuit);        // écran
    rect(c, 120, 122, 26, 6, C.nuit);                    // fente
    for (let k = 0; k < 4; k++) circle(c, 118 + k * 9, 154, 2, [C.rouge, C.or, C.herbe, C.lagon][k]);
    const ins = easeOut(lin(f, pLab, pLab + 10));
    c.save(); c.beginPath(); c.rect(0, 0, 180, 125); c.clip();
    cartridge(c, 122, mix(60, 100, ins), C.rouge, C.braise, f >= tMew ? 0.8 : 0);
    c.restore();
    const prog = easeInOut(lin(f, tAjoute - 4, tMew + 2));
    pixText(c, 'AJOUT DE MEW', 38, 121, C.lagon, 1);
    rect(c, 38, 134, 62, 8, C.nuit); rect(c, 39, 135, Math.round(60 * prog), 6, C.rose);
    pixText(c, `${Math.round(prog * 100)}%`, 38, 148, C.or, 2);
    if (f >= tMew) {
      const k = f - tMew;
      const ic = icon();
      sprite(c, ic, 133, 70 - easeOut(lin(k, 0, 10)) * 16, {anchor: 'c'});
      for (let q = 0; q < 8; q++) sparkle(c, 133 + Math.cos(q + k / 5) * 18, 60 + Math.sin(q + k / 5) * 14, (k + q) % 8 < 4 ? 2 : 1, C.roseClair);
    }
  };
  return (
    <AbsoluteFill>
      <PixelStage draw={draw} camera={(f) => (f < pLab ? {zoom: mix(1.15, 1.08, lin(f, 0, pLab)), cx: 88, cy: 150} : {zoom: 1.1, cx: 90, cy: 146})} />
      <Flash at={pLab} dur={5} color={C.nuit} peak={0.8} />
    </AbsoluteFill>
  );
};
let envCanvas: HTMLCanvasElement | null = null;
function layerEnvelope() {
  if (!envCanvas) {
    envCanvas = document.createElement('canvas'); envCanvas.width = 14; envCanvas.height = 10;
    const c = envCanvas.getContext('2d')!;
    box(c, 0, 0, 14, 10, C.craie, C.nuit); line(c, 1, 1, 7, 5, C.nuit); line(c, 12, 1, 7, 5, C.nuit); rect(c, 10, 6, 2, 2, C.rouge);
  }
  return envCanvas;
}

// ═════════════════════════════════════════════════════════════
// 12. RÉSULTAT ? 78 000 PARTICIPATIONS
// ═════════════════════════════════════════════════════════════
export const Count: React.FC = () => {
  const a = (i: number) => rel('count', i);
  const t78 = a(151), tPart = a(152);
  const N = 520;
  const draw = (c: CanvasRenderingContext2D, f: number) => {
    vgrad(c, 0, 0, 180, 320, [C.encre, '#33356a', C.ardoise]);
    rect(c, 0, 250, 180, 70, '#2a2c58');
    // la carte solitaire (suspense)
    if (f < t78 + 4) {
      const y = mix(-12, 196, easeOut(lin(f, 0, t78)));
      const sway = Math.sin(f / 6) * 10;
      c.save(); c.translate(90 + sway, y); c.rotate(Math.sin(f / 6) * 0.3); postcard(c, -5, -3, 3); c.restore();
      return;
    }
    // l'avalanche
    const ground = (x: number) => 320 - 150 * easeOut(lin(f, t78, t78 + 70)) - Math.sin(x / 20) * 8 - hash(Math.floor(x / 6)) * 6;
    for (let k = 0; k < N; k++) {
      const t0 = t78 + hash(k * 1.7) * 55;
      if (f < t0) continue;
      const x = hash(k * 3.3) * 186 - 6;
      const g = ground(x) - hash(k * 2.2) * 30;
      const y = Math.min(g, -12 + 0.09 * Math.pow(f - t0, 2) * (1 + hash(k) * 2.5));
      c.save(); c.translate(x, y); if (y < g) c.rotate((f - t0) * 0.2 * (hash(k * 5) - 0.5)); postcard(c, -5, -3, k); c.restore();
    }
    for (let q = 0; q < 20; q++) {
      const t = (f * 2 + q * 37) % 320;
      rect(c, hash(q * 7) * 180, t, 2, 2, [C.rose, C.or, C.lagon, C.herbe][q % 4]);
    }
  };
  const Counter: React.FC = () => {
    const f = useCurrentFrame();
    if (f < t78 - 1) return <BigText text="?" x={540} y={520} size={150} color={C.or} from={8} />;
    const v = Math.round(78000 * easeOut(lin(f, t78 - 1, t78 + 26)));
    const txt = v.toLocaleString('fr-FR').replace(/\s/g, ' ');
    return (
      <>
        <BigText text={txt} x={540} y={470} size={104} color={C.or} from={t78 - 1} />
        <BigText text="PARTICIPATIONS" x={540} y={610} size={44} color={C.craie} from={tPart} />
      </>
    );
  };
  return (
    <AbsoluteFill>
      <PixelStage draw={draw} camera={(f) => ({zoom: 1, shake: f >= t78 && f < t78 + 12 ? 2 : 0})} />
      <Counter />
    </AbsoluteFill>
  );
};

// ═════════════════════════════════════════════════════════════
// 13. SATORU IWATA : « c'est là que tout a basculé »
// ═════════════════════════════════════════════════════════════
export const Iwata: React.FC = () => {
  const a = (i: number) => rel('iwata', i);
  const tSatoru = a(157), tDira = a(162), tBascule = a(169);
  const pMic = tSatoru - 4, pChart = tDira - 2;
  const draw = (c: CanvasRenderingContext2D, f: number) => {
    if (f < pMic) {
      gridBg(c, 180, 320, f * 4, C.nuit, C.encre, 0.25);
      circle(c, 90, 128, 46, C.nuit); circle(c, 90, 128, 44, C.craie); circle(c, 90, 128, 41, '#e9e4d2');
      for (let k = 0; k < 12; k++) { const an = (k / 12) * Math.PI * 2; rect(c, 90 + Math.cos(an) * 36 - 1, 128 + Math.sin(an) * 36 - 1, 3, 3, C.encre); }
      const sp = easeInOut(lin(f, 0, pMic));
      const a1 = sp * Math.PI * 2 * 6, a2 = sp * Math.PI * 2 * 0.5;
      line(c, 90, 128, 90 + Math.cos(a1 - 1.57) * 32, 128 + Math.sin(a1 - 1.57) * 32, C.rouge);
      line(c, 90, 128, 90 + Math.cos(a2 - 1.57) * 22, 128 + Math.sin(a2 - 1.57) * 22, C.nuit);
      circle(c, 90, 128, 2, C.nuit);
      return;
    }
    if (f < pChart) {
      rect(c, 0, 0, 180, 320, '#1a1530');
      for (let x = 0; x < 180; x += 12) { rect(c, x, 0, 6, 320, '#241c44'); rect(c, x + 5, 0, 1, 320, '#2e2456'); }
      for (let y = 30; y < 200; y++) { const w = 14 + (y - 30) * 0.3; dither(c, 90 - w, y, w * 2, 1, '#fff2c0', 0.07); }
      ellipse(c, 90, 196, 40, 7, '#3a3060'); ellipse(c, 90, 196, 30, 5, '#4a3e78');
      rect(c, 88, 142, 4, 54, C.nuit); rect(c, 89, 142, 2, 54, C.grisFonce);
      ellipse(c, 90, 196, 12, 2, C.nuit);
      c.save(); c.translate(90, 112); c.scale(3, 3); sprite(c, MIC, -4, -7); c.restore();
      for (let k = 0; k < 3; k++) { const r0 = 10 + ((f * 0.8 + k * 12) % 36); for (let t = 0; t < 40; t++) if (t % 3 === 0) { const an = -2.4 + (t / 40) * 1.6; rect(c, 90 + Math.cos(an) * r0 * 1.6 + 30, 120 + Math.sin(an) * r0, 1, 1, C.or); } }
      return;
    }
    gridBg(c, 180, 320, f, C.nuit, C.encre, 0.15);
    const boom = easeOut(lin(f, tBascule - 4, tBascule + 14));
    const tip = salesChart(c, f, 1, boom);
    sprite(c, SNAIL, chartPt(0.4).x - 15, chartPt(0.4).y - 11);
    if (boom > 0.05) {
      c.save(); c.translate(tip.x, tip.y); c.rotate(-0.35); sprite(c, ROCKET, -5, -14); c.restore();
      for (let q = 0; q < 10; q++) sparkle(c, tip.x - 8 - q * 4 + hash(q + f) * 4, tip.y + 6 + q * 3, (f + q) % 4 < 2 ? 1 : 2, q % 2 ? C.or : C.braise);
    }
    if (f >= tBascule + 4) for (let q = 0; q < 3; q++) {
      const t0 = tBascule + 4 + q * 9; const k = f - t0; if (k < 0 || k > 24) continue;
      const cx = 40 + q * 50, cy = 30 + q * 6;
      for (let s = 0; s < 12; s++) { const an = (s / 12) * Math.PI * 2; sparkle(c, cx + Math.cos(an) * k * 1.2, cy + Math.sin(an) * k * 1.2, k < 12 ? 1 : 0, [C.rose, C.or, C.lagon][q]); }
    }
  };
  const Year: React.FC = () => {
    const f = useCurrentFrame();
    if (f >= pMic) return null;
    const y = 1996 + Math.round(14 * easeInOut(lin(f, 2, pMic - 4)));
    return <BigText text={String(y)} x={540} y={1080} size={96} color={C.or} from={0} pop={false} />;
  };
  return (
    <AbsoluteFill>
      <PixelStage draw={draw} camera={(f) => (f >= pChart ? {zoom: mix(1.05, 1.15, lin(f, pChart, pChart + 90)), cx: 90, cy: 154, shake: f >= tBascule && f < tBascule + 8 ? 1 : 0} : {zoom: 1})} />
      <Year />
      <NamePlate from={pMic + 2} to={pChart} name="SATORU IWATA" role="Président de Nintendo (2002-2015)" y={940} accent={C.lagon} />
      <SourceTag from={pMic + 18} to={pChart + 60} text="Source : « Iwata Asks », Nintendo, 2010" y={1150} />
    </AbsoluteFill>
  );
};

// ═════════════════════════════════════════════════════════════
// 14. UNE FARCE DE 300 OCTETS… LE 1ER POKÉMON FABULEUX
// ═════════════════════════════════════════════════════════════
export const Mythical: React.FC = () => {
  const a = (i: number) => rel('mythical', i);
  const t300 = a(175), tDevenue = a(177), tFab = a(182);
  const pSky = tDevenue - 4;
  const total = bwMeta.durations_ms.reduce((x: number, y: number) => x + y, 0);
  const bwFrame = (f: number) => {
    let ms = ((f * 1000) / 30) % total;
    for (let k = 0; k < bwMeta.frames; k++) { ms -= bwMeta.durations_ms[k]; if (ms < 0) return k; }
    return 0;
  };
  const draw = (c: CanvasRenderingContext2D, f: number) => {
    if (f < pSky) {
      rect(c, 0, 0, 180, 320, C.nuit);
      for (let j = 0; j < 160; j++) for (let i = 0; i < 90; i++) {
        const inHole = i >= 43 && i < 49 && j >= 59 && j < 63;
        const hsh = hash(i * 13.1 + j * 71.7);
        rect(c, i * 2, j * 2, 2, 2, inHole ? (hash(i + j + Math.floor(f / 4)) > 0.4 ? C.rose : C.roseClair) : [C.ocean, C.oceanFonce, C.violetFonce, C.ardoise, C.encre][Math.floor(hsh * 5)]);
      }
      return;
    }
    vgrad(c, 0, 0, 180, 320, ['#140c34', '#2b1660', C.violet, C.roseFonce, '#ff9ac8']);
    stars(c, 180, 200, f, 21, 70);
    for (let k = 0; k < 4; k++) cloud(c, ((k * 70 - f * 0.25) % 260 + 260) % 260 - 50, 230 + k * 18, 1.2, '#f3e6ff', '#c9b2ea');
    for (let k = 0; k < 3; k++) cloud(c, ((k * 90 - f * 0.6) % 280 + 280) % 280 - 60, 270 + k * 20, 1.6, '#ffffff', '#e2d4f6');
    const rise = easeOut(lin(f, pSky, pSky + 20));
    const cy = mix(300, 118, rise) + Math.sin(f / 12) * 4;
    const pulse = 0.35 + 0.15 * Math.sin(f / 5);
    for (let k = 0; k < 4; k++) { const rr = 52 - k * 10; c.save(); c.beginPath(); c.arc(90, cy, rr, 0, Math.PI * 2); c.clip(); dither(c, 90 - rr, cy - rr, rr * 2, rr * 2, k % 2 ? C.roseClair : C.rose, pulse * (0.3 + k * 0.12)); c.restore(); }
    if (f >= tFab - 2) rays(c, 90, cy, 260, f, C.or, 16, 0.25 * easeOut(lin(f, tFab - 2, tFab + 10)));
    const strip = img('pokemon/bw/151_strip.png');
    const fr = bwFrame(f);
    c.drawImage(strip, fr * bwMeta.w, 0, bwMeta.w, bwMeta.h, Math.round(90 - bwMeta.w), Math.round(cy - bwMeta.h), bwMeta.w * 2, bwMeta.h * 2);
    for (let q = 0; q < 16; q++) {
      const t = (f * 0.8 + q * 13) % 70;
      sparkle(c, 90 + Math.cos(q * 2.1) * (24 + t), cy + Math.sin(q * 2.1) * (20 + t * 0.8), t < 35 ? 2 : 1, q % 2 ? C.blanc : C.or);
    }
  };
  return (
    <AbsoluteFill>
      <PixelStage draw={draw} camera={(f) => (f < pSky ? {zoom: mix(9, 6, easeOut(lin(f, 0, pSky))), cx: 92, cy: 122} : {zoom: 1})} />
      <BigText text="300 OCTETS" x={540} y={330} size={64} color={C.rose} from={t300} style={{opacity: useCurrentFrame() < pSky ? 1 : 0}} />
      <Flash at={pSky} dur={8} color={C.roseClair} peak={0.8} />
      <BigText text="1ER POKÉMON" x={540} y={290} size={58} color={C.craie} from={tFab - 4} />
      <BigText text="FABULEUX" x={540} y={390} size={84} color={C.or} from={tFab} />
      <Flash at={tFab} dur={7} color={C.or} peak={0.45} />
    </AbsoluteFill>
  );
};

// ═════════════════════════════════════════════════════════════
// 15. ET CHEZ NOUS ? LA RUMEUR DU CAMION (Carmin sur Mer)
// ═════════════════════════════════════════════════════════════
const TRUCK = {x: 112, y: 112};
export function harbor(c: CanvasRenderingContext2D, f: number, opts: {push?: number; thought?: number; px?: number; py?: number; walk?: boolean; emote?: string} = {}) {
  water(c, 0, 0, 180, 104, f);
  ship(c, -10, 30, 150);
  dock(c, 0, 100, 180, 50);
  rect(c, 0, 150, 180, 170, '#c9c4b4');
  for (let j = 150; j < 320; j += 10) for (let i = (j / 10) % 2 ? 0 : 10; i < 180; i += 20) rect(c, i, j, 1, 10, '#b3ad9b');
  for (let j = 150; j < 320; j += 10) rect(c, 0, j, 180, 1, '#b3ad9b');
  for (const x of [20, 60, 100]) { rect(c, x, 140, 4, 8, C.nuit); rect(c, x + 1, 141, 2, 6, C.grisFonce); }
  const shake = opts.push ? Math.round(Math.sin(f * 2.2) * opts.push) : 0;
  truck(c, TRUCK.x, TRUCK.y, shake);
  if (opts.push) for (let q = 0; q < 6; q++) { const t = (f + q * 5) % 16; rect(c, TRUCK.x + 2 + q * 7 + t * 0.3, TRUCK.y + 30 - t * 0.6, 2, 2, '#e8e2d0'); }
  if (opts.px !== undefined) person(c, opts.px, opts.py!, opts.walk ? 'side' : 'up', f, {hair: '#2a1a1a', shirt: C.rouge}, {walk: opts.walk});
  if (opts.emote && opts.px !== undefined) sprite(c, EMOTE[opts.emote], opts.px + 2, opts.py! - 12);
  if (opts.thought && opts.thought > 0) {
    const s = opts.thought;
    const bx = TRUCK.x + 6, by = TRUCK.y - 40;
    circle(c, TRUCK.x + 16, TRUCK.y - 4, 1, C.craie); circle(c, TRUCK.x + 18, TRUCK.y - 9, 2, C.craie);
    c.save(); c.globalAlpha = s;
    rbox(c, bx, by, 34, 30, C.craie, C.nuit);
    const sil = variant(mewRB(), 'silhouette', C.nuit, 'rbsil2');
    c.drawImage(sil, bx + 8, by + 4, 18, 20);
    pixText(c, '?', bx + 27, by + 3, C.rouge);
    c.restore();
  }
}
export const Truck: React.FC = () => {
  const a = (i: number) => rel('truck', i);
  const tRumeur = a(186), tJurait = a(188), tCamion = a(194), tCarmin = a(196);
  const draw = (c: CanvasRenderingContext2D, f: number) => {
    const walkT = lin(f, tRumeur - 4, tCamion - 4);
    const px = mix(16, 98, walkT), py = mix(186, 124, walkT);
    const walking = walkT > 0 && walkT < 1;
    const thought = f >= tJurait ? easeOut(lin(f, tJurait, tJurait + 6)) * (f > tCamion + 4 ? 1 - lin(f, tCamion + 4, tCamion + 10) : 1) : 0;
    const push = f >= tCamion + 6 && f < tCarmin + 18 ? 1 : 0;
    const emote = f >= tCamion && f < tCamion + 10 ? '!' : f >= tCarmin + 18 ? '…' : undefined;
    harbor(c, f, {px, py, walk: walking, push, thought, emote});
  };
  const camera = (f: number) => {
    const k = easeInOut(lin(f, tCamion - 6, tCamion + 8));
    return {zoom: mix(1.2, 1.9, k), cx: mix(90, 124, k), cy: mix(150, 124, k)};
  };
  return (
    <AbsoluteFill>
      <PixelStage draw={draw} camera={camera} />
      <Banner from={2} dur={tRumeur + 14} title="ET CHEZ NOUS ?" sub="LA RUMEUR DU CAMION" accent={C.lagon} />
      <Banner from={tCarmin - 6} dur={60} title="CARMIN SUR MER" accent={C.or} />
    </AbsoluteFill>
  );
};

// ═════════════════════════════════════════════════════════════
// 16. TOI, TU Y AS CRU ? — écran de fin
// ═════════════════════════════════════════════════════════════
const endTotal = bwMeta.durations_ms.reduce((x: number, y: number) => x + y, 0);
const endFrame = (f: number) => {
  let ms = ((f * 1000) / 30) % endTotal;
  for (let k = 0; k < bwMeta.frames; k++) { ms -= bwMeta.durations_ms[k]; if (ms < 0) return k; }
  return 0;
};
export const Outro: React.FC = () => {
  const pEnd = 36;
  const draw = (c: CanvasRenderingContext2D, f: number) => {
    if (f < pEnd) { harbor(c, f, {px: 98, py: 124, emote: '…'}); return; }
    gridBg(c, 180, 320, f, '#1d1240', '#2a1a58', 0.25);
    stars(c, 180, 320, f, 33, 80);
    const cy = 158 + Math.round(Math.sin(f / 10) * 3);
    const pulse = 0.25 + 0.1 * Math.sin(f / 6);
    for (let k = 0; k < 3; k++) { const rr = 36 - k * 9; c.save(); c.beginPath(); c.arc(90, cy, rr, 0, Math.PI * 2); c.clip(); dither(c, 90 - rr, cy - rr, rr * 2, rr * 2, k % 2 ? C.roseClair : C.rose, pulse * (0.3 + k * 0.15)); c.restore(); }
    const fr = endFrame(f);
    c.drawImage(img('pokemon/bw/151_strip.png'), fr * bwMeta.w, 0, bwMeta.w, bwMeta.h, Math.round(90 - bwMeta.w / 2), Math.round(cy - bwMeta.h / 2), bwMeta.w, bwMeta.h);
    for (let q = 0; q < 6; q++) sparkle(c, 90 + Math.cos(q + f / 10) * 46, cy + Math.sin(q + f / 10) * 34, (f + q * 3) % 10 < 5 ? 1 : 2, C.roseClair);
  };
  const End: React.FC = () => {
    const f = useCurrentFrame();
    if (f < pEnd) return null;
    const k = f - pEnd;
    const s = backOut(lin(k, 0, 10));
    return (
      <>
        <div style={{position: 'absolute', left: 0, right: 0, top: 300, display: 'flex', justifyContent: 'center', transform: `scale(${s})`}}>
          <SeriesLogo scale={1.15} />
        </div>
        <div style={{position: 'absolute', left: 60, right: 60, top: 600, textAlign: 'center', opacity: lin(k, 6, 12), fontFamily: FONT.jeu, fontWeight: 700, fontSize: 66, color: C.craie, textShadow: pixelOutline(C.nuit, 5, 4)}}>
          Et toi, tu y as cru ?
        </div>
        <div style={{position: 'absolute', left: 0, right: 0, top: 1210, display: 'flex', justifyContent: 'center', opacity: lin(k, 14, 20)}}>
          <div style={{fontFamily: FONT.jeu, fontWeight: 700, fontSize: 44, color: C.nuit, background: C.or, padding: '14px 28px', border: `${PX}px solid ${C.nuit}`, boxShadow: `${PX}px ${PX}px 0 ${C.nuit}`}}>Dis-le en commentaire !</div>
        </div>
        <div style={{position: 'absolute', left: 0, right: 0, top: 1360, textAlign: 'center', opacity: lin(k, 22, 28), fontFamily: FONT.titre, fontSize: 28, color: C.lagon}}>DOSSIER #002 · BIENTÔT</div>
      </>
    );
  };
  return (
    <AbsoluteFill>
      <PixelStage draw={draw} camera={(f) => (f < pEnd ? {zoom: 1.9, cx: 124, cy: 124} : {zoom: 1})} />
      <Stamp from={2} to={pEnd} text="RUMEUR : FAUSSE" x={540} y={560} size={48} rot={-7} />
      <End />
    </AbsoluteFill>
  );
};
