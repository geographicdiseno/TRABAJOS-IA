import React from 'react';
import {
  AbsoluteFill,
  Audio,
  Easing,
  Img,
  Sequence,
  interpolate,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import {
  ASSET_PATHS,
  DISPLAY_WEIGHT,
  FONTS,
  REMOTE_BASE_URL,
  ensureBrandFontsLoaded,
} from './config/theme';
import {
  PREMIACION_TIMING,
  PREMIACION_TOTAL_FRAMES,
  PREMIACION_WORD_FRAMES,
} from './config/premiacionVoiceTiming';

const PORTAL_DISPLAY_URL = REMOTE_BASE_URL.replace(/^https?:\/\//, '');

const STUDIO = {
  PAPER: '#F6F4EF',
  PAPER_ALT: '#EDE9DF',
  SURFACE: '#FFFFFF',
  INK: '#12161F',
  INK_SOFT: '#4B5565',
  DARK: '#12161F',
  DARK_CARD: '#1A202C',
  BORDER_LIGHT: '#DFDAD0',
  BORDER_DARK: '#2A3242',
  GOLD: '#F2B705',
  RED_XMAS: '#C81E1E',
  PINE_XMAS: '#133E29',
  PINE_TREE_1: '#195437',
  PINE_TREE_2: '#216E48',
  PINE_TREE_3: '#2A895A',
  CAT_AMANO: '#D96B27',
  CAT_DIGITAL: '#0891B2',
  CAT_IA: '#4338CA',
} as const;

const EASE_OUT_EXPO = Easing.bezier(0.22, 1, 0.36, 1);

interface RamaUnit {
  id: string;
  label: string;
  color: string;
  restBg: string;
  cueFrame: number;
}

const RAMA_UNITS: RamaUnit[] = [
  {
    id: 'golondrinas',
    label: 'Golondrinas',
    color: '#2563EB',
    restBg: '#1C263B',
    cueFrame: PREMIACION_WORD_FRAMES.s1.Golondrinas,
  },
  {
    id: 'manada',
    label: 'Manada',
    color: '#D99B00',
    restBg: '#2B2518',
    cueFrame: PREMIACION_WORD_FRAMES.s1.Manada,
  },
  {
    id: 'compania',
    label: 'Compañía',
    color: '#0891B2',
    restBg: '#192932',
    cueFrame: PREMIACION_WORD_FRAMES.s1['Compañía'],
  },
  {
    id: 'tropa',
    label: 'Tropa',
    color: '#16A34A',
    restBg: '#1A2B21',
    cueFrame: PREMIACION_WORD_FRAMES.s1.Tropa,
  },
  {
    id: 'avanzada',
    label: 'Avanzada',
    color: '#4338CA',
    restBg: '#202038',
    cueFrame: PREMIACION_WORD_FRAMES.s1.Avanzada,
  },
  {
    id: 'clan',
    label: 'Clan',
    color: '#DC2626',
    restBg: '#2F1D21',
    cueFrame: PREMIACION_WORD_FRAMES.s1.Clan,
  },
];

const CONFETTI_SPECS = Array.from({ length: 40 }, (_, idx) => {
  const angle = ((idx * 137.5) % 360) * (Math.PI / 180);
  const speed = 280 + ((idx * 97) % 520);
  const rotSpeed = ((idx % 2 === 0 ? 1 : -1) * (140 + (idx * 37) % 180));
  const shapeType = idx % 3;
  const size = 12 + (idx % 4) * 5;
  const color = RAMA_UNITS[idx % RAMA_UNITS.length].color;
  return { angle, speed, rotSpeed, shapeType, size, color, idx };
});

function formatPesos(val: number): string {
  const rounded = Math.round(val / 500) * 500;
  return '$' + rounded.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}

function getEnterTransform(delay: number, fps: number, frame: number) {
  const f = Math.max(0, frame - delay);
  const s = spring({
    frame: f,
    fps,
    config: { damping: 18, stiffness: 150, mass: 0.85 },
  });
  return {
    opacity: interpolate(f, [0, 10], [0, 1], {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
    }),
    y: interpolate(s, [0, 1], [24, 0]),
    scale: interpolate(s, [0, 1], [0.95, 1]),
  };
}

const PaperGridBackdrop: React.FC<{ variant?: 'dots' | 'grid' }> = ({ variant = 'dots' }) => {
  const bg =
    variant === 'dots'
      ? {
          backgroundImage:
            'radial-gradient(rgba(18, 22, 31, 0.085) 1.5px, transparent 1.5px)',
          backgroundSize: '32px 32px',
        }
      : {
          backgroundImage:
            'linear-gradient(to right, rgba(18, 22, 31, 0.045) 1px, transparent 1px), linear-gradient(to bottom, rgba(18, 22, 31, 0.045) 1px, transparent 1px)',
          backgroundSize: '48px 48px',
        };

  return (
    <AbsoluteFill
      style={{
        backgroundColor: STUDIO.PAPER,
        ...bg,
      }}
    />
  );
};

const DarkArchitecturalBackdrop: React.FC = () => (
  <AbsoluteFill
    style={{
      backgroundColor: STUDIO.DARK,
      backgroundImage:
        'linear-gradient(to right, rgba(255, 255, 255, 0.035) 1px, transparent 1px), linear-gradient(to bottom, rgba(255, 255, 255, 0.035) 1px, transparent 1px)',
      backgroundSize: '56px 56px',
    }}
  />
);

/* ============================================================================
 * ESCENA 1: LOGO OFICIAL + COLORES DE RAMAS (TEXTO BLANCO)
 * ============================================================================ */
const Scene1RamasIntro: React.FC = () => {
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const isPortrait = height > width;

  const kickerAnim = getEnterTransform(2, fps, frame);
  const titleAnim = getEnterTransform(8, fps, frame);
  const logoAnim = getEnterTransform(16, fps, frame);
  const ctaAnim = getEnterTransform(378, fps, frame);

  // Color activo del anillo orbital alrededor del LOGO_SANTA
  let activeOrbColor: string = STUDIO.GOLD;
  let activeRamaIdx = -1;
  for (let i = RAMA_UNITS.length - 1; i >= 0; i--) {
    if (frame >= RAMA_UNITS[i].cueFrame) {
      activeOrbColor = RAMA_UNITS[i].color;
      activeRamaIdx = i;
      break;
    }
  }
  const allLit = frame >= 385;
  if (allLit) {
    activeOrbColor = STUDIO.GOLD;
  }

  const ringRot = interpolate(frame, [0, PREMIACION_TIMING.S1_DUR], [0, 195]);
  const logoSize = isPortrait ? 196 : 186;
  const ringDia = logoSize + 44;

  return (
    <AbsoluteFill>
      <PaperGridBackdrop variant="dots" />
      <AbsoluteFill
        style={{
          padding: isPortrait ? '100px 80px' : '58px 110px',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}
      >
        {/* Bloque superior: Kicker + Titular */}
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: isPortrait ? 20 : 14,
            width: '100%',
          }}
        >
          <div
            style={{
              opacity: kickerAnim.opacity,
              transform: `translateY(${kickerAnim.y}px) scale(${kickerAnim.scale})`,
              backgroundColor: STUDIO.INK,
              color: '#FFFFFF',
              fontFamily: FONTS.HUD,
              fontWeight: 700,
              fontSize: isPortrait ? 22 : 18,
              letterSpacing: '0.14em',
              padding: isPortrait ? '12px 28px' : '9px 22px',
              borderRadius: 999,
              border: `2px solid ${STUDIO.INK}`,
              boxShadow: '0 6px 0 rgba(18, 22, 31, 0.14)',
            }}
          >
            GRUPO SANTA ISABEL DE HUNGRÍA · CAMVER 2027
          </div>

          <h1
            style={{
              margin: 0,
              textAlign: 'center',
              fontFamily: FONTS.DISPLAY,
              fontWeight: DISPLAY_WEIGHT,
              fontSize: isPortrait ? 58 : 56,
              lineHeight: 1.06,
              letterSpacing: '-0.03em',
              color: STUDIO.INK,
              opacity: titleAnim.opacity,
              transform: `translateY(${titleAnim.y}px)`,
              maxWidth: isPortrait ? 880 : 1120,
            }}
          >
            ¿DE QUÉ RAMA SALDRÁ LA{' '}
            <span style={{ color: '#2563EB' }}>INSIGNIA OFICIAL?</span>
          </h1>
        </div>

        {/* Medallón central con LOGO_SANTA + Anillo Orbital Dinámico */}
        <div
          style={{
            position: 'relative',
            width: ringDia,
            height: ringDia,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            opacity: logoAnim.opacity,
            transform: `translateY(${logoAnim.y}px) scale(${logoAnim.scale})`,
          }}
        >
          <svg
            width={ringDia}
            height={ringDia}
            viewBox={`0 0 ${ringDia} ${ringDia}`}
            style={{
              position: 'absolute',
              inset: 0,
              transform: `rotate(${ringRot}deg)`,
            }}
          >
            <circle
              cx={ringDia / 2}
              cy={ringDia / 2}
              r={ringDia / 2 - 6}
              fill="none"
              stroke={STUDIO.BORDER_LIGHT}
              strokeWidth={4}
            />
            <circle
              cx={ringDia / 2}
              cy={ringDia / 2}
              r={ringDia / 2 - 6}
              fill="none"
              stroke={activeOrbColor}
              strokeWidth={7}
              strokeDasharray={`${Math.round((ringDia * Math.PI) * 0.34)} ${Math.round((ringDia * Math.PI) * 0.16)}`}
              strokeLinecap="round"
            />
          </svg>

          <div
            style={{
              width: logoSize,
              height: logoSize,
              borderRadius: '50%',
              backgroundColor: '#FFFFFF',
              border: `3px solid ${STUDIO.INK}`,
              boxShadow: '0 14px 30px rgba(18, 22, 31, 0.14), 0 6px 0 rgba(18, 22, 31, 0.08)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              padding: 18,
            }}
          >
            <Img
              src={staticFile(ASSET_PATHS.LOGO_SANTA)}
              style={{
                width: '100%',
                height: '100%',
                objectFit: 'contain',
              }}
            />
          </div>
        </div>

        {/* 6 Unidades (TODAS CON TEXTO #FFFFFF BLANCO) */}
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'center',
            rowGap: isPortrait ? 24 : 26,
            columnGap: isPortrait ? 18 : 18,
            maxWidth: isPortrait ? 900 : 1220,
            width: '100%',
          }}
        >
          {RAMA_UNITS.map((unit, idx) => {
            const pillEnterDelay = 30 + idx * 5;
            const enterAnim = getEnterTransform(pillEnterDelay, fps, frame);
            const hasBeenNamed = frame >= unit.cueFrame;
            const isCurrentlyActive = activeRamaIdx === idx && !allLit;
            const popSpring = hasBeenNamed
              ? spring({
                  frame: Math.max(0, frame - unit.cueFrame),
                  fps,
                  config: { damping: 13, stiffness: 220, mass: 0.7 },
                })
              : 0;
            const finalPulse = allLit
              ? spring({
                  frame: Math.max(0, frame - (385 + idx * 2)),
                  fps,
                  config: { damping: 14, stiffness: 180, mass: 0.75 },
                })
              : 0;

            const scale = isCurrentlyActive
              ? 1 + 0.08 * popSpring
              : allLit
                ? 1 + 0.03 * finalPulse
                : enterAnim.scale;

            const liftY = isCurrentlyActive
              ? -4 * popSpring
              : allLit
                ? -3 * finalPulse
                : enterAnim.y;

            const bg = hasBeenNamed ? unit.color : unit.restBg;
            const borderColor = hasBeenNamed ? STUDIO.INK : unit.color;

            return (
              <div
                key={unit.id}
                style={{
                  opacity: enterAnim.opacity,
                  transform: `translateY(${liftY}px) scale(${scale})`,
                  backgroundColor: bg,
                  color: '#FFFFFF',
                  border: `3px solid ${borderColor}`,
                  borderRadius: 16,
                  padding: isPortrait ? '18px 30px' : '15px 28px',
                  fontFamily: FONTS.HUD,
                  fontWeight: 800,
                  fontSize: isPortrait ? 27 : 24,
                  letterSpacing: '0.02em',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 12,
                  boxShadow: isCurrentlyActive
                    ? `0 14px 28px rgba(18, 22, 31, 0.22), 0 6px 0 ${STUDIO.INK}`
                    : hasBeenNamed
                      ? `0 6px 0 ${STUDIO.INK}`
                      : '0 4px 0 rgba(18, 22, 31, 0.25)',
                  textShadow: '0 1px 2px rgba(18, 22, 31, 0.35)',
                }}
              >
                <span
                  style={{
                    width: 14,
                    height: 14,
                    borderRadius: '50%',
                    backgroundColor: hasBeenNamed ? '#FFFFFF' : unit.color,
                    border: hasBeenNamed ? '2px solid rgba(18, 22, 31, 0.3)' : 'none',
                    flexShrink: 0,
                  }}
                />
                <span>{unit.label.toUpperCase()}</span>
              </div>
            );
          })}
        </div>

        {/* Sello inferior de convocatoria */}
        <div
          style={{
            opacity: ctaAnim.opacity,
            transform: `translateY(${ctaAnim.y}px) scale(${ctaAnim.scale})`,
            backgroundColor: STUDIO.INK,
            color: '#FFFFFF',
            borderRadius: 16,
            padding: isPortrait ? '18px 34px' : '14px 32px',
            fontFamily: FONTS.HUD,
            fontWeight: 800,
            fontSize: isPortrait ? 25 : 22,
            letterSpacing: '0.04em',
            textAlign: 'center',
            border: `2px solid ${STUDIO.GOLD}`,
            boxShadow: '0 8px 0 rgba(18, 22, 31, 0.16)',
          }}
        >
          NO NECESITAS SER EXPERTO ·{' '}
          <span style={{ color: STUDIO.GOLD }}>¡HOY ES TU TURNO DE PARTICIPAR!</span>
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

/* ============================================================================
 * ESCENA 2: CATEGORÍAS + PREMIOS CON RESALTADO SECUENCIAL Y ODÓMETROS
 * ============================================================================ */
interface CategoryDef {
  id: 'amano' | 'digital' | 'ia';
  title: string;
  subtitle: string;
  prize: number;
  accent: string;
  cueStart: number;
  cuePrizeLand: number;
  cueEnd: number;
}

const CATEGORIES: CategoryDef[] = [
  {
    id: 'amano',
    title: 'A MANO',
    subtitle: 'Dibujo o ilustración física',
    prize: 30000,
    accent: STUDIO.CAT_AMANO,
    cueStart: PREMIACION_WORD_FRAMES.s2.Mano - 14,
    cuePrizeLand: PREMIACION_WORD_FRAMES.s2.treinta + 12,
    cueEnd: PREMIACION_WORD_FRAMES.s2.Digital - 12,
  },
  {
    id: 'digital',
    title: 'DISEÑO DIGITAL',
    subtitle: 'Vector, ilustración o gráfico',
    prize: 20000,
    accent: STUDIO.CAT_DIGITAL,
    cueStart: PREMIACION_WORD_FRAMES.s2.Digital - 12,
    cuePrizeLand: PREMIACION_WORD_FRAMES.s2.veinte + 12,
    cueEnd: PREMIACION_WORD_FRAMES.s2.Inteligencia - 12,
  },
  {
    id: 'ia',
    title: 'CON IA',
    subtitle: 'Dirección creativa + Prompting',
    prize: 10000,
    accent: STUDIO.CAT_IA,
    cueStart: PREMIACION_WORD_FRAMES.s2.Inteligencia - 12,
    cuePrizeLand: PREMIACION_WORD_FRAMES.s2.diez + 12,
    cueEnd: 332,
  },
];

const CategoryVectorIcon: React.FC<{
  id: 'amano' | 'digital' | 'ia';
  accent: string;
  active: boolean;
  frame: number;
  cueStart: number;
  size: number;
}> = ({ id, accent, active, frame, cueStart, size }) => {
  const localT = interpolate(frame, [cueStart, cueStart + 26], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: EASE_OUT_EXPO,
  });

  return (
    <div
      style={{
        width: size,
        height: size,
        borderRadius: 20,
        backgroundColor: active ? accent : STUDIO.PAPER_ALT,
        border: `2px solid ${active ? STUDIO.INK : STUDIO.BORDER_LIGHT}`,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        flexShrink: 0,
      }}
    >
      <svg width={size * 0.62} height={size * 0.62} viewBox="0 0 64 64" fill="none">
        {id === 'amano' && (
          <>
            <path
              d="M12 52 L22 48 L50 20 L44 14 L16 42 Z"
              stroke={active ? '#FFFFFF' : STUDIO.INK}
              strokeWidth={3.5}
              strokeLinejoin="round"
              fill={active ? 'rgba(255,255,255,0.22)' : 'none'}
            />
            <path
              d="M38 20 L44 26"
              stroke={active ? '#FFFFFF' : STUDIO.INK}
              strokeWidth={3.5}
              strokeLinecap="round"
            />
            <path
              d="M12 52 C26 54, 42 46, 52 38"
              stroke={active ? STUDIO.GOLD : accent}
              strokeWidth={3.5}
              strokeLinecap="round"
              strokeDasharray="60"
              strokeDashoffset={60 * (1 - Math.max(0.25, localT))}
            />
          </>
        )}
        {id === 'digital' && (
          <>
            <path
              d="M12 46 C22 16, 42 48, 52 18"
              stroke={active ? '#FFFFFF' : STUDIO.INK}
              strokeWidth={3.5}
              strokeLinecap="round"
              strokeDasharray="72"
              strokeDashoffset={72 * (1 - Math.max(0.25, localT))}
            />
            <rect x="8" y="42" width="9" height="9" rx="2" fill={active ? STUDIO.GOLD : accent} stroke={STUDIO.INK} strokeWidth={2} />
            <rect x="27" y="27" width="9" height="9" rx="2" fill={active ? '#FFFFFF' : STUDIO.INK} />
            <rect x="47" y="13" width="9" height="9" rx="2" fill={active ? STUDIO.GOLD : accent} stroke={STUDIO.INK} strokeWidth={2} />
          </>
        )}
        {id === 'ia' && (
          <>
            <path
              d="M32 10 L37 27 L54 32 L37 37 L32 54 L27 37 L10 32 L27 27 Z"
              fill={active ? '#FFFFFF' : accent}
              stroke={active ? STUDIO.INK : STUDIO.INK}
              strokeWidth={2.5}
              strokeLinejoin="round"
              transform={`rotate(${Math.round(localT * 90)} 32 32)`}
            />
            <circle cx="50" cy="14" r="4" fill={active ? STUDIO.GOLD : STUDIO.INK} />
            <circle cx="14" cy="50" r="3.5" fill={active ? STUDIO.GOLD : STUDIO.INK} />
          </>
        )}
      </svg>
    </div>
  );
};

