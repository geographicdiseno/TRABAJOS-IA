import {
  fontFamily as syneFontFamily,
  loadFont as loadSyne,
} from '@remotion/google-fonts/Syne';
import {
  fontFamily as jakartaFontFamily,
  loadFont as loadJakarta,
} from '@remotion/google-fonts/PlusJakartaSans';

let fontsInitialized = false;

/**
 * Carga diferida de las fuentes del sitio (Syne + Plus Jakarta Sans).
 * Debe invocarse dentro del ciclo de render (no en el nivel superior del módulo).
 */
export const ensureBrandFontsLoaded = (): void => {
  if (fontsInitialized || typeof window === 'undefined') {
    return;
  }
  fontsInitialized = true;
  loadSyne('normal', {
    weights: ['700', '800'],
    subsets: ['latin'],
  });
  loadJakarta('normal', {
    weights: ['400', '500', '600', '700', '800'],
    subsets: ['latin'],
  });
  loadJakarta('italic', {
    weights: ['300', '400'],
    subsets: ['latin'],
  });
};

/**
 * Tokens extraídos de https://concurso-insignia-ggssih.netlify.app/assets/styles.css
 * --bg-dark #151515 | --text-light #F8F8F8 | --accent-green #B4F556
 * --card-dark #1E1E1E | --card-light #F3F3F3 | gris #999 | borde #333
 */
export const COLORS = {
  INK: '#151515',
  PAPER: '#F8F8F8',
  LIME: '#B4F556',
  LIME_HOVER: '#C8FF55',
  CARD_DARK: '#1E1E1E',
  CARD_LIGHT: '#F3F3F3',
  MUTED: '#999999',
  BORDER: '#333333',
} as const;

export type BrandColorKey = keyof typeof COLORS;
export type BrandColorHex = (typeof COLORS)[BrandColorKey];

export const FONTS = {
  DISPLAY: syneFontFamily,
  HUD: jakartaFontFamily,
} as const;

export const DISPLAY_WEIGHT = 800;

export const RADIUS = {
  TAG: 5,
  CARD: 20,
  PILL: 50,
} as const;

export const REMOTE_BASE_URL = 'https://concurso-insignia-ggssih.netlify.app';

export const ASSET_PATHS = {
  LOGO_SANTA: 'assets/logo/LOGO_SANTA.png',
  HERO_SCOUT: 'assets/hero-scout.jpg',
  INSIGNIA_2024: 'assets/galeria/insignia_01.jpg',
  INSIGNIA_2023: 'assets/galeria/insignia_02.jpg',
  INSIGNIA_2022: 'assets/galeria/insignia_03.jpg',
  INSIGNIA_2021: 'assets/galeria/insignia_04.jpg',
  INSIGNIA_2026: 'assets/galeria/scout_fase1.jpg',
  AUDIO_BEAT: 'assets/audio/stomp-beat-25s.mp3',
} as const;

export type AssetKey = keyof typeof ASSET_PATHS;

export interface HistoricalBadgeMeta {
  readonly key: AssetKey;
  readonly path: string;
  readonly year: string;
  readonly label: string;
}

export const HISTORICAL_BADGES: readonly HistoricalBadgeMeta[] = [
  { key: 'INSIGNIA_2021', path: ASSET_PATHS.INSIGNIA_2021, year: '2021', label: 'CAMVER 2021' },
  { key: 'INSIGNIA_2022', path: ASSET_PATHS.INSIGNIA_2022, year: '2022', label: 'CAMVER 2022' },
  { key: 'INSIGNIA_2023', path: ASSET_PATHS.INSIGNIA_2023, year: '2023', label: 'CAMVER 2023' },
  { key: 'INSIGNIA_2024', path: ASSET_PATHS.INSIGNIA_2024, year: '2024', label: 'CAMVER 2024' },
  { key: 'INSIGNIA_2026', path: ASSET_PATHS.INSIGNIA_2026, year: '2026', label: 'CAMVER 2026' },
] as const;

export const DEFAULT_BW_FILTER = 'grayscale(100%) contrast(125%) brightness(95%)';

export const VIDEO_SPECS = {
  FPS: 30,
  TOTAL_FRAMES: 750,
  DURATION_SECONDS: 25.0,
  LANDSCAPE: {
    width: 1920,
    height: 1080,
  },
  PORTRAIT: {
    width: 1080,
    height: 1920,
  },
} as const;

export interface LayoutMetrics {
  readonly isPortrait: boolean;
  readonly width: number;
  readonly height: number;
  readonly scale: number;
  readonly padX: number;
  readonly padY: number;
}

export const getLayoutMetrics = (width: number, height: number): LayoutMetrics => {
  ensureBrandFontsLoaded();
  const isPortrait = height > width;
  return {
    isPortrait,
    width,
    height,
    scale: isPortrait ? 0.62 : 1,
    padX: isPortrait ? 48 : 72,
    padY: isPortrait ? 88 : 54,
  };
};
