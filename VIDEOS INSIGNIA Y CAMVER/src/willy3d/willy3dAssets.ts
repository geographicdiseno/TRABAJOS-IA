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

let loaded = false;

export const ensureWilly3dFontsLoaded = (): void => {
  if (loaded || typeof window === 'undefined') {
    return;
  }
  loaded = true;
  loadBricolage('normal', { weights: ['700', '800'], subsets: ['latin'] });
  loadJakarta('normal', { weights: ['500', '600', '700', '800'], subsets: ['latin'] });
  loadSpaceMono('normal', { weights: ['400', '700'], subsets: ['latin'] });
};

export const WILLY3D_FONTS = {
  DISPLAY: bricolageFontFamily,
  BODY: jakartaFontFamily,
  MONO: spaceMonoFontFamily,
} as const;

export const WILLY3D_COLORS = {
  CREAM: '#FFF8EB',
  GOLD: '#FCD34D',
  AMBER: '#F59E0B',
  LIME_WARM: '#D9F99D',
  SCOUT_PURPLE: '#7C3AED',
  SCOUT_RED: '#EF4444',
  WOOD_DARK: '#1A120B',
  WOOD_MID: '#2E1F14',
  REC_RED: '#FF3B30',
  CRT_GLOW: '#FFEBB8',
} as const;

export const WILLY3D_ASSETS = {
  // New pixel-locked 3D stop-motion webcam rig (bed-behind-Willy reverse angle)
  RIG_BASE: 'assets/willy3d/rig/base.png',
  RIG_MOUTH_SMALL: 'assets/willy3d/rig/mouth-small.png',
  RIG_MOUTH_ROUND: 'assets/willy3d/rig/mouth-round.png',
  RIG_MOUTH_MID: 'assets/willy3d/rig/mouth-mid.png',
  RIG_MOUTH_WIDE: 'assets/willy3d/rig/mouth-wide.png',
  RIG_MOUTH_SMILE: 'assets/willy3d/rig/mouth-smile.png',
  RIG_BLINK: 'assets/willy3d/rig/blink.png',
  RIG_BROWS_UP: 'assets/willy3d/rig/brows-up.png',
  RIG_ARM_PATCH: 'assets/willy3d/rig/arm-lifted-patch.png',
  RIG_WAVE_ELBOW: 'assets/willy3d/rig/wave-elbow.png',
  RIG_WAVE_HAND: 'assets/willy3d/rig/wave-hand.png',
  KF2_MID_A: 'assets/willy3d/kf2-mid-desk-a.png',
  KF2_MID_B: 'assets/willy3d/kf2-mid-desk-b.png',
  KF2_WIDE_A: 'assets/willy3d/kf2-wide-room.png',
  KF2_WIDE_B: 'assets/willy3d/kf2-wide-typing-b.png',
  LOGO_SANTA: 'assets/logo/LOGO_SANTA.png',
  VOICE: 'assets/willy3d/willy3d-voice.mp3',
  MUSIC: 'assets/willy3d/willy3d-music-bg.mp3',
  SFX_WEBCAM_OUT: 'assets/willy3d/sfx-webcam-out.mp3',
  SFX_KEYBOARD: 'assets/willy3d/sfx-retro-keyboard.mp3',
  SFX_TITLE_MARIMBA: 'assets/willy3d/sfx-title-marimba.mp3',
} as const;

/** Coordenadas exactas (en el lienzo maestro 1080×1920) para cada capa del rig stop-motion */
export const WILLY3D_RIG_LAYOUT = {
  MOUTH: { left: 520, top: 1118, width: 316, height: 146 },
  BLINK: { left: 520, top: 965, width: 316, height: 121 },
  BROWS: { left: 510, top: 905, width: 335, height: 85 },
  ARM_PATCH: { left: 310, top: 1360, width: 205, height: 440 },
  WAVE_ARM: { left: 224, top: 1216, width: 289, height: 365 },
} as const;