const Scene2CategoriesPrizes: React.FC = () => {
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const isPortrait = height > width;

  const headerAnim = getEnterTransform(4, fps, frame);
  const settleAll = frame >= 332;
  const anyFocused = !settleAll && frame >= CATEGORIES[0].cueStart;

  return (
    <AbsoluteFill>
      <PaperGridBackdrop variant="grid" />
      <AbsoluteFill
        style={{
          padding: isPortrait ? '100px 80px' : '64px 110px',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}
      >
        {/* Cabecera */}
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: 12,
            opacity: headerAnim.opacity,
            transform: `translateY(${headerAnim.y}px)`,
          }}
        >
          <div
            style={{
              backgroundColor: STUDIO.INK,
              color: STUDIO.GOLD,
              fontFamily: FONTS.HUD,
              fontWeight: 800,
              fontSize: isPortrait ? 20 : 17,
              letterSpacing: '0.14em',
              padding: '8px 22px',
              borderRadius: 999,
            }}
          >
            3 CATEGORÍAS · 3 GANADORES INICIALES
          </div>
          <h2
            style={{
              margin: 0,
              fontFamily: FONTS.DISPLAY,
              fontWeight: DISPLAY_WEIGHT,
              fontSize: isPortrait ? 56 : 58,
              letterSpacing: '-0.03em',
              lineHeight: 1.05,
              color: STUDIO.INK,
              textAlign: 'center',
            }}
          >
            PREMIOS EN EFECTIVO
          </h2>
        </div>

        {/* Grilla de tarjetas con resaltado secuencial */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: isPortrait ? '1fr' : 'repeat(3, 1fr)',
            gap: isPortrait ? 34 : 30,
            width: '100%',
            maxWidth: isPortrait ? 920 : 1620,
            alignItems: 'stretch',
          }}
        >
          {CATEGORIES.map((cat, idx) => {
            const cardEnter = getEnterTransform(10 + idx * 6, fps, frame);
            const isActive =
              !settleAll && frame >= cat.cueStart && frame < cat.cueEnd;
            const hasShownPrize = frame >= cat.cueStart;

            const activeSpring = isActive
              ? spring({
                  frame: Math.max(0, frame - cat.cueStart),
                  fps,
                  config: { damping: 15, stiffness: 200, mass: 0.75 },
                })
              : 0;

            const odoProgress = hasShownPrize
              ? interpolate(frame, [cat.cueStart, cat.cuePrizeLand], [0, 1], {
                  extrapolateLeft: 'clamp',
                  extrapolateRight: 'clamp',
                  easing: EASE_OUT_EXPO,
                })
              : 0;

            const displayedPrize = hasShownPrize
              ? formatPesos(cat.prize * odoProgress)
              : formatPesos(cat.prize);

            const targetScale = isActive
              ? 1 + 0.055 * activeSpring
              : anyFocused
                ? 0.955
                : settleAll
                  ? 1
                  : cardEnter.scale;

            const targetOpacity = isActive
              ? 1
              : anyFocused
                ? 0.6
                : cardEnter.opacity;

            const liftY = isActive
              ? -12 * activeSpring
              : cardEnter.y;

            return (
              <div
                key={cat.id}
                style={{
                  opacity: targetOpacity,
                  transform: `translateY(${liftY}px) scale(${targetScale})`,
                  backgroundColor: STUDIO.SURFACE,
                  borderRadius: 24,
                  border: `${isActive ? 4 : 2.5}px solid ${isActive ? cat.accent : STUDIO.INK}`,
                  boxShadow: isActive
                    ? `0 24px 44px rgba(18, 22, 31, 0.16), 0 10px 0 ${cat.accent}`
                    : '0 8px 0 rgba(18, 22, 31, 0.12)',
                  overflow: 'hidden',
                  display: 'flex',
                  flexDirection: 'column',
                }}
              >
                {/* Franja superior sólida de categoría */}
                <div
                  style={{
                    backgroundColor: isActive ? cat.accent : STUDIO.INK,
                    color: '#FFFFFF',
                    padding: isPortrait ? '14px 28px' : '14px 26px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    fontFamily: FONTS.HUD,
                    fontWeight: 800,
                    fontSize: isPortrait ? 19 : 16,
                    letterSpacing: '0.1em',
                  }}
                >
                  <span>CATEGORÍA 0{idx + 1}</span>
                  <span>{isActive ? '● PREMIO ACTIVO' : 'GANADOR DE RAMA'}</span>
                </div>

                {/* Cuerpo adaptable 9:16 horizontal vs 16:9 vertical */}
                <div
                  style={{
                    padding: isPortrait ? '38px 34px' : '34px 28px 36px',
                    display: 'flex',
                    flexDirection: isPortrait ? 'row' : 'column',
                    alignItems: isPortrait ? 'center' : 'flex-start',
                    justifyContent: 'space-between',
                    gap: isPortrait ? 24 : 26,
                    flex: 1,
                  }}
                >
                  <div
                    style={{
                      display: 'flex',
                      flexDirection: isPortrait ? 'row' : 'column',
                      alignItems: isPortrait ? 'center' : 'flex-start',
                      gap: isPortrait ? 22 : 20,
                    }}
                  >
                    <CategoryVectorIcon
                      id={cat.id}
                      accent={cat.accent}
                      active={isActive}
                      frame={frame}
                      cueStart={cat.cueStart}
                      size={isPortrait ? 92 : 96}
                    />
                    <div>
                      <div
                        style={{
                          fontFamily: FONTS.DISPLAY,
                          fontWeight: DISPLAY_WEIGHT,
                          fontSize: isPortrait ? 34 : 34,
                          lineHeight: 1.08,
                          letterSpacing: '-0.02em',
                          color: STUDIO.INK,
                        }}
                      >
                        {cat.title}
                      </div>
                      <div
                        style={{
                          fontFamily: FONTS.HUD,
                          fontWeight: 600,
                          fontSize: isPortrait ? 21 : 19,
                          color: STUDIO.INK_SOFT,
                          marginTop: 6,
                        }}
                      >
                        {cat.subtitle}
                      </div>
                    </div>
                  </div>

                  {/* Monto con Odómetro */}
                  <div
                    style={{
                      width: isPortrait ? 'auto' : '100%',
                      paddingTop: isPortrait ? 0 : 20,
                      borderTop: isPortrait ? 'none' : `2px solid ${STUDIO.PAPER_ALT}`,
                      textAlign: isPortrait ? 'right' : 'left',
                    }}
                  >
                    <div
                      style={{
                        fontFamily: FONTS.HUD,
                        fontWeight: 700,
                        fontSize: isPortrait ? 16 : 15,
                        letterSpacing: '0.1em',
                        color: isActive ? cat.accent : STUDIO.INK_SOFT,
                      }}
                    >
                      PREMIO CATEGORÍA
                    </div>
                    <div
                      style={{
                        fontFamily: FONTS.DISPLAY,
                        fontWeight: DISPLAY_WEIGHT,
                        fontVariantNumeric: 'tabular-nums',
                        fontSize: isPortrait ? 60 : 64,
                        lineHeight: 1,
                        letterSpacing: '-0.03em',
                        color: isActive ? cat.accent : STUDIO.INK,
                        marginTop: 4,
                      }}
                    >
                      {displayedPrize}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Nota pie arquitectónica centrada */}
        <div
          style={{
            fontFamily: FONTS.HUD,
            fontWeight: 700,
            fontSize: isPortrait ? 22 : 20,
            color: STUDIO.INK_SOFT,
            letterSpacing: '0.03em',
            textAlign: 'center',
          }}
        >
          1° PUESTO EN CADA CATEGORÍA SE LLEVA SU PREMIO EN EFECTIVO...
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

/* ============================================================================
 * ESCENA 3: CORTE DE SILENCIO REAL + PREGUNTA DE QUIEBRE
 * ============================================================================ */
const Scene3SilenceBreak: React.FC = () => {
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const isPortrait = height > width;

  // F0..48 = silencio absoluto; barra de audio colapsa de f0..10 y queda plana hasta f48
  const flattenFactor = interpolate(frame, [0, 10], [1, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const voiceWakeFactor =
    frame >= PREMIACION_TIMING.S3_VOICE_DELAY
      ? interpolate(
          frame,
          [PREMIACION_TIMING.S3_VOICE_DELAY, PREMIACION_TIMING.S3_VOICE_DELAY + 10],
          [0, 1],
          { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }
        )
      : 0;

  const q1Delay = PREMIACION_WORD_FRAMES.s3['creías'] - 8;
  const q2Delay = PREMIACION_WORD_FRAMES.s3.todo - 10;
  const q1Anim = getEnterTransform(q1Delay, fps, frame);
  const q2Anim = getEnterTransform(q2Delay, fps, frame);
  const underlineScale = interpolate(frame, [q2Delay + 6, q2Delay + 24], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: EASE_OUT_EXPO,
  });

  const barCount = 29;
  const centerIdx = (barCount - 1) / 2;

  return (
    <AbsoluteFill>
      <DarkArchitecturalBackdrop />
      <AbsoluteFill
        style={{
          padding: isPortrait ? '100px 80px' : '80px 110px',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          gap: isPortrait ? 54 : 44,
        }}
      >
        {/* Visualizador de espectro colapsando a línea plana en el silencio */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: isPortrait ? 10 : 12,
            height: 90,
          }}
        >
          {Array.from({ length: barCount }, (_, i) => {
            const dist = Math.abs(i - centerIdx) / centerIdx;
            const envelope = 1 - dist * 0.72;
            const preAmp =
              flattenFactor * (14 + 44 * envelope * Math.abs(Math.sin(frame * 0.45 + i * 0.6)));
            const voiceAmp =
              voiceWakeFactor * (8 + 28 * envelope * Math.abs(Math.sin(frame * 0.52 + i * 0.8)));
            const h = Math.max(4, preAmp + voiceAmp);
            const barColor =
              voiceWakeFactor > 0.2 ? STUDIO.GOLD : 'rgba(255, 255, 255, 0.35)';

            return (
              <div
                key={i}
                style={{
                  width: isPortrait ? 8 : 9,
                  height: h,
                  borderRadius: 99,
                  backgroundColor: barColor,
                }}
              />
            );
          })}
        </div>

        {/* Pregunta cinética que rompe el silencio */}
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: 16,
            minHeight: isPortrait ? 260 : 200,
          }}
        >
          <div
            style={{
              opacity: q1Anim.opacity,
              transform: `translateY(${q1Anim.y}px) scale(${q1Anim.scale})`,
              fontFamily: FONTS.DISPLAY,
              fontWeight: 700,
              fontSize: isPortrait ? 52 : 56,
              color: '#E5E7EB',
              letterSpacing: '-0.02em',
              textAlign: 'center',
            }}
          >
            ¿PERO CREÍAS QUE
          </div>

          <div
            style={{
              opacity: q2Anim.opacity,
              transform: `translateY(${q2Anim.y}px) scale(${q2Anim.scale})`,
              fontFamily: FONTS.DISPLAY,
              fontWeight: DISPLAY_WEIGHT,
              fontSize: isPortrait ? 78 : 88,
              lineHeight: 1,
              color: STUDIO.GOLD,
              letterSpacing: '-0.03em',
              textAlign: 'center',
            }}
          >
            ESO ERA TODO?
          </div>

          <div
            style={{
              width: isPortrait ? 460 : 540,
              height: 8,
              borderRadius: 99,
              backgroundColor: STUDIO.RED_XMAS,
              transform: `scaleX(${underlineScale})`,
              transformOrigin: 'left center',
              marginTop: 4,
            }}
          />
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

/* ============================================================================
 * ESCENA 4: GRAN PREMIO FINAL (+ $10.000 EXTRA E INSIGNIA OFICIAL)
 * ============================================================================ */
const EmbroideredCrestSVG: React.FC<{ frame: number; revealFrame: number; size: number }> = ({
  frame,
  revealFrame,
  size,
}) => {
  const drawProgress = interpolate(frame, [revealFrame - 12, revealFrame + 32], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: EASE_OUT_EXPO,
  });

  return (
    <svg width={size} height={size} viewBox="0 0 140 140" fill="none">
      {/* Escudo base bordado */}
      <path
        d="M70 10 L118 28 V68 C118 98 96 120 70 130 C44 120 22 98 22 68 V28 Z"
        fill={STUDIO.PINE_XMAS}
        stroke={STUDIO.GOLD}
        strokeWidth={6}
        strokeDasharray="420"
        strokeDashoffset={420 * (1 - drawProgress)}
      />
      <path
        d="M70 20 L108 35 V67 C108 91 90 109 70 118 C50 109 32 91 32 67 V35 Z"
        fill="none"
        stroke="#FFFFFF"
        strokeWidth={2}
        strokeDasharray="6 5"
        opacity={drawProgress}
      />
      {/* Montaña Scout geométrica + estrella */}
      <path
        d="M42 86 L62 54 L76 74 L86 60 L98 86 Z"
        fill={STUDIO.GOLD}
        opacity={drawProgress}
      />
      <circle cx="70" cy="40" r="7" fill="#FFFFFF" opacity={drawProgress} />
      <rect
        x="44"
        y="92"
        width="52"
        height="14"
        rx="4"
        fill={STUDIO.RED_XMAS}
        opacity={drawProgress}
      />
    </svg>
  );
};

const Scene4GrandPrize: React.FC = () => {
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const isPortrait = height > width;

  const noAnim = getEnterTransform(0, fps, frame);
  const cardAnim = getEnterTransform(18, fps, frame);
  const crestFrame = PREMIACION_WORD_FRAMES.s4.insignia;
  const bonusFrame = PREMIACION_WORD_FRAMES.s4.diez - 8;
  const bonusAnim = getEnterTransform(bonusFrame, fps, frame);
  const totalsAnim = getEnterTransform(bonusFrame + 24, fps, frame);

  const bonusBurstSpring = spring({
    frame: Math.max(0, frame - bonusFrame),
    fps,
    config: { damping: 12, stiffness: 210, mass: 0.7 },
  });

  return (
    <AbsoluteFill>
      <DarkArchitecturalBackdrop />

      {/* Confeti geométrico sólido en los 7 colores Scout */}
      <AbsoluteFill style={{ pointerEvents: 'none', overflow: 'hidden' }}>
        {CONFETTI_SPECS.map((c) => {
          const t = interpolate(frame, [2, 65], [0, 1], {
            extrapolateLeft: 'clamp',
            extrapolateRight: 'clamp',
            easing: EASE_OUT_EXPO,
          });
          const drift = Math.max(0, frame - 18) * 1.4;
          const x = width / 2 + Math.cos(c.angle) * c.speed * t * (isPortrait ? 0.9 : 1.45);
          const y = height / 2 + Math.sin(c.angle) * c.speed * t * (isPortrait ? 1.35 : 0.85) + drift;
          const rot = frame * (c.rotSpeed / 30);
          const alpha = interpolate(frame, [0, 6, 150, 260], [0, 0.92, 0.85, 0.35], {
            extrapolateLeft: 'clamp',
            extrapolateRight: 'clamp',
          });

          return (
            <div
              key={c.idx}
              style={{
                position: 'absolute',
                left: x,
                top: y,
                width: c.shapeType === 1 ? c.size * 1.5 : c.size,
                height: c.shapeType === 1 ? c.size * 0.55 : c.size,
                backgroundColor: c.color,
                borderRadius: c.shapeType === 2 ? '50%' : 3,
                transform: `translate(-50%, -50%) rotate(${rot}deg)`,
                opacity: alpha,
              }}
            />
          );
        })}
      </AbsoluteFill>

      <AbsoluteFill
        style={{
          padding: isPortrait ? '100px 80px' : '56px 110px',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}
      >
        {/* Top "¡NO! · GRAN PREMIO FINAL" */}
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: 12,
            opacity: noAnim.opacity,
            transform: `translateY(${noAnim.y}px) scale(${noAnim.scale})`,
          }}
        >
          <div
            style={{
              backgroundColor: STUDIO.GOLD,
              color: STUDIO.INK,
              fontFamily: FONTS.HUD,
              fontWeight: 800,
              fontSize: isPortrait ? 22 : 19,
              letterSpacing: '0.12em',
              padding: '10px 28px',
              borderRadius: 999,
            }}
          >
            ¡NO! · ENTRE LOS 3 GANADORES DE CATEGORÍA
          </div>
          <h2
            style={{
              margin: 0,
              fontFamily: FONTS.DISPLAY,
              fontWeight: DISPLAY_WEIGHT,
              fontSize: isPortrait ? 58 : 60,
              lineHeight: 1.05,
              letterSpacing: '-0.03em',
              color: '#FFFFFF',
              textAlign: 'center',
            }}
          >
            EL GRAN CAMPEÓN FINAL
          </h2>
        </div>

        {/* Tarjeta central editorial crema sobre oscuro */}
        <div
          style={{
            opacity: cardAnim.opacity,
            transform: `translateY(${cardAnim.y}px) scale(${cardAnim.scale})`,
            backgroundColor: STUDIO.PAPER,
            borderRadius: 28,
            border: `4px solid ${STUDIO.GOLD}`,
            boxShadow: '0 24px 50px rgba(0, 0, 0, 0.35), 0 12px 0 #B38600',
            width: '100%',
            maxWidth: isPortrait ? 920 : 1380,
            padding: isPortrait ? '42px 38px' : '38px 54px',
            display: 'flex',
            flexDirection: isPortrait ? 'column' : 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: isPortrait ? 34 : 48,
          }}
        >
          {/* Insignia Oficial Bordada */}
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: 14,
              flexShrink: 0,
            }}
          >
            <EmbroideredCrestSVG
              frame={frame}
              revealFrame={crestFrame}
              size={isPortrait ? 168 : 164}
            />
            <div
              style={{
                backgroundColor: STUDIO.INK,
                color: '#FFFFFF',
                fontFamily: FONTS.HUD,
                fontWeight: 800,
                fontSize: isPortrait ? 18 : 16,
                letterSpacing: '0.08em',
                padding: '8px 18px',
                borderRadius: 10,
                textAlign: 'center',
              }}
            >
              INSIGNIA OFICIAL CAMVER 2027
            </div>
          </div>

          {/* Sumatoria + $10.000 EXTRA */}
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: isPortrait ? 'center' : 'flex-start',
              gap: 16,
              flex: 1,
            }}
          >
            <div
              style={{
                fontFamily: FONTS.HUD,
                fontWeight: 800,
                fontSize: isPortrait ? 24 : 22,
                color: STUDIO.INK_SOFT,
                letterSpacing: '0.04em',
                textAlign: isPortrait ? 'center' : 'left',
              }}
            >
              TU DISEÑO SE BORDA PARA TODO EL CAMPAMENTO Y SUMAS:
            </div>

            <div
              style={{
                opacity: bonusAnim.opacity,
                transform: `scale(${0.92 + 0.12 * bonusBurstSpring})`,
                backgroundColor: STUDIO.RED_XMAS,
                color: '#FFFFFF',
                border: `3px solid ${STUDIO.INK}`,
                boxShadow: `0 8px 0 ${STUDIO.INK}`,
                borderRadius: 20,
                padding: isPortrait ? '22px 34px' : '18px 36px',
                display: 'flex',
                flexDirection: isPortrait ? 'column' : 'row',
                alignItems: 'center',
                gap: isPortrait ? 6 : 20,
              }}
            >
              <span
                style={{
                  fontFamily: FONTS.DISPLAY,
                  fontWeight: DISPLAY_WEIGHT,
                  fontSize: isPortrait ? 72 : 68,
                  lineHeight: 0.95,
                  letterSpacing: '-0.03em',
                  whiteSpace: 'nowrap',
                  flexShrink: 0,
                }}
              >
                + $10.000
              </span>
              <span
                style={{
                  fontFamily: FONTS.HUD,
                  fontWeight: 800,
                  fontSize: isPortrait ? 24 : 21,
                  letterSpacing: '0.07em',
                  color: STUDIO.GOLD,
                  whiteSpace: 'nowrap',
                  textAlign: isPortrait ? 'center' : 'left',
                }}
              >
                ADICIONALES
                <br />A TU PREMIO INICIAL
              </span>
            </div>
          </div>
        </div>

        {/* Desglose de totales posibles */}
        <div
          style={{
            opacity: totalsAnim.opacity,
            transform: `translateY(${totalsAnim.y}px)`,
            display: 'grid',
            gridTemplateColumns: isPortrait ? '1fr' : 'repeat(3, 1fr)',
            gap: isPortrait ? 16 : 24,
            width: '100%',
            maxWidth: isPortrait ? 920 : 1380,
          }}
        >
          {[
            { name: 'SI GANAS EN A MANO', total: '$40.000', color: STUDIO.CAT_AMANO },
            { name: 'SI GANAS EN DIGITAL', total: '$30.000', color: STUDIO.CAT_DIGITAL },
            { name: 'SI GANAS CON IA', total: '$20.000', color: STUDIO.CAT_IA },
          ].map((row) => (
            <div
              key={row.name}
              style={{
                backgroundColor: STUDIO.DARK_CARD,
                border: `2px solid ${row.color}`,
                borderRadius: 16,
                padding: isPortrait ? '18px 28px' : '16px 24px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
              }}
            >
              <span
                style={{
                  fontFamily: FONTS.HUD,
                  fontWeight: 700,
                  fontSize: isPortrait ? 21 : 18,
                  color: '#E5E7EB',
                  letterSpacing: '0.04em',
                }}
              >
                {row.name}
              </span>
              <span
                style={{
                  fontFamily: FONTS.DISPLAY,
                  fontWeight: DISPLAY_WEIGHT,
                  fontSize: isPortrait ? 34 : 32,
                  color: STUDIO.GOLD,
                }}
              >
                {row.total}
              </span>
            </div>
          ))}
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

