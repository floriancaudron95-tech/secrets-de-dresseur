import React from 'react';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {C, FONT} from '../../brand/theme';
import {cartridge, desk, gridBg, handheld, PADLOCK, person, pixText, pixTextC, plant, rays, sparkle, stars, trim, woodFloor} from '../../engine/art';
import {img} from '../../engine/assets';
import {PixelStage} from '../../engine/PixelStage';
import {backOut, bounce, box, circle, clamp, dither, easeIn, easeInOut, easeOut, hash, layer, lin, line, mix, rbox, rect, sprite, variant, vgrad} from '../../engine/pixel';
import {Banner, BigText, DialogBox, Flash, NamePlate, PixelWipe, Stamp} from '../../ui/kit';
import names from '../../data/names_fr.json';
import {rel, scene} from './timing';

const mewRB = () => trim(img('pokemon/rb/151.png'), 'rb151');
const frlg = (n: number) => trim(img(`pokemon/frlg/${n}.png`), 'frlg' + n);

// ═════════════════════════════════════════════════════════════
// 1. ACCROCHE — un Pokémon qui n'aurait jamais dû exister
// ═════════════════════════════════════════════════════════════
export const Hook: React.FC = () => {
  const a = (i: number) => rel('hook', i);
  const tJamais = a(3), tSauve = a(17);
  const draw = (c: CanvasRenderingContext2D, f: number) => {
    gridBg(c, 180, 320, f, C.nuit, '#1b1c3a', 0.2);
    stars(c, 180, 320, f, 4, 70);
    if (f >= tSauve - 2) {
      const k = easeOut(lin(f, tSauve - 2, tSauve + 14));
      rays(c, 90, 111, 260, f, C.rose, 16, 0.32 * k);
      dither(c, 30, 50, 120, 120, C.violet, 0.25 * k);
    }
    const gy = 62 + Math.round((1 - easeOut(lin(f, 0, 6))) * 6);
    handheld(c, 60, gy, (cc, sx, sy, sw, sh) => {
      const glitch = (f >= tJamais && f < tJamais + 6) || f < 4;
      rect(cc, sx, sy, sw, sh, glitch && f % 2 ? C.gb0 : C.gb3);
      if (f < 4) { for (let i = 0; i < 160; i++) rect(cc, sx + hash(i + f * 9) * sw, sy + hash(i * 3 + f) * sh, 2, 1, C.gb1); return; }
      // silhouette du 151e
      const m = mewRB();
      const sil = variant(m, 'silhouette', f >= tSauve ? '#4b1f4f' : C.gb0, 'rbsil');
      const jx = f < 12 || glitch ? Math.round((hash(f) - 0.5) * 6) : 0;
      const scl = 0.72;
      if (f >= tSauve) sprite(cc, variant(m, 'outline', C.rose, 'rbout'), sx + sw / 2 - (m.width * scl) / 2 - 1 + jx, sy + 7 - 1, {scale: scl});
      sprite(cc, sil, sx + sw / 2 - (m.width * scl) / 2 + jx, sy + 7, {scale: scl});
      pixTextC(cc, 'N° ???', sx + sw / 2, sy + 1, C.gb1);
      if (Math.floor(f / 10) % 2) pixText(cc, '?', sx + sw - 7, sy + 10, C.gb1);
    });
    if (f >= tSauve) for (let k = 0; k < 10; k++) {
      const t = (f - tSauve + k * 7) % 40;
      sparkle(c, 90 + Math.cos(k * 2.3) * (30 + t), 111 + Math.sin(k * 2.3) * (30 + t * 1.2), t < 20 ? 2 : 1, k % 2 ? C.roseClair : C.or);
    }
  };
  const camera = (f: number) => {
    const out = easeOut(lin(f, 0, 70));
    const punch = f >= tSauve ? 0.18 * Math.max(0, 1 - (f - tSauve) / 10) : 0;
    return {
      zoom: mix(2.5, 1.25, out) + 0.12 * easeInOut(lin(f, 80, 200)) + punch,
      cx: mix(92, 90, out), cy: mix(90, 132, out),
      shake: f >= tJamais && f < tJamais + 8 ? 2 : f >= tSauve && f < tSauve + 6 ? 1 : 0,
    };
  };
  return (
    <AbsoluteFill>
      <PixelStage draw={draw} camera={camera} />
      <Flash at={tSauve} dur={9} color={C.roseClair} peak={0.7} />
    </AbsoluteFill>
  );
};

