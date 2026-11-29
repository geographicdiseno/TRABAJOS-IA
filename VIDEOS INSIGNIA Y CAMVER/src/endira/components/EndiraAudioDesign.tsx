import React from 'react';
import { Audio, Sequence, interpolate, staticFile } from 'remotion';
import { ENDIRA_FLAGS, SQUAD_MEMBERS } from '../config/endiraConfig';
import {
  ENDIRA_EARSHOT_SFX,
  buildMapRutaSfxCues,
  buildOutroSfxCues,
  type PlacedSfxCue,
  type SfxCueAsset,
} from '../config/endiraSfx';
import {
  ENDIRA_CORE_TOTAL_FRAMES,
  ENDIRA_OUTRO_FRAMES,
  ENDIRA_OUTRO_TIMING,
  ENDIRA_SCENE_TIMING,
} from '../config/endiraVoiceTiming';

export interface EndiraAudioDesignProps {
  includeOutro?: boolean;
}

const placePeakAt = (targetPeakFrame: number, asset: SfxCueAsset): number =>
  Math.max(0, targetPeakFrame - asset.peakFrames);

/**
 * Diseño sonoro con foley real y sincronización por pico (`peakFrames`) generada con earshot:
 * - Variación real de tomas por escena (escoba, papeles de viñeta, pops de nube y golpes escalados)
 * - Entradas escalonadas de los 4 scouts en S2 y S4 alineadas a `SQUAD_MEMBERS.staggerFrames`
 * - Transición fluida hacia el clímax "¡AL ENDIRA!" (S6) con riser, impacto y música continua sin cortes
 * - Sello de insignia (S4), destello estelar (S6) y remate de logo en Outro (S7)
 */
