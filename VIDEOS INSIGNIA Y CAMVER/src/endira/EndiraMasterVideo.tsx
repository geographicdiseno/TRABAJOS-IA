import React, { useId } from 'react';
import { AbsoluteFill, Sequence, useCurrentFrame, useVideoConfig } from 'remotion';
import { EndiraAudioDesign } from './components/EndiraAudioDesign';
import { ENDIRA_COLORS, ENDIRA_FLAGS } from './config/endiraConfig';
import {
  ENDIRA_CORE_TOTAL_FRAMES,
  ENDIRA_OUTRO_FRAMES,
  ENDIRA_SCENE_TIMING,
} from './config/endiraVoiceTiming';
import { Scene01_QuienesSomos } from './scenes/Scene01_QuienesSomos';
import { Scene02_LosScouts } from './scenes/Scene02_LosScouts';
import { Scene03_DeQueGrupo } from './scenes/Scene03_DeQueGrupo';
import { Scene04_SantaIsabel } from './scenes/Scene04_SantaIsabel';
import { Scene05_DondeVamos } from './scenes/Scene05_DondeVamos';
import { Scene06_AlEndira } from './scenes/Scene06_AlEndira';
import { Scene07_MapaRuta } from './scenes/Scene07_MapaRuta';
import { Scene07_Outro } from './scenes/Scene07_Outro';

export interface EndiraMasterVideoProps {
  includeOutro?: boolean;
}

/**
 * Composición maestra responsiva (9:16 y 16:9 @ 60fps) del video cómic-meme ENDIRA.
 * 100% sobre fondo blanco limpio, sin etiquetas de viñeta y con voces exageradas tipo meme.
 * La Escena 07 (Outro) queda guardada por separado (includeOutro = false) hasta agregar las próximas escenas.
 */
export const EndiraMasterVideo: React.FC<EndiraMasterVideoProps> = ({
  includeOutro = ENDIRA_FLAGS.includeOutro,
}) => {
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();
  const rawId = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const grainId = `endira-paper-${rawId}`;
  const grainSeed = Math.floor(frame / 3) % 90;

  return (
    <AbsoluteFill
      style={{
        backgroundColor: ENDIRA_COLORS.pageWhite,
        filter: 'contrast(1.03) saturate(1.04)',
        overflow: 'hidden',
      }}
    >
      <EndiraAudioDesign includeOutro={includeOutro} />

      <Sequence
        from={ENDIRA_SCENE_TIMING.s1.from}
        durationInFrames={ENDIRA_SCENE_TIMING.s1.dur}
      >
        <Scene01_QuienesSomos />
      </Sequence>

      <Sequence
        from={ENDIRA_SCENE_TIMING.s2.from}
        durationInFrames={ENDIRA_SCENE_TIMING.s2.dur}
      >
        <Scene02_LosScouts />
      </Sequence>

      <Sequence
        from={ENDIRA_SCENE_TIMING.s3.from}
        durationInFrames={ENDIRA_SCENE_TIMING.s3.dur}
      >
        <Scene03_DeQueGrupo />
      </Sequence>

      <Sequence
        from={ENDIRA_SCENE_TIMING.s4.from}
        durationInFrames={ENDIRA_SCENE_TIMING.s4.dur}
      >
        <Scene04_SantaIsabel />
      </Sequence>

      <Sequence
        from={ENDIRA_SCENE_TIMING.s5.from}
        durationInFrames={ENDIRA_SCENE_TIMING.s5.dur}
      >
        <Scene05_DondeVamos />
      </Sequence>

      <Sequence
        from={ENDIRA_SCENE_TIMING.s6.from}
        durationInFrames={ENDIRA_SCENE_TIMING.s6.dur}
      >
        <Scene06_AlEndira />
      </Sequence>

      <Sequence
        from={ENDIRA_SCENE_TIMING.s7.from}
        durationInFrames={ENDIRA_SCENE_TIMING.s7.dur}
      >
        <Scene07_MapaRuta standaloneAudio={false} withIntroIris />
      </Sequence>

      {includeOutro ? (
        <Sequence
          from={ENDIRA_CORE_TOTAL_FRAMES}
          durationInFrames={ENDIRA_OUTRO_FRAMES}
        >
          <Scene07_Outro />
        </Sequence>
      ) : null}

      {/* Textura sutilísima de papel cómic (sin viñeta oscura para conservar blanco puro) */}
      <svg
        width="100%"
        height="100%"
        viewBox={`0 0 ${Math.round(width / 2)} ${Math.round(height / 2)}`}
        preserveAspectRatio="none"
        style={{
          position: 'absolute',
          inset: 0,
          width: '100%',
          height: '100%',
          opacity: 0.018,
          mixBlendMode: 'multiply',
          pointerEvents: 'none',
          zIndex: 60,
        }}
      >
        <filter id={grainId}>
          <feTurbulence
            type="fractalNoise"
            baseFrequency="0.78"
            numOctaves={2}
            seed={grainSeed}
            stitchTiles="stitch"
          />
          <feColorMatrix type="saturate" values="0" />
        </filter>
        <rect
          width={Math.round(width / 2)}
          height={Math.round(height / 2)}
          filter={`url(#${grainId})`}
        />
      </svg>
    </AbsoluteFill>
  );
};
