// ─────────────────────────────────────────────────────────────
//  Composition générique : rend n'importe quel épisode à partir de episode.json + words.json
//  (passés en props par scripts/build.sh). Aucune ligne de code à écrire par épisode.
// ─────────────────────────────────────────────────────────────
import React, {useMemo} from 'react';
import {AbsoluteFill, Audio, CalculateMetadataFunction, Img, Sequence, staticFile} from 'remotion';
import {C, FONT, KW, PX} from '../brand/theme';
import {rays, sparkle, stars} from '../engine/art';
import {Preload} from '../engine/assets';
import {PixelStage} from '../engine/PixelStage';
import {dither, rect, hash, variant, vgrad} from '../engine/pixel';
import {EpisodeStamp, EpisodeTag, LcdOverlay, PixelWipe, pixelOutline, SeriesLogo} from '../ui/kit';
import {Subtitles} from '../ui/Subtitles';
import {backdrop} from './backdrops';
import {ACCENTS, cardPath, episodeImages, EpisodeSpec, front, frontPath, makeTimeline, sceneCtx, Words} from './core';
import {TEMPLATES} from './templates';

export type EpisodeProps = {spec: EpisodeSpec | null; words: Words | null; withAudio?: boolean; showSafe?: boolean};

export const calcEpisode: CalculateMetadataFunction<EpisodeProps> = ({props}) => {
  if (!props.spec || !props.words) return {durationInFrames: 30};
  return {durationInFrames: makeTimeline(props.spec, props.words).total, fps: props.spec.fps};
};

const Missing: React.FC = () => (
  <AbsoluteFill style={{background: C.nuit, color: C.craie, fontFamily: FONT.titre, fontSize: 28, justifyContent: 'center', alignItems: 'center', textAlign: 'center', padding: 80, lineHeight: 1.6}}>
    Aucun épisode chargé.{'\n'}scripts/build.sh &lt;slug&gt;
  </AbsoluteFill>
);

export const SeriesEpisode: React.FC<EpisodeProps> = ({spec, words, withAudio = true, showSafe = false}) => {
  const tl = useMemo(() => (spec && words ? makeTimeline(spec, words) : null), [spec, words]);
  const images = useMemo(() => (spec ? episodeImages(spec) : []), [spec]);
  if (!spec || !words || !tl) return <Missing />;
  const a = ACCENTS[spec.accent] ?? ACCENTS.rose;
  const num = '#' + String(spec.num).padStart(3, '0');
  const stampDur = tl.wf(spec.hookEnd + 1) - tl.stampFrom + 2;
  // couleur « vedette » des sous-titres = couleur lisible de l'accent de l'épisode
  const palette = {...KW, vedette: a.text};
  const wipeCols = [C.or, C.lagon, a.main, C.braise];
  const dir = spec.episode;
  return (
    <Preload images={images}>
      <AbsoluteFill style={{background: C.nuit}}>
        {tl.scenes.map((s) => {
          const T = TEMPLATES[s.type];
          return (
            <Sequence key={s.id} from={s.from} durationInFrames={s.dur} name={`${s.id} · ${s.type}`}>
              {T ? <T x={sceneCtx(s, spec, tl)} /> : null}
            </Sequence>
          );
        })}
        <LcdOverlay opacity={0.06} />
        {tl.scenes.slice(1).map((s, k) => (s.wipe === false ? null : <PixelWipe key={'w' + s.id} at={s.from} half={6} accent={wipeCols[k % wipeCols.length]} dir={k % 2 ? -1 : 1} />))}
        {(spec.v ?? 1) >= 2 ? <EpisodeTag from={tl.stampFrom} title={spec.stamp} accent={a.main} /> : <EpisodeStamp from={tl.stampFrom} dur={Math.max(30, stampDur)} num={num} title={spec.stamp} accent={a.main} />}
        <Subtitles words={tl.words} fps={tl.fps} keywords={spec.keywords} palette={palette} hide={[[tl.endCard, tl.total]]} />
        {showSafe ? <SafeZones /> : null}
        {withAudio ? (
          <>
            <Audio src={staticFile(`${dir}/music.wav`)} />
            <Audio src={staticFile(`${dir}/voice.wav`)} />
            <Audio src={staticFile(`${dir}/sfx.wav`)} />
          </>
        ) : null}
      </AbsoluteFill>
    </Preload>
  );
};

/** Calque de contrôle des zones réservées aux interfaces TikTok / Reels / Shorts. */
const SafeZones: React.FC = () => (
  <AbsoluteFill style={{pointerEvents: 'none'}}>
    <div style={{position: 'absolute', left: 0, top: 0, width: 1080, height: 220, background: 'rgba(255,0,0,0.25)'}} />
    <div style={{position: 'absolute', left: 0, bottom: 0, width: 1080, height: 440, background: 'rgba(255,0,0,0.25)'}} />
    <div style={{position: 'absolute', right: 0, top: 880, width: 150, height: 600, background: 'rgba(255,0,0,0.25)'}} />
  </AbsoluteFill>
);