// ═════════════════════════════════════════════════════════════
// 2. JAPON, 27 FÉVRIER 1996 — Rouge et Vert, 150 créatures
// ═════════════════════════════════════════════════════════════
function city(c: CanvasRenderingContext2D, f: number, scroll: number) {
  vgrad(c, 0, 0, 180, 420, ['#2a1b5a', C.violetFonce, C.violet, C.roseFonce, C.braise, C.or]);
  circle(c, 128, 250 - scroll * 0.2, 14, '#ffe9a6');
  // Mont Fuji
  const fy = 300 - scroll * 0.35;
  for (let y = 0; y < 90; y++) { const w = 12 + y * 1.25; rect(c, 60 - w, fy + y, w * 2, 1, '#5b3c8a'); }
  for (let y = 0; y < 18; y++) { const w = 12 + y * 1.25; rect(c, 60 - w, fy + y, w * 2, 1, y % 5 === 4 ? '#c9c3e8' : '#ece9ff'); }
  // ville lointaine
  const by = 360 - scroll * 0.6;
  for (let i = 0; i < 18; i++) {
    const h = 20 + Math.floor(hash(i * 3.3) * 40), w = 10 + Math.floor(hash(i * 1.7) * 8);
    const x = i * 11 - 6;
    rect(c, x, by - h, w, h + 200, '#3a2563');
  }
  // ville proche avec fenêtres
  const ny = 420 - scroll;
  for (let i = 0; i < 9; i++) {
    const h = 40 + Math.floor(hash(i * 9.1) * 70), w = 20 + Math.floor(hash(i * 4.4) * 6);
    const x = i * 21 - 8;
    rect(c, x, ny - h, w, h + 200, C.nuit);
    rect(c, x, ny - h, w, 1, '#5a4a8a');
    for (let yy = ny - h + 4; yy < ny + 60; yy += 6) for (let xx = x + 3; xx < x + w - 3; xx += 5) {
      const on = hash(xx * 1.3 + yy * 7.1 + Math.floor(f / 40) * (hash(xx + yy) > 0.9 ? 1 : 0)) > 0.45;
      if (on) rect(c, xx, yy, 2, 3, hash(xx + yy * 3) > 0.8 ? C.lagon : C.or);
    }
  }
}

