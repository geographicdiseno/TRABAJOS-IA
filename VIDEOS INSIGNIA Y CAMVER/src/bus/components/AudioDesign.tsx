import React from 'react';
import { Audio, Sequence, interpolate, staticFile } from 'remotion';
import {
  AUDIO_TRACKS,
  PROJECT_CONFIG,
  SCENE_DURATIONS,
  VIDEO_DURATION_FRAMES,
} from '../config/projectConfig';
import { beatToFrame } from '../utils/timing';

export const AudioDesign: React.FC = () => {
  if (!PROJECT_CONFIG.flags.enableAudio) {
    return null;
  }

  const s2Start = SCENE_DURATIONS.s1;
  const s3Start = s2Start + SCENE_DURATIONS.s2;
  const s4Start = s3Start + SCENE_DURATIONS.s3;
  const logoHitFrame = s2Start + 116;

  // Ventana del parpadeo Zzz en Escena 4 (ojos cerrados 646..708f) para dip musical sutil
  const blinkStart = s4Start + 646;
  const blinkClosedStart = s4Start + 660;
  const blinkClosedEnd = s4Start + 692;
  const blinkOpenEnd = s4Start + 706;

  return (
    <>
      {/* 1. Pista principal: Infraction - The New Stomp (100 BPM exacto, percusión y palmas para todo público) */}
      <Audio
        src={staticFile(AUDIO_TRACKS.music)}
        volume={(f) =>
          interpolate(
            f,
            [
              0,
              6,
              blinkStart,
              blinkClosedStart,
              blinkClosedEnd,
              blinkOpenEnd,
              VIDEO_DURATION_FRAMES - 18,
              VIDEO_DURATION_FRAMES,
            ],
            [0, 0.84, 0.84, 0.32, 0.32, 0.86, 0.86, 0],
            { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' },
          )
        }
      />

      {PROJECT_CONFIG.flags.enableSfx ? (
        <>
          {/* 2. Clicks mecánicos en armado de baldosas (Escena 1) */}
          {[0, 1, 2, 3, 4, 5, 6].map((diag) => (
            <Sequence
              key={`tile-click-${diag}`}
              from={diag * 6}
              durationInFrames={20}
            >
              <Audio src={staticFile(AUDIO_TRACKS.tileClick)} volume={0.45} />
            </Sequence>
          ))}

          {/* 3. Whoosh de cruce fluido del bus cenital (Escena 2) */}
          <Sequence from={s2Start + 12} durationInFrames={110}>
            <Audio src={staticFile(AUDIO_TRACKS.busWhoosh)} volume={0.75} />
          </Sequence>

          {/* 4. Impacto sutil al completarse la vuelta del cuadro central con el logo Santa */}
          <Sequence from={Math.max(logoHitFrame, beatToFrame(12))} durationInFrames={60}>
            <Audio src={staticFile(AUDIO_TRACKS.logoHit)} volume={0.85} />
          </Sequence>

          {/* 5. Impacto sorpresa al aparecer CAMVER 27 + whoosh de secuencia de cortes (Escena 3) */}
          <Sequence from={s3Start + 34} durationInFrames={50}>
            <Audio src={staticFile(AUDIO_TRACKS.logoHit)} volume={0.9} />
          </Sequence>
          <Sequence from={s3Start + 107} durationInFrames={113}>
            <Audio src={staticFile(AUDIO_TRACKS.busWhoosh)} volume={0.72} />
          </Sequence>

          {/* 6. Caída videojuego del bus en Punto A + llegada al camping + regreso a la Plaza (Escena 4) */}
          <Sequence from={s4Start + 66} durationInFrames={45}>
            <Audio src={staticFile(AUDIO_TRACKS.logoHit)} volume={0.85} />
          </Sequence>
          <Sequence from={s4Start + 310} durationInFrames={55}>
            <Audio src={staticFile(AUDIO_TRACKS.logoHit)} volume={0.85} />
          </Sequence>
          <Sequence from={s4Start + 706} durationInFrames={55}>
            <Audio src={staticFile(AUDIO_TRACKS.logoHit)} volume={0.88} />
          </Sequence>
        </>
      ) : null}
    </>
  );
};