/* ============================================================================
 * ESCENA 5: PORTAL WEB (18 DIC) + NAVIDAD SCOUT EN VIVO (DISEÑO NAVIDEÑO)
 * ============================================================================ */
const ChristmasInteriorIllustration: React.FC<{
  frame: number;
  active: boolean;
  isPortrait: boolean;
}> = ({ frame, active, isPortrait }) => {
  const starSway = Math.sin(frame * 0.14) * 5;
  const ringPulse = (frame % 45) / 45;
  const ringScale = 1 + ringPulse * 0.9;
  const ringAlpha = (1 - ringPulse) * 0.75;
  const w = isPortrait ? 200 : 230;
  const h = isPortrait ? 210 : 240;

  return (
    <div
      style={{
        position: 'relative',
        width: w,
        height: h,
        backgroundColor: '#0E3120',
        borderRadius: 20,
        border: `2px solid ${active ? STUDIO.GOLD : '#23593D'}`,
        overflow: 'hidden',
        flexShrink: 0,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      {/* Copos de nieve geométricos animados */}
      <svg
        width={w}
        height={h}
        viewBox="0 0 220 240"
        fill="none"
        style={{ position: 'absolute', inset: 0 }}
      >
        {[
          { x: 28, yBase: 20, r: 4, sp: 0.7 },
          { x: 64, yBase: 85, r: 3, sp: 0.5 },
          { x: 175, yBase: 35, r: 4.5, sp: 0.8 },
          { x: 194, yBase: 110, r: 3, sp: 0.6 },
          { x: 40, yBase: 145, r: 3.5, sp: 0.55 },
          { x: 155, yBase: 165, r: 3.5, sp: 0.72 },
        ].map((sf, i) => {
          const yPos = (sf.yBase + frame * sf.sp) % 240;
          return (
            <g key={i} transform={`translate(${sf.x}, ${yPos})`}>
              <line x1={-sf.r} y1={0} x2={sf.r} y2={0} stroke="#FFFFFF" strokeWidth={1.6} opacity={0.7} />
              <line x1={0} y1={-sf.r} x2={0} y2={sf.r} stroke="#FFFFFF" strokeWidth={1.6} opacity={0.7} />
            </g>
          );
        })}

        {/* Tronco del árbol */}
        <rect x="98" y="176" width="24" height="30" rx="3" fill="#78492A" />

        {/* Tres capas de pino navideño geométrico */}
        <polygon points="110,88 46,180 174,180" fill={STUDIO.PINE_TREE_1} stroke="#0B2618" strokeWidth={2} />
        <polygon points="110,58 58,136 162,136" fill={STUDIO.PINE_TREE_2} stroke="#0B2618" strokeWidth={2} />
        <polygon points="110,32 72,96 148,96" fill={STUDIO.PINE_TREE_3} stroke="#0B2618" strokeWidth={2} />

        {/* Guirnalda dorada */}
        <path d="M78 86 Q110 100 142 86" stroke={STUDIO.GOLD} strokeWidth={3} strokeLinecap="round" fill="none" />
        <path d="M64 126 Q110 144 156 126" stroke={STUDIO.GOLD} strokeWidth={3.5} strokeLinecap="round" fill="none" />
        <path d="M54 166 Q110 186 166 166" stroke={STUDIO.GOLD} strokeWidth={3.5} strokeLinecap="round" fill="none" />

        {/* Esferas navideñas */}
        <circle cx="94" cy="76" r="6" fill={STUDIO.RED_XMAS} stroke="#FFFFFF" strokeWidth={1.5} />
        <circle cx="126" cy="80" r="5.5" fill={STUDIO.GOLD} />
        <circle cx="84" cy="116" r="6.5" fill={STUDIO.GOLD} />
        <circle cx="116" cy="112" r="7" fill={STUDIO.RED_XMAS} stroke="#FFFFFF" strokeWidth={1.5} />
        <circle cx="140" cy="122" r="5.5" fill="#38BDF8" />
        <circle cx="72" cy="158" r="7" fill={STUDIO.RED_XMAS} stroke="#FFFFFF" strokeWidth={1.5} />
        <circle cx="106" cy="152" r="6.5" fill="#FFFFFF" />
        <circle cx="146" cy="158" r="7" fill={STUDIO.GOLD} />

        {/* Estrella superior navideña */}
        <g transform={`translate(110, 26) rotate(${starSway})`}>
          <polygon
            points="0,-16 4.5,-5 16,-5 7,2 10,14 0,7 -10,14 -7,2 -16,-5 -4.5,-5"
            fill={STUDIO.GOLD}
            stroke="#FFFFFF"
            strokeWidth={1.5}
          />
        </g>

        {/* Regalos Scout bajo el árbol */}
        <g transform="translate(46, 184)">
          <rect width="34" height="24" rx="4" fill={STUDIO.RED_XMAS} stroke="#FFFFFF" strokeWidth={1.5} />
          <rect x="14" width="6" height="24" fill={STUDIO.GOLD} />
          <rect y="9" width="34" height="6" fill={STUDIO.GOLD} />
        </g>
        <g transform="translate(140, 186)">
          <rect width="32" height="22" rx="4" fill={STUDIO.GOLD} stroke={STUDIO.INK} strokeWidth={1.5} />
          <rect x="13" width="6" height="22" fill={STUDIO.RED_XMAS} />
          <rect y="8" width="32" height="6" fill={STUDIO.RED_XMAS} />
        </g>
      </svg>

      {/* Indicador sutil geométrico EN VIVO arriba a la derecha del cuadro navideño */}
      <div
        style={{
          position: 'absolute',
          top: 12,
          right: 12,
          width: 24,
          height: 24,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <div
          style={{
            position: 'absolute',
            width: 14,
            height: 14,
            borderRadius: '50%',
            border: `2px solid ${STUDIO.RED_XMAS}`,
            transform: `scale(${ringScale})`,
            opacity: ringAlpha,
          }}
        />
        <div
          style={{
            width: 10,
            height: 10,
            borderRadius: '50%',
            backgroundColor: STUDIO.RED_XMAS,
            border: '1.5px solid #FFFFFF',
          }}
        />
      </div>
    </div>
  );
};

const Scene5WebAndChristmas: React.FC = () => {
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const isPortrait = height > width;

  const headerAnim = getEnterTransform(4, fps, frame);
  const c1Anim = getEnterTransform(10, fps, frame);
  const c2Anim = getEnterTransform(18, fps, frame);

  // Switch exacto sincronizado con voz ("y el diecinueve de diciembre, en plena Navidad Scout...")
  const xmasSwitchFrame = PREMIACION_WORD_FRAMES.s5.diecinueve - 10;
  const bothEndFrame = 355;

  const webActive = frame < xmasSwitchFrame;
  const xmasActive = frame >= xmasSwitchFrame && frame < bothEndFrame;
  const bothBalanced = frame >= bothEndFrame;

  const webScale = webActive
    ? 1.035
    : xmasActive
      ? 0.96
      : bothBalanced
        ? 1
        : c1Anim.scale;

  const xmasSpring = spring({
    frame: Math.max(0, frame - xmasSwitchFrame),
    fps,
    config: { damping: 14, stiffness: 190, mass: 0.78 },
  });

  const xmasScale = xmasActive
    ? 1 + 0.045 * xmasSpring
    : webActive
      ? 0.96
      : bothBalanced
        ? 1
        : c2Anim.scale;

  const uploadClickFrame = PREMIACION_WORD_FRAMES.s5.sube + 10;
  const uploadedDone = frame >= uploadClickFrame;

  return (
    <AbsoluteFill>
      <PaperGridBackdrop variant="dots" />
      <AbsoluteFill
        style={{
          padding: isPortrait ? '100px 80px' : '58px 110px',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}
      >
        {/* Cabecera */}
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: 10,
            opacity: headerAnim.opacity,
            transform: `translateY(${headerAnim.y}px)`,
          }}
        >
          <div
            style={{
              backgroundColor: STUDIO.INK,
              color: '#FFFFFF',
              fontFamily: FONTS.HUD,
              fontWeight: 800,
              fontSize: isPortrait ? 20 : 17,
              letterSpacing: '0.12em',
              padding: '8px 24px',
              borderRadius: 999,
            }}
          >
            FECHAS OFICIALES Y MODALIDAD DE VOTACIÓN
          </div>
          <h2
            style={{
              margin: 0,
              fontFamily: FONTS.DISPLAY,
              fontWeight: DISPLAY_WEIGHT,
              fontSize: isPortrait ? 52 : 54,
              lineHeight: 1.06,
              letterSpacing: '-0.03em',
              color: STUDIO.INK,
              textAlign: 'center',
            }}
          >
            ¿CÓMO Y CUÁNDO SE ELIGE?
          </h2>
        </div>

        {/* 2 Tarjetas con Resaltado Secuencial */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: isPortrait ? '1fr' : '1fr 1fr',
            gap: isPortrait ? 30 : 34,
            width: '100%',
            maxWidth: isPortrait ? 920 : 1620,
            alignItems: 'stretch',
          }}
        >
          {/* TARJETA 1: PORTAL WEB HASTA 18 DE DICIEMBRE */}
          <div
            style={{
              opacity: xmasActive ? 0.62 : c1Anim.opacity,
              transform: `translateY(${webActive ? -8 : c1Anim.y}px) scale(${webScale})`,
              backgroundColor: STUDIO.SURFACE,
              borderRadius: 26,
              border: `${webActive ? 4 : 2.5}px solid ${webActive ? '#2563EB' : STUDIO.INK}`,
              boxShadow: webActive
                ? '0 22px 44px rgba(37, 99, 235, 0.16), 0 10px 0 #2563EB'
                : '0 8px 0 rgba(18, 22, 31, 0.12)',
              padding: isPortrait ? '30px 32px' : '34px 36px',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              gap: 22,
            }}
          >
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div
                style={{
                  display: 'inline-flex',
                  alignSelf: 'flex-start',
                  backgroundColor: '#2563EB',
                  color: '#FFFFFF',
                  fontFamily: FONTS.HUD,
                  fontWeight: 800,
                  fontSize: isPortrait ? 19 : 16,
                  letterSpacing: '0.08em',
                  padding: '8px 18px',
                  borderRadius: 10,
                }}
              >
                PASO 1 · VÍA WEB OFICIAL
              </div>

              <div
                style={{
                  fontFamily: FONTS.DISPLAY,
                  fontWeight: DISPLAY_WEIGHT,
                  fontSize: isPortrait ? 40 : 38,
                  lineHeight: 1.08,
                  color: STUDIO.INK,
                }}
              >
                SUBE TU DISEÑO Y VOTA
              </div>

              {/* Mockup de navegador limpio */}
              <div
                style={{
                  backgroundColor: STUDIO.PAPER,
                  border: `2px solid ${STUDIO.BORDER_LIGHT}`,
                  borderRadius: 16,
                  padding: 18,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 14,
                }}
              >
                <div
                  style={{
                    backgroundColor: '#FFFFFF',
                    borderRadius: 10,
                    padding: '10px 14px',
                    border: `1.5px solid ${STUDIO.BORDER_LIGHT}`,
                    fontFamily: FONTS.HUD,
                    fontWeight: 700,
                    fontSize: isPortrait ? 20 : 18,
                    color: '#2563EB',
                    textAlign: 'center',
                    wordBreak: 'break-all',
                  }}
                >
                  {PORTAL_DISPLAY_URL}
                </div>

                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 12,
                  }}
                >
                  <div
                    style={{
                      backgroundColor: uploadedDone ? '#16A34A' : '#2563EB',
                      color: '#FFFFFF',
                      fontFamily: FONTS.HUD,
                      fontWeight: 800,
                      fontSize: isPortrait ? 21 : 18,
                      padding: '12px 22px',
                      borderRadius: 12,
                      flex: 1,
                      textAlign: 'center',
                    }}
                  >
                    {uploadedDone ? '✓ DISEÑO REGISTRADO Y VOTANDO' : '↑ SUBIR DISEÑO Y VOTAR'}
                  </div>
                </div>
              </div>
            </div>

            {/* Cierre fecha web */}
            <div
              style={{
                borderTop: `2px solid ${STUDIO.PAPER_ALT}`,
                paddingTop: 18,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 12,
              }}
            >
              <div>
                <div
                  style={{
                    fontFamily: FONTS.HUD,
                    fontWeight: 700,
                    fontSize: 15,
                    color: STUDIO.INK_SOFT,
                    letterSpacing: '0.08em',
                  }}
                >
                  CIERRE DE RECEPCIÓN Y VOTOS
                </div>
                <div
                  style={{
                    fontFamily: FONTS.DISPLAY,
                    fontWeight: DISPLAY_WEIGHT,
                    fontSize: isPortrait ? 34 : 32,
                    color: '#2563EB',
                  }}
                >
                  HASTA EL 18 DE DIC
                </div>
              </div>
              <div
                style={{
                  backgroundColor: STUDIO.PAPER_ALT,
                  color: STUDIO.INK,
                  fontFamily: FONTS.HUD,
                  fontWeight: 800,
                  fontSize: 16,
                  padding: '10px 14px',
                  borderRadius: 10,
                  textAlign: 'center',
                }}
              >
                1 VOTO POR
                <br />
                CATEGORÍA
              </div>
            </div>
          </div>

          {/* TARJETA 2: NAVIDAD SCOUT EN VIVO (COLORES NAVIDEÑOS + DISEÑO INTERIOR NAVIDEÑO) */}
          <div
            style={{
              opacity: webActive ? 0.62 : c2Anim.opacity,
              transform: `translateY(${xmasActive ? -10 * xmasSpring : c2Anim.y}px) scale(${xmasScale})`,
              backgroundColor: STUDIO.PINE_XMAS,
              borderRadius: 26,
              border: `4px solid ${xmasActive ? STUDIO.GOLD : '#1D593B'}`,
              boxShadow: xmasActive
                ? `0 26px 48px rgba(19, 62, 41, 0.32), 0 10px 0 ${STUDIO.RED_XMAS}`
                : '0 8px 0 rgba(18, 22, 31, 0.16)',
              overflow: 'hidden',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
            }}
          >
            {/* Cinta navideña superior Rojo y Dorado */}
            <div
              style={{
                height: 14,
                background: `repeating-linear-gradient(135deg, ${STUDIO.RED_XMAS} 0 18px, ${STUDIO.GOLD} 18px 36px)`,
                borderBottom: `2px solid ${STUDIO.GOLD}`,
              }}
            />

            <div
              style={{
                padding: isPortrait ? '28px 32px' : '30px 34px',
                display: 'flex',
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: isPortrait ? 24 : 26,
                flex: 1,
              }}
            >
              {/* Texto navideño y fecha EN VIVO */}
              <div
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'flex-start',
                  gap: 16,
                  flex: 1,
                }}
              >
                <div
                  style={{
                    backgroundColor: STUDIO.RED_XMAS,
                    color: '#FFFFFF',
                    fontFamily: FONTS.HUD,
                    fontWeight: 800,
                    fontSize: isPortrait ? 18 : 16,
                    letterSpacing: '0.08em',
                    padding: '8px 18px',
                    borderRadius: 999,
                    border: '2px solid #FFFFFF',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 8,
                  }}
                >
                  <span
                    style={{
                      width: 10,
                      height: 10,
                      borderRadius: '50%',
                      backgroundColor: '#FFFFFF',
                    }}
                  />
                  <span>EN VIVO · 19 DE DICIEMBRE</span>
                </div>

                <div
                  style={{
                    fontFamily: FONTS.DISPLAY,
                    fontWeight: DISPLAY_WEIGHT,
                    fontSize: isPortrait ? 48 : 48,
                    lineHeight: 0.98,
                    letterSpacing: '-0.03em',
                    color: STUDIO.GOLD,
                  }}
                >
                  NAVIDAD
                  <br />
                  <span style={{ color: '#FFFFFF' }}>SCOUT</span>
                </div>

                <div
                  style={{
                    fontFamily: FONTS.HUD,
                    fontWeight: 700,
                    fontSize: isPortrait ? 22 : 20,
                    lineHeight: 1.35,
                    color: '#E7F5ED',
                  }}
                >
                  Elección en vivo del Gran Ganador entre los 3 finalistas de categoría.
                </div>
              </div>

              {/* Diseño interior navideño (Pino, estrella, esferas, regalos, nieve) */}
              <ChristmasInteriorIllustration
                frame={frame}
                active={xmasActive || bothBalanced}
                isPortrait={isPortrait}
              />
            </div>

            {/* Cinta navideña inferior */}
            <div
              style={{
                backgroundColor: '#0D2C1D',
                borderTop: '2px solid #23593D',
                padding: isPortrait ? '14px 32px' : '14px 34px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                fontFamily: FONTS.HUD,
                fontWeight: 800,
                fontSize: isPortrait ? 19 : 16,
                color: STUDIO.GOLD,
                letterSpacing: '0.06em',
              }}
            >
              <span>GRAN PREMIACIÓN PRESENCIAL</span>
              <span style={{ color: '#FFFFFF' }}>19 DIC</span>
            </div>
          </div>
        </div>

        {/* Recordatorio centrado inferior */}
        <div
          style={{
            fontFamily: FONTS.HUD,
            fontWeight: 700,
            fontSize: isPortrait ? 22 : 20,
            color: STUDIO.INK_SOFT,
            textAlign: 'center',
          }}
        >
          PRIMERO VOTA LA COMUNIDAD EN LA WEB · LUEGO EL GRAN GANADOR SE DECIDE EN VIVO
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

