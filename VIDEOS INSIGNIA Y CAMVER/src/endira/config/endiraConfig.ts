export const ENDIRA_WIDTH_9X16 = 1080;
export const ENDIRA_HEIGHT_9X16 = 1920;
export const ENDIRA_WIDTH_16X9 = 1920;
export const ENDIRA_HEIGHT_16X9 = 1080;

/**
 * Paleta oficial del video cómic-meme ENDIRA (100% sobre fondo blanco limpio,
 * diferenciado del video oscuro del bus, conservando el amarillo #FFD600 y colores de pañoleta GGSSIH).
 */
export const ENDIRA_COLORS = {
  pageWhite: '#FFFFFF',
  panelBg: '#FFFFFF',
  panelPaperWarm: '#FFFDF8',
  groundFill: '#F5F2EA',
  groundFillSanta: '#F7EDE2',
  heroYellow: '#FFD600',
  heroYellowLight: '#FFF066',
  inkBlack: '#0B0B0C',
  pureBlack: '#000000',
  scoutBurgundy: '#A81414',
  scoutRedBright: '#C41616',
  scoutSand: '#EBC39E',
  memeMagenta: '#EB007E',
} as const;

export const ENDIRA_ASSETS = {
  escobaSolo: 'assets/endira/escoba-solo.png',
  explosionOriginal: 'assets/endira/explosion-original.png',
  otrosSquad: 'assets/endira/otros-4-squad.png',
  charSalto: 'assets/endira/char-salto.png',
  charBrazos: 'assets/endira/char-brazos.png',
  charIntenso: 'assets/endira/char-intenso.png',
  charPelo: 'assets/endira/char-pelo.png',
  logoScout: 'assets/logo-scout.png',
  logoEndira: 'assets/endira/logo-endira.png',
} as const;

/**
 * Coordenadas relativas exactas extraídas de `otros-4-squad.png` (620x425)
 * para animar cada personaje individualmente sin perder la composición original.
 */
export const SQUAD_ASPECT_RATIO = 620 / 425;

export const SQUAD_MEMBERS = [
  {
    id: 'salto',
    src: ENDIRA_ASSETS.charSalto,
    relX: 0.0,
    relY: 0.0047,
    relW: 0.4081,
    relH: 0.9176,
    staggerFrames: 0,
    origin: '50% 82%',
  },
  {
    id: 'brazos',
    src: ENDIRA_ASSETS.charBrazos,
    relX: 0.2274,
    relY: 0.3365,
    relW: 0.3548,
    relH: 0.6447,
    staggerFrames: 3,
    origin: '50% 92%',
  },
  {
    id: 'intenso',
    src: ENDIRA_ASSETS.charIntenso,
    relX: 0.5661,
    relY: 0.3482,
    relW: 0.2177,
    relH: 0.6424,
    staggerFrames: 6,
    origin: '50% 95%',
  },
  {
    id: 'pelo',
    src: ENDIRA_ASSETS.charPelo,
    relX: 0.7419,
    relY: 0.2635,
    relW: 0.2581,
    relH: 0.7318,
    staggerFrames: 9,
    origin: '50% 95%',
  },
] as const;

export const ENDIRA_FLAGS = {
  /** Outro integrado al final del video maestro completo (`EndiraMasterVideo` y `16x9`) */
  includeOutro: true,
  enableVoices: true,
  enableSfx: true,
  enableMusic: true,
  musicTrack: 'audio/endira/take-on-me-endira.mp3',
  musicTrackRuta: 'audio/endira/take-on-me-ruta.mp3',
  musicTrackOutro: 'audio/endira/take-on-me-outro.mp3',
  musicVolume: 0.42,
  voiceVolume: 0.86,
  sfxVolume: 1.26,
} as const;
