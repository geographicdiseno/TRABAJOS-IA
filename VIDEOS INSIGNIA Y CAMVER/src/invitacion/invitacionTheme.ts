import {
  fontFamily as bricolageFontFamily,
  loadFont as loadBricolage,
} from '@remotion/google-fonts/BricolageGrotesque';
import {
  fontFamily as jakartaFontFamily,
  loadFont as loadJakarta,
} from '@remotion/google-fonts/PlusJakartaSans';
import {
  fontFamily as spaceMonoFontFamily,
  loadFont as loadSpaceMono,
} from '@remotion/google-fonts/SpaceMono';

let fontsReady = false;

/**
 * Carga diferida de las fuentes Juvenil Bold (Bricolage Grotesque + Plus Jakarta Sans + Space Mono).
 */
export const ensureInvitacionFontsLoaded = (): void => {
  if (fontsReady || typeof window === 'undefined') {
    return;
  }
  fontsReady = true;
  loadBricolage('normal', {
    weights: ['700', '800'],
    subsets: ['latin'],
  });
  loadJakarta('normal', {
    weights: ['500', '600', '700', '800'],
    subsets: ['latin'],
  });
  loadSpaceMono('normal', {
    weights: ['700'],
    subsets: ['latin'],
  });
};

export const CITRICO = {
  BG: '#FFFDF5',
  BG_LIME: '#ECFFCC',
  BG_SKY: '#E0F4FF',
  BG_MINT: '#DDFBE8',
  INK: '#121826',
  BLUE: '#0284C7',
  SKY: '#38BDF8',
  CORAL: '#FF4D6D',
  LIME: '#B4F556',
  SUN: '#FACC15',
  WHITE: '#FFFFFF',
  MUTED: '#475569',
} as const;

export const INVITACION_FONTS = {
  DISPLAY: bricolageFontFamily,
  BODY: jakartaFontFamily,
  MONO: spaceMonoFontFamily,
} as const;

export interface InvitacionLayout {
  readonly isPortrait: boolean;
  readonly width: number;
  readonly height: number;
  readonly padX: number;
  readonly padTop: number;
  readonly padBottom: number;
}

export const getInvitacionLayout = (width: number, height: number): InvitacionLayout => {
  ensureInvitacionFontsLoaded();
  const isPortrait = height > width;
  return {
    isPortrait,
    width,
    height,
    padX: isPortrait ? 60 : 64,
    padTop: isPortrait ? 110 : 54,
    padBottom: isPortrait ? 128 : 54,
  };
};