export const Japon: React.FC = () => {
  const a = (i: number) => rel('japon', i);
  const tRouge = a(25), tVert = a(27), tSortent = a(28), tAvec = a(32), tEnfin = a(37), tCroit = a(38);
  const p2 = a(24) - 3; // cartouches
  const p3 = tAvec - 4;  // Pokédex
  const draw = (c: CanvasRenderingContext2D, f: number) => {
    if (f < p2) {
      const s = easeInOut(lin(f, 0, p2)) * 90;
      city(c, f, 60 + s);
      return;
    }
    if (f < p3) {
      // fond diagonal Rouge / Vert
      rect(c, 0, 0, 180, 320, C.foret);
      c.fillStyle = C.rougeFonce;
      for (let y = 0; y < 320; y++) rect(c, 0, y, Math.round(140 - y * 0.35 + Math.sin((y + f) / 9) * 2), 1, C.rougeFonce);
      for (let y = 0; y < 320; y += 4) for (let x = (y / 4) % 2 ? 2 : 0; x < 180; x += 4) {
        const left = x < 140 - y * 0.35;
        rect(c, x, y, 1, 1, left ? C.rouge : C.herbe);
      }
      const lf = f - p2;
      // cartouches qui tombent
      const drop = (t0: number) => -40 + 72 * bounce(lin(f, t0, t0 + 16));
      const gbIn = easeOut(lin(f, tSortent, tSortent + 12));
      const insert = easeInOut(lin(f, tSortent + 14, tSortent + 26));
      const ry = drop(tRouge), gyy = drop(tVert);
      // console qui monte
      const hy = mix(330, 98, gbIn);
      const rx = mix(30, 79, insert), ryy = mix(ry, hy - 18 + 20 * insert, insert);
      if (f >= tRouge) cartridge(c, rx, ryy, C.rouge, C.braise, f > tSortent + 26 ? 0 : 0.4 + 0.3 * Math.sin(f / 3));
      handheld(c, 60, hy, (cc, sx, sy, sw, sh) => {
        const on = f > tSortent + 26;
        rect(cc, sx, sy, sw, sh, on ? C.gb3 : '#7a8a3a');
        if (on) { pixTextC(cc, 'POKEMON', sx + sw / 2, sy + 9, C.gb0); pixTextC(cc, 'ROUGE', sx + sw / 2, sy + 18, C.gb1); if (Math.floor(lf / 8) % 2) pixTextC(cc, 'START', sx + sw / 2, sy + 27, C.gb1); }
      });
      if (f >= tVert) cartridge(c, 128, gyy, C.foret, C.herbe, 0.4 + 0.3 * Math.sin(f / 3 + 1));
      if (f >= tRouge && insert < 0.3) pixTextC(c, 'ROUGE', rx + 11, ryy + 30, C.blanc, 2, C.nuit);
      if (f >= tVert) pixTextC(c, 'VERT', 139, gyy + 30, C.blanc, 2, C.nuit);
      if (f >= tVert && f < tVert + 10) sparkle(c, 139, gyy + 4, 4, C.or);
      if (f >= tRouge && f < tRouge + 10) sparkle(c, 41, ry + 4, 4, C.or);
      return;
    }
    // ── Pokédex (création originale de l'interface) ──
    gridBg(c, 180, 320, f, '#7a1c2c', '#8f2638', 0.3);
    rbox(c, 6, 36, 168, 168, C.rouge, C.nuit);
    rect(c, 8, 38, 164, 3, '#ff7a7a');
    circle(c, 18, 48, 5, C.nuit); circle(c, 18, 48, 4, C.lagon); rect(c, 16, 46, 2, 2, C.blanc);
    for (const [k, col] of [[0, C.rouge], [1, C.or], [2, C.herbe]] as const) circle(c, 32 + k * 8, 46, 2, col);
    rbox(c, 12, 60, 70, 70, '#e8f4f0', C.nuit);
    dither(c, 13, 61, 68, 68, '#cfe6de', 0.5);
    rbox(c, 86, 60, 82, 136, C.craie, C.nuit);
    rbox(c, 12, 136, 70, 60, C.encre, C.nuit);
    const t = lin(f, p3, tEnfin - 4);
    const n = Math.max(1, Math.min(150, Math.round(1 + 149 * easeInOut(t))));
    const glitchy = f >= tEnfin;
    if (!glitchy) {
      const s = frlg(n);
      sprite(c, s, 47, 95, {anchor: 'c'});
    } else {
      const m = frlg(151);
      const sil = variant(m, 'silhouette', C.nuit, 'sil151');
      const jx = f < tEnfin + 8 ? Math.round((hash(f) - 0.5) * 8) : 0;
      sprite(c, sil, 47 + jx, 95, {anchor: 'c'});
      if (Math.floor(f / 6) % 2) pixTextC(c, '?', 72, 66, C.rouge, 2);
    }
    // compteur
    const shown = glitchy ? (f < tCroit ? (Math.floor(f / 3) % 2 ? 150 : 151) : 151) : n;
    pixText(c, 'VUS', 18, 144, C.brume, 1);
    pixText(c, String(shown).padStart(3, '0'), 18, 156, glitchy ? C.rose : C.or, 4);
    pixText(c, glitchy ? '/???' : '/150', 50, 180, glitchy ? C.rose : C.craie, 2);
  };
  // liste HTML (noms officiels français, défilement synchronisé)
  const List: React.FC = () => {
    const f = useCurrentFrame();
    if (f < p3) return null;
    const t = lin(f, p3, tEnfin - 4);
    const n = Math.max(1, Math.min(150, Math.round(1 + 149 * easeInOut(t))));
    const glitchy = f >= tEnfin;
    const rows: React.ReactNode[] = [];
    const center = glitchy ? 151 : n;
    for (let k = -3; k <= 3; k++) {
      const id = center + k;
      if (id < 1 || id > 151) { rows.push(<div key={k} style={{height: 108}} />); continue; }
      const isCur = k === 0;
      const label = id === 151 ? (glitchy ? '??????' : '') : (names as string[])[id - 1];
      const hidden = id === 151 && !glitchy;
      rows.push(
        <div key={k} style={{height: 108, display: 'flex', alignItems: 'center', gap: 16, padding: '0 14px', background: isCur ? (glitchy ? C.rose : C.or) : 'transparent', opacity: hidden ? 0 : 1}}>
          <span style={{fontFamily: FONT.titre, fontSize: 24, color: C.encre}}>{String(id).padStart(3, '0')}</span>
          <span style={{fontFamily: FONT.jeu, fontWeight: 700, fontSize: 38, color: C.nuit, whiteSpace: 'nowrap'}}>{label}</span>
        </div>,
      );
    }
    return <div style={{position: 'absolute', left: 86 * 6 + 12, top: 60 * 6 + 24, width: 82 * 6 - 24, height: 136 * 6 - 48, overflow: 'hidden', display: 'flex', flexDirection: 'column', justifyContent: 'center'}}>{rows.slice(0, 7)}</div>;
  };
  const camera = (f: number) => ({
    zoom: f >= tEnfin && f < tEnfin + 8 ? 1.04 : 1,
    shake: f >= tEnfin && f < tEnfin + 6 ? 1 : f >= tRouge && f < tRouge + 4 ? 1 : 0,
  });
  return (
    <AbsoluteFill>
      <PixelStage draw={draw} camera={camera} w={180} h={320} />
      <List />
      <Banner from={a(20)} dur={p2 - a(20) - 2} title="JAPON" sub="27 FÉVRIER 1996" accent={C.or} />
      <PixelWipe at={p2} half={6} accent={C.rouge} />
      <PixelWipe at={p3} half={6} accent={C.herbe} dir={-1} />
      <Flash at={tSortent + 26} dur={6} color={C.gb3} peak={0.5} />
      <Stamp from={tEnfin + 2} to={rel('japon', 44) + 40} text="151 ?" x={780} y={1100} color={C.rose} size={52} rot={6} />
    </AbsoluteFill>
  );
};

