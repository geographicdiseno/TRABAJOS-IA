export const VIDEO_WIDTH = 1080;
export const VIDEO_HEIGHT = 1920;
export const VIDEO_16X9_WIDTH = 1920;
export const VIDEO_16X9_HEIGHT = 1080;
export const VIDEO_FPS = 60;
export const VIDEO_DURATION_FRAMES = 1740; // 29 segundos @ 60fps (S1: 2s + S2: 4s + S3: 4s + S4: 15s + S5: 4s)

export const BPM = 128;

export const COLORS = {
  heroYellow: '#FFD600',
  black: '#000000',
  scoutAccent: '#FFFFFF',
} as const;

export const GRID = {
  cols: 3,
  rows: 5,
  lineWidth: 6,
} as const;

export interface ResponsiveGridLayout {
  isLandscape: boolean;
  cols: number;
  rows: number;
  lineWidth: number;
  centerRow: number;
  centerCol: number;
  cellW: number;
  cellH: number;
}

export function getGridLayout(width: number, height: number): ResponsiveGridLayout {
  const isLandscape = width > height;
  const cols = isLandscape ? 5 : 3;
  const rows = isLandscape ? 3 : 5;
  const lineWidth = GRID.lineWidth;
  return {
    isLandscape,
    cols,
    rows,
    lineWidth,
    centerRow: Math.floor(rows / 2),
    centerCol: Math.floor(cols / 2),
    cellW: (width - (cols + 1) * lineWidth) / cols,
    cellH: (height - (rows + 1) * lineWidth) / rows,
  };
}

export const SCENE_DURATIONS = {
  s1: 120, // 0:00 - 0:02.0 (armado grilla 3x5 / 5x3)
  s2: 240, // 0:02.0 - 0:06.0 (cruce fluido desde arriba + vueltas completas + logo Santa al centro)
  s3: 240, // 0:06.0 - 0:10.0 (frente del bus + sorpresa CAMVER 27 Bangers + cambios de planos del bus)
  s4: 900, // 0:10.0 - 0:25.0 (mapa ida y vuelta: caída videojuego, nubes cómic, regreso Zzz, pausa y pestañeo a la plaza)
  s5: 240, // 0:25.0 - 0:29.0 (transición de cierre + logo Santa en rebote + créditos Grupo Guías y Scout Santa Isabel de Hungría)
} as const;

export const TRIP_INFO = {
  origin: 'Santiago - Plaza del Cristo',
  destination: 'Camping Don Memo - San Fabián de Alico',
  departureDay: 'SÁBADO 30 ENERO',
  departureTime: '07:00 AM',
  distance: '407 KMS',
  travelTime: '4 HRS 35 MINS',
  travelTimeNote: 'SEGÚN MAPS',
  returnDay: 'SÁBADO 06 FEBRERO',
} as const;

export const ASSETS = {
  busTop: {
    src: 'assets/bus-top.png',
    flipX: false,
    scale: 1,
    offsetX: 0,
    offsetY: 0,
  },
  busFront: {
    src: 'assets/bus-front.png',
    flipX: false,
    scale: 1,
    offsetX: 0,
    offsetY: 0,
  },
  bus34Front: {
    src: 'assets/bus-34-front.png',
    flipX: false,
    scale: 1,
    offsetX: 0,
    offsetY: 0,
  },
  busSide: {
    src: 'assets/bus-side.png',
    flipX: false,
    scale: 1,
    offsetX: 0,
    offsetY: 0,
  },
  bus34Rear: {
    src: 'assets/bus-34-rear.png',
    flipX: false,
    scale: 1,
    offsetX: 0,
    offsetY: 0,
  },
  busRear: {
    src: 'assets/bus-rear.png',
    flipX: false,
    scale: 1,
    offsetX: 0,
    offsetY: 0,
  },
  logoScout: {
    src: 'assets/logo-scout.png',
    flipX: false,
    scale: 1,
    offsetX: 0,
    offsetY: 0,
  },
  mapaRuta: {
    src: 'assets/mapa-ruta.jpg',
    flipX: false,
    scale: 1,
    offsetX: 0,
    offsetY: 0,
  },
} as const;

export const AUDIO_TRACKS = {
  music: 'audio/music-bus-stomp.mp3',
  tileClick: 'audio/sfx-tile-click.mp3',
  busWhoosh: 'audio/sfx-bus-whoosh.mp3',
  logoHit: 'audio/sfx-logo-hit.mp3',
} as const;

export const PROJECT_CONFIG = {
  width: VIDEO_WIDTH,
  height: VIDEO_HEIGHT,
  fps: VIDEO_FPS,
  durationInFrames: VIDEO_DURATION_FRAMES,
  bpm: BPM,
  colors: COLORS,
  grid: GRID,
  scenes: SCENE_DURATIONS,
  assets: ASSETS,
  audioTracks: AUDIO_TRACKS,
  flags: {
    enableAudio: true,
    enableSfx: false,
    highQualityFX: false,
    showSafeZones: false,
    enableLoopOut: false,
  },
} as const;
