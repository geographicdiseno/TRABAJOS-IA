import React from 'react';
import { AbsoluteFill, Audio, Sequence, interpolate, staticFile } from 'remotion';
import {
  INVITACION_FPS,
  INVITACION_PHRASES,
  INVITACION_SPEECH_BLOCKS,
  INVITACION_TIMING,
  INVITACION_TOTAL_FRAMES,
} from './config/invitacionTiming';
import { CITRICO, ensureInvitacionFontsLoaded } from './invitacion/invitacionTheme';
import { Scene01_GanchoVerano } from './invitacion/scenes/Scene01_GanchoVerano';
import { Scene02_FlashInsignias } from './invitacion/scenes/Scene02_FlashInsignias';
import { Scene03_InvitacionPositiva } from './invitacion/scenes/Scene03_InvitacionPositiva';
import { Scene04_SeVieneCamver } from './invitacion/scenes/Scene04_SeVieneCamver';
import { Scene05_CierreWebWilly } from './invitacion/scenes/Scene05_CierreWebWilly';

export { INVITACION_FPS, INVITACION_TOTAL_FRAMES };

export interface InvitacionCamverVideoProps {
  readonly enableMusic?: boolean;
}

const INVITACION_SCENES = [
  {
    id: 's1',
    from: INVITACION_TIMING.S1_FROM,
    dur: INVITACION_TIMING.S1_DUR,
    delay: INVITACION_TIMING.S1_VOICE_DELAY,
    audio: 'assets/voiceover/invitacion-s1.mp3',
    Component: Scene01_GanchoVerano,
  },
  {
    id: 's2',
    from: INVITACION_TIMING.S2_FROM,
    dur: INVITACION_TIMING.S2_DUR,
    delay: INVITACION_TIMING.S2_VOICE_DELAY,
    audio: 'assets/voiceover/invitacion-s2.mp3',
    Component: Scene02_FlashInsignias,
  },
  {
    id: 's3',
    from: INVITACION_TIMING.S3_FROM,
    dur: INVITACION_TIMING.S3_DUR,
    delay: INVITACION_TIMING.S3_VOICE_DELAY,
    audio: 'assets/voiceover/invitacion-s3.mp3',
    Component: Scene03_InvitacionPositiva,
  },
  {
    id: 's4',
    from: INVITACION_TIMING.S4_FROM,
    dur: INVITACION_TIMING.S4_DUR,
    delay: INVITACION_TIMING.S4_VOICE_DELAY,
    audio: 'assets/voiceover/invitacion-s4.mp3',
    Component: Scene04_SeVieneCamver,
  },
  {
    id: 's5',
    from: INVITACION_TIMING.S5_FROM,
    dur: INVITACION_TIMING.S5_DUR,
    delay: INVITACION_TIMING.S5_VOICE_DELAY,
    audio: 'assets/voiceover/invitacion-s5.mp3',
    Component: Scene05_CierreWebWilly,
  },
] as const;

// Pista activa: arreglo beat-matched (125 BPM) de "Movin' To The Sun" (HUGEL) con bolsillo vocal Mid/Side.
// Respaldo anterior disponible en 'assets/audio/invitacion-summer-bg.mp3'.
const MUSIC_FILE = 'assets/audio/invitacion-hugel-bg.mp3';
const VOICE_VOL = 0.94;
const SPEECH_BG_VOL = 0.25;
const OPEN_BG_VOL = 0.58;