// ═════════════════════════════════════════════════════════════
// 3. CHEZ GAME FREAK — retrait des outils de débogage, consigne
// ═════════════════════════════════════════════════════════════
const DEVS = [
  {hair: '#1d1b2a', shirt: C.ocean}, {hair: '#5a3a2a', shirt: C.foret}, {hair: '#2a2a2a', shirt: C.rouge},
  {hair: '#3a2a1a', shirt: C.violet}, {hair: '#151515', shirt: C.braise}, {hair: '#6a4a2a', shirt: C.ardoise},
];
export function officeRoom(c: CanvasRenderingContext2D, f: number, typingBoost = 0) {
  woodFloor(c, 0, 0, 180, 320);
  // mur du fond + fenêtre nocturne
  rect(c, 0, 0, 180, 46, '#3b3f6e'); rect(c, 0, 46, 180, 2, C.nuit);
  rbox(c, 10, 8, 60, 30, '#1b1f4a', C.nuit);
  stars(c, 58, 28, f, 9, 14, 0, 0);
  circle(c, 58, 18, 5, '#fff3c0');
  for (let i = 0; i < 6; i++) rect(c, 14 + i * 9, 26 - Math.floor(hash(i) * 10), 7, 12 + Math.floor(hash(i) * 10), C.nuit);
  rect(c, 39, 8, 2, 30, C.nuit);
  rbox(c, 96, 10, 66, 28, C.craie, C.nuit);      // tableau blanc
  line(c, 102, 18, 120, 14, C.ocean); line(c, 102, 24, 130, 24, C.rouge); circle(c, 145, 22, 6, C.rose); circle(c, 145, 22, 4, C.craie);
  pixText(c, '151?', 136, 30, C.ocean);
  plant(c, 166, 40);
  plant(c, 2, 40);
  // bureaux
  const spots = [[16, 70], [104, 70], [16, 140], [104, 140], [16, 210], [104, 210]];
  spots.forEach(([x, y], k) => {
    desk(c, x + 14, y, f + k * 13, k === 3 ? C.or : C.lagon);
    desk(c, x + 44 - 30, y, f, C.lagon, false);
    const typing = Math.floor((f + k * 5) / (4 - typingBoost)) % 2;
    person(c, x + 23, y + 22 + typing, 'up', f, DEVS[k]);
  });
}

