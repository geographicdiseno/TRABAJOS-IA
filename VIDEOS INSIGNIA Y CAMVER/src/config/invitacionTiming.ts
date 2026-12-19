// Generado automáticamente por scripts/generate-invitacion-audio.py
export const INVITACION_FPS = 30 as const;
export const INVITACION_TOTAL_FRAMES = 1280 as const;

export const INVITACION_TIMING = {
  S1_FROM: 0,
  S1_DUR: 159,
  S1_VOICE_DELAY: 8,
  S2_FROM: 159,
  S2_DUR: 347,
  S2_VOICE_DELAY: 6,
  S3_FROM: 506,
  S3_DUR: 276,
  S3_VOICE_DELAY: 6,
  S4_FROM: 782,
  S4_DUR: 255,
  S4_VOICE_DELAY: 6,
  S5_FROM: 1037,
  S5_DUR: 243,
  S5_VOICE_DELAY: 8,
  FLASH_START_FRAME: 10,
  FLASH_FRAMES_PER_BADGE: 21,
  TOTAL_FRAMES: 1280,
} as const;

export const INVITACION_PHRASES = {
  s1: [{"startFrame": 8, "endFrame": 146}],
  s2: [{"startFrame": 6, "endFrame": 100}, {"startFrame": 109, "endFrame": 214}, {"startFrame": 259, "endFrame": 328}],
  s3: [{"startFrame": 6, "endFrame": 168}, {"startFrame": 173, "endFrame": 262}],
  s4: [{"startFrame": 6, "endFrame": 84}, {"startFrame": 88, "endFrame": 234}],
  s5: [{"startFrame": 8, "endFrame": 171}, {"startFrame": 177, "endFrame": 205}],
} as const;

export const INVITACION_SPEECH_BLOCKS: ReadonlyArray<readonly [number, number]> = [[17.0, 144.8], [165.6, 257.4], [273.0, 293.4], [304.2, 371.4], [417.6, 471.0], [514.4, 672.2], [680.0, 766.4], [789.2, 820.4], [828.8, 860.0], [878.6, 918.2], [929.0, 1000.4], [1051.6, 1205.8], [1214.2, 1241.2]];
