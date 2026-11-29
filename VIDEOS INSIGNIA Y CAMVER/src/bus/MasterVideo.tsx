import React from 'react';
import { AbsoluteFill } from 'remotion';
import { TransitionSeries } from '@remotion/transitions';
import { AudioDesign } from './components/AudioDesign';
import { PostProcessing } from './components/PostProcessing';
import { ProductionHUD } from './components/ProductionHUD';
import { COLORS, SCENE_DURATIONS } from './config/projectConfig';
import { Scene01_GridIntro } from './scenes/Scene01_GridIntro';
import { Scene02_TopDownPass } from './scenes/Scene02_TopDownPass';
import { Scene03_FrontReveal } from './scenes/Scene03_FrontReveal';
import { Scene04_RouteMap } from './scenes/Scene04_RouteMap';
import { Scene05_Outro } from './scenes/Scene05_Outro';

/**
 * Composición maestra responsiva (9:16 y 16:9, 60fps, 1740 frames / 29 segundos).
 * Escena 1 (grilla) -> Escena 2 (bus cenital + logo Santa) -> Escena 3 (frente + CAMVER 27 + cortes) -> Escena 4 (mapa ida y vuelta + Zzz + pestañeo a la Plaza) -> Escena 5 (outro logo en rebote + créditos).
 */
export const BusMasterVideo: React.FC = () => {
  return (
    <AbsoluteFill style={{ backgroundColor: COLORS.black }}>
      <AudioDesign />

      <PostProcessing>
        <TransitionSeries>
          <TransitionSeries.Sequence durationInFrames={SCENE_DURATIONS.s1}>
            <Scene01_GridIntro />
          </TransitionSeries.Sequence>

          <TransitionSeries.Sequence durationInFrames={SCENE_DURATIONS.s2}>
            <Scene02_TopDownPass />
          </TransitionSeries.Sequence>

          <TransitionSeries.Sequence durationInFrames={SCENE_DURATIONS.s3}>
            <Scene03_FrontReveal />
          </TransitionSeries.Sequence>

          <TransitionSeries.Sequence durationInFrames={SCENE_DURATIONS.s4}>
            <Scene04_RouteMap />
          </TransitionSeries.Sequence>

          <TransitionSeries.Sequence durationInFrames={SCENE_DURATIONS.s5}>
            <Scene05_Outro />
          </TransitionSeries.Sequence>
        </TransitionSeries>
      </PostProcessing>

      <ProductionHUD />
    </AbsoluteFill>
  );
};
