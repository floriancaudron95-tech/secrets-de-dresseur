import React from 'react';
import {Composition} from 'remotion';
import {FPS, H, W} from './brand/theme';
import {Ep001Mew} from './episodes/ep001/Episode';
import {Ep001Thumbnail} from './episodes/ep001/Thumbnail';
import {TOTAL_FRAMES} from './episodes/ep001/timing';
import {calcEpisode, EpisodeProps, SeriesEpisode, SeriesThumbnail} from './series/Episode';

// Épisodes du moteur générique : les données arrivent par --props (scripts/build.sh <slug>).
const EMPTY: EpisodeProps = {spec: null, words: null, withAudio: true, showSafe: false};

export const Root: React.FC = () => (
  <>
    <Composition id="Episode" component={SeriesEpisode} durationInFrames={30} fps={FPS} width={W} height={H} defaultProps={EMPTY} calculateMetadata={calcEpisode} />
    <Composition id="EpisodePreview" component={SeriesEpisode} durationInFrames={30} fps={FPS} width={W} height={H} defaultProps={{...EMPTY, withAudio: false, showSafe: true}} calculateMetadata={calcEpisode} />
    <Composition id="Thumbnail" component={SeriesThumbnail} durationInFrames={1} fps={FPS} width={W} height={H} defaultProps={{spec: null}} />
    <Composition id="Ep001Mew" component={Ep001Mew} durationInFrames={TOTAL_FRAMES} fps={FPS} width={W} height={H} defaultProps={{withAudio: true, showSafe: false}} />
    <Composition id="Ep001Preview" component={Ep001Mew} durationInFrames={TOTAL_FRAMES} fps={FPS} width={W} height={H} defaultProps={{withAudio: false, showSafe: true}} />
    <Composition id="Ep001Thumbnail" component={Ep001Thumbnail} durationInFrames={1} fps={FPS} width={W} height={H} />
  </>
);
