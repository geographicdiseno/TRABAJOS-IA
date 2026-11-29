import { interpolate } from 'remotion';
import { BPM, VIDEO_FPS } from '../config/projectConfig';

/**
 * Interpola por tramos aplicando un easing independiente por cada segmento.
 */
export function interpolatePhases(
  frame: number,
  inputRange: readonly [number, number, number, number],
  outputRange: readonly [number, number, number, number],
  easings: readonly [
    (t: number) => number,
    (t: number) => number,
    (t: number) => number,
  ],
): number {
  if (frame <= inputRange[0]) {
    return outputRange[0];
  }
  if (frame >= inputRange[3]) {
    return outputRange[3];
  }
  for (let i = 0; i < 3; i++) {
    if (frame <= inputRange[i + 1]) {
      return interpolate(
        frame,
        [inputRange[i], inputRange[i + 1]],
        [outputRange[i], outputRange[i + 1]],
        {
          extrapolateLeft: 'clamp',
          extrapolateRight: 'clamp',
          easing: easings[i],
        },
      );
    }
  }
  return outputRange[3];
}

/**
 * Convierte un número de beat musical en el número de frame equivalente.
 */
export function beatToFrame(
  beat: number,
  fps: number = VIDEO_FPS,
  bpm: number = BPM,
): number {
  const framesPerBeat = (60 / bpm) * fps;
  return Math.round(beat * framesPerBeat);
}

/**
 * Convierte un número de frame en el beat musical actual (decimal).
 */
export function frameToBeat(
  frame: number,
  fps: number = VIDEO_FPS,
  bpm: number = BPM,
): number {
  const framesPerBeat = (60 / bpm) * fps;
  return frame / framesPerBeat;
}

/**
 * Devuelve un pulso normalizado [0..1] que dispara en cada golpe de beat
 * y decae suavemente a lo largo de `decayFrames`.
 */
export function beatPulse(
  frame: number,
  decayFrames: number = 14,
  fps: number = VIDEO_FPS,
  bpm: number = BPM,
): number {
  const framesPerBeat = (60 / bpm) * fps;
  const phase = ((frame % framesPerBeat) + framesPerBeat) % framesPerBeat;
  if (phase > decayFrames) {
    return 0;
  }
  const t = phase / decayFrames;
  return Math.pow(1 - t, 2.2);
}
