import React from 'react';
import { Easing, interpolate, useCurrentFrame } from 'remotion';
import { CameraRig } from '../components/CameraRig';
import { ReactiveGrid } from '../components/ReactiveGrid';
import { SCENE_DURATIONS } from '../config/projectConfig';

/**
 * Escena 1 (0–120f | 0:00–0:02.0):
 * Armado diagonal mecánico de las 15 baldosas amarillas + onda sutil al beat
 * con cierre limpio en zoom 1.0 para enlazar sin salto con la Escena 2.
 */
export const Scene01_GridIntro: React.FC = () => {
  const frame = useCurrentFrame();
  const dur = SCENE_DURATIONS.s1;

  const zoom = interpolate(frame, [0, dur * 0.55, dur], [1.0, 1.018, 1.0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.bezier(0.22, 1, 0.36, 1),
  });

  return (
    <CameraRig zoom={zoom}>
      <ReactiveGrid
        revealMode="diagonal"
        revealStartFrame={0}
        beatWaveActive={frame >= 54 && frame < dur}
        beatWaveStartFrame={54}
        beatWaveEndFrame={dur}
      />
    </CameraRig>
  );
};