/* ============================================================================
 * ESCENA 6: CIERRE CONVOCATORIA MASIVA + LOGO + LINK OFICIAL
 * ============================================================================ */
const Scene6CallToAction: React.FC = () => {
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const isPortrait = height > width;

  const logoAnim = getEnterTransform(2, fps, frame);
  const titleAnim = getEnterTransform(8, fps, frame);
  const urlAnim = getEnterTransform(PREMIACION_WORD_FRAMES.s6.concurso - 18, fps, frame);
  const stepsAnim = getEnterTransform(30, fps, frame);
  const winAnim = getEnterTransform(PREMIACION_WORD_FRAMES.s6.ganar - 18, fps, frame);

  const urlPulse =
    frame >= PREMIACION_WORD_FRAMES.s6.concurso
      ? spring({
          frame: Math.max(0, frame - PREMIACION_WORD_FRAMES.s6.concurso),
          fps,
          config: { damping: 14, stiffness: 200, mass: 0.7 },
        })
      : 0;

  return (
    <AbsoluteFill>
      <DarkArchitecturalBackdrop />
      <AbsoluteFill
        style={{
          padding: isPortrait ? '100px 80px' : '58px 110px',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}
      >
        {/* Medallón superior LOGO_SANTA */}
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: 14,
            opacity: logoAnim.opacity,
            transform: `translateY(${logoAnim.y}px) scale(${logoAnim.scale})`,
          }}
        >
          <div
            style={{
              width: isPortrait ? 136 : 122,
              height: isPortrait ? 136 : 122,
              borderRadius: '50%',
              backgroundColor: '#FFFFFF',
              border: `4px solid ${STUDIO.GOLD}`,
              boxShadow: '0 14px 30px rgba(0, 0, 0, 0.35)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              padding: 12,
            }}
          >
            <Img
              src={staticFile(ASSET_PATHS.LOGO_SANTA)}
              style={{
                width: '100%',
                height: '100%',
                objectFit: 'contain',
              }}
            />
          </div>
          <div
            style={{
              fontFamily: FONTS.HUD,
              fontWeight: 700,
              fontSize: isPortrait ? 20 : 18,
              color: STUDIO.GOLD,
              letterSpacing: '0.12em',
              textAlign: 'center',
            }}
          >
            GRUPO GUÍAS Y SCOUTS SANTA ISABEL DE HUNGRÍA
          </div>
        </div>

        {/* Gran Titular + Enlace Oficial */}
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: isPortrait ? 28 : 22,
            width: '100%',
            maxWidth: isPortrait ? 900 : 1260,
          }}
        >
          <h2
            style={{
              margin: 0,
              fontFamily: FONTS.DISPLAY,
              fontWeight: DISPLAY_WEIGHT,
              fontSize: isPortrait ? 64 : 68,
              lineHeight: 1.02,
              letterSpacing: '-0.03em',
              color: '#FFFFFF',
              textAlign: 'center',
              opacity: titleAnim.opacity,
              transform: `translateY(${titleAnim.y}px)`,
            }}
          >
            COMPARTE CON TU UNIDAD
            <br />
            <span style={{ color: STUDIO.GOLD }}>Y SUBE TU DISEÑO HOY</span>
          </h2>

          {/* Barra del enlace oficial */}
          <div
            style={{
              opacity: urlAnim.opacity,
              transform: `translateY(${urlAnim.y}px) scale(${1 + 0.04 * urlPulse})`,
              backgroundColor: '#FFFFFF',
              color: STUDIO.INK,
              borderRadius: 20,
              border: `4px solid ${STUDIO.GOLD}`,
              boxShadow: `0 12px 0 ${STUDIO.CAT_DIGITAL}`,
              padding: isPortrait ? '24px 30px' : '20px 44px',
              width: '100%',
              maxWidth: isPortrait ? 880 : 1020,
              textAlign: 'center',
              fontFamily: FONTS.HUD,
              fontWeight: 800,
              fontSize: isPortrait ? 32 : 38,
              letterSpacing: '-0.01em',
              wordBreak: 'break-all',
            }}
          >
            {PORTAL_DISPLAY_URL}
          </div>

          {/* 3 Pasos Rápidos */}
          <div
            style={{
              opacity: stepsAnim.opacity,
              transform: `translateY(${stepsAnim.y}px)`,
              display: 'grid',
              gridTemplateColumns: isPortrait ? '1fr' : 'repeat(3, 1fr)',
              gap: isPortrait ? 14 : 20,
              width: '100%',
            }}
          >
            {[
              '01 · ELIGE A MANO, DIGITAL O IA',
              '02 · SUBE TU OBRA ANTES DEL 18 DIC',
              '03 · INVITA A VOTAR A TU RAMA',
            ].map((step) => (
              <div
                key={step}
                style={{
                  backgroundColor: STUDIO.DARK_CARD,
                  border: `2px solid ${STUDIO.BORDER_DARK}`,
                  borderRadius: 14,
                  padding: isPortrait ? '16px 22px' : '16px 20px',
                  fontFamily: FONTS.HUD,
                  fontWeight: 700,
                  fontSize: isPortrait ? 21 : 18,
                  color: '#E5E7EB',
                  textAlign: 'center',
                }}
              >
                {step}
              </div>
            ))}
          </div>
        </div>

        {/* Remate final + Barra de unión de las 7 Ramas */}
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: 18,
            width: '100%',
            maxWidth: isPortrait ? 860 : 980,
          }}
        >
          <div
            style={{
              opacity: winAnim.opacity,
              transform: `translateY(${winAnim.y}px) scale(${winAnim.scale})`,
              backgroundColor: STUDIO.GOLD,
              color: STUDIO.INK,
              fontFamily: FONTS.DISPLAY,
              fontWeight: DISPLAY_WEIGHT,
              fontSize: isPortrait ? 44 : 42,
              letterSpacing: '-0.02em',
              padding: isPortrait ? '18px 44px' : '14px 48px',
              borderRadius: 999,
              boxShadow: '0 8px 0 #9D7600',
            }}
          >
            ¡TÚ PUEDES GANAR!
          </div>

          {/* Franja unificadora de los 7 colores Scout */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: `repeat(${RAMA_UNITS.length}, 1fr)`,
              gap: 8,
              width: '100%',
              height: 10,
            }}
          >
            {RAMA_UNITS.map((u) => (
              <div
                key={u.id}
                style={{
                  backgroundColor: u.color,
                  borderRadius: 99,
                }}
              />
            ))}
          </div>
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