// ─────────────────────────────────────────────────────────────
//  Miniature générique (couverture 1080×1920 ; l'essentiel tient dans la bande 3:4 centrale)
//  thumbnail : {pokemon, lines: [3 lignes max], banner: "Le secret de PIKACHU", bannerHighlight: "PIKACHU", bg?}
// ─────────────────────────────────────────────────────────────
const MON_Y = 182;
export const SeriesThumbnail: React.FC<{spec: EpisodeSpec | null}> = ({spec}) => {
  if (!spec) return <Missing />;
  const a = ACCENTS[spec.accent] ?? ACCENTS.rose;
  const t = spec.thumbnail;
  const id = t.tcg ? undefined : t.pokemon;
  const draw = (c: CanvasRenderingContext2D) => {
    if (t.bg) { backdrop(c, t.bg, 0, a, {scroll: 100}); dither(c, 0, 0, 180, 320, C.nuit, 0.45); }
    else vgrad(c, 0, 0, 180, 320, ['#0d0b26', C.nuit, a.dark, a.main]);
    stars(c, 180, 320, 0, 7, 110);
    rays(c, 90, MON_Y, 300, 6, a.main, 14, 0.24);
    rays(c, 90, MON_Y, 300, 30, C.or, 7, 0.12);
    for (let k = 0; k < 4; k++) {
      const r = 58 - k * 11;
      c.save(); c.beginPath(); c.arc(90, MON_Y, r, 0, Math.PI * 2); c.clip();
      dither(c, 90 - r, MON_Y - r, r * 2, r * 2, k % 2 ? a.glow : a.main, 0.18 + k * 0.1);
      c.restore();
    }
    for (let k = 0; k < 40; k++) {
      const x = Math.floor(hash(k * 3.1) * 22) * 8, y = 146 + Math.floor(hash(k * 7.3) * 12) * 8;
      if (Math.abs(x + 4 - 90) < 46 && Math.abs(y + 4 - MON_Y) < 42) continue;
      rect(c, x, y, hash(k) > 0.6 ? 8 : 4, 4, [a.main, C.lagon, C.or, a.glow][k % 4]);
    }
    if (id) {
      const m = front(id);
      const s = Math.max(1, Math.min(2, Math.floor(84 / Math.max(m.width, m.height))));
      const w = m.width * s, h = m.height * s;
      const x = Math.round(90 - w / 2), y = Math.round(MON_Y + 30 - h);
      const out = variant(m, 'silhouette', C.nuit, 'thumbSil' + id);
      for (const [dx, dy] of [[-2, 0], [2, 0], [0, -2], [0, 2], [3, 3]]) c.drawImage(out, x + dx, y + dy, w, h);
      c.drawImage(m, x, y, w, h);
    }
    for (const [x, y, s] of [[34, 144, 4], [148, 154, 3], [140, 218, 4], [42, 214, 2], [120, 124, 2]]) sparkle(c, x, y, s, a.glow);
  };
  const lines = t.lines.slice(0, 3);
  const sizes = lines.map((l, k) => Math.min(k === 1 ? 96 : 78, Math.floor(980 / Math.max(1, l.length))));
  let top = 492;
  const hl = t.bannerHighlight;
  const parts = hl && t.banner.includes(hl) ? t.banner.split(hl) : [t.banner];
  return (
    <Preload images={id ? [frontPath(id)] : []}>
      <AbsoluteFill style={{background: C.nuit}}>
        <PixelStage draw={draw} />
        {t.tcg ? <Img src={staticFile(cardPath(t.tcg))} style={{position: 'absolute', left: 310, top: 800, width: 460, borderRadius: 20, transform: 'rotate(4deg)', boxShadow: '0 0 0 8px #12122a, 14px 18px 0 rgba(0,0,0,0.5)'}} /> : null}
        <div style={{position: 'absolute', left: 0, right: 0, top: 262, display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 28}}>
          <SeriesLogo scale={0.82} />
        </div>
        {lines.map((l, k) => {
          const el = (
            <div key={k} style={{position: 'absolute', left: 0, right: 0, top, textAlign: 'center', fontFamily: FONT.titre, fontSize: sizes[k], color: k === 1 ? C.or : C.craie, lineHeight: 1, textShadow: pixelOutline(C.nuit, Math.round(sizes[k] / 11), Math.round(sizes[k] / 9))}}>{l}</div>
          );
          top += sizes[k] + 32;
          return el;
        })}
        <div style={{position: 'absolute', left: 0, right: 0, top: 1452, display: 'flex', justifyContent: 'center'}}>
          <div style={{fontFamily: FONT.jeu, fontWeight: 700, fontSize: t.banner.length > 26 ? 48 : 58, color: C.blanc, background: C.rouge, padding: '14px 34px', border: `${PX}px solid ${C.nuit}`, boxShadow: `${PX}px ${PX}px 0 ${C.nuit}`, transform: 'rotate(-3deg)', maxWidth: 900, textAlign: 'center'}}>
            {parts.length === 2 ? (<>{parts[0]}<span style={{color: a.glow}}>{hl}</span>{parts[1]}</>) : t.banner}
          </div>
        </div>
      </AbsoluteFill>
    </Preload>
  );
};