export const EndiraAudioDesign: React.FC<EndiraAudioDesignProps> = ({
  includeOutro = ENDIRA_FLAGS.includeOutro,
}) => {
  const totalFrames = includeOutro
    ? ENDIRA_CORE_TOTAL_FRAMES + ENDIRA_OUTRO_FRAMES
    : ENDIRA_CORE_TOTAL_FRAMES;

  const { s1, s2, s3, s4, s5, s6, s7 } = ENDIRA_SCENE_TIMING;
  const scenes = [s1, s2, s3, s4, s5, s6];

  // Rampa suave de ducking bajo cada grito y bajo las 2 narraciones del líder en Escena 07 (Mapa Ruta)
  const getVoiceDuckMultiplier = (frame: number): number => {
    let minDuck = 1.0;
    for (let idx = 0; idx < scenes.length; idx++) {
      const sc = scenes[idx];
      const start = sc.from + sc.voiceDelay;
      const end = start + sc.audioFrames;
      if (idx < 5) {
        if (frame >= start - 7 && frame <= end + 10) {
          const env = interpolate(
            frame,
            [start - 7, start - 1, end + 1, end + 10],
            [1.0, 0.56, 0.56, 1.0],
            { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' },
          );
          if (env < minDuck) {
            minDuck = env;
          }
        }
      } else {
        // S6: ducking firme durante el grito "¡AL ENDIRAAAA!" y subida progresiva sobre los vítores finales
        const coreShoutEnd = start + 124;
        if (frame >= start - 5 && frame <= end + 8) {
          const env = interpolate(
            frame,
            [start - 5, start, coreShoutEnd, coreShoutEnd + 22, end + 8],
            [1.0, 0.48, 0.48, 0.82, 1.0],
            { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' },
          );
          if (env < minDuck) {
            minDuck = env;
          }
        }
      }
    }

    // Ducking para la narración del líder con escoba en Escena 07 (sube música viajera entre s7a y s7b)
    const s7Cues = [
      { start: s7.from + s7.voiceDelay, end: s7.from + s7.voiceDelay + s7.audioFrames },
      { start: s7.from + s7.secondVoiceDelay, end: s7.from + s7.secondVoiceDelay + s7.secondAudioFrames },
    ];
    for (const cue of s7Cues) {
      if (frame >= cue.start - 10 && frame <= cue.end + 14) {
        const env = interpolate(
          frame,
          [cue.start - 10, cue.start - 2, cue.end + 2, cue.end + 14],
          [1.0, 0.52, 0.52, 1.0],
          { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' },
        );
        if (env < minDuck) {
          minDuck = env;
        }
      }
    }

    // Ducking para el grito final del líder en el Outro ("¡Que no se te olvide que es este sábado 28 de noviembre!")
    if (includeOutro) {
      const outroVoiceStart = ENDIRA_CORE_TOTAL_FRAMES + ENDIRA_OUTRO_TIMING.voiceDelay;
      const outroVoiceEnd = outroVoiceStart + ENDIRA_OUTRO_TIMING.audioFrames;
      if (frame >= outroVoiceStart - 8 && frame <= outroVoiceEnd + 14) {
        const env = interpolate(
          frame,
          [outroVoiceStart - 8, outroVoiceStart - 1, outroVoiceEnd + 2, outroVoiceEnd + 14],
          [1.0, 0.48, 0.48, 1.0],
          { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' },
        );
        if (env < minDuck) {
          minDuck = env;
        }
      }
    }
    return minDuck;
  };

  // Hito de impacto visual/SFX al entrar en S6 (sin cortar la música para conservar la fluidez melódica)
  const climaxHitFrame = s6.from + 3;

  const sfxCues: PlacedSfxCue[] = [
    // Escena 01: Líder con escoba + explosión + nube "¿QUIÉNES SOMOS?"
    { id: 's1-broom', from: 0, asset: ENDIRA_EARSHOT_SFX.broomWhip[0], volume: 0.34 },
    { id: 's1-boom', from: placePeakAt(s1.from + 7, ENDIRA_EARSHOT_SFX.boomOpener), asset: ENDIRA_EARSHOT_SFX.boomOpener, volume: 0.34 },
    { id: 's1-cloud', from: placePeakAt(s1.from + 8, ENDIRA_EARSHOT_SFX.cloudPop[0]), asset: ENDIRA_EARSHOT_SFX.cloudPop[0], volume: 0.32 },

    // Escena 02: Cambio de viñeta + entrada escalonada de los 4 scouts + "¡LOS SCOUTS!"
    { id: 's2-panel', from: placePeakAt(s2.from, ENDIRA_EARSHOT_SFX.panelTurn[0]), asset: ENDIRA_EARSHOT_SFX.panelTurn[0], volume: 0.24 },
    ...SQUAD_MEMBERS.map((member, idx) => ({
      id: `s2-squad-${member.id}`,
      from: s2.from + member.staggerFrames,
      asset: ENDIRA_EARSHOT_SFX.squadPop[idx],
      volume: 0.24 + idx * 0.02,
    })),
    { id: 's2-boom', from: placePeakAt(s2.from + 7, ENDIRA_EARSHOT_SFX.boomLight[1]), asset: ENDIRA_EARSHOT_SFX.boomLight[1], volume: 0.38 },
    { id: 's2-cloud', from: placePeakAt(s2.from + 8, ENDIRA_EARSHOT_SFX.cloudPop[1]), asset: ENDIRA_EARSHOT_SFX.cloudPop[1], volume: 0.32 },

    // Escena 03: Viñeta + barrido real de escoba + explosión + "...¿DE QUÉ GRUPO?"
    { id: 's3-panel', from: placePeakAt(s3.from, ENDIRA_EARSHOT_SFX.panelTurn[1]), asset: ENDIRA_EARSHOT_SFX.panelTurn[1], volume: 0.24 },
    { id: 's3-broom', from: placePeakAt(s3.from + 4, ENDIRA_EARSHOT_SFX.broomSweep[0]), asset: ENDIRA_EARSHOT_SFX.broomSweep[0], volume: 0.34 },
    { id: 's3-boom', from: placePeakAt(s3.from + 6, ENDIRA_EARSHOT_SFX.boomLight[2]), asset: ENDIRA_EARSHOT_SFX.boomLight[2], volume: 0.4 },
    { id: 's3-cloud', from: placePeakAt(s3.from + 7, ENDIRA_EARSHOT_SFX.cloudPop[2]), asset: ENDIRA_EARSHOT_SFX.cloudPop[2], volume: 0.32 },

    // Escena 04: Viñeta + 4 scouts escalonados + explosión + sello Santa Isabel + nube
    { id: 's4-panel', from: placePeakAt(s4.from, ENDIRA_EARSHOT_SFX.panelTurn[2]), asset: ENDIRA_EARSHOT_SFX.panelTurn[2], volume: 0.24 },
    ...SQUAD_MEMBERS.map((member, idx) => ({
      id: `s4-squad-${member.id}`,
      from: s4.from + member.staggerFrames,
      asset: ENDIRA_EARSHOT_SFX.squadPop[(idx + 2) % ENDIRA_EARSHOT_SFX.squadPop.length],
      volume: 0.24 + idx * 0.02,
    })),
    { id: 's4-boom', from: placePeakAt(s4.from + 7, ENDIRA_EARSHOT_SFX.boomHeavy[0]), asset: ENDIRA_EARSHOT_SFX.boomHeavy[0], volume: 0.42 },
    { id: 's4-cloud', from: placePeakAt(s4.from + 7, ENDIRA_EARSHOT_SFX.cloudPop[3]), asset: ENDIRA_EARSHOT_SFX.cloudPop[3], volume: 0.3 },
    { id: 's4-badge', from: placePeakAt(s4.from + 9, ENDIRA_EARSHOT_SFX.badgeStamp[0]), asset: ENDIRA_EARSHOT_SFX.badgeStamp[0], volume: 0.36 },

    // Escena 05: Extreme close-up escoba + impacto mayor + nube de picos "Y DÓNDE VAMOS!!!"
    { id: 's5-panel', from: placePeakAt(s5.from, ENDIRA_EARSHOT_SFX.panelTurn[0]), asset: ENDIRA_EARSHOT_SFX.panelTurn[0], volume: 0.24 },
    { id: 's5-broom', from: s5.from + 1, asset: ENDIRA_EARSHOT_SFX.broomWhip[1], volume: 0.38 },
    { id: 's5-boom', from: placePeakAt(s5.from + 6, ENDIRA_EARSHOT_SFX.boomHeavy[1]), asset: ENDIRA_EARSHOT_SFX.boomHeavy[1], volume: 0.45 },
    { id: 's5-cloud', from: placePeakAt(s5.from + 8, ENDIRA_EARSHOT_SFX.spikyPop[0]), asset: ENDIRA_EARSHOT_SFX.spikyPop[0], volume: 0.34 },

    // Escena 06 (CLÍMAX): Riser en pausa musical -> impacto clímax -> nube "¡AL ENDIRA!" -> destello estelar
    { id: 's6-riser', from: placePeakAt(climaxHitFrame, ENDIRA_EARSHOT_SFX.preRiser), asset: ENDIRA_EARSHOT_SFX.preRiser, volume: 0.44 },
    { id: 's6-drop', from: placePeakAt(climaxHitFrame, ENDIRA_EARSHOT_SFX.climaxDrop), asset: ENDIRA_EARSHOT_SFX.climaxDrop, volume: 0.58 },
    { id: 's6-cloud', from: placePeakAt(s6.from + 8, ENDIRA_EARSHOT_SFX.spikyPop[1]), asset: ENDIRA_EARSHOT_SFX.spikyPop[1], volume: 0.35 },
    { id: 's6-stars', from: placePeakAt(s6.from + 13, ENDIRA_EARSHOT_SFX.starShine[0]), asset: ENDIRA_EARSHOT_SFX.starShine[0], volume: 0.27 },

    // Escena 07 (PARTE 2 — MAPA RUTA + PELOTÓN CORRIENDO AL BEAT CON POLVO)
    ...buildMapRutaSfxCues(s7.from),
  ];

  if (includeOutro) {
    sfxCues.push(...buildOutroSfxCues(ENDIRA_CORE_TOTAL_FRAMES));
  }

  return (
    <>
      {/* Take on Me instrumental continuo desde los tambores (~19s) hasta el cierre del Outro, con ducking vocal */}
      {ENDIRA_FLAGS.enableMusic ? (
        <Audio
          src={staticFile(ENDIRA_FLAGS.musicTrack)}
          volume={(f) => {
            const fadeOutStart = includeOutro
              ? totalFrames - 48
              : totalFrames - 24;
            const fadeOutEnd = includeOutro
              ? totalFrames - 4
              : totalFrames;
            const masterEnv = interpolate(
              f,
              [0, 3, fadeOutStart, fadeOutEnd],
              [0, 1, 1, 0],
              { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' },
            );
            const basePeak = ENDIRA_FLAGS.musicVolume * 1.25;
            // Escena 1 más contenida para que "¡¿QUIÉNES SOMOS?!" destaque; desde Escena 2 sube un poco con energía inspiradora
            const sceneArc = interpolate(
              f,
              [s2.from - 18, s2.from + 4, s6.from - 12, s6.from + 18, ENDIRA_CORE_TOTAL_FRAMES],
              [0.86, 1.08, 1.08, 1.15, 1.15],
              { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' },
            );
            return (
              masterEnv *
              basePeak *
              sceneArc *
              getVoiceDuckMultiplier(f)
            );
          }}
        />
      ) : null}

      {/* Voces eufóricas de cada personaje y coro (margen limpio para mezcla sin clipping) */}
      {ENDIRA_FLAGS.enableVoices ? (
        <>
          {scenes.map((sc, idx) => (
            <Sequence
              key={`voice-s${idx + 1}`}
              from={sc.from + sc.voiceDelay}
              durationInFrames={sc.audioFrames + 12}
            >
              <Audio
                src={staticFile(sc.file)}
                volume={Math.min(1, ENDIRA_FLAGS.voiceVolume * (idx === 0 ? 1.1 : 1.0))}
              />
            </Sequence>
          ))}
          {/* Narración del líder con escoba en Escena 07 (Mapa Ruta) */}
          <Sequence
            from={s7.from + s7.voiceDelay}
            durationInFrames={s7.audioFrames + 12}
          >
            <Audio
              src={staticFile(s7.file)}
              volume={Math.min(1, ENDIRA_FLAGS.voiceVolume * 1.08)}
            />
          </Sequence>
          <Sequence
            from={s7.from + s7.secondVoiceDelay}
            durationInFrames={s7.secondAudioFrames + 12}
          >
            <Audio
              src={staticFile(s7.secondFile)}
              volume={Math.min(1, ENDIRA_FLAGS.voiceVolume * 1.08)}
            />
          </Sequence>
          {/* Grito eufórico final del líder con escoba en el Outro */}
          {includeOutro ? (
            <Sequence
              from={ENDIRA_CORE_TOTAL_FRAMES + ENDIRA_OUTRO_TIMING.voiceDelay}
              durationInFrames={ENDIRA_OUTRO_TIMING.audioFrames + 12}
            >
              <Audio
                src={staticFile(ENDIRA_OUTRO_TIMING.voiceFile)}
                volume={Math.min(1, ENDIRA_FLAGS.voiceVolume * 1.12)}
              />
            </Sequence>
          ) : null}
        </>
      ) : null}

      {/* SFX reales generados con earshot, reforzados proporcionalmente para cortar limpio sobre la música */}
      {ENDIRA_FLAGS.enableSfx
        ? sfxCues.map((cue) => (
          <Sequence
            key={cue.id}
            from={cue.from}
            durationInFrames={cue.asset.durFrames + 2}
          >
            <Audio
              src={staticFile(cue.asset.file)}
              volume={Math.min(1, cue.volume * ENDIRA_FLAGS.sfxVolume)}
            />
          </Sequence>
        ))
        : null}
    </>
  );
};