const MUSIC_DUCK_CURVE = (() => {
  const keys: number[] = [0, 3];
  const vols: number[] = [0, OPEN_BG_VOL];

  for (let i = 0; i < INVITACION_SPEECH_BLOCKS.length; i += 1) {
    const [st, en] = INVITACION_SPEECH_BLOCKS[i];
    const attStart = Math.max(keys[keys.length - 1] + 0.5, st - 4.0);
    const prevVol = vols[vols.length - 1];
    if (attStart > keys[keys.length - 1] + 0.2) {
      keys.push(attStart);
      vols.push(prevVol);
    }
    const safeSt = Math.max(keys[keys.length - 1] + 0.3, st);
    keys.push(safeSt);
    vols.push(SPEECH_BG_VOL);

    const nextSt =
      i + 1 === INVITACION_SPEECH_BLOCKS.length
        ? INVITACION_TOTAL_FRAMES - 14
        : INVITACION_SPEECH_BLOCKS[i + 1][0];
    const gap = nextSt - en;
    const safeEn = Math.max(safeSt + 0.5, en);
    keys.push(safeEn);
    vols.push(SPEECH_BG_VOL);

    if (gap >= 10) {
      const relEnd = Math.min(nextSt - 4.0, safeEn + 6.0);
      if (relEnd > safeEn + 0.5) {
        keys.push(relEnd);
        vols.push(OPEN_BG_VOL);
      }
    }
  }

  const tailStart = Math.max(keys[keys.length - 1] + 0.5, INVITACION_TOTAL_FRAMES - 14);
  if (tailStart < INVITACION_TOTAL_FRAMES - 1) {
    keys.push(tailStart, INVITACION_TOTAL_FRAMES);
    vols.push(OPEN_BG_VOL, 0);
  } else {
    keys.push(INVITACION_TOTAL_FRAMES);
    vols.push(0);
  }

  return { keys, vols };
})();

function getSummerMusicVolume(globalFrame: number): number {
  return interpolate(globalFrame, MUSIC_DUCK_CURVE.keys, MUSIC_DUCK_CURVE.vols, {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
}

const WILLY_WINK_FRAME =
  INVITACION_TIMING.S5_FROM + (INVITACION_PHRASES.s5[1]?.startFrame ?? 177) - 2;

const TRANSITION_WHOOSH_FRAMES = [
  INVITACION_TIMING.S2_FROM,
  INVITACION_TIMING.S3_FROM,
  INVITACION_TIMING.S4_FROM,
  INVITACION_TIMING.S5_FROM,
] as const;

/**
 * Video promocional dinámico de invitación a votar y participar (1:1 y 9:16).
 * Paleta Cítrico Lima · Juvenil Bold · Patrón Z · Sticker Willy · Voz joven + Movin' To The Sun (HUGEL).
 */
export const InvitacionCamverVideo: React.FC<InvitacionCamverVideoProps> = ({
  enableMusic = true,
}) => {
  ensureInvitacionFontsLoaded();

  return (
    <AbsoluteFill style={{ backgroundColor: CITRICO.BG }}>
      {enableMusic && (
        <Audio
          src={staticFile(MUSIC_FILE)}
          volume={(f) => getSummerMusicVolume(f)}
        />
      )}

      {INVITACION_SCENES.map(({ id, from, dur, delay, audio, Component }) => (
        <React.Fragment key={id}>
          <Sequence from={from} durationInFrames={dur}>
            <Component />
          </Sequence>
          <Sequence from={from + delay} durationInFrames={Math.max(1, dur - delay)}>
            <Audio src={staticFile(audio)} volume={VOICE_VOL} />
          </Sequence>
        </React.Fragment>
      ))}

      {/* Whooshes suaves entre escenas */}
      {TRANSITION_WHOOSH_FRAMES.map((frame, i) => (
        <Sequence key={`whoosh-${i}`} from={frame} durationInFrames={10}>
          <Audio src={staticFile('assets/audio/sfx-whoosh-bright.mp3')} volume={0.32} />
        </Sequence>
      ))}

      {/* Pop alegre al aparecer URL + Sticker de Willy */}
      <Sequence from={INVITACION_TIMING.S5_FROM + 10} durationInFrames={14}>
        <Audio src={staticFile('assets/audio/sfx-pop-cta.mp3')} volume={0.46} />
      </Sequence>

      {/* Sonido especial de guiño sincronizado con el pestañeo y chispas de Willy */}
      <Sequence from={WILLY_WINK_FRAME} durationInFrames={18}>
        <Audio src={staticFile('assets/audio/sfx-willy-wink.mp3')} volume={0.62} />
      </Sequence>
    </AbsoluteFill>
  );
};