export const Office: React.FC = () => {
  const a = (i: number) => rel('office', i);
  const tRetire = a(53), tConsigne = a(58), tStricte = a(59), tToucher = a(62), tBit = a(66);
  const pTerm = tRetire - 6;
  const pLock = tConsigne - 4;
  const draw = (c: CanvasRenderingContext2D, f: number) => {
    if (f < pTerm) { officeRoom(c, f); return; }
    if (f < pLock) {
      // gros plan sur l'écran cathodique
      officeRoom(c, f);
      dither(c, 0, 0, 180, 320, C.nuit, 0.75);
      rbox(c, 8, 46, 164, 150, '#e3dcc6', C.nuit);
      rect(c, 10, 186, 160, 8, '#c9c0a6');
      rbox(c, 16, 54, 148, 124, '#0e2238', C.nuit);
      for (let y = 56; y < 176; y += 2) rect(c, 17, y, 146, 1, '#102a44');
      circle(c, 160, 190, 2, C.herbe);
      return;
    }
    // ── consigne : la cartouche est verrouillée ──
    gridBg(c, 180, 320, f, '#2a0f1e', '#3a1428', 0.4);
    const alarm = Math.floor(f / 6) % 2;
    if (f >= tStricte) { dither(c, 0, 0, 180, 320, C.rouge, alarm ? 0.18 : 0.06); rays(c, 90, 40, 250, f * 3, C.rouge, 6, 0.18); }
    c.save(); c.translate(90, 118); c.scale(3, 3); c.translate(-11, -13);
    cartridge(c, 0, 0, C.rouge, C.braise);
    c.restore();
    // chaînes
    const ch = easeOut(lin(f, pLock + 2, pLock + 14));
    for (const s of [1, -1]) for (let k = 0; k < 22 * ch; k++) {
      const x = 90 + s * (-80 + k * 7.5), y = 70 + k * 4.6;
      rbox(c, x - 3, y - 2, 7, 5, C.gris, C.nuit);
      rect(c, x - 1, y, 3, 1, C.grisFonce);
    }
    // cadenas
    if (f >= tStricte - 2) {
      const d = bounce(lin(f, tStricte - 2, tStricte + 12));
      c.save(); c.translate(90, mix(-30, 128, d)); c.scale(2, 2);
      sprite(c, PADLOCK, -7, -8);
      c.restore();
    }
    // le bit interdit
    if (f >= tBit - 3) {
      const k = Math.floor((f - tBit) / 5) % 2;
      rect(c, 101, 147, 3, 3, k ? C.or : C.blanc);
      circle(c, 102, 148, 9, 'rgba(255,210,63,0.12)');
      line(c, 106, 146, 130, 132, C.or);
      pixText(c, '1 BIT', 132, 126, C.or, 2, C.nuit);
    }
  };
  const Terminal: React.FC = () => {
    const f = useCurrentFrame();
    if (f < pTerm || f >= pLock) return null;
    const lines = ['outil_debug_01', 'outil_debug_02', 'outil_debug_03', 'outil_debug_04', 'outil_debug_05'];
    const step = (pLock - pTerm - 18) / lines.length;
    return (
      <div style={{position: 'absolute', left: 17 * 6 + 18, top: 55 * 6 + 18, width: 146 * 6 - 36, fontFamily: FONT.jeu, fontWeight: 500, fontSize: 40, color: C.lagon, lineHeight: '64px'}}>
        <div style={{color: C.or, fontWeight: 700}}>ROM_FINALE &gt; nettoyage</div>
        {lines.map((l, k) => {
          const t0 = pTerm + 8 + k * step;
          if (f < t0) return null;
          const del = f > t0 + step * 0.55;
          return <div key={l} style={{color: del ? '#ff6b6b' : C.lagon, textDecoration: del ? 'line-through' : 'none', opacity: f > t0 + step * 0.9 ? 0.35 : 1}}>&gt; suppr. {l} {del ? 'OK' : ''}</div>;
        })}
        {Math.floor(f / 8) % 2 ? <span style={{color: C.blanc}}>█</span> : null}
      </div>
    );
  };
  const camera = (f: number) => {
    if (f < pTerm) {
      const k = easeInOut(lin(f, 0, pTerm));
      return {zoom: mix(1, 1.9, k), cx: mix(90, 121, k), cy: mix(150, 190, k)};
    }
    return {zoom: 1, shake: f >= tStricte + 6 && f < tStricte + 12 ? 2 : f >= tToucher && f < tToucher + 5 ? 1 : 0};
  };
  return (
    <AbsoluteFill>
      <PixelStage draw={draw} camera={camera} />
      <Terminal />
      <Banner from={a(49) - 4} dur={pTerm - a(49) + 2} title="GAME FREAK" sub="JUSTE AVANT LA SORTIE" accent={C.lagon} />
      <PixelWipe at={pLock} half={6} accent={C.rouge} />
      <Stamp from={tToucher} text="NE TOUCHEZ À RIEN !" x={540} y={1100} size={44} rot={-6} />
    </AbsoluteFill>
  );
};

