import {
  fontFamily as libreBaskervilleFamily,
  loadFont as loadLibreBaskerville,
} from '@remotion/google-fonts/LibreBaskerville';
import {
  fontFamily as montserratFamily,
  loadFont as loadMontserrat,
} from '@remotion/google-fonts/Montserrat';

let fontsLoaded = false;

export const ensureCamver2027FontsLoaded = (): void => {
  if (fontsLoaded || typeof window === 'undefined') {
    return;
  }
  fontsLoaded = true;
  loadLibreBaskerville('normal', { weights: ['700'], subsets: ['latin'] });
  loadMontserrat('normal', {
    weights: ['500', '600', '700', '800', '900'],
    subsets: ['latin'],
  });
};

export const CAMVER_FONTS = {
  // Identica al Afiche #1 y a la vista previa HTML aprobada: Georgia Bold con respaldo Libre Baskerville
  SERIF: `Georgia, ${libreBaskervilleFamily}, 'Times New Roman', serif`,
  SANS: `${montserratFamily}, system-ui, -apple-system, sans-serif`,
} as const;

export const CAMVER_COLORS = {
  CRIMSON: '#9E1B1B',
  BURGUNDY: '#6E1111',
  BURGUNDY_DEEP: '#4E0A0A',
  CREAM: '#F2D2B6',
  PARCHMENT: '#FBF5E8',
  PARCHMENT_WARM: '#F6EADA',
  COCOA: '#2B1810',
  COCOA_MUTED: '#5C4033',
  GOLD: '#F2B705',
  TANGERINE: '#E86F25',
  ARAUCARIA: '#3E6B48',
  ARAUCARIA_DEEP: '#295035',
  SKY: '#2E86AB',
  KRAFT: '#C89F72',
} as const;

export const CAMVER_ASSETS = {
  // Stop-motion pixel-locked puppet rig (mismo estilo del video anterior)
  S1_LOOKDOWN: 'assets/camver2027_abonos/rig/s1-lookdown.jpg',
  S1_BASE: 'assets/camver2027_abonos/rig/s1-base.jpg',
  S1_BASE_CLEAN: 'assets/camver2027_abonos/rig/s1-base-clean.jpg',
  S1_LOOKUP: 'assets/camver2027_abonos/rig/s1-lookup.jpg',
  S1_SOCKETS_CLEAN: 'assets/camver2027_abonos/rig/s1-sockets-clean.png',
  S1_GLASSES_FRAME: 'assets/camver2027_abonos/rig/s1-glasses-frame.png',
  S1_IRIS_LEFT: 'assets/camver2027_abonos/rig/s1-iris-left.png',
  S1_IRIS_RIGHT: 'assets/camver2027_abonos/rig/s1-iris-right.png',
  S1_PUPIL_LEFT: 'assets/camver2027_abonos/rig/s1-pupil-left.png',
  S1_PUPIL_RIGHT: 'assets/camver2027_abonos/rig/s1-pupil-right.png',
  S1_BLINK: 'assets/camver2027_abonos/rig/s1-blink.png',
  S1_BROWS_SAD: 'assets/camver2027_abonos/rig/s1-brows-sad.png',
  S1_WALLET_ARMS: 'assets/camver2027_abonos/rig/s1-wallet-arms.png',
  S2_SHOCK: 'assets/camver2027_abonos/rig/s2-shock.jpg',
  S3_BASE: 'assets/camver2027_abonos/rig/s3-base.png',
  S3_TORSO_CLEAN: 'assets/camver2027_abonos/rig/s3-torso-clean.png',
  S3_ARM_VLEFT: 'assets/camver2027_abonos/rig/s3-arm-vleft.png',
  S3_HAND_VLEFT: 'assets/camver2027_abonos/rig/s3-hand-vleft.png',
  S3_ARM_VRIGHT: 'assets/camver2027_abonos/rig/s3-arm-vright.png',
  S3_HAND_VRIGHT: 'assets/camver2027_abonos/rig/s3-hand-vright.png',
  MOUTH_SMALL: 'assets/camver2027_abonos/rig/mouth-small.png',
  MOUTH_ROUND: 'assets/camver2027_abonos/rig/mouth-round.png',
  MOUTH_MID: 'assets/camver2027_abonos/rig/mouth-mid.png',
  MOUTH_WIDE: 'assets/camver2027_abonos/rig/mouth-wide.png',
  MOUTH_SMILE: 'assets/camver2027_abonos/rig/mouth-smile.png',
  BLINK: 'assets/camver2027_abonos/rig/blink.png',
  BROWS_UP: 'assets/camver2027_abonos/rig/brows-up.png',
  MOSQUITO_UP: 'assets/camver2027_abonos/rig/mosquito-up.png',
  MOSQUITO_DOWN: 'assets/camver2027_abonos/rig/mosquito-down.png',

  // Audio oficial & SFX
  VOICE: 'assets/camver2027_abonos/willy-voz-opcionA.mp3',
  MUSIC: 'assets/camver2027_abonos/music-bg.mp3',
  SFX_MOSQUITO: 'assets/camver2027_abonos/sfx-mosquito-buzz.mp3',
  SFX_CLICK: 'assets/camver2027_abonos/sfx-pop-cta.mp3',
  SFX_WHOOSH: 'assets/camver2027_abonos/sfx-whoosh-bright.mp3',
  SFX_WINK: 'assets/camver2027_abonos/sfx-willy-wink.mp3',
  SHIELD: 'assets/camver2027_abonos/escudo-ggssih-oficial.png',
} as const;
