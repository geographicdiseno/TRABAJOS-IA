import React from 'react';
import { AbsoluteFill, Audio, interpolate, Sequence, staticFile } from 'remotion';
import { UrbanScene1Drop } from './scenes/urban/UrbanScene1Drop';
import { UrbanScene2Categories } from './scenes/urban/UrbanScene2Categories';
import { UrbanScene3RulesPrizes } from './scenes/urban/UrbanScene3RulesPrizes';
import { UrbanScene4ClosingCTA } from './scenes/urban/UrbanScene4ClosingCTA';
import { VideoProps } from './types';
import './styles.css';

export const ConcursoUrbanoVideo: React.FC<VideoProps> = ({ layout = 'vertical' }) => {
  return (
    <AbsoluteFill style={{ backgroundColor: '#0D0F10', overflow: 'hidden' }}>
      {/* BANDA SONORA HIP-HOP URBANA MODERNA (20s // FADE OUT PROGRESIVO) */}
      <Audio
        src={staticFile('audio/urban-hiphop-concurso.mp3')}
        volume={(f) =>
          interpolate(f, [0, 12, 560, 600], [0.35, 1, 1, 0], {
            extrapolateLeft: 'clamp',
            extrapolateRight: 'clamp',
          })
        }
      />

      {/* 00:00 - 00:05 // 01. EL DROP: CONVOCATORIA OFICIAL CONCURSO INSIGNIA */}
      <Sequence from={0} durationInFrames={150} name="01. Drop / Convocatoria Urbana">
        <UrbanScene1Drop layout={layout} />
      </Sequence>

      {/* 00:05 - 00:10 // 02. CATEGORÍAS: INNATO · DIGITAL · IA */}
      <Sequence from={150} durationInFrames={150} name="02. Categorías: Innato / Digital / IA">
        <UrbanScene2Categories layout={layout} />
      </Sequence>

      {/* 00:10 - 00:15 // 03. REGLAS TÉCNICAS & BOTÍN ($40.000 CLP) */}
      <Sequence from={300} durationInFrames={150} name="03. Reglas & Premios ($40.000)">
        <UrbanScene3RulesPrizes layout={layout} />
      </Sequence>

      {/* 00:15 - 00:20 // 04. CIERRE PATRÓN Z: PLAZO 18 DIC & LLAMADO A LA ACCIÓN */}
      <Sequence from={450} durationInFrames={150} name="04. Cierre Urbano / Plazo 18 Dic">
        <UrbanScene4ClosingCTA layout={layout} />
      </Sequence>
    </AbsoluteFill>
  );
};

