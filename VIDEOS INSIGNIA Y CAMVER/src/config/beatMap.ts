import { Easing, interpolate, spring } from 'remotion';

/**
 * Motor de Ritmo y Sincronización Musical (110 BPM @ 30 FPS)
 * 1 Beat (Negra) = 60 / 110 * 30 = 16.3636 frames (~16f)
 * 1 Corchea = ~8 frames
 * 1 Semicorchea (Micro-corte Stomp) = 4 frames
 */
export const BEAT_CONFIG = {
  BPM: 110,
  FPS: 30,
  FRAMES_PER_BEAT: (60 / 110) * 30, // 16.363636...
  MICRO_CUT_FRAMES: 4,
  HALF_BEAT_FRAMES: 8,
  FULL_BEAT_FRAMES: 16,
  SYLLABLE_STOMP_FRAMES: 5,
} as const;

export const STOMP_SPRING_CONFIG = {
  damping: 18,
  stiffness: 320,
  mass: 0.5,
} as const;

export const STOMP_BEZIER = Easing.bezier(0.16, 1, 0.3, 1);

/**
 * Corte seco instantáneo (85% de las transiciones del video).
 * Devuelve el índice de paso según el intervalo de frames (4, 8 o 16).
 */
export const getStepIndex = (frame: number, stepFrames: 4 | 8 | 16 = 4): number => {
  return Math.floor(Math.max(0, frame) / stepFrames);
};

/**
 * Alterna de forma determinista entre un arreglo de estados en cortes secos.
 */
export const stepSelect = <T,>(
  frame: number,
  options: readonly T[],
  stepFrames: 4 | 5 | 8 | 16 = 4
): T => {
  const idx = Math.floor(Math.max(0, frame) / stepFrames) % options.length;
  return options[idx];
};

/**
 * Indica si el frame actual coincide con un golpe principal de beat (110 BPM).
 */
export const isBeatHit = (frame: number, toleranceFrames = 1): boolean => {
  const remainder = frame % BEAT_CONFIG.FRAMES_PER_BEAT;
  return (
    remainder <= toleranceFrames ||
    BEAT_CONFIG.FRAMES_PER_BEAT - remainder <= toleranceFrames
  );
};

/**
 * Indica si el frame actual cae en una subdivisión de semicorchea (cada 4 frames).
 */
export const isSubdivisionHit = (frame: number, stepFrames: 4 | 8 | 16 = 4): boolean => {
  return frame % stepFrames === 0;
};

/**
 * Entrada cinética agresiva (15% de las transiciones) con spring rápido.
 */
export const getKineticSpring = (frame: number, fps = 30, delay = 0): number => {
  return spring({
    frame: frame - delay,
    fps,
    config: STOMP_SPRING_CONFIG,
  });
};

/**
 * Interpolación cinética corta (4 a 6 frames) con curva exponencial y cálculo de motion blur direccional.
 */
export const getKineticWhip = (
  frame: number,
  startFrame: number,
  durationFrames = 5,
  fromValue = -400,
  toValue = 0,
  maxBlurPx = 18
): { readonly value: number; readonly blurPx: number; readonly filter: string } => {
  const value = interpolate(
    frame,
    [startFrame, startFrame + durationFrames],
    [fromValue, toValue],
    {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
      easing: STOMP_BEZIER,
    }
  );

  const blurPx = interpolate(
    frame,
    [startFrame, startFrame + Math.floor(durationFrames * 0.5), startFrame + durationFrames],
    [maxBlurPx, maxBlurPx * 0.65, 0],
    {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
    }
  );

  return {
    value,
    blurPx,
    filter: blurPx > 0.2 ? `blur(${blurPx.toFixed(1)}px)` : 'none',
  };
};

export interface SceneTiming {
  readonly id: string;
  readonly startFrame: number;
  readonly durationInFrames: number;
  readonly endFrame: number;
  readonly label: string;
}

export const SCENE_TIMELINE: readonly SceneTiming[] = [
  { id: 'Scene01_Intro', startFrame: 0, durationInFrames: 48, endFrame: 48, label: '01 / INTRO CAMVER2027' },
  { id: 'Scene02_Disena', startFrame: 48, durationInFrames: 36, endFrame: 84, label: '02 / DISEÑA STOMP' },
  { id: 'Scene03_Insignia25D', startFrame: 84, durationInFrames: 48, endFrame: 132, label: '03 / LA INSIGNIA 2.5D' },
  { id: 'Scene04_TuHistoria', startFrame: 132, durationInFrames: 30, endFrame: 162, label: '04 / TU HISTORIA' },
  { id: 'Scene05_ConcursoOficial', startFrame: 162, durationInFrames: 54, endFrame: 216, label: '05 / CONCURSO OFICIAL 27' },
  { id: 'Scene06_CincoColores', startFrame: 216, durationInFrames: 60, endFrame: 276, label: '06 / MÁXIMO 5 COLORES' },
  { id: 'Scene07_ManoDigital', startFrame: 276, durationInFrames: 48, endFrame: 324, label: '07 / A MANO - DIGITAL' },
  { id: 'Scene08_Categorias', startFrame: 324, durationInFrames: 72, endFrame: 396, label: '08 / CATEGORÍAS IA' },
  { id: 'Scene09_GaleriaHistorica', startFrame: 396, durationInFrames: 90, endFrame: 486, label: '09 / GALERÍA HISTÓRICA' },
  { id: 'Scene10_VotacionFecha', startFrame: 486, durationInFrames: 84, endFrame: 570, label: '10 / VOTA 18 DICIEMBRE' },
  { id: 'Scene11_HazQueSuceda', startFrame: 570, durationInFrames: 84, endFrame: 654, label: '11 / HAZ QUE SUCEDA' },
  { id: 'Scene12_OutroCTA', startFrame: 654, durationInFrames: 96, endFrame: 750, label: '12 / OUTRO CTA' },
] as const;