// ═════════════════════════════════════════════════════════════
// 4. 300 OCTETS — le trou dans la mémoire
// ═════════════════════════════════════════════════════════════
const HOLE = {x: 86, y: 118, w: 12, h: 8}; // en pixels monde (cellules de 2 px)
export const Memory: React.FC = () => {
  const a = (i: number) => rel('memory', i);
  const tSupp = a(69), t300 = a(72), tPresque = a(74);
  const draw = (c: CanvasRenderingContext2D, f: number) => {
    rect(c, 0, 0, 180, 320, C.nuit);
    // grille d'octets (cellules de 2 px)
    for (let j = 0; j < 160; j++) for (let i = 0; i < 90; i++) {
      const x = i * 2, y = j * 2;
      const inHole = x >= HOLE.x && x < HOLE.x + HOLE.w && y >= HOLE.y && y < HOLE.y + HOLE.h;
      const hsh = hash(i * 13.1 + j * 71.7);
      if (inHole) {
        const order = hash(i * 3.3 + j * 1.1);
        const gone = f > tSupp + order * 26;
        if (!gone) rect(c, x, y, 2, 2, hsh > 0.5 ? C.braise : C.rouge);
        else if (f < tSupp + order * 26 + 3) rect(c, x, y, 2, 2, C.blanc);
        continue;
      }
      const flick = hash(i + j * 3 + Math.floor(f / 4) * 17) > 0.992;
      const cols = [C.ocean, C.oceanFonce, C.violetFonce, C.ardoise, C.encre, '#23406e'];
      rect(c, x, y, 2, 2, flick ? C.lagon : cols[Math.floor(hsh * cols.length)]);
    }
    // contour clignotant du trou
    if (f > tSupp + 20) {
      const on = Math.floor(f / 5) % 2;
      for (let i = -1; i <= HOLE.w; i++) { if ((i + (on ? 1 : 0)) % 2) { rect(c, HOLE.x + i, HOLE.y - 1, 1, 1, C.or); rect(c, HOLE.x + i, HOLE.y + HOLE.h, 1, 1, C.or); } }
      for (let j = -1; j <= HOLE.h; j++) { if ((j + (on ? 1 : 0)) % 2) { rect(c, HOLE.x - 1, HOLE.y + j, 1, 1, C.or); rect(c, HOLE.x + HOLE.w, HOLE.y + j, 1, 1, C.or); } }
    }
    // « presque rien » : cercle de repère
    if (f > tPresque + 8) {
      const k = easeOut(lin(f, tPresque + 8, tPresque + 20));
      const rr = Math.round(mix(40, 14, k));
      for (let t = 0; t < 64; t++) {
        const an = (t / 64) * Math.PI * 2;
        if (t % 2) rect(c, HOLE.x + 6 + Math.cos(an) * rr, HOLE.y + 4 + Math.sin(an) * rr, 1, 1, C.or);
      }
    }
  };
  const camera = (f: number) => {
    const k = easeInOut(lin(f, tPresque, tPresque + 14));
    return {zoom: mix(7, 1, k), cx: HOLE.x + 6, cy: mix(HOLE.y + 4 + 3, 150, k)};
  };
  const Counter: React.FC = () => {
    const f = useCurrentFrame();
    if (f < t300 - 6) return null;
    const v = Math.round(300 * easeOut(lin(f, t300 - 6, t300 + 10)));
    const small = easeInOut(lin(f, tPresque, tPresque + 14));
    return (
      <>
        <BigText text={`${v}`} x={540} y={mix(400, 380, small)} size={mix(120, 80, small)} color={C.or} from={t300 - 6} />
        <BigText text="OCTETS LIBRES" x={540} y={mix(520, 470, small)} size={mix(44, 34, small)} color={C.craie} from={t300 + 2} />
      </>
    );
  };
  return (
    <AbsoluteFill>
      <PixelStage draw={draw} camera={camera} />
      <Counter />
      <BigText text="ROM" x={150} y={1120} size={36} color={C.lagon} from={0} pop={false} style={{transform: 'none', left: 70}} />
    </AbsoluteFill>
  );
};

