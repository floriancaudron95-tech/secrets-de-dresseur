import React from 'react';
import {AbsoluteFill, Audio, Sequence, staticFile} from 'remotion';
import {C, EPISODE_ACCENT} from '../../brand/theme';
import {Preload} from '../../engine/assets';
import {EpisodeStamp, LcdOverlay, PixelWipe} from '../../ui/kit';
import {Subtitles} from '../../ui/Subtitles';
import {Hook, Japon, Memory, Morimoto, Office} from './scenesA';
import * as B from './scenesB';
import {FPS, SCENES, STAMP_FROM, TOTAL_FRAMES, wf, WORDS} from './timing';
import {KEYWORDS} from './keywords';

const SCENE_COMPONENTS: Record<string, React.FC> = {
  hook: Hook, japon: Japon, office: Office, memory: Memory, morimoto: Morimoto,
  prank: B.Prank, sales: B.Sales, bug: B.Bug, rumors: B.Rumors, corocoro: B.CoroCoro, mail: B.Mail,
  count: B.Count, iwata: B.Iwata, mythical: B.Mythical, truck: B.Truck, outro: B.Outro,
};

export const IMAGES = [
  'pokemon/rb/151.png', 'pokemon/emerald/151.png', 'pokemon/icons/151.png', 'pokemon/bw/151_strip.png',
  ...Array.from({length: 151}, (_, i) => `pokemon/frlg/${i + 1}.png`),
];

const accent = EPISODE_ACCENT.ep001;
// transitions « signature » entre scènes (sauf là où la scène gère déjà sa propre transition)
const WIPES: Record<string, {accent?: string; dir?: 1 | -1} | null> = {
  japon: {accent: C.or}, office: {accent: C.lagon, dir: -1}, memory: null, morimoto: {accent: C.rose},
  prank: {accent: C.or, dir: -1}, sales: {accent: C.lagon}, bug: null, rumors: {accent: C.braise},
  corocoro: {accent: C.or, dir: -1}, mail: {accent: C.rouge}, count: {accent: C.or, dir: -1},
  iwata: {accent: C.lagon}, mythical: {accent: C.rose, dir: -1}, truck: {accent: C.lagon}, outro: null,
};

export const Ep001Mew: React.FC<{withAudio?: boolean; showSafe?: boolean}> = ({withAudio = true, showSafe = false}) => {
  const stampFrom = STAMP_FROM;
  const stampDur = wf(20) - stampFrom + 2;
  return (
    <Preload images={IMAGES}>
      <AbsoluteFill style={{background: C.nuit}}>
        {SCENES.map((s) => {
          const Comp = SCENE_COMPONENTS[s.id];
          return (
            <Sequence key={s.id} from={s.from} durationInFrames={s.dur} name={s.id}>
              <Comp />
            </Sequence>
          );
        })}
        <LcdOverlay opacity={0.06} />
        {SCENES.slice(1).map((s) => {
          const w = WIPES[s.id];
          return w ? <PixelWipe key={'w' + s.id} at={s.from} half={6} accent={w.accent} dir={w.dir} /> : null;
        })}
        <EpisodeStamp from={stampFrom} dur={stampDur} num="#001" title="LE POKÉMON CACHÉ" accent={accent.main} />
        <Subtitles words={WORDS} fps={FPS} keywords={KEYWORDS} hide={[[SCENES[SCENES.length - 1].from + 36, TOTAL_FRAMES]]} />
        {showSafe ? <SafeZones /> : null}
        {withAudio ? (
          <>
            <Audio src={staticFile('ep001/music.wav')} />
            <Audio src={staticFile('ep001/voice.wav')} />
            <Audio src={staticFile('ep001/sfx.wav')} />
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
