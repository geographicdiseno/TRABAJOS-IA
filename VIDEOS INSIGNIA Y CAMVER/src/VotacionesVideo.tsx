import React from 'react';
import { AbsoluteFill, Audio, Sequence, interpolate, staticFile } from 'remotion';
import { COLORS, ensureBrandFontsLoaded } from './config/theme';
import {
  VOTACIONES_FPS,
  VOTACIONES_TIMING,
  VOTACIONES_TOTAL_FRAMES,
} from './config/votacionesVoiceTiming';
import { Scene01_HeroBoton } from './votaciones/scenes/Scene01_HeroBoton';
import { Scene02_CardCategorias } from './votaciones/scenes/Scene02_CardCategorias';
import { Scene03_PrimerVotoYCorreo } from './votaciones/scenes/Scene03_PrimerVotoYCorreo';
import { Scene04_UnVotoPorCategoria } from './votaciones/scenes/Scene04_UnVotoPorCategoria';
import { Scene05_CierreCTA } from './votaciones/scenes/Scene05_CierreCTA';

export { VOTACIONES_FPS, VOTACIONES_TOTAL_FRAMES };

export interface VotacionesVideoProps {
  readonly enableMusic?: boolean;
}

const VOTACIONES_SCENES = [
  {
    id: 's1',
    from: VOTACIONES_TIMING.S1_FROM,
    dur: VOTACIONES_TIMING.S1_DUR,
    delay: VOTACIONES_TIMING.S1_VOICE_DELAY,
    audio: 'assets/voiceover/votaciones-s1.mp3',
    Component: Scene01_HeroBoton,
  },
  {
    id: 's2',
    from: VOTACIONES_TIMING.S2_FROM,
    dur: VOTACIONES_TIMING.S2_DUR,
    delay: VOTACIONES_TIMING.S2_VOICE_DELAY,
    audio: 'assets/voiceover/votaciones-s2.mp3',
    Component: Scene02_CardCategorias,
  },
  {
    id: 's3',
    from: VOTACIONES_TIMING.S3_FROM,
    dur: VOTACIONES_TIMING.S3_DUR,
    delay: VOTACIONES_TIMING.S3_VOICE_DELAY,
    audio: 'assets/voiceover/votaciones-s3.mp3',
    Component: Scene03_PrimerVotoYCorreo,
  },
  {
    id: 's4',
    from: VOTACIONES_TIMING.S4_FROM,
    dur: VOTACIONES_TIMING.S4_DUR,
    delay: VOTACIONES_TIMING.S4_VOICE_DELAY,
    audio: 'assets/voiceover/votaciones-s4.mp3',
    Component: Scene04_UnVotoPorCategoria,
  },
  {
    id: 's5',
    from: VOTACIONES_TIMING.S5_FROM,
    dur: VOTACIONES_TIMING.S5_DUR,
    delay: VOTACIONES_TIMING.S5_VOICE_DELAY,
    audio: 'assets/voiceover/votaciones-s5.mp3',
    Component: Scene05_CierreCTA,
  },
] as const;

// Ventanas reales de voz activa detectadas en la forma de onda (pausas >= 0.28s abiertas para respirar)
const VOTACIONES_SPEECH_BLOCKS: ReadonlyArray<readonly [number, number]> = [
  [14.5, 168.1],
  [182.5, 217.0],
  [226.3, 289.0],
  [299.8, 330.1],
  [357.0, 552.3],
  [569.1, 582.6],
  [597.0, 711.9],
  [721.8, 838.5],
  [866.0, 935.6],
  [947.9, 966.8],
  [982.7, 1322.0],
  [1351.0, 1402.3],
  [1414.9, 1898.5],
  [1928.0, 2029.7],
  [2040.5, 2201.9],
];

const VOICE_VOLUME = 0.90;
const SHORT_GAP_VOL = 0.56;
const MID_GAP_VOL = 0.68;
const OPEN_GAP_VOL = 0.88;
const OUTRO_GAP_VOL = 0.90;

// Nivel base adaptativo bajo voz: mantiene calidez en intro/piano/outro sin competir en los drops
function getSpeechFloor(frame: number): number {
  const sec = frame / VOTACIONES_FPS;
  if (sec < 12.14 || (sec >= 28.34 && sec < 41.0) || sec >= 64.79) {
    return 0.44;
  }
  return 0.36;
}

const MUSIC_DUCK_CURVE = (() => {
  const keys: number[] = [0, 3];
  const vols: number[] = [0, 0.82];

  for (let i = 0; i < VOTACIONES_SPEECH_BLOCKS.length; i += 1) {
    const [st, en] = VOTACIONES_SPEECH_BLOCKS[i];
    const prevEn = i === 0 ? 0 : VOTACIONES_SPEECH_BLOCKS[i - 1][1];
    const gapBefore = st - prevEn;
    const gapVol =
      gapBefore >= 19 ? OPEN_GAP_VOL : gapBefore >= 12 ? MID_GAP_VOL : SHORT_GAP_VOL;

    const attStart = Math.max(i === 0 ? 3.5 : keys[keys.length - 1] + 0.5, st - 4.0);
    keys.push(attStart, st);
    vols.push(i === 0 ? 0.82 : gapVol, getSpeechFloor(st));

    const nextSt =
      i + 1 === VOTACIONES_SPEECH_BLOCKS.length
        ? VOTACIONES_TOTAL_FRAMES
        : VOTACIONES_SPEECH_BLOCKS[i + 1][0];
    const gapAfter = nextSt - en;
    const nextVol =
      gapAfter >= 19
        ? i + 1 === VOTACIONES_SPEECH_BLOCKS.length
          ? OUTRO_GAP_VOL
          : OPEN_GAP_VOL
        : gapAfter >= 12
          ? MID_GAP_VOL
          : SHORT_GAP_VOL;

    let relEnd = Math.min(nextSt - 4.5, en + 6.0);
    if (relEnd <= en + 0.5) {
      relEnd = en + Math.max(1.0, gapAfter * 0.45);
    }
    keys.push(en, relEnd);
    vols.push(getSpeechFloor(en), nextVol);
  }

  keys.push(VOTACIONES_TOTAL_FRAMES - 10, VOTACIONES_TOTAL_FRAMES);
  vols.push(OUTRO_GAP_VOL, 0);

  return { keys, vols };
})();

function getVotacionesMusicVolume(globalFrame: number): number {
  return interpolate(globalFrame, MUSIC_DUCK_CURVE.keys, MUSIC_DUCK_CURVE.vols, {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
}

/**
 * Video instructivo de votaciones CAMVER 2027 (16:9 y 9:16).
 * Incluye arreglo musical de Ikson - Fresh (74.33s) sincronizado al compás y pausas de voz.
 */
export const VotacionesVideo: React.FC<VotacionesVideoProps> = ({ enableMusic = true }) => {
  ensureBrandFontsLoaded();

  return (
    <AbsoluteFill style={{ backgroundColor: COLORS.INK }}>
      {enableMusic && (
        <Audio
          src={staticFile('assets/audio/votaciones-fresh-bg.mp3')}
          volume={(f) => getVotacionesMusicVolume(f)}
        />
      )}

      {VOTACIONES_SCENES.map(({ id, from, dur, delay, audio, Component }) => (
        <React.Fragment key={id}>
          <Sequence from={from} durationInFrames={dur}>
            <Component />
          </Sequence>
          <Sequence from={from + delay} durationInFrames={dur - delay}>
            <Audio src={staticFile(audio)} volume={VOICE_VOLUME} />
          </Sequence>
        </React.Fragment>
      ))}
    </AbsoluteFill>
  );
};