// ═════════════════════════════════════════════════════════════
// 5. SHIGEKI MORIMOTO glisse un 151e Pokémon… MEW !
// ═════════════════════════════════════════════════════════════
export const Morimoto: React.FC = () => {
  const a = (i: number) => rel('morimoto', i);
  const tProg = a(81), tGlisse = a(85), t151 = a(87), tPok = a(88), tMew = a(89);
  const pInsert = tGlisse - 4;
  const draw = (c: CanvasRenderingContext2D, f: number) => {
    if (f < pInsert) {
      officeRoom(c, f, 1);
      dither(c, 0, 0, 180, 320, C.nuit, 0.25);
      return;
    }
    // l'insertion du 151e
    gridBg(c, 180, 320, f, C.violetFonce, '#3a2070', 0.35);
    const pre = lin(f, tPok, tMew);
    if (f < tMew) {
      rays(c, 90, 130, 260, f * (1 + pre * 4), C.rose, 14, 0.12 + 0.3 * pre);
      // flux d'octets du clavier vers la cartouche
      for (let k = 0; k < 60; k++) {
        const t = ((f - pInsert) * 0.03 + hash(k)) % 1;
        const x0 = 20 + hash(k * 3) * 140, y0 = 300;
        const x = mix(x0, 90, easeIn(t)), y = mix(y0, 130, t);
        rect(c, x, y, 2, 2, [C.rose, C.roseClair, C.lagon, C.or][k % 4]);
      }
      c.save(); c.translate(90 + (f > tPok ? Math.round((hash(f) - 0.5) * 3 * pre) : 0), 130); c.scale(3, 3); c.translate(-11, -13);
      cartridge(c, 0, 0, C.rose, C.violet, 0.4 + 0.6 * pre);
      c.restore();
      return;
    }
    // révélation
    const k = f - tMew;
    rect(c, 0, 0, 180, 320, '#2b1050');
    rays(c, 90, 118, 300, f, C.rose, 18, 0.35);
    rays(c, 90, 118, 300, -f * 0.7, C.or, 9, 0.15);
    stars(c, 180, 320, f, 11, 60);
    const m = frlg(151);
    const s = 2 * backOut(lin(k, 0, 12));
    const bob = Math.round(Math.sin(k / 8) * 3);
    if (s > 0.05) {
      c.save(); c.translate(90, 118 + bob); c.scale(s, s);
      if (k < 3) sprite(c, variant(m, 'white', '#fff', 'w151'), -m.width / 2, -m.height / 2);
      else sprite(c, m, -m.width / 2, -m.height / 2);
      c.restore();
    }
    for (let q = 0; q < 14; q++) {
      const t = (k * 1.4 + q * 9) % 60;
      sparkle(c, 90 + Math.cos(q * 1.9) * (20 + t * 1.3), 118 + Math.sin(q * 1.9) * (20 + t), t < 30 ? 2 : 1, q % 3 ? C.roseClair : C.or);
    }
  };
  const camera = (f: number) => {
    if (f < pInsert) {
      const k = easeOut(lin(f, 0, 24));
      return {zoom: mix(1.4, 2.6, k), cx: 135, cy: mix(170, 196, k)};
    }
    return {zoom: 1, shake: f >= tMew && f < tMew + 8 ? 2 : 0};
  };
  return (
    <AbsoluteFill>
      <PixelStage draw={draw} camera={camera} />
      <NamePlate from={tProg - 2} to={pInsert} name="SHIGEKI MORIMOTO" role="Programmeur · Game Freak" y={880} accent={C.or} />
      <BigText text="N°151" x={540} y={420} size={64} color={C.roseClair} from={t151} style={{opacity: useCurrentFrame() < tMew ? 1 : 0}} />
      <Flash at={tMew} dur={10} />
      <BigText text="MEW" x={540} y={1050} size={92} color={C.rose} from={tMew + 4} />
      <BigText text="N°151" x={540} y={360} size={56} color={C.or} from={tMew + 8} />
    </AbsoluteFill>
  );
};
