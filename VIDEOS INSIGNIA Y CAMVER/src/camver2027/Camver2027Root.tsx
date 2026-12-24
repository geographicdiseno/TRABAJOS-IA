import React from 'react';
import { Composition } from 'remotion';
import {
  CAMVER_ABONOS_FPS,
  CAMVER_ABONOS_TOTAL_FRAMES,
  Camver2027WillyAbonosVideo,
} from './Camver2027WillyAbonosVideo';

export const Camver2027Root: React.FC = () => (
  <>
    <Composition
      id="Camver2027WillyAbonos9x16"
      component={Camver2027WillyAbonosVideo}
      durationInFrames={CAMVER_ABONOS_TOTAL_FRAMES}
      fps={CAMVER_ABONOS_FPS}
      width={1080}
      height={1920}
      defaultProps={{ enableMusic: true }}
    />
    <Composition
      id="Camver2027WillyAbonos1x1"
      component={Camver2027WillyAbonosVideo}
      durationInFrames={CAMVER_ABONOS_TOTAL_FRAMES}
      fps={CAMVER_ABONOS_FPS}
      width={1080}
      height={1080}
      defaultProps={{ enableMusic: true }}
    />
  </>
);