/* ============================================================================
 * COMPOSICIÓN PRINCIPAL + SINCRONIZACIÓN DE VOZ Y SILENCIO REAL EN ESCENA 3
 * ============================================================================ */
export const PremiacionVideo: React.FC = () => {
  ensureBrandFontsLoaded();

  const S3_START = PREMIACION_TIMING.S3_FROM;
  const S4_START = PREMIACION_TIMING.S4_FROM;
  const PART_A_DUR = S3_START;
  const PART_B_DUR = PREMIACION_TOTAL_FRAMES - S4_START;

  return (
    <AbsoluteFill style={{ backgroundColor: STUDIO.PAPER }}>
      {/* MÚSICA PARTE A: Escena 1 + Escena 2, corte limpio antes del silencio */}
      <Sequence from={0} durationInFrames={PART_A_DUR}>
        <Audio
          src={staticFile('assets/audio/18259555-one-drop-484192.mp3')}
          startFrom={1350}
          volume={(f) => {
            const fadeIn = interpolate(f, [0, 18], [0, 0.12], {
              extrapolateLeft: 'clamp',
              extrapolateRight: 'clamp',
            });
            const fadeOut = interpolate(f, [PART_A_DUR - 8, PART_A_DUR], [1, 0], {
              extrapolateLeft: 'clamp',
              extrapolateRight: 'clamp',
            });
            return fadeIn * fadeOut;
          }}
        />
      </Sequence>

      {/* ESCENA 3 (S3_START..S4_START): CERO MÚSICA — SILENCIO ABSOLUTO */}

      {/* MÚSICA PARTE B: Regresa con golpe rítmico exacto en el Gran Premio Final */}
      <Sequence from={S4_START} durationInFrames={PART_B_DUR}>
        <Audio
          src={staticFile('assets/audio/18259555-one-drop-484192.mp3')}
          startFrom={1890}
          volume={(f) => {
            const punchIn = interpolate(f, [0, 10], [0, 0.125], {
              extrapolateLeft: 'clamp',
              extrapolateRight: 'clamp',
            });
            const fadeOut = interpolate(f, [PART_B_DUR - 38, PART_B_DUR], [1, 0], {
              extrapolateLeft: 'clamp',
              extrapolateRight: 'clamp',
            });
            return punchIn * fadeOut;
          }}
        />
      </Sequence>

      {/* SECUENCIAS VISUALES Y LOCUCIONES SINCRONIZADAS */}
      <Sequence from={PREMIACION_TIMING.S1_FROM} durationInFrames={PREMIACION_TIMING.S1_DUR}>
        <Scene1RamasIntro />
      </Sequence>
      <Sequence
        from={PREMIACION_TIMING.S1_FROM + PREMIACION_TIMING.S1_VOICE_DELAY}
        durationInFrames={PREMIACION_TIMING.S1_DUR - PREMIACION_TIMING.S1_VOICE_DELAY}
      >
        <Audio src={staticFile('assets/voiceover/premiacion-s1.mp3')} volume={1} />
      </Sequence>

      <Sequence from={PREMIACION_TIMING.S2_FROM} durationInFrames={PREMIACION_TIMING.S2_DUR}>
        <Scene2CategoriesPrizes />
      </Sequence>
      <Sequence
        from={PREMIACION_TIMING.S2_FROM + PREMIACION_TIMING.S2_VOICE_DELAY}
        durationInFrames={PREMIACION_TIMING.S2_DUR - PREMIACION_TIMING.S2_VOICE_DELAY}
      >
        <Audio src={staticFile('assets/voiceover/premiacion-s2.mp3')} volume={1} />
      </Sequence>

      <Sequence from={PREMIACION_TIMING.S3_FROM} durationInFrames={PREMIACION_TIMING.S3_DUR}>
        <Scene3SilenceBreak />
      </Sequence>
      <Sequence
        from={PREMIACION_TIMING.S3_FROM + PREMIACION_TIMING.S3_VOICE_DELAY}
        durationInFrames={PREMIACION_TIMING.S3_DUR - PREMIACION_TIMING.S3_VOICE_DELAY}
      >
        <Audio src={staticFile('assets/voiceover/premiacion-s3.mp3')} volume={1} />
      </Sequence>

      <Sequence from={PREMIACION_TIMING.S4_FROM} durationInFrames={PREMIACION_TIMING.S4_DUR}>
        <Scene4GrandPrize />
      </Sequence>
      <Sequence
        from={PREMIACION_TIMING.S4_FROM + PREMIACION_TIMING.S4_VOICE_DELAY}
        durationInFrames={PREMIACION_TIMING.S4_DUR - PREMIACION_TIMING.S4_VOICE_DELAY}
      >
        <Audio src={staticFile('assets/voiceover/premiacion-s4.mp3')} volume={1} />
      </Sequence>

      <Sequence from={PREMIACION_TIMING.S5_FROM} durationInFrames={PREMIACION_TIMING.S5_DUR}>
        <Scene5WebAndChristmas />
      </Sequence>
      <Sequence
        from={PREMIACION_TIMING.S5_FROM + PREMIACION_TIMING.S5_VOICE_DELAY}
        durationInFrames={PREMIACION_TIMING.S5_DUR - PREMIACION_TIMING.S5_VOICE_DELAY}
      >
        <Audio src={staticFile('assets/voiceover/premiacion-s5.mp3')} volume={1} />
      </Sequence>

      <Sequence from={PREMIACION_TIMING.S6_FROM} durationInFrames={PREMIACION_TIMING.S6_DUR}>
        <Scene6CallToAction />
      </Sequence>
      <Sequence
        from={PREMIACION_TIMING.S6_FROM + PREMIACION_TIMING.S6_VOICE_DELAY}
        durationInFrames={PREMIACION_TIMING.S6_DUR - PREMIACION_TIMING.S6_VOICE_DELAY}
      >
        <Audio src={staticFile('assets/voiceover/premiacion-s6.mp3')} volume={1} />
      </Sequence>
    </AbsoluteFill>
  );
};
