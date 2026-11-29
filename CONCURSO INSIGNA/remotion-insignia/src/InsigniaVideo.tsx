import React from 'react';
import { AbsoluteFill, Audio, interpolate, Sequence, staticFile } from 'remotion';
import { Scene1Intro } from './scenes/Scene1Intro';
import { Scene2Scout } from './scenes/Scene2Scout';
import { Scene3Badge } from './scenes/Scene3Badge';
import { Scene4Closing } from './scenes/Scene4Closing';
import { VideoProps } from './types';
import './styles.css';

export const InsigniaVideo: React.FC<VideoProps> = ({ layout = 'vertical' }) => {
  return (
    <AbsoluteFill style={{ backgroundColor: '#161816', overflow: 'hidden' }}>
      {/* BANDA SONORA OFICIAL PIXABAY: CHOOSE MOTIVATION (DAYNIGTHMORNING) */}
      <Audio
        src={staticFile('audio/daynigthmorning-choose-motivation-281450.mp3')}
        volume={(f) =>
          interpolate(f, [560, 600], [1, 0], {
            extrapolateLeft: 'clamp',
            extrapolateRight: 'clamp',
          })
        }
      />

      {/* SECUENCIA DEL STORYBOARD (4 ESCENAS // 150 FRAMES CADA UNA = 5.0s c/u, 20.0s TOTAL @ 30FPS) */}

      {/* 00:00 - 00:05 // 01. INTRO / IMPACTO (CAMVER 2027 + FOGATAS + FLECHAS + OVERSHOOT) */}
      <Sequence from={0} durationInFrames={150} name="01. Intro / Impacto">
        <Scene1Intro layout={layout} />
      </Sequence>

      {/* 00:05 - 00:10 // 02. EL EXPLORADOR (CORTE PAPEL + SCOUT RETRATO + UBICACIÓN CAMPING DON MEMO) */}
      <Sequence from={150} durationInFrames={150} name="02. El Explorador">
        <Scene2Scout layout={layout} />
      </Sequence>

      {/* 00:10 - 00:15 // 03. LA INSIGNIA (PARCHE FÍSICO BORDADO CAMVER 2027 + RAYOS + ESTRELLAS) */}
      <Sequence from={300} durationInFrames={150} name="03. La Insignia">
        <Scene3Badge layout={layout} />
      </Sequence>

      {/* 00:15 - 00:20 // 04. CIERRE Y LLAMADO (PATRÓN Z + LOGO SIH + 2027 + FADE OUT A NEGRO) */}
      <Sequence from={450} durationInFrames={150} name="04. Cierre Patrón Z">
        <Scene4Closing layout={layout} />
      </Sequence>
    </AbsoluteFill>
  );
};
